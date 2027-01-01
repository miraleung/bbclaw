// Each dial is a tappable object on the experiment table with a live companion SVG
// visualizer, plain-language rule strip, and audio feedback.
(() => {
  const { shape } = LessonKit;

  function makeLabSvg(label) {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    g.setAttribute("viewBox", "0 0 600 120");
    g.setAttribute("role", "img");
    g.setAttribute("aria-label", label);
    g.style.width = "100%";
    g.style.height = "min(16dvh, 108px)";
    g.style.display = "block";
    return g;
  }

  // ── 6 Reusable Companion SVG Visualizers ──────────────────────────────────

  const vizCircuit = (mode) => (g, vals) => {
    if (mode === "bits" || mode === "punch") {
      const weights = vals.length === 4 ? [8, 4, 2, 1] : [4, 2, 1];
      const bw = 110;
      const ox = (600 - weights.length * bw) / 2;
      weights.forEach((w, i) => {
        const on = vals[i] === 1;
        const x = ox + i * bw + 8;
        shape(g, "rect", {
          x,
          y: 16,
          width: bw - 16,
          height: 86,
          rx: 14,
          fill: on ? "#FDE9C6" : "var(--surface-low)",
          stroke: on ? "#d97706" : "var(--line)",
          "stroke-width": 2.5,
        });
        shape(g, "circle", {
          cx: x + (bw - 16) / 2,
          cy: 48,
          r: 14,
          fill: on ? (mode === "punch" ? "#1e293b" : "#eab308") : "var(--surface-container)",
          stroke: "var(--line-strong)",
          "stroke-width": 2,
        });
        shape(
          g,
          "text",
          {
            x: x + (bw - 16) / 2,
            y: 86,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 800,
            fill: "var(--ink)",
          },
          on ? `+${w}` : `0 (${w})`,
        );
      });
    } else if (mode === "series" || mode === "parallel") {
      const bat = vals[0] === 1;
      const s1 = vals[1] === 1;
      const s2 = vals[2] === 1;
      shape(g, "rect", { x: 42, y: 34, width: 64, height: 52, rx: 10, fill: bat ? "#D4F3E0" : "var(--surface-low)", stroke: bat ? "#15803d" : "var(--line)", "stroke-width": 2 });
      shape(g, "text", { x: 74, y: 66, "text-anchor": "middle", "font-size": 22, fill: "var(--ink)" }, bat ? "🔋" : "🪫");
      if (mode === "series") {
        const lit = bat && s1 && s2;
        shape(g, "line", { x1: 106, y1: 60, x2: 220, y2: 60, stroke: bat ? "#eab308" : "#94a3b8", "stroke-width": 5 });
        shape(g, "line", { x1: 220, y1: 60, x2: 340, y2: 60, stroke: bat && s1 ? "#eab308" : "#94a3b8", "stroke-width": 5 });
        shape(g, "line", { x1: 340, y1: 60, x2: 470, y2: 60, stroke: lit ? "#eab308" : "#94a3b8", "stroke-width": 5 });
        [
          [220, s1, "S1"],
          [340, s2, "S2"],
        ].forEach(([cx, on, lbl]) => {
          shape(g, "circle", { cx, cy: 60, r: 16, fill: on ? "#FDE9C6" : "#e2e8f0", stroke: "#475569", "stroke-width": 2 });
          shape(g, "text", { x: cx, y: 65, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, lbl);
        });
        shape(g, "circle", { cx: 510, cy: 60, r: 24, fill: lit ? "#fef08a" : "#e2e8f0", stroke: lit ? "#eab308" : "#64748b", "stroke-width": 2.5 });
        shape(g, "text", { x: 510, y: 67, "text-anchor": "middle", "font-size": 22, fill: "var(--ink)" }, lit ? "💡" : "🌑");
      } else {
        for (const [by, on, lbl] of [
          [32, s1, "Top"],
          [88, s2, "Bottom"],
        ]) {
          const lit = bat && on;
          shape(g, "line", { x1: 106, y1: 60, x2: 240, y2: by, stroke: bat ? "#eab308" : "#94a3b8", "stroke-width": 4 });
          shape(g, "line", { x1: 240, y1: by, x2: 490, y2: by, stroke: lit ? "#eab308" : "#94a3b8", "stroke-width": 4 });
          shape(g, "rect", { x: 240, y: by - 14, width: 70, height: 28, rx: 8, fill: on ? "#FDE9C6" : "#e2e8f0", stroke: "#475569" });
          shape(g, "text", { x: 275, y: by + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, lbl);
          shape(g, "text", { x: 516, y: by + 8, "text-anchor": "middle", "font-size": 22, fill: "var(--ink)" }, lit ? "💡" : "🌑");
        }
      }
    } else {
      // Parity / Full adder / Horn rule
      vals.forEach((v, i) => {
        const x = 90 + i * 160;
        shape(g, "rect", { x, y: 24, width: 120, height: 70, rx: 14, fill: v ? "#E4E4FD" : "var(--surface-low)", stroke: v ? "#4f46e5" : "var(--line)", "stroke-width": 2.5 });
        shape(g, "text", { x: x + 60, y: 66, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--ink)" }, v ? "● 1" : "○ 0");
      });
    }
  };

  const vizPipes = (mode) => (g, vals) => {
    if (mode === "workingSet") {
      const [toys, shelves] = vals;
      for (let i = 0; i < Math.max(toys, shelves, 1); i++) {
        const x = 80 + i * 110;
        const hasShelf = i < shelves;
        const hasToy = i < toys;
        shape(g, "rect", { x, y: 24, width: 92, height: 76, rx: 12, fill: hasShelf ? "#D4F3E0" : "#fee2e2", stroke: hasShelf ? "#15803d" : "#dc2626", "stroke-width": 2, "stroke-dasharray": hasShelf ? "none" : "5 4" });
        shape(g, "text", { x: x + 46, y: 68, "text-anchor": "middle", "font-size": 26, fill: "var(--ink)" }, hasToy ? "🧸" : "·");
        shape(g, "text", { x: x + 46, y: 92, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)" }, hasShelf ? "Shelf" : "No shelf!");
      }
    } else if (mode === "tank") {
      const [rain, drain] = vals;
      const left = Math.max(rain - drain, 0);
      shape(g, "rect", { x: 180, y: 18, width: 240, height: 84, rx: 14, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      if (left > 0) {
        const h = (left / 4) * 76;
        shape(g, "rect", { x: 184, y: 98 - h, width: 232, height: h, rx: 10, fill: "#38bdf8", "fill-opacity": 0.7 });
      }
      shape(g, "text", { x: 300, y: 64, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Rain ${rain} − Drain ${drain} = ${left} drops`);
    } else if (mode === "atomic") {
      const [start, send] = vals;
      const fail = send > start;
      shape(g, "rect", { x: 70, y: 20, width: 180, height: 80, rx: 14, fill: "#FDE9C6", stroke: "#b45309", "stroke-width": 2 });
      shape(g, "text", { x: 160, y: 56, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#662D04" }, `Jar 1: ${fail ? start : start - send} 🟡`);
      shape(g, "text", { x: 160, y: 80, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#92400e" }, `Had ${start} · Try send ${send}`);
      shape(g, "text", { x: 300, y: 66, "text-anchor": "middle", "font-size": 24, fill: "var(--ink)" }, fail ? "⛔" : "➡️");
      shape(g, "rect", { x: 350, y: 20, width: 180, height: 80, rx: 14, fill: fail ? "#fee2e2" : "#D4F3E0", stroke: fail ? "#dc2626" : "#15803d", "stroke-width": 2 });
      shape(g, "text", { x: 440, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: fail ? "#991b1b" : "#0f4d27" }, fail ? "Rolled back! Not enough coins" : `Sent ${send} safely!`);
    } else if (mode === "grid") {
      const [tiles, colsIdx] = vals;
      const cols = colsIdx + 1;
      for (let i = 0; i < tiles; i++) {
        const r = Math.floor(i / cols),
          c = i % cols;
        shape(g, "rect", { x: 220 + c * 52, y: 14 + r * 18, width: 46, height: 15, rx: 4, fill: "#2563eb" });
      }
      shape(g, "text", { x: 110, y: 64, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `${tiles} tiles ÷ ${cols} cols`);
    } else {
      // Rich bar gauge with live result & target badge
      const colors = ["#0284c7", "#7c3aed", "#15803d"];
      const ox = vals.length === 2 ? 95 : 35;
      const step = vals.length === 2 ? 155 : 135;
      vals.forEach((v, i) => {
        const x = ox + i * step;
        shape(g, "rect", { x, y: 20, width: 120, height: 76, rx: 12, fill: "var(--surface-low)", stroke: "var(--line-strong)" });
        shape(g, "rect", { x: x + 12, y: 68, width: Math.min(96, Math.max(12, (v + 1) * 16)), height: 14, rx: 7, fill: colors[i % 3] });
        shape(g, "text", { x: x + 60, y: 48, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Step ${i + 1}: ${v}`);
      });
      shape(g, "rect", { x: 455, y: 20, width: 125, height: 76, rx: 12, fill: "#D4F3E0", stroke: "#15803d", "stroke-width": 2 });
      shape(g, "text", { x: 517, y: 48, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f4d27" }, "Model Output");
      shape(g, "text", { x: 517, y: 74, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#0f4d27" }, String(vals.reduce((a, b) => a + b, 0)));
    }
  };

  const vizPhysics3D = (mode) => (g, vals) => {
    if (mode === "beam") {
      const [L, R, armIdx] = vals;
      const dist = armIdx + 1;
      const net = L - R * dist;
      const tilt = Math.max(-14, Math.min(14, -net * 3));
      shape(g, "polygon", { points: "300,72 282,108 318,108", fill: "#64748b" });
      const b = shape(g, "g", { transform: `rotate(${tilt} 300 68)` });
      shape(b, "line", { x1: 120, y1: 68, x2: 480, y2: 68, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
      shape(b, "text", { x: 165, y: 54, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--ink)" }, `L=${L}`);
      shape(b, "text", { x: 300 + dist * 55, y: 54, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--ink)" }, `R=${R}×${dist}`);
    } else if (mode === "depth") {
      const [foxD, owlD] = vals;
      shape(g, "rect", { x: 60, y: 18, width: 480, height: 84, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
      const order = foxD <= owlD ? [[owlD, "🦉", 325], [foxD, "🦊", 285]] : [[foxD, "🦊", 285], [owlD, "🦉", 325]];
      order.forEach(([d, icon, x]) => {
        shape(g, "circle", { cx: x, cy: 60, r: 28, fill: icon === "🦊" ? "#FDE9C6" : "#EDE6FE", stroke: "var(--ink)", "stroke-width": 2 });
        shape(g, "text", { x, y: 69, "text-anchor": "middle", "font-size": 30, fill: "var(--ink)" }, icon);
        shape(g, "text", { x: icon === "🦊" ? 135 : 465, y: 65, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `${icon} d = ${d}`);
      });
    } else if (mode === "collision") {
      const [r, l] = vals;
      shape(g, "text", { x: 190, y: 68, "text-anchor": "end", "font-size": 22, fill: "var(--ink)" }, "➡️".repeat(r) || "·");
      shape(g, "text", { x: 300, y: 70, "text-anchor": "middle", "font-size": 30, fill: "var(--ink)" }, "🛒");
      shape(g, "text", { x: 410, y: 68, "font-size": 22, fill: "var(--ink)" }, "⬅️".repeat(l) || "·");
    } else {
      // 3D solid / Euler
      const [w, d, h] = [vals[0] || 1, vals[1] || 1, vals[2] || 1];
      shape(g, "rect", { x: 220, y: 20, width: 160, height: 80, rx: 14, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 2 });
      shape(g, "text", { x: 300, y: 66, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#0b4166" }, `${w} × ${d} × ${h} solid`);
    }
  };

  const vizPixels = (mode) => (g, vals) => {
    if (mode === "coverage") {
      const ox = 256,
        oy = 14,
        sz = 44;
      vals.forEach((on, i) => {
        const r = Math.floor(i / 2),
          c = i % 2;
        shape(g, "rect", { x: ox + c * sz, y: oy + r * sz, width: sz - 2, height: sz - 2, rx: 6, fill: on ? "#387d83" : "#f1f5f9", stroke: "var(--line-strong)", "stroke-width": 2 });
      });
    } else {
      const grays = ["#0f172a", "#475569", "#94a3b8", "#cbd5e1", "#f8fafc"];
      vals.forEach((v, i) => {
        const x = 180 + i * 90;
        shape(g, "rect", { x, y: 18, width: 76, height: 76, rx: 12, fill: grays[v % 5], stroke: "var(--accent)", "stroke-width": 2.5 });
        shape(g, "text", { x: x + 38, y: 112, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Bri ${v}`);
      });
    }
  };

  const vizGraphML = (mode) => (g, vals) => {
    if (mode === "route") {
      const [f, r, d] = vals;
      shape(g, "line", { x1: 120, y1: 86, x2: 300, y2: 26, stroke: "#15803d", "stroke-width": 4 });
      shape(g, "line", { x1: 300, y1: 26, x2: 480, y2: 86, stroke: "#0284c7", "stroke-width": 4 });
      shape(g, "line", { x1: 120, y1: 86, x2: 480, y2: 86, stroke: "#b45309", "stroke-width": 4 });
      shape(g, "text", { x: 190, y: 46, "font-size": 14, "font-weight": 800, fill: "#15803d" }, `🌲 ${f}`);
      shape(g, "text", { x: 410, y: 46, "font-size": 14, "font-weight": 800, fill: "#0369a1" }, `💧 ${r}`);
      shape(g, "text", { x: 300, y: 106, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#b45309" }, `⛰️ Direct ${d} vs 2-hop ${f + r}`);
    } else if (mode === "sqerr") {
      const [pred, obs] = vals;
      const err = Math.abs(pred - obs);
      const sz = Math.max(12, err * 20);
      shape(g, "rect", { x: 260, y: 60 - sz / 2, width: sz, height: sz, rx: 4, fill: "#fecaca", stroke: "#dc2626", "stroke-width": 2.5 });
      shape(g, "text", { x: 140, y: 65, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Gap = |${pred} − ${obs}| = ${err}`);
      shape(g, "text", { x: 455, y: 65, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#dc2626" }, `Area = ${err}² = ${err * err}`);
    } else {
      vals.forEach((v, i) => {
        const x = 90 + i * 165;
        shape(g, "rect", { x, y: 24, width: 120, height: 70, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(g, "text", { x: x + 60, y: 65, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--accent)" }, String(v));
      });
    }
  };

  const vizAudioBioLogic = (mode) => (g, vals) => {
    if (mode === "stack") {
      const [opens, closes, orderFirst] = vals;
      const seq = orderFirst === 1 ? ")".repeat(closes) + "(".repeat(opens) : "(".repeat(opens) + ")".repeat(closes);
      shape(g, "rect", { x: 110, y: 20, width: 380, height: 78, rx: 14, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      shape(g, "text", { x: 300, y: 66, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ink)" }, seq || "(empty word)");
    } else if (mode === "interval") {
      const semi = vals[0] + 1;
      for (let k = 0; k < 12; k++) {
        const lit = k === 0 || k === semi;
        shape(g, "rect", { x: 60 + k * 40, y: 20, width: 36, height: 78, rx: 6, fill: lit ? "#FDE9C6" : "#fff", stroke: lit ? "#d97706" : "#94a3b8", "stroke-width": 2 });
        shape(g, "text", { x: 78 + k * 40, y: 84, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--ink)" }, k === 0 ? "C" : `+${k}`);
      }
    } else {
      const [a, b, c = 0] = vals;
      const icons = mode === "swans" ? ["🦢".repeat(a), b ? "🦢‍⬛" : "—"] : [String(a), String(b), String(c)];
      icons.forEach((txt, i) => {
        const x = 110 + i * 150;
        shape(g, "rect", { x, y: 24, width: 120, height: 70, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(g, "text", { x: x + 60, y: 66, "text-anchor": "middle", "font-size": 20, fill: "var(--ink)" }, txt || "○");
      });
    }
  };

  // ── Board Builder ─────────────────────────────────────────────────────────
  const board = (id, name, objects, observe, unit, idea, ruleText, vizFn, onTapExtraOrTier, maybeTier) => {
    const tier = typeof onTapExtraOrTier === "string" ? onTapExtraOrTier : maybeTier || "7-12";
    const onTapExtra = typeof onTapExtraOrTier === "function" ? onTapExtraOrTier : null;
    const chapter = {
      name,
      tier,
      play: (api, round = 0) => {
        const { B, E, stage, solution, feedback, exercises, markSolved } = api;
        const possible = [];
        function enumerate(i, state) {
          if (i === objects.length) {
            possible.push({ state, result: observe(...state) });
            return;
          }
          objects[i][1].forEach((_, v) => enumerate(i + 1, [...state, v]));
        }
        enumerate(0, []);
        const pairs = [];
        for (const sEntry of possible) {
          for (const gEntry of possible) {
            if (gEntry.result !== sEntry.result) {
              pairs.push({ startState: sEntry.state, goal: gEntry });
            }
          }
        }
        const ex = exercises
          ? exercises({
              seed: `lab_${id}_${name}`,
              count: 50,
              makeExercise: (i, rng) => {
                if (i === 0) {
                  const s0 = objects.map(() => 0);
                  const startVal = observe(...s0);
                  const cands = possible.filter((p) => p.result !== startVal);
                  const g0 = cands[0] || possible[0];
                  return { startState: s0, goal: g0, variant: 0, key: `0:${g0.result}` };
                }
                const pair = pairs[(i * 7 + rng.int(0, Math.max(0, pairs.length - 1))) % pairs.length] || {
                  startState: objects.map(() => 0),
                  goal: possible[0],
                };
                return {
                  startState: pair.startState.slice(),
                  goal: pair.goal,
                  variant: i,
                  key: `${i}:${pair.startState.join(",")}:${pair.goal.result}`,
                };
              },
            })
          : null;

        const values = (ex && Array.isArray(ex.startState) ? ex.startState : objects.map(() => 0)).slice();
        const goal = ex?.goal || possible.find((p) => p.result !== observe(...values)) || possible[0];
        const target = E("h2", { text: "Can you make " + goal.result + " " + unit + "?" });
        const ruleStrip = E("p", {
          text: ruleText,
          style:
            "margin:0;padding:4px 10px;border-radius:10px;background:var(--surface-low);border:1px solid var(--line);font-size:13px;font-weight:700;color:var(--muted)",
        });
        const svgViz = makeLabSvg(name + " live diagram");
        const tray = E("div", { class: "lab-tray" });
        const output = E("output", { class: "lab-output", "aria-live": "polite" });
        let prevMatched = false;

        function update(silent = false) {
          const result = observe(...values);
          objects.forEach(([label, settings], i) => {
            const button = tray.children[i];
            button.replaceChildren(
              E("strong", { text: settings[values[i]] }),
              E("small", { text: label }),
            );
          });
          svgViz.replaceChildren();
          vizFn(svgViz, values, result, goal.result);
          output.textContent = result + " " + unit;
          const matched = result === goal.result;
          if (!silent && matched && !prevMatched) {
            B.sfx?.win();
            markSolved?.(round);
          }
          prevMatched = matched;
          feedback.textContent = matched
            ? "★ " + idea
            : "Tap the dials below to adjust the model!";
          output.classList.toggle("matched", matched);
        }

        objects.forEach(([, settings], i) =>
          tray.append(
            E("button", {
              onclick: () => {
                values[i] = (values[i] + 1) % settings.length;
                B.sfx?.pop();
                if (onTapExtra) onTapExtra(values);
                update(false);
              },
            }),
          ),
        );
        stage.append(target, ruleStrip, svgViz, tray, output);
        solution(
          goal.state.map((v, i) => objects[i][0] + " · " + objects[i][1][v]).join("\n") +
            "\n" +
            idea,
        );
        update(true);
      },
    };
    (Experiments[id] ||= []).push(chapter);
  };

  const switcher = (name) => [name, ["○ Off", "● On"]],
    count = (label, icon, max = 4) => [
      label,
      Array.from({ length: max + 1 }, (_, i) => (i ? icon.repeat(i) : "○")),
    ];

  board("computers", "Build a binary register", [switcher("Fours"), switcher("Twos"), switcher("Ones")], (a, b, c) => 4 * a + 2 * b + c, "in memory", "Each lit bit adds its place value.", "Rule: 4×Fours + 2×Twos + 1×Ones", vizCircuit("bits"), "3-6");
  board("computers", "Cache working set", [count("Different toys", "🧸"), count("Shelf spaces", "🗃️")], (a, b) => Math.max(0, a - b), "toys without a shelf", "A working set fits only when there is space for every distinct item.", "Rule: max(0, Toys − Shelves)", vizPipes("workingSet"), "7-12");
  board("internet", "Packets on a link", [count("Pieces", "✉️"), ["Pieces per turn", ["1", "2", "3"]]], (a, b) => Math.ceil(a / (b + 1)), "delivery turns", "Each turn carries at most the link's capacity.", "Rule: ceil(Pieces ÷ Capacity per turn)", vizPipes("generic"), "3-6");
  board("internet", "Route cost", [count("Forest path", "🌲"), count("River path", "💧"), count("Direct path", "⛰️")], (a, b, c) => Math.min(a + b, c), "steps on the shortest route", "Compare the two-hop cost with the direct cost.", "Rule: min(Forest + River, Direct)", vizGraphML("route"), "7-12");
  board("distributed", "Vote together", [switcher("Fox votes yes"), switcher("Owl votes yes"), switcher("Bear votes yes")], (a, b, c) => (a + b + c >= 2 ? "a YES" : "a NO"), "majority", "Any two of three voters form a majority.", "Rule: At least 2 of 3 YES votes = Majority", vizAudioBioLogic("generic"), "3-6");
  board("distributed", "Vector clocks", [count("Fox events", "🦊"), count("Fox events known to owl", "🦉")], (a, b) => Math.max(a, b), "fox events after merging", "Merge a vector clock by taking the maximum in each coordinate.", "Rule: Merge takes max(Fox, Owl-known)", vizGraphML("generic"), "ug");
  board("algorithms", "Merge two queues", [count("Red line", "🔴"), count("Blue line", "🔵")], (a, b) => (a && b ? a + b - 1 : 0), "comparisons in the worst case", "When both nonempty sorted lists interleave, one pick can be needed for every element except the last.", "Rule: Red + Blue − 1 when both nonempty", vizPipes("generic"), "7-12");
  board("algorithms", "Memoized paths", [count("Paths from left", "➡️"), count("Paths from above", "⬇️")], (a, b) => a + b, "ways to the tile", "Each path enters through exactly one of the two neighbors.", "Rule: Ways = Left + Above", vizGraphML("generic"), "hs");
  board("learning", "Train a tiny classifier", [count("Red neighbors", "🔴"), count("Blue neighbors", "🔵")], (a, b) => (a === b ? "a tie" : a > b ? "a red" : "a blue"), "prediction", "Nearby labeled examples vote for the class of the new point.", "Rule: Majority vote among nearby neighbors", vizGraphML("generic"), "7-12");
  board("learning", "Fit a line", [count("Input", "🟡"), count("Weight", "🟣"), count("Bias", "🔵")], (a, b, c) => a * b + c, "predicted dots", "A linear unit multiplies input by weight, then adds bias.", "Rule: Output = Input × Weight + Bias", vizGraphML("generic"), "hs");
  board("learning", "Squared error", [count("Prediction", "🟡"), count("Observed dots", "🔵")], (a, b) => (a - b) ** 2, "loss points", "Squaring the gap penalizes larger mistakes more strongly.", "Rule: Loss = (Prediction − Observed)²", vizGraphML("sqerr"), "hs");
  board("computation", "Parity machine", [switcher("First mark"), switcher("Second mark"), switcher("Third mark")], (a, b, c) => ((a + b + c) % 2 ? "an odd" : "an even"), "final state", "A lit mark flips the state. An unlit mark leaves it alone.", "Rule: Odd number of lit marks → odd state", vizCircuit("parity"), "7-12");
  board("computation", "Stack matching", [count("Opening brackets", "("), count("Closing brackets", ")"), ["Starts with", ["( open", ") close"]]], (a, b, ord) => (ord === 1 && b > 0 ? "a rejected" : a === b ? "a balanced" : a > b ? "an unfinished" : "a rejected"), "word", "Every closing ) must pop an earlier opening (. Starting with ) rejects immediately.", "Rule: Never close before opening, end at 0", vizAudioBioLogic("stack"), "7-12");
  board("vision", "Find an edge", [count("Left pixel", "☀️"), count("Right pixel", "☀️")], (a, b) => Math.abs(a - b), "brightness difference", "An edge detector compares neighboring brightness values.", "Rule: Edge strength = |Left − Right|", vizPixels("edge"), "3-6");
  board("vision", "Median filter", [count("Left pixel", "🟨"), count("Middle pixel", "🟨"), count("Right pixel", "🟨")], (a, b, c) => [a, b, c].sort((x, y) => x - y)[1], "units of filtered light", "The middle brightness resists a single extreme speck.", "Rule: Sort the 3 pixels and keep the middle", vizPixels("median"), "7-12");
  board("graphics", "Depth test", [count("Fox distance", "🟠"), count("Owl distance", "🟣")], (a, b) => (a === b ? "equal" : a < b ? "fox in front" : "owl in front"), "by depth", "At a shared pixel, a nearer opaque surface hides the farther one.", "Rule: Smaller distance wins the pixel", vizPhysics3D("depth"), "3-6");
  board("graphics", "Pixel coverage", [switcher("Top left"), switcher("Top right"), switcher("Bottom left"), switcher("Bottom right")], (a, b, c, d) => 25 * (a + b + c + d), "% color coverage", "Four samples estimate how much of the pixel a shape covers.", "Rule: Each lit subpixel adds 25%", vizPixels("coverage"), "7-12");
  board("cad", "Extrude a solid", [count("Width", "🟦"), count("Depth", "🟪"), count("Pull up", "🟨")], (a, b, c) => a * b * c, "unit cubes", "Build a rectangular base and stack identical layers.", "Rule: Volume = Width × Depth × Height", vizPhysics3D("solid"), "3-6");
  board("cad", "Hollow shell", [["Outer side", ["3 cubes", "4 cubes", "5 cubes"]], switcher("Remove center")], (a, b) => (a + 3) ** 3 - (b ? (a + 1) ** 3 : 0), "cubes of material", "Remove the inner cube to leave a wall one cube thick.", "Rule: Outer³ − Inner³ when hollowed", vizPhysics3D("solid"), "7-12");
  board("systems", "Round-robin scheduler", [count("Fox work", "🦊"), count("Owl work", "🦉"), ["Time slice", ["1", "2", "3"]]], (a, b, c) => Math.ceil(a / (c + 1)) + Math.ceil(b / (c + 1)), "slices to finish", "Each task can use up to one time slice per turn.", "Rule: ceil(Fox ÷ slice) + ceil(Owl ÷ slice)", vizPipes("generic"), "7-12");
  board("systems", "Page allocation", [count("Requested bytes", "📄", 6), ["Page size", ["1 byte", "2 bytes", "4 bytes"]]], (a, b) => Math.ceil(a / 2 ** b), "allocated pages", "A partially used page still occupies a whole frame.", "Rule: ceil(Bytes ÷ Page size)", vizPipes("generic"), "hs");
  board("civil", "Balance a beam", [count("Left load", "🧱"), count("Right load", "🧱"), ["Right arm", ["1 step", "2 steps", "3 steps"]]], (a, b, c) => a - b * (c + 1), "units of left turning effect", "Multiply each load by its distance from the support. Opposite turns subtract.", "Rule: Left×1 − Right×arm", vizPhysics3D("beam"), "7-12");
  board("civil", "Rain tank", [count("Rain caught", "💧"), count("Drain capacity", "🕳️")], (a, b) => Math.max(a - b, 0), "drops left", "The drain removes at most its capacity and cannot remove more water than arrives.", "Rule: max(0, Rain − Drain)", vizPipes("tank"), "3-6");
  board("electricity", "Series switches", [switcher("Battery connected"), switcher("First switch"), switcher("Second switch")], (a, b, c) => (a && b && c ? "a lit" : "a dark"), "lamp", "All three links must close to complete this circuit.", "Rule: Battery AND S1 AND S2 must all be On", vizCircuit("series"), "3-6");
  board("electricity", "Parallel lamps", [switcher("Battery connected"), switcher("Upper branch"), switcher("Lower branch")], (a, b, c) => a * (b + c), "lit lamps", "Each closed branch has its own route to the source.", "Rule: Battery × (Upper + Lower)", vizCircuit("parallel"), "3-6");
  board("web", "Grid layout", [count("Tiles", "🟦", 6), ["Columns", ["1", "2", "3"]]], (a, b) => Math.ceil(a / (b + 1)), "rows on the page", "Fill a row, then wrap to a new one when it is full.", "Rule: ceil(Tiles ÷ Columns)", vizPipes("grid"), "3-6");
  board("backend", "Service queues", [count("Waiting requests", "✉️"), count("New requests", "📨"), count("Workers", "👩‍🍳")], (a, b, c) => Math.max(0, a + b - c), "requests still waiting", "Each worker finishes one request in this time step.", "Rule: max(0, Waiting + New − Workers)", vizPipes("generic"), "7-12");
  board("backend", "Atomic transfer", [count("Starting coins", "🟡"), count("Coins to send", "📨")], (a, b) => (b > a ? a : a - b), "coins left in the first jar", "A transfer with insufficient funds fails as a whole.", "Rule: If Send > Coins, transfer rolls back", vizPipes("atomic"), "hs");
  board("linux", "Permission bits", [switcher("Read · 4"), switcher("Write · 2"), switcher("Execute · 1")], (a, b, c) => 4 * a + 2 * b + c, "as the owner's mode digit", "Read, write and execute occupy separate bits in this octal digit.", "Rule: 4×Read + 2×Write + 1×Execute", vizCircuit("bits"), "7-12");
  board("terminals", "Punch a number", [switcher("Hole worth 8"), switcher("Hole worth 4"), switcher("Hole worth 2"), switcher("Hole worth 1")], (a, b, c, d) => 8 * a + 4 * b + 2 * c + d, "on this binary card", "This toy encoding sums the weights of holes detected by the reader.", "Rule: 8 + 4 + 2 + 1 hole weights", vizCircuit("punch"), "3-6");
  board("boolean", "Horn rule", [switcher("Has fur"), switcher("Purrs"), switcher("Already labeled cat")], (a, b, c) => ((a && b) || c ? "a derived" : "an unproved"), "cat label", "Our toy rule derives cat when both premises hold. A stored fact also suffices.", "Rule: (Fur AND Purrs) OR Already Cat", vizCircuit("horn"), "hs");
  board("boolean", "Full adder", [switcher("A"), switcher("B"), switcher("Carry in")], (a, b, c) => `${(a + b + c) % 2} sum and ${Math.floor((a + b + c) / 2)}`, "carry", "Two ones make one carry into the next binary column.", "Rule: Sum = (A+B+Cin) mod 2 · Carry = floor((A+B+Cin)/2)", vizCircuit("adder"), "hs");
  board("geometry_lab", "Euler characteristic", [["Corners", ["3", "4", "5", "6"]], ["Edges", ["3", "4", "5", "6"]], ["Faces", ["1", "2", "3", "4"]]], (a, b, c) => a + 3 - (b + 3) + c + 1, "for V − E + F", "Count vertices minus edges plus faces.", "Rule: V − E + F", vizPhysics3D("euler"), "hs");
  board(
    "music_theory",
    "Invert an interval",
    [["Semitones above C", ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"]]],
    (a) => 11 - a,
    "semitones left to the octave",
    "An interval and its octave complement add to twelve semitones.",
    "Rule: Interval + Inversion = 12 semitones",
    vizAudioBioLogic("interval"),
    (vals) => {
      const semi = vals[0] + 1;
      window.BabySynth?.playChord([261.63, 261.63 * 2 ** (semi / 12)], 0.45);
    },
    "7-12",
  );
  board("biology", "Meadow population", [count("Starting rabbits", "🐇"), count("Births", "🐰"), count("Departures", "🐾")], (a, b, c) => Math.max(0, a + b - c), "rabbits remaining", "Births add and departures remove members. Departures stop when the meadow is empty.", "Rule: max(0, Start + Births − Departures)", vizAudioBioLogic("generic"), "3-6");
  board("medicine", "Study counts", [count("Blue group successes", "🔵"), count("Gold group successes", "🟡")], (a, b) => 25 * (a - b), "percentage-point difference", "Each pretend group has four participants. Compare proportions with the same denominator.", "Rule: (Blue − Gold) × 25%", vizAudioBioLogic("generic"), "7-12");
  board("physical", "Collision carts", [count("Right momentum", "➡️"), count("Left momentum", "⬅️")], (a, b) => a - b, "net momentum to the right", "Momentum has direction. In an isolated collision its total stays constant.", "Rule: Net momentum = Right − Left", vizPhysics3D("collision"), "7-12");
  board("law", "Apply a written rule", [switcher("Library open"), switcher("Card shown"), switcher("Book available")], (a, b, c) => (a && b && c ? "an approved" : "a waiting"), "loan", "This fictional library rule requires all three facts. Test which fact changes the decision.", "Rule: Open AND Card AND Book → Approved", vizAudioBioLogic("generic"), "3-6");
  board("writing", "Test a claim", [count("Swans observed", "🦢"), switcher("One black swan")], (a, b) => (b ? "a refuted" : a ? "a supported" : "an untested"), "claim", "One black swan refutes the claim that every swan is white. White examples alone cannot prove it.", "Rule: One counterexample refutes 'every'", vizAudioBioLogic("swans"), "7-12");
})();
