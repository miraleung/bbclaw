/* Fractions · Pizza Picnic — 68 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const clamp = C.clamp;

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--ink)", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x);
      c.setAttribute("cy", y);
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x);
      t.setAttribute("y", Number(y) + 5);
    }
  }

  function addReadout(ctx, rows) {
    C.readout(ctx, rows);
  }

  function ctrlRow(ctx, nodes) {
    const row = ctx.E("div", { class: "fr-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function gcd(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y) [x, y] = [y, x % y];
    return x || 1;
  }

  function lcm(a, b) {
    const g = gcd(a, b);
    return g ? Math.abs(Math.trunc(a) * Math.trunc(b)) / g : 1;
  }

  function reduceFrac(p, q) {
    if (!Number.isFinite(p) || !Number.isFinite(q) || q === 0) return { p: 0, q: 1 };
    let num = Math.trunc(p);
    let den = Math.trunc(q);
    if (den < 0) {
      num = -num;
      den = -den;
    }
    if (num === 0) return { p: 0, q: 1 };
    const g = gcd(num, den);
    return { p: num / g, q: den / g };
  }

  function panel(ctx, parent, x = 28, y = 26, w = 584, h = 348, rx = 22) {
    return ctx.shape(parent, "rect", {
      x,
      y,
      width: w,
      height: h,
      rx,
      fill: "var(--fr-svg-panel)",
      stroke: "var(--line)",
      "stroke-width": 1.6,
    });
  }

  function makeClickable(node, fn, label = null) {
    if (!node) return node;
    node.classList.add("fr-clickable");
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    if (label) node.setAttribute("aria-label", label);
    node.onclick = fn;
    node.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fn(e);
      }
    };
    return node;
  }

  // 1. 3-6: Pizza Picnic Slicer (Ch.0 — preserved ID & behavior)
  function mountPizzaSlicer(ctx) {
    let den = 4;
    let selected = new Set([0]);
    let split = false;
    let halfMessage = "";

    const svg = ctx.svg("Pizza picnic slicer", "0 0 640 400");
    ctx.stage.append(svg);
    const pizzaLayer = ctx.shape(svg, "g", {});
    const infoLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 212;
    const cy = 200;
    const R = 136;

    const sweepHandle = ctx.handle(handleLayer, cx + R, cy, {
      color: "#c2410c",
      r: 14,
      hitR: 24,
      label: "🍕",
      pulse: true,
      attrs: { "aria-label": "Drag around pizza rim to pick slices" },
      onDrag: {
        onMove: (px, py) => {
          let ang = Math.atan2(py - cy, px - cx) + Math.PI / 2;
          if (ang < 0) ang += 2 * Math.PI;
          const count = clamp(Math.round((ang / (2 * Math.PI)) * den), 0, den);
          const next = new Set(Array.from({ length: count }, (_, i) => i));
          if (next.size !== selected.size) {
            selected = next;
            halfMessage = "";
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      pizzaLayer.replaceChildren();
      infoLayer.replaceChildren();

      ctx.shape(pizzaLayer, "circle", {
        cx,
        cy,
        r: R + 12,
        fill: "#d97706",
        stroke: "#92400e",
        "stroke-width": 2.4,
      });

      for (let i = 0; i < den; i++) {
        const a = (i * 2 * Math.PI) / den - Math.PI / 2;
        const b = ((i + 1) * 2 * Math.PI) / den - Math.PI / 2;
        const active = selected.has(i);
        const path = ctx.shape(pizzaLayer, "path", {
          d: `M${cx} ${cy} L${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)} A${R} ${R} 0 ${b - a > Math.PI ? 1 : 0} 1 ${cx + R * Math.cos(b)} ${cy + R * Math.sin(b)} Z`,
          fill: active ? "#fbbf24" : "#fef3c7",
          stroke: "#b45309",
          "stroke-width": 2.5,
          class: "fr-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": `Slice ${i + 1}`,
          "aria-pressed": String(active),
        });

        if (active) {
          const mid = (a + b) / 2;
          ctx.shape(pizzaLayer, "circle", {
            cx: cx + R * 0.58 * Math.cos(mid),
            cy: cy + R * 0.58 * Math.sin(mid),
            r: Math.max(6, 13 - den * 0.5),
            fill: "#dc2626",
            opacity: 0.85,
            "pointer-events": "none",
          });
        }

        if (split) {
          const mid = (a + b) / 2;
          ctx.shape(pizzaLayer, "line", {
            x1: cx,
            y1: cy,
            x2: cx + R * Math.cos(mid),
            y2: cy + R * Math.sin(mid),
            stroke: "#ffffff",
            "stroke-width": 3,
            "stroke-dasharray": "5 3",
            "pointer-events": "none",
          });
        }

        const toggle = () => {
          if (selected.has(i)) selected.delete(i);
          else selected.add(i);
          halfMessage = "";
          ctx.sfx.pop();
          render();
        };
        path.onclick = toggle;
        path.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        };
      }

      const num = selected.size;
      const hang = (num / den) * 2 * Math.PI - Math.PI / 2;
      moveHandle(sweepHandle, cx + (R + 12) * Math.cos(hang), cy + (R + 12) * Math.sin(hang));

      ctx.shape(infoLayer, "rect", {
        x: 390,
        y: 44,
        width: 214,
        height: 312,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        infoLayer,
        "text",
        { x: 497, y: 78, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        "Your Picnic Plate",
      );
      ctx.shape(
        infoLayer,
        "text",
        { x: 497, y: 142, "text-anchor": "middle", "font-size": 40, "font-weight": 800, fill: "var(--warn-ink)" },
        `${num}`,
      );
      ctx.shape(infoLayer, "line", { x1: 454, y1: 158, x2: 540, y2: 158, stroke: "var(--ink)", "stroke-width": 3.5 });
      ctx.shape(
        infoLayer,
        "text",
        { x: 497, y: 202, "text-anchor": "middle", "font-size": 40, "font-weight": 800, fill: "var(--accent)" },
        `${den}`,
      );
      if (split) {
        ctx.shape(
          infoLayer,
          "text",
          { x: 497, y: 248, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "var(--violet)" },
          `= ${num * 2}/${den * 2}`,
        );
      }
      ctx.shape(
        infoLayer,
        "text",
        { x: 497, y: 292, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" },
        `${((100 * num) / den).toFixed(0)}% of a whole pizza`,
      );
      if (halfMessage) {
        ctx.shape(
          infoLayer,
          "text",
          {
            x: 497,
            y: 330,
            "text-anchor": "middle",
            "font-size": 13.5,
            "font-weight": 800,
            fill: num * 2 === den ? "#0f6e56" : "#d97706",
          },
          halfMessage,
        );
      }

      const eqStr = split ? `${num}/${den} = ${num * 2}/${den * 2}` : `${num}/${den}`;
      ctx.status(
        halfMessage || `${num} of ${den} equal slices on your plate (${eqStr}). Tap slices or drag 🍕!`,
        num * 2 === den ? "good" : "",
      );
      addReadout(ctx, [
        ["Fraction", eqStr, "var(--fr-c-amber)"],
        ["Parts (Num / Den)", `${num} / ${den}`],
        ["Whole %", `${((100 * num) / den).toFixed(1)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Slice", () => {
        den = clamp(den - 1, 2, 12);
        selected = new Set([...selected].filter((i) => i < den));
        halfMessage = "";
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+ Slice", () => {
        den = clamp(den + 1, 2, 12);
        halfMessage = "";
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("✂️ Split ×2", () => {
        split = !split;
        ctx.sfx.chime();
        render();
      }, { className: "fr-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("½ Check Half", () => {
        if (selected.size * 2 === den) {
          halfMessage = "🌟 Exactly half!";
          ctx.sfx.win();
        } else if (den % 2 === 1) {
          halfMessage = `Odd slices (${den})! Try even.`;
          ctx.sfx.boing();
        } else {
          halfMessage = `Pick ${den / 2} slices for ½!`;
          ctx.sfx.boing();
        }
        render();
      }, { primary: true }),
      ctx.btn("↺ Clear", () => {
        selected.clear();
        halfMessage = "";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2. 3-6: Fair Bar Splitter (Ch.1 — preserved)
  function mountFairBarSplitter(ctx) {
    let num = 1;
    let den = 3;
    let mult = 2;

    const svg = ctx.svg("Equivalent fraction bar splitter", "0 0 640 400");
    ctx.stage.append(svg);
    const barLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 64, bw = 512;
    const widthHandle = ctx.handle(handleLayer, bx0 + (num / den) * bw, 134, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag bar shaded width" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - bx0) / bw, 0, 1);
          const next = clamp(Math.round(frac * den), 0, den);
          if (next !== num) {
            num = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawBar(y, parts, shaded, color, label) {
      const h = 68;
      const cellW = bw / parts;
      for (let i = 0; i < parts; i++) {
        const isShaded = i < shaded;
        const r = ctx.shape(barLayer, "rect", {
          x: bx0 + i * cellW,
          y,
          width: cellW,
          height: h,
          fill: isShaded ? color : "var(--surface)",
          stroke: "var(--ink)",
          "stroke-width": 2,
        });
        makeClickable(r, () => {
          if (parts === den) {
            num = i + 1;
          } else {
            num = Math.ceil((i + 1) / mult);
          }
          ctx.sfx.pop();
          render();
        }, `Select ${i + 1} of ${parts}`);
      }
      ctx.shape(
        barLayer,
        "text",
        { x: bx0, y: y - 10, "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        label,
      );
    }

    function render() {
      barLayer.replaceChildren();
      const eqNum = num * mult;
      const eqDen = den * mult;

      ctx.shape(barLayer, "rect", {
        x: 38,
        y: 34,
        width: 564,
        height: 328,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      drawBar(88, den, num, "#f59e0b", `Original Bar: ${num}/${den}`);
      drawBar(228, eqDen, eqNum, "#38bdf8", `Split ×${mult} Bar: ${eqNum}/${eqDen}`);

      const edgeX = bx0 + (num / den) * bw;
      ctx.shape(barLayer, "line", {
        x1: edgeX,
        y1: 80,
        x2: edgeX,
        y2: 306,
        stroke: "#0f6e56",
        "stroke-width": 3,
        "stroke-dasharray": "6 4",
      });
      moveHandle(widthHandle, edgeX, 192);

      ctx.shape(
        barLayer,
        "text",
        { x: 320, y: 340, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--accent)" },
        `${num}/${den}  =  ${eqNum}/${eqDen}  (same chocolate, ${mult}× more pieces!)`,
      );

      ctx.status(`Same shaded length! ${num}/${den} = ${eqNum}/${eqDen}. Drag ↔ or tap Split!`, "good");
      addReadout(ctx, [
        ["Original", `${num} / ${den}`, "var(--fr-c-amber)"],
        ["Split ×" + mult, `${eqNum} / ${eqDen}`, "var(--fr-c-blue)"],
        ["Decimal", (num / den).toFixed(3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Reset ×1", () => { mult = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("✂️ Split ×2", () => { mult = 2; ctx.sfx.chime(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("✂️ Split ×3", () => { mult = 3; ctx.sfx.chime(); render(); }, { className: "fr-btn-violet" }),
      ctx.btn("✂️ Split ×4", () => { mult = 4; ctx.sfx.chime(); render(); }, { className: "fr-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Parts", () => { den = clamp(den - 1, 2, 6); num = Math.min(num, den); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Parts", () => { den = clamp(den + 1, 2, 6); ctx.sfx.pop(); render(); }),
      ctx.btn("− Shaded", () => { num = clamp(num - 1, 0, den); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Shaded", () => { num = clamp(num + 1, 0, den); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3. 3-6: Ribbon Folding Lab (Halves, Quarters, Eighths, Thirds)
  function mountRibbonFoldLab(ctx) {
    let folds = 1; // 1 -> 2 parts, 2 -> 4 parts, 3 -> 8 parts
    let baseMode = "two"; // "two" (2^k) | "three" (3*k)
    let picked = 1;

    const svg = ctx.svg("Ribbon folding lab", "0 0 640 400");
    ctx.stage.append(svg);
    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const rx0 = 60, rw = 520;
    const hSelect = ctx.handle(handleLayer, rx0 + 260, 232, {
      color: "#c2410c",
      r: 13,
      hitR: 24,
      label: "🎀",
      pulse: true,
      attrs: { "aria-label": "Drag ribbon marker" },
      onDrag: {
        onMove: (px) => {
          const parts = baseMode === "two" ? Math.pow(2, folds) : 3 * folds;
          const next = clamp(Math.round(((px - rx0) / rw) * parts), 1, parts);
          if (next !== picked) {
            picked = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      panel(ctx, drawLayer);

      const parts = baseMode === "two" ? Math.pow(2, folds) : 3 * folds;
      picked = clamp(picked, 1, parts);
      const cellW = rw / parts;

      ctx.shape(
        drawLayer,
        "text",
        { x: 320, y: 66, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
        baseMode === "two"
          ? `Folded ${folds}× in half → ${parts} equal ribbon pieces (1/${parts} each)`
          : `Thirds fold ×${folds} → ${parts} equal pieces (1/${parts} each)`,
      );

      // Unfolded ghost ribbon on top
      ctx.shape(drawLayer, "rect", {
        x: rx0,
        y: 94,
        width: rw,
        height: 44,
        rx: 12,
        fill: "var(--fr-svg-whole)",
        stroke: "var(--fr-svg-whole-stroke)",
        "stroke-width": 2,
      });
      ctx.shape(
        drawLayer,
        "text",
        { x: 320, y: 121, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--fr-svg-whole-ink)" },
        "1 Whole Silk Ribbon",
      );

      // Folded segments
      for (let i = 0; i < parts; i++) {
        const active = i < picked;
        const r = ctx.shape(drawLayer, "rect", {
          x: rx0 + i * cellW,
          y: 176,
          width: cellW,
          height: 68,
          fill: active ? "#be123c" : "var(--surface)",
          stroke: "var(--ink)",
          "stroke-width": 2,
        });
        if (parts <= 8 || i % 2 === 0) {
          ctx.shape(
            drawLayer,
            "text",
            {
              x: rx0 + (i + 0.5) * cellW,
              y: 216,
              "text-anchor": "middle",
              "font-size": parts >= 8 ? 11.5 : 14,
              "font-weight": 800,
              fill: active ? "#ffffff" : "var(--ink)",
              "pointer-events": "none",
            },
            `1/${parts}`,
          );
        }
        makeClickable(r, () => {
          picked = i + 1;
          ctx.sfx.pop();
          render();
        }, `Select ${i + 1} of ${parts}`);
      }

      // Crease arrows
      for (let i = 1; i < parts; i++) {
        const cx = rx0 + i * cellW;
        ctx.shape(drawLayer, "line", {
          x1: cx,
          y1: 158,
          x2: cx,
          y2: 264,
          stroke: "#be123c",
          "stroke-width": 1.6,
          "stroke-dasharray": "4 3",
        });
      }

      moveHandle(hSelect, rx0 + (picked / parts) * rw, 272);

      const simp = reduceFrac(picked, parts);
      ctx.shape(
        drawLayer,
        "text",
        { x: 320, y: 332, "text-anchor": "middle", "font-size": 19, "font-weight": 800, fill: "var(--accent)" },
        `${picked} pieces × (1/${parts}) = ${picked}/${parts}${simp.q !== parts ? ` (= ${simp.p}/${simp.q})` : ""}`,
      );

      ctx.status(`Tap any ribbon piece or drag 🎀! ${picked} of ${parts} equal pieces.`, picked * 2 === parts ? "good" : "");
      addReadout(ctx, [
        ["Fold Pieces", `${parts} equal`],
        ["Ribbon Used", `${picked}/${parts}`, "var(--fr-c-rose)"],
        ["Simplified", `${simp.p}/${simp.q}`, "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Fold in ½", () => {
        baseMode = "two";
        folds = clamp(folds + 1, 1, 3);
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Unfold", () => {
        folds = clamp(folds - 1, 1, 3);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn(baseMode === "two" ? "Try Thirds" : "Try Halves", () => {
        baseMode = baseMode === "two" ? "three" : "two";
        folds = 1;
        picked = 1;
        ctx.sfx.pop();
        render();
      }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 4. 3-6: Fair vs Unfair Cake Cuts
  function mountCakeEqualParts(ctx) {
    let slices = 3; // 3 or 4 cuts along a bar cake
    let cuts = [0.18, 0.55]; // normalized [0,1] cut positions

    const svg = ctx.svg("Fair cake equal cuts", "0 0 640 400");
    ctx.stage.append(svg);
    const cakeLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx0 = 70, cw = 500, cy = 152, ch = 104;
    const handles = [];

    function syncHandles() {
      handleLayer.replaceChildren();
      handles.length = 0;
      cuts.forEach((t, idx) => {
        const h = ctx.handle(handleLayer, cx0 + t * cw, cy + ch + 14, {
          color: "#0284c7",
          r: 13,
          hitR: 24,
          label: "🔪",
          pulse: idx === 0,
          attrs: { "aria-label": `Drag cake knife ${idx + 1}` },
          onDrag: {
            onMove: (px) => {
              const lo = idx === 0 ? 0.08 : cuts[idx - 1] + 0.08;
              const hi = idx === cuts.length - 1 ? 0.92 : cuts[idx + 1] - 0.08;
              const val = clamp((px - cx0) / cw, lo, hi);
              const target = (idx + 1) / slices;
              cuts[idx] = Math.abs(val - target) < 0.03 ? target : val;
              render();
            },
          },
        });
        handles.push(h);
      });
    }

    function render() {
      cakeLayer.replaceChildren();
      panel(ctx, cakeLayer);

      const bounds = [0, ...cuts, 1];
      const sizes = [];
      for (let i = 0; i < bounds.length - 1; i++) sizes.push(bounds[i + 1] - bounds[i]);
      const target = 1 / slices;
      const maxErr = Math.max(...sizes.map((s) => Math.abs(s - target)));
      const fair = maxErr < 0.025;

      ctx.shape(
        cakeLayer,
        "text",
        { x: 320, y: 68, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
        fair
          ? `Fair Cake! Every friend gets 1/${slices} (${Math.round(target * 100)}%)!`
          : `Uh-oh — uneven cake! Slide 🔪 knives until all ${slices} slices match!`,
      );

      // Cake frosting shadow + slices
      const palette = ["#fde68a", "#bae6fd", "#fbcfe8", "#bbf7d0"];
      for (let i = 0; i < sizes.length; i++) {
        const sx = cx0 + bounds[i] * cw;
        const sw = sizes[i] * cw;
        ctx.shape(cakeLayer, "rect", {
          x: sx,
          y: cy,
          width: sw,
          height: ch,
          fill: palette[i % palette.length],
          stroke: fair ? "#0f6e56" : "#92400e",
          "stroke-width": 2.4,
        });
        // Frosting top strip
        ctx.shape(cakeLayer, "rect", {
          x: sx + 2,
          y: cy + 2,
          width: Math.max(0, sw - 4),
          height: 18,
          fill: "#fb7185",
          opacity: 0.75,
        });
        // Size label
        const pct = Math.round(sizes[i] * 100);
        if (sw >= 36) {
          ctx.shape(
            cakeLayer,
            "text",
            { x: sx + sw / 2, y: cy + 64, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#0f172a" },
            fair ? `1/${slices}` : `${pct}%`,
          );
        }
      }

      // Faint equal target tick marks above cake
      for (let k = 1; k < slices; k++) {
        const tx = cx0 + (k / slices) * cw;
        ctx.shape(cakeLayer, "line", {
          x1: tx,
          y1: cy - 16,
          x2: tx,
          y2: cy - 4,
          stroke: "#0f6e56",
          "stroke-width": 2.5,
        });
      }

      cuts.forEach((t, idx) => {
        const kx = cx0 + t * cw;
        ctx.shape(cakeLayer, "line", {
          x1: kx,
          y1: cy - 4,
          x2: kx,
          y2: cy + ch + 8,
          stroke: "#0284c7",
          "stroke-width": 2.5,
          "stroke-dasharray": "5 3",
        });
        moveHandle(handles[idx], kx, cy + ch + 14);
      });

      ctx.shape(
        cakeLayer,
        "text",
        { x: 320, y: 334, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: fair ? "var(--accent)" : "var(--warn-ink)" },
        fair
          ? `🌟 Equal parts make real fractions! Each slice = 1/${slices}.`
          : `Unequal pieces cannot be called 1/${slices} — align knives with the green ticks!`,
      );

      ctx.status(fair ? `🌟 Fair ${slices}-way split! Each slice is 1/${slices}.` : "Drag the 🔪 knife handles to make every slice equal!", fair ? "good" : "");
      addReadout(ctx, [
        ["Slices", `${slices} pieces`],
        ["Status", fair ? `Fair (1/${slices} each)` : "Unequal cuts", fair ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
        ["Slice %", sizes.map((s) => `${Math.round(s * 100)}%`).join(" · ")],
      ]);
    }

    function setSlices(n) {
      slices = n;
      cuts = Array.from({ length: n - 1 }, (_, i) => clamp((i + 1) / n + (i % 2 === 0 ? -0.09 : 0.08), 0.1, 0.9));
      syncHandles();
      ctx.sfx.pop();
      render();
    }

    ctrlRow(ctx, [
      ctx.btn("2 Friends", () => setSlices(2), { className: "fr-btn-sky" }),
      ctx.btn("3 Friends", () => setSlices(3), { className: "fr-btn-amber" }),
      ctx.btn("4 Friends", () => setSlices(4), { className: "fr-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Snap Fair Cuts", () => {
        cuts = Array.from({ length: slices - 1 }, (_, i) => (i + 1) / slices);
        syncHandles();
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    syncHandles();
    render();
  }

  // 5. 3-6: Cupcake Sharing Party (N cupcakes for M bears)
  function mountCupcakeSharing(ctx) {
    let cupcakes = 3;
    let bears = 2;
    let sliced = false;

    const svg = ctx.svg("Cupcake sharing party", "0 0 640 400");
    ctx.stage.append(svg);
    const partyLayer = ctx.shape(svg, "g", {});

    function render() {
      partyLayer.replaceChildren();
      panel(ctx, partyLayer);

      const wholeEach = Math.floor(cupcakes / bears);
      const rem = cupcakes % bears;
      const simp = reduceFrac(cupcakes, bears);

      ctx.shape(
        partyLayer,
        "text",
        { x: 320, y: 62, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
        `Share ${cupcakes} cupcake${cupcakes > 1 ? "s" : ""} fairly among ${bears} bear friends!`,
      );

      // Top tray: Cupcakes
      const cupW = 54;
      const gap = 18;
      const totalW = cupcakes * cupW + (cupcakes - 1) * gap;
      const sx0 = 320 - totalW / 2;
      for (let i = 0; i < cupcakes; i++) {
        const cx = sx0 + i * (cupW + gap) + cupW / 2;
        const cy = 126;
        const isRem = i >= wholeEach * bears;
        ctx.shape(partyLayer, "path", {
          d: `M${cx - 20} ${cy + 6} L${cx + 20} ${cy + 6} L${cx + 15} ${cy + 30} L${cx - 15} ${cy + 30} Z`,
          fill: "#d97706",
          stroke: "#78350f",
          "stroke-width": 1.8,
        });
        ctx.shape(partyLayer, "circle", {
          cx,
          cy: cy - 2,
          r: 20,
          fill: isRem && sliced ? "#a7f3d0" : "#fbcfe8",
          stroke: "#be185d",
          "stroke-width": 1.8,
        });
        if (isRem && sliced && bears > 1) {
          for (let b = 0; b < bears; b++) {
            const ang = (b * 2 * Math.PI) / bears - Math.PI / 2;
            ctx.shape(partyLayer, "line", {
              x1: cx,
              y1: cy - 2,
              x2: cx + 20 * Math.cos(ang),
              y2: cy - 2 + 20 * Math.sin(ang),
              stroke: "#0f6e56",
              "stroke-width": 2,
            });
          }
        }
      }

      // Bottom row: Bear plates
      const plateW = Math.min(130, 500 / bears - 12);
      const pGap = 14;
      const pTotal = bears * plateW + (bears - 1) * pGap;
      const px0 = 320 - pTotal / 2;
      for (let b = 0; b < bears; b++) {
        const px = px0 + b * (plateW + pGap);
        const card = ctx.shape(partyLayer, "g", {});
        ctx.shape(card, "rect", {
          x: px,
          y: 206,
          width: plateW,
          height: 112,
          rx: 18,
          fill: "var(--fr-svg-card)",
          stroke: sliced || rem === 0 ? "var(--fr-c-green)" : "var(--line)",
          "stroke-width": 2,
        });
        ctx.shape(card, "text", { x: px + plateW / 2, y: 236, "text-anchor": "middle", "font-size": 24 }, "🐻");
        const shareStr =
          rem === 0
            ? `${wholeEach} whole`
            : sliced
              ? wholeEach > 0
                ? `${wholeEach} + ${rem}/${bears}`
                : `${rem}/${bears}`
              : `${wholeEach} + ?`;
        ctx.shape(
          card,
          "text",
          { x: px + plateW / 2, y: 294, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--accent)" },
          shareStr,
        );
        makeClickable(card, () => {
          sliced = true;
          ctx.sfx.win();
          render();
        }, `Bear ${b + 1} plate: cut leftovers`);
      }

      ctx.shape(
        partyLayer,
        "text",
        { x: 320, y: 350, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--warn-ink)" },
        sliced || rem === 0
          ? `Every bear gets ${cupcakes} ÷ ${bears} = ${cupcakes}/${bears}${simp.q !== bears ? ` (= ${simp.p}/${simp.q})` : ""}!`
          : `Tap Cut Leftovers or a bear plate to share the extra ${rem}!`,
      );

      ctx.status(
        sliced || rem === 0 ? `🌟 Fair feast! Each bear gets ${cupcakes}/${bears}.` : `${rem} leftover cupcake(s) left — tap Cut Leftovers!`,
        sliced || rem === 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Cupcakes ÷ Bears", `${cupcakes} ÷ ${bears}`],
        ["Each Bear Gets", `${cupcakes}/${bears}`, "var(--fr-c-green)"],
        ["Simplified", `${simp.p}/${simp.q}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Cupcake", () => { cupcakes = clamp(cupcakes - 1, 1, 6); sliced = false; ctx.sfx.pop(); render(); }),
      ctx.btn("+ Cupcake", () => { cupcakes = clamp(cupcakes + 1, 1, 6); sliced = false; ctx.sfx.pop(); render(); }),
      ctx.btn("− Bear", () => { bears = clamp(bears - 1, 2, 5); sliced = false; ctx.sfx.pop(); render(); }),
      ctx.btn("+ Bear", () => { bears = clamp(bears + 1, 2, 5); sliced = false; ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("✂️ Cut Leftovers", () => {
        sliced = true;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 6. 3-6: Fraction Memory Match (Drag Jar Water to Match Pie)
  function mountFractionMemoryMatch(ctx) {
    const targets = [
      { p: 1, q: 2 },
      { p: 2, q: 3 },
      { p: 3, q: 4 },
      { p: 2, q: 5 },
      { p: 5, q: 6 },
    ];
    let tIdx = 0;
    let jarDen = 4;
    let jarNum = 1;
    let won = false;

    const svg = ctx.svg("Match pie and juice jar fractions", "0 0 640 400");
    ctx.stage.append(svg);
    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const jx = 416, jy = 86, jw = 108, jh = 224;

    const levelHandle = ctx.handle(handleLayer, jx + jw + 20, jy + jh * 0.75, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag juice jar fill level" },
      onDrag: {
        onMove: (_, py) => {
          const frac = clamp((jy + jh - py) / jh, 0, 1);
          const next = clamp(Math.round(frac * jarDen), 0, jarDen);
          if (next !== jarNum) {
            jarNum = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      panel(ctx, drawLayer);

      const tgt = targets[tIdx];
      const targetVal = tgt.p / tgt.q;
      const curVal = jarNum / jarDen;
      const matched = Math.abs(targetVal - curVal) < 1e-6;
      if (matched && !won) {
        won = true;
        ctx.sfx.win();
      } else if (!matched) {
        won = false;
      }

      // Left Pie Card
      const pcx = 186, pcy = 198, pr = 98;
      ctx.shape(drawLayer, "text", { x: pcx, y: 68, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Target Pie: ${tgt.p}/${tgt.q}`);
      for (let i = 0; i < tgt.q; i++) {
        const a = (i * 2 * Math.PI) / tgt.q - Math.PI / 2;
        const b = ((i + 1) * 2 * Math.PI) / tgt.q - Math.PI / 2;
        ctx.shape(drawLayer, "path", {
          d: `M${pcx} ${pcy} L${pcx + pr * Math.cos(a)} ${pcy + pr * Math.sin(a)} A${pr} ${pr} 0 ${b - a > Math.PI ? 1 : 0} 1 ${pcx + pr * Math.cos(b)} ${pcy + pr * Math.sin(b)} Z`,
          fill: i < tgt.p ? "#fbbf24" : "var(--surface)",
          stroke: "#92400e",
          "stroke-width": 2.2,
        });
      }
      ctx.shape(drawLayer, "text", { x: pcx, y: 334, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--fr-c-amber)" }, `${tgt.p}/${tgt.q} Full`);

      // Equals / compare badge
      ctx.shape(drawLayer, "text", { x: 326, y: 206, "text-anchor": "middle", "font-size": 28, "font-weight": 800, fill: matched ? "var(--fr-c-green)" : "var(--muted)" }, matched ? "=" : curVal < targetVal ? "<" : ">");

      // Right Juice Jar
      ctx.shape(drawLayer, "text", { x: jx + jw / 2, y: 68, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Your Jar: ${jarNum}/${jarDen}`);
      ctx.shape(drawLayer, "rect", {
        x: jx,
        y: jy,
        width: jw,
        height: jh,
        rx: 16,
        fill: "var(--surface)",
        stroke: matched ? "#0f6e56" : "var(--ink)",
        "stroke-width": matched ? 3 : 2,
      });
      const fillH = (jarNum / jarDen) * jh;
      if (fillH > 0) {
        ctx.shape(drawLayer, "rect", {
          x: jx + 2,
          y: jy + jh - fillH,
          width: jw - 4,
          height: fillH,
          rx: 12,
          fill: matched ? "#34d399" : "#38bdf8",
        });
      }
      for (let k = 1; k < jarDen; k++) {
        const yTick = jy + (k / jarDen) * jh;
        ctx.shape(drawLayer, "line", { x1: jx, y1: yTick, x2: jx + jw, y2: yTick, stroke: "var(--ink)", "stroke-width": 1.4, "stroke-dasharray": "4 3" });
      }
      ctx.shape(drawLayer, "text", { x: jx + jw / 2, y: 334, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: matched ? "var(--fr-c-green)" : "var(--fr-c-blue)" }, `${jarNum}/${jarDen}`);

      moveHandle(levelHandle, jx + jw + 20, jy + jh - fillH);

      ctx.status(
        matched ? `🌟 Exact match! ${tgt.p}/${tgt.q} = ${jarNum}/${jarDen}!` : `Drag ↕ and tune Jar Parts until ${jarNum}/${jarDen} equals ${tgt.p}/${tgt.q}!`,
        matched ? "good" : "",
      );
      addReadout(ctx, [
        ["Target Pie", `${tgt.p}/${tgt.q}`, "var(--fr-c-amber)"],
        ["Your Jar", `${jarNum}/${jarDen}`, matched ? "var(--fr-c-green)" : "var(--fr-c-blue)"],
        ["Match?", matched ? "Yes!" : curVal < targetVal ? "Add more" : "Too high"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Jar Parts", () => { jarDen = clamp(jarDen - 1, 2, 8); jarNum = Math.min(jarNum, jarDen); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Jar Parts", () => { jarDen = clamp(jarDen + 1, 2, 8); ctx.sfx.pop(); render(); }),
      ctx.btn("Next Puzzle →", () => {
        tIdx = (tIdx + 1) % targets.length;
        jarDen = targets[tIdx].q === 2 ? 4 : targets[tIdx].q;
        jarNum = 1;
        won = false;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 7. 3-6: Frog Number Line Hopper (Unit Fraction Hops)
  function mountNumberLineHopper(ctx) {
    let den = 4;
    let pos = 1;
    let fly = 3;

    const svg = ctx.svg("Frog unit fraction number line hopper", "0 0 640 400");
    ctx.stage.append(svg);
    const pondLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const lx0 = 70, lx1 = 570, ly = 246;
    const frogHandle = ctx.handle(handleLayer, lx0 + (pos / den) * (lx1 - lx0), ly - 24, {
      color: "#0f6e56",
      r: 15,
      hitR: 24,
      label: "🐸",
      pulse: true,
      attrs: { "aria-label": "Drag frog along lily pads" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - lx0) / (lx1 - lx0)) * den), 0, den);
          if (next !== pos) {
            pos = next;
            if (pos === fly) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      pondLayer.replaceChildren();
      panel(ctx, pondLayer);

      const caught = pos === fly;
      ctx.shape(
        pondLayer,
        "text",
        { x: 320, y: 66, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
        caught ? `🌟 Yum! Frog caught the fly at ${fly}/${den}!` : `Hop in steps of 1/${den} to catch the fly at ${fly}/${den}!`,
      );

      // Water pond bar
      ctx.shape(pondLayer, "rect", { x: 52, y: 222, width: 536, height: 52, rx: 26, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 1.6 });
      ctx.shape(pondLayer, "line", { x1: lx0, y1: ly, x2: lx1, y2: ly, stroke: "#0369a1", "stroke-width": 3 });

      // Hop arcs from 0 to pos
      for (let i = 0; i < pos; i++) {
        const xA = lx0 + (i / den) * (lx1 - lx0);
        const xB = lx0 + ((i + 1) / den) * (lx1 - lx0);
        const xm = (xA + xB) / 2;
        ctx.shape(pondLayer, "path", {
          d: `M${xA} ${ly - 12} Q${xm} ${ly - 72} ${xB} ${ly - 12}`,
          fill: "none",
          stroke: "#0f6e56",
          "stroke-width": 2.6,
          "stroke-dasharray": "5 3",
        });
      }

      for (let k = 0; k <= den; k++) {
        const tx = lx0 + (k / den) * (lx1 - lx0);
        const pad = ctx.shape(pondLayer, "g", {});
        ctx.shape(pad, "ellipse", {
          cx: tx,
          cy: ly + 4,
          rx: 20,
          ry: 10,
          fill: k === pos ? "#34d399" : "#86efac",
          stroke: "#15803d",
          "stroke-width": 1.8,
        });
        ctx.shape(
          pad,
          "text",
          { x: tx, y: ly + 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
          k === 0 ? "0" : k === den ? "1" : `${k}/${den}`,
        );
        makeClickable(pad, () => {
          pos = k;
          if (pos === fly) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }, `Hop to ${k}/${den}`);
      }

      const fx = lx0 + (fly / den) * (lx1 - lx0);
      if (!caught) {
        ctx.shape(pondLayer, "text", { x: fx, y: ly - 56, "text-anchor": "middle", "font-size": 24 }, "🪰");
      }

      moveHandle(frogHandle, lx0 + (pos / den) * (lx1 - lx0), ly - 24);

      ctx.status(caught ? `🌟 ${pos} hops of 1/${den} = ${fly}/${den}!` : `Frog at ${pos}/${den}. Tap a lily pad or Hop +1/${den}!`, caught ? "good" : "");
      addReadout(ctx, [
        ["Hop Size", `1/${den}`],
        ["Frog Spot", `${pos}/${den}`, "var(--fr-c-green)"],
        ["Fly Goal", `${fly}/${den}`, "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn(`← Hop −1/${den}`, () => { pos = clamp(pos - 1, 0, den); ctx.sfx.pop(); render(); }),
      ctx.btn(`Hop +1/${den} →`, () => {
        pos = clamp(pos + 1, 0, den);
        if (pos === fly) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("3 Pads", () => { den = 3; pos = 0; fly = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("4 Pads", () => { den = 4; pos = 1; fly = 3; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("5 Pads", () => { den = 5; pos = 1; fly = 4; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("6 Pads", () => { den = 6; pos = 1; fly = 5; ctx.sfx.pop(); render(); }, { className: "fr-btn-violet" }),
    ]);

    render();
  }

  // 8. 3-6: Chocolate Unit-Tile Builder
  function mountChocolateBuilder(ctx) {
    let rows = 2;
    let cols = 3;
    let lit = new Set([0, 1]);
    let goal = 4;

    const svg = ctx.svg("Chocolate unit tile builder", "0 0 640 400");
    ctx.stage.append(svg);
    const tileLayer = ctx.shape(svg, "g", {});

    function render() {
      tileLayer.replaceChildren();
      panel(ctx, tileLayer);

      const total = rows * cols;
      const count = lit.size;
      const hitGoal = count === goal;

      ctx.shape(
        tileLayer,
        "text",
        { x: 320, y: 64, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
        hitGoal ? `🌟 Delicious! You built ${goal}/${total}!` : `Tap chocolate squares to build ${goal}/${total}!`,
      );

      const gx0 = 110, gy0 = 92, gw = 420, gh = 210;
      const cw = gw / cols, ch = gh / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const active = lit.has(idx);
          const sq = ctx.shape(tileLayer, "rect", {
            x: gx0 + c * cw + 3,
            y: gy0 + r * ch + 3,
            width: cw - 6,
            height: ch - 6,
            rx: 10,
            fill: active ? "#92400e" : "#fef3c7",
            stroke: active ? "#451a03" : "#d97706",
            "stroke-width": 2.2,
          });
          ctx.shape(
            tileLayer,
            "text",
            {
              x: gx0 + (c + 0.5) * cw,
              y: gy0 + (r + 0.5) * ch + 5,
              "text-anchor": "middle",
              "font-size": 15,
              "font-weight": 800,
              fill: active ? "#fde68a" : "#78350f",
              "pointer-events": "none",
            },
            `1/${total}`,
          );
          makeClickable(sq, () => {
            if (lit.has(idx)) lit.delete(idx);
            else lit.add(idx);
            if (lit.size === goal) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }, `Toggle square ${idx + 1}`);
        }
      }

      const simp = reduceFrac(count, total);
      ctx.shape(
        tileLayer,
        "text",
        { x: 320, y: 340, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: hitGoal ? "var(--accent)" : "var(--ink)" },
        `${count} squares = ${count}/${total}${simp.q !== total ? ` (= ${simp.p}/${simp.q})` : ""}`,
      );

      ctx.status(hitGoal ? `🌟 Built ${goal}/${total} out of unit squares 1/${total}!` : `Have ${count}/${total} — tap squares until you have ${goal}/${total}!`, hitGoal ? "good" : "");
      addReadout(ctx, [
        ["Unit Square", `1/${total}`],
        ["Built", `${count}/${total}`, hitGoal ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
        ["Goal", `${goal}/${total}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2×2 (4ths)", () => { rows = 2; cols = 2; lit = new Set([0]); goal = 3; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("2×3 (6ths)", () => { rows = 2; cols = 3; lit = new Set([0, 1]); goal = 4; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("2×4 (8ths)", () => { rows = 2; cols = 4; lit = new Set([0, 1, 2]); goal = 5; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("↺ Clear", () => { lit.clear(); ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // Expose shared utilities & helpers for lazy-loaded units (u2..u8)
  window.FractionsShared = {
    C,
    clamp,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    gcd,
    lcm,
    reduceFrac,
    panel,
    makeClickable,
  };

  const U1_CHAPTERS = [
    {
      id: "pizza-picnic-slicer",
      tier: "3-6",
      icon: "🍕",
      title: "Pizza Picnic Slicer",
      prompt: "Tap slices to put them on your plate, or drag 🍕 around the crust!",
      speech: {
        en: "Tap equal pizza slices to fill your plate and test if you made one half!",
        fr: "Touche des parts de pizza égales et vérifie si tu as fait exactement la moitié !",
        zh: "点一点同样大小的披萨片装进盘子，试试看能不能拼出刚好一半！",
        yue: "撳一撳一樣大細嘅薄餅塊放入碟度，試下可唔可以砌出啱啱好一半！",
      },
      biggerIdea: {
        summary:
          "A fraction counts equal-sized slices of one whole pizza. The bottom number (denominator) tells how many equal slices cut the whole; the top number (numerator) counts how many sit on your plate.",
        formula: "a / b = (2a) / (2b)   when every slice is cut in two",
        note: "Tap ✂️ Split ×2 to watch the fraction double both numbers without changing the pizza!",
      },
      mount: (ctx) => mountPizzaSlicer(wrapCtx(ctx)),
    },
    {
      id: "fair-bar-splitter",
      tier: "3-6",
      icon: "🍫",
      title: "Fair Bar Splitter",
      prompt: "Split each piece into 2, 3, or 4 smaller bites — notice the shaded bar never shrinks!",
      speech: {
        en: "Cut the chocolate bar into smaller pieces and watch the amount stay exactly the same!",
        fr: "Coupe la barre en plus petits morceaux et vois que la quantité reste identique !",
        zh: "把巧克力棒切成更小的等份，涂色部分的总长度一点都没有变！",
        yue: "將朱古力棒切做更細份，塗色部分嘅總長度完全無變到！",
      },
      biggerIdea: {
        summary:
          "Multiplying both top and bottom by k cuts every piece into k tiny pieces. More pieces, smaller size — exact same amount of chocolate!",
        formula: "a / b  =  (k·a) / (k·b)",
        note: "Drag the ↔ handle to line up both bars.",
      },
      mount: (ctx) => mountFairBarSplitter(wrapCtx(ctx)),
    },
    {
      id: "ribbon-fold-lab",
      tier: "3-6",
      icon: "🎀",
      title: "Ribbon Folding Lab",
      prompt: "Fold the silk ribbon in half again and again, then drag 🎀 across the equal pieces!",
      speech: {
        en: "Fold the silk ribbon into halves, quarters, and eighths and count each equal piece!",
        fr: "Plie le ruban en demis, quarts et huitièmes, puis compte chaque part égale !",
        zh: "把丝带对折成两份、四份和八份，数一数每一小段是多少！",
        yue: "將絲帶對摺成兩份、四份同八份，數下每一小段係幾多分！",
      },
      biggerIdea: {
        summary:
          "Folding a ribbon in half doubles the number of equal parts each time: 2, 4, 8! Folding in thirds creates 3, 6, 9 equal parts.",
        formula: "1 = 2/2 = 4/4 = 8/8   ·   k pieces of 1/n make k/n",
        note: "Notice how 4/8 lands at the exact same spot as 1/2.",
      },
      mount: (ctx) => mountRibbonFoldLab(wrapCtx(ctx)),
    },
    {
      id: "cake-equal-parts",
      tier: "3-6",
      icon: "🎂",
      title: "Equal Cake Cuts",
      prompt: "Slide the 🔪 knives until every birthday cake slice is the exact same size!",
      speech: {
        en: "Slide the cake knives until every friend gets an equal slice of the birthday cake!",
        fr: "Glisse les couteaux pour que chaque ami ait une part de gâteau exactement égale !",
        zh: "拖动小刀切出一样大的生日蛋糕块，让每个朋友分得公平！",
        yue: "拖動蛋糕刀切出一樣大細嘅生日蛋糕，等每個朋友都分得公平！",
      },
      biggerIdea: {
        summary:
          "A slice only counts as 1/n of a cake when all n slices are equal in size. Unequal parts are not unit fractions!",
        formula: "n equal parts  ⇒  each part = 1 / n",
        note: "Line the blue knife dashed lines up with the green target ticks.",
      },
      mount: (ctx) => mountCakeEqualParts(wrapCtx(ctx)),
    },
    {
      id: "cupcake-sharing-party",
      tier: "3-6",
      icon: "🧁",
      title: "Cupcake Sharing Party",
      prompt: "Share cupcakes fairly among bear friends — cut any leftover cupcakes into equal bites!",
      speech: {
        en: "Share cupcakes fairly among bears and slice the leftovers into equal fractions!",
        fr: "Partage les cupcakes entre les ours et coupe les restes en parts égales !",
        zh: "把纸杯蛋糕平均分给小熊们，剩下的蛋糕也要平分成小份！",
        yue: "將紙杯蛋糕平均分畀熊仔們，淨返嘅蛋糕都要切開平分！",
      },
      biggerIdea: {
        summary:
          "Division and fractions are best friends! Sharing a cupcakes equally among b bears gives each bear a/b cupcakes.",
        formula: "a ÷ b  =  a / b",
        note: "Try 3 cupcakes for 2 bears (1 + 1/2 each) or 2 cupcakes for 3 bears (2/3 each).",
      },
      mount: (ctx) => mountCupcakeSharing(wrapCtx(ctx)),
    },
    {
      id: "fraction-memory-match",
      tier: "3-6",
      icon: "🧃",
      title: "Pie & Juice Match",
      prompt: "Drag ↕ to fill the juice jar to the exact same fraction shown on the pie!",
      speech: {
        en: "Drag the water level up and down until the juice jar matches the fraction pie!",
        fr: "Monte ou descends le jus dans le bocal pour égaler la tarte fractionnée !",
        zh: "上下拖动果汁液面，让杯子里的果汁比例跟左边的馅饼涂色一模一样！",
        yue: "上下拖動果汁高度，令杯入面嘅果汁比例同左邊個批一樣多！",
      },
      biggerIdea: {
        summary:
          "Two completely different shapes — a round pie and a tall glass — show the exact same fraction when the shaded share of the whole is equal!",
        formula: "p / q  =  (k·p) / (k·q)",
        note: "Try matching 1/2 using 4ths or 6ths in the jar!",
      },
      mount: (ctx) => mountFractionMemoryMatch(wrapCtx(ctx)),
    },
    {
      id: "number-line-hopper",
      tier: "3-6",
      icon: "🐸",
      title: "Frog Lily-Pad Hopper",
      prompt: "Tap lily pads or drag 🐸 in unit-fraction hops of 1/b to catch the fly!",
      speech: {
        en: "Hop the frog across unit fraction lily pads to land right on the fly!",
        fr: "Fais sauter la grenouille de nénuphar en nénuphar pour attraper la mouche !",
        zh: "让小青蛙按照单位分数一步一步跳上荷叶，捉住小飞虫！",
        yue: "等青蛙仔按單位分數一格一格跳上荷葉，捉住隻小飛蟲！",
      },
      biggerIdea: {
        summary:
          "Every fraction a/b is built by hopping a times from 0 in steps of size 1/b along the number line.",
        formula: "a / b  =  1/b + 1/b + … + 1/b   (a times)",
        note: "Switch between 3, 4, 5, and 6 lily pads to compare step sizes.",
      },
      mount: (ctx) => mountNumberLineHopper(wrapCtx(ctx)),
    },
    {
      id: "chocolate-builder",
      tier: "3-6",
      icon: "🧱",
      title: "Unit-Tile Chocolate",
      prompt: "Tap chocolate squares of size 1/n to build the target fraction on the tray!",
      speech: {
        en: "Tap unit chocolate squares to build the target fraction on your tray!",
        fr: "Touche des carrés de chocolat unitaires pour construire la fraction cible !",
        zh: "点击一块块单位巧克力方格，拼出盘子要求的目标分数！",
        yue: "撳一粒粒單位朱古力格仔，砌出盤仔要求嘅目標分數！",
      },
      biggerIdea: {
        summary:
          "Unit fractions 1/n are the Lego bricks of all fractions. Put a bricks together and you get a/n!",
        formula: "a × (1 / n)  =  a / n",
        note: "Notice that 2/4 and 3/6 both cover half the chocolate tray.",
      },
      mount: (ctx) => mountChocolateBuilder(wrapCtx(ctx)),
    },
  ];

  const UNITS = [
    {
      id: "u1-early-sharing",
      level: "3-6",
      course: "Early Fractions",
      title: "Unit 1 · Fair Sharing & Unit Fractions",
      icon: "🍕",
      isExtra: false,
      script: "units/u1-early-sharing.js",
      chapters: U1_CHAPTERS.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
        keywords: "pizza bar ribbon cake cupcake jar frog chocolate fair half quarter",
      })),
    },
    {
      id: "u2-equivalence-operations",
      level: "7-12",
      course: "Arithmetic of Rationals",
      title: "Unit 2 · Equivalence, Operations & Percents",
      icon: "🧮",
      isExtra: false,
      script: "units/u2-equivalence-operations.js",
      chapters: [
        { id: "number-line-ratios", tier: "7-12", title: "Number Line, Mixed & Ratios", icon: "📏", prompt: "Slide ● along 0 to 3 to flip between improper and mixed numbers, or switch to Ratio A:B!", formula: "n/d = q + r/d", keywords: "mixed improper ratio percent" },
        { id: "fraction-operations-grid", tier: "7-12", title: "Fraction Grid (+ − × ÷)", icon: "🧮", prompt: "Align common-denominator bars for + and −, or overlap colored strips for × and ÷!", formula: "a/b + c/d = (ad+bc)/bd", keywords: "add subtract multiply divide lcm" },
        { id: "percent-discount-bar", tier: "7-12", title: "Percent, Discount & Tax Bar", icon: "🏷️", prompt: "Drag 🏷️ along the 100-unit bar! Watch how +20% followed by −20% sneaks down to 96%!", formula: "(1+r)(1-r) = 1 - r^2", keywords: "percent discount tax whole" },
        { id: "gcd-simplify-machine", tier: "7-12", title: "GCD Strip Simplifier", icon: "✂️", prompt: "Slide ● or click Euclid's square-cutter to find gcd(a,b) and reduce a/b to lowest terms!", formula: "a/b = (a/g)/(b/g), g = gcd(a,b)", keywords: "euclid gcd simplify reduce" },
        { id: "common-denom-gears", tier: "7-12", title: "Common-Denominator Dials", icon: "🕰️", prompt: "Spin the two fraction dials and align both clocks to their least common multiple lcm(b,d)!", formula: "lcm(b, d) = bd / gcd(b, d)", keywords: "lcm common denominator clock" },
        { id: "decimal-percent-bridge", tier: "7-12", title: "10×10 Decimal-Percent Grid", icon: "🟩", prompt: "Drag across the 10×10 hundredths grid to convert fractions, decimals, and percents live!", formula: "p/100 = 0.01p = p%", keywords: "decimal percent hundredths grid" },
        { id: "repeating-decimals-cycle", tier: "7-12", title: "Repeating Decimal Loops", icon: "🔁", prompt: "Step through long division of 1/d and watch remainders loop into repeating decimal cycles!", formula: "1/7 = 0.142857...", keywords: "repeating decimal cycle period" },
        { id: "unit-rate-speed-bars", tier: "7-12", title: "Unit Rate & Speed Bars", icon: "🚲", prompt: "Drag distance and time handles on the double number line to find the unit rate miles per hour!", formula: "rate = d/t = (kd)/(kt)", keywords: "unit rate speed proportional double line" },
        { id: "cross-multiply-balance", tier: "7-12", title: "Cross-Multiply Seesaw", icon: "⚖️", prompt: "Adjust a/b and c/d on the seesaw — watch ad vs bc tilt the beam to compare fractions!", formula: "a/b < c/d  <=>  ad < bc", keywords: "compare inequality cross multiply balance" },
      ],
    },
    {
      id: "u3-rational-functions-hs",
      level: "hs",
      course: "Algebra & Precalculus",
      title: "Unit 3 · Rational Functions, Series & Harmonics",
      icon: "📈",
      isExtra: false,
      script: "units/u3-rational-functions-hs.js",
      chapters: [
        { id: "rational-asymptotes-holes", tier: "hs", title: "Rational Asymptotes & Holes", icon: "🕳️", prompt: "Drag zero z and pole p along the x-axis — watch the asymptote vanish into a hole when z = p!", formula: "(x-p)/((x-p)(x-2)) = 1/(x-2)", keywords: "asymptote hole rational function" },
        { id: "partial-fractions-lab", tier: "hs", title: "Partial Fraction Decomposition", icon: "🧩", prompt: "Slide weights A and B until your green curve locks onto the dashed target rational curve!", formula: "A/(x-r1) + B/(x-r2)", keywords: "partial fractions residues" },
        { id: "slant-asymptote-division", tier: "hs", title: "Slant Asymptotes & Division", icon: "📐", prompt: "Drag the numerator coefficient to tilt the oblique quotient line mx + b of a rational curve!", formula: "P(x)/Q(x) = (mx+b) + R(x)/Q(x)", keywords: "slant oblique asymptote polynomial division" },
        { id: "rational-inequalities-sign", tier: "hs", title: "Rational Sign-Chart Regions", icon: "🚦", prompt: "Slide x along the sign chart to test where (x-z1)(x-z2)/(x-p) flips sign across roots and poles!", formula: "sign((x-a)(x-b)/(x-c))", keywords: "inequality sign chart intervals" },
        { id: "harmonic-series-blocks", tier: "hs", title: "Harmonic Overhang Stack", icon: "🧱", prompt: "Stack wooden blocks by 1/(2k) overhang! Watch the harmonic sum H_n pass 1, 1.5, and 2!", formula: "H_n = 1 + 1/2 + ... + 1/n -> inf", keywords: "harmonic series diverge block overhang" },
        { id: "telescoping-rational-sums", tier: "hs", title: "Telescoping Fraction Tiles", icon: "🔭", prompt: "Split 1/(k(k+1)) into 1/k − 1/(k+1) and watch middle terms cancel like a folding telescope!", formula: "sum 1/(k(k+1)) = 1 - 1/(n+1)", keywords: "telescoping sum partial fraction" },
        { id: "complex-rational-mobius", tier: "hs", title: "Möbius Fractional Maps", icon: "🌀", prompt: "Drag a circle in the z-plane and watch w = (az+b)/(cz+d) transform lines and circles!", formula: "w = (az + b)/(cz + d)", keywords: "mobius linear fractional transformation" },
        { id: "continued-fraction-euclid", tier: "hs", title: "Euclid Rectangle Tiler", icon: "🟦", prompt: "Slice squares off an a×b rectangle to read off its continued fraction [q0; q1, q2, ...]!", formula: "a/b = [q0; q1, q2, ...]", keywords: "euclid rectangle continued fraction" },
        { id: "farey-music-frets", tier: "hs", title: "String Ratios & Musical Frets", icon: "🎸", prompt: "Slide the bridge finger to 1/2, 2/3, 3/4, 4/5 of the vibrating string and hear pure harmonies!", formula: "f = f0 * (q / p)", keywords: "just intonation string ratio harmonic" },
      ],
    },
    {
      id: "u4-foundations-of-q",
      level: "ug",
      course: "Number Theory & Foundations",
      title: "Unit 4 · Field ℚ, Cuts, Farey & Egyptian Fractions",
      icon: "🌿",
      isExtra: false,
      script: "units/u4-foundations-of-q.js",
      chapters: [
        { id: "farey-mediant-explorer", tier: "ug", title: "Farey Sequence & Mediants", icon: "🌿", prompt: "Tap any amber mediant pill (a+c)/(b+d) to grow the Farey sequence between neighbors!", formula: "a/b < (a+c)/(b+d) < c/d", keywords: "farey mediant unimodular" },
        { id: "ford-circles-tangency", tier: "ug", title: "Ford Circles Tangency", icon: "⭕", prompt: "Tap any Ford circle or zoom along [0, 1] to watch Farey neighbors kiss orthogonally!", formula: "r(p/q) = 1/(2q^2)", keywords: "ford circles tangent farey" },
        { id: "field-of-fractions-ring", tier: "ug", title: "Equivalence Rays in ℤ×ℤ⁺", icon: "✨", prompt: "Tap lattice pairs (p,q) — collinear points on the same ray from (0,0) define one rational!", formula: "(a,b) ~ (c,d) <=> ad = bc", keywords: "field of fractions equivalence relation lattice" },
        { id: "dedekind-cuts-line", tier: "ug", title: "Dedekind Cuts on ℚ", icon: "🌗", prompt: "Slide the Dedekind knife along ℚ to separate L = {r : r² < c} from U = {r : r² > c}!", formula: "R = Dedekind cuts (L, U) of Q", keywords: "dedekind cut completeness irrational" },
        { id: "cantor-diagonal-q", tier: "ug", title: "Cantor's Snake Count of ℚ⁺", icon: "🐍", prompt: "Step along Cantor's diagonal path through ℕ×ℕ to prove ℚ⁺ is countable just like ℕ!", formula: "|Q| = |N| = aleph_0", keywords: "cantor countable bijection diagonal" },
        { id: "egyptian-greedy-sylvester", tier: "ug", title: "Egyptian Greedy Fractions", icon: "🐪", prompt: "Peel off the largest unit fraction 1/⌈b/a⌉ step-by-step using Fibonacci's greedy algorithm!", formula: "a/b = 1/q1 + 1/q2 + ...", keywords: "egyptian unit fractions greedy sylvester" },
        { id: "pick-lattice-mediants", tier: "ug", title: "Lattice Area & Unimodular Det", icon: "🔺", prompt: "Drag triangle vertices on the integer lattice to see how |p₁q₂ − p₂q₁| = 1 gives area 1/2!", formula: "Area = |p1 q2 - p2 q1| / 2", keywords: "pick theorem lattice determinant farey" },
        { id: "rational-roots-theorem", tier: "ug", title: "Rational Root Sieve", icon: "🔎", prompt: "Slide candidate p/q dividers of a₀/aₙ onto the polynomial graph to catch every rational root!", formula: "p | a0, q | an", keywords: "rational root theorem polynomial" },
        { id: "archimedean-density", tier: "ug", title: "Density of ℚ Zoom Probe", icon: "🔬", prompt: "Shrink the neighborhood ε around α and watch a rational p/q always land inside (α−ε, α+ε)!", formula: "forall eps > 0, exists p/q in (a-eps, a+eps)", keywords: "dense archimedean property" },
      ],
    },
    {
      id: "u5-approximation-ergodic",
      level: "ms",
      course: "Diophantine & Ergodic Theory",
      title: "Unit 5 · Stern-Brocot, Hurwitz & Gauss Map",
      icon: "🌳",
      isExtra: false,
      script: "units/u5-approximation-ergodic.js",
      chapters: [
        { id: "stern-brocot-tree", tier: "ms", title: "Stern-Brocot Binary Tree", icon: "🌳", prompt: "Tap Left (L) and Right (R) turns to navigate to any positive rational number in the tree!", formula: "Node = (Lp + Rp)/(Lq + Rq)", keywords: "stern brocot binary tree" },
        { id: "diophantine-hurwitz", tier: "ms", title: "Diophantine & Hurwitz Bound", icon: "📐", prompt: "Drag denominator limit Q to watch how tightly rationals hug φ, √2, and π!", formula: "|alpha - p/q| < 1/(sqrt(5) q^2)", keywords: "hurwitz diophantine approximation" },
        { id: "golden-ratio-staircase", tier: "ms", title: "Continued Fractions & Golden Ratio φ", icon: "🐚", prompt: "Peel square after square! Watch 1, 2, 3/2, 5/3, 8/5… zigzag closer to the golden ratio φ!", formula: "phi = [1; 1, 1, ...]", keywords: "golden ratio fibonacci continued fraction" },
        { id: "lebesgue-measure-q", tier: "ms", title: "Lebesgue Measure Zero of ℚ", icon: "🧵", prompt: "Cover each rational rₙ with an interval of width ε/2ⁿ — total length stays ≤ ε even for ∞ points!", formula: "m(Q) <= sum eps/2^n = eps -> 0", keywords: "lebesgue measure zero countable cover" },
        { id: "gauss-kuzmin-map", tier: "ms", title: "Gauss Continued-Fraction Map", icon: "🔄", prompt: "Drag x₀ ∈ (0,1) and iterate T(x) = {1/x} to see continued-fraction digits and Gauss's density!", formula: "T(x) = {1/x}, rho(x) = 1/(ln2 (1+x))", keywords: "gauss kuzmin ergodic continued fraction" },
        { id: "roth-diophantine-exponent", tier: "ms", title: "Roth Exponent μ(α) Gauge", icon: "📊", prompt: "Compare log-error slopes for ℚ (μ=1), algebraic √2 (μ=2, Roth), and Liouville numbers (μ=∞)!", formula: "|alpha - p/q| > c / q^(2+eps)", keywords: "roth theorem irrationality measure exponent" },
        { id: "modular-sl2z-tessellation", tier: "ms", title: "Modular SL₂(ℤ) Tessellation", icon: "🕸️", prompt: "Tap ideal Farey triangles in the Poincaré disk to step along SL₂(ℤ) modular transformations!", formula: "gamma(z) = (az+b)/(cz+d), ad-bc=1", keywords: "poincare hyperbolic modular sl2z tessellation" },
        { id: "padic-rational-series", tier: "ms", title: "Geometric Series in ℝ vs ℚ_p", icon: "💠", prompt: "Compare ∑ pⁿ diverging in ℝ while crashing to 1/(1−p) inside the p-adic integers ℤ_p!", formula: "1 + p + p^2 + ... = 1/(1-p) in Q_p", keywords: "p-adic geometric series convergence" },
      ],
    },
    {
      id: "u6-padic-heights-phd",
      level: "phd",
      course: "Arithmetic Geometry & p-adics",
      title: "Unit 6 · p-adic Fields, Heights & Transcendence",
      icon: "🎯",
      isExtra: false,
      script: "units/u6-padic-heights-phd.js",
      chapters: [
        { id: "p-adic-ultrametric", tier: "phd", title: "p-adic Ultrametric Balls", icon: "🎯", prompt: "Test primes p = 2, 3, 5 to see how divisibility by p^k defines distance in ℚ_p!", formula: "|a-b|_p = p^(-v_p(a-b))", keywords: "ostrowski ultrametric p-adic" },
        { id: "hensel-lifting-qp", tier: "phd", title: "Hensel's Lemma in ℚ_p", icon: "🏗️", prompt: "Tap the unique base-p digit at each level to lift a root modulo p, p², p³, and p⁴!", formula: "x_{k+1} = x_k - f(x_k)/f'(x_k)", keywords: "hensel lemma newton p-adic root" },
        { id: "ostrowski-valuations", tier: "phd", title: "Adelic Product Formula", icon: "🌐", prompt: "Drag p/q numerator and denominator and verify |x|_∞ · ∏_p |x|_p = 1 across every place!", formula: "|x|_inf * prod_p |x|_p = 1", keywords: "ostrowski product formula places adelic" },
        { id: "minkowski-question-mark", tier: "phd", title: "Minkowski ?(x) Singular Map", icon: "❓", prompt: "Drag x ∈ [0,1] to see Minkowski's ?(x) map continued fractions to binary dyadic rationals!", formula: "?([0; a1, a2, ...]) = sum (-1)^(k-1)/2^(a1+...+ak - 1)", keywords: "minkowski question mark singular measure" },
        { id: "weil-height-abc", tier: "phd", title: "Weil Height & abc Radical", icon: "🧬", prompt: "Pick coprime triples a + b = c and compare c against rad(abc) to hunt high abc-quality!", formula: "q(a,b,c) = ln(c) / ln(rad(abc))", keywords: "abc conjecture radical height" },
        { id: "mahler-measure-heights", tier: "phd", title: "Mahler Measure on S¹", icon: "⭕", prompt: "Drag polynomial roots across the unit circle |z|=1 — only roots outside inflate M(P)!", formula: "M(P) = |a_d| prod max(1, |alpha_i|)", keywords: "mahler measure lehmer height polynomial" },
        { id: "liouville-transcendence", tier: "phd", title: "Liouville Transcendence Lab", icon: "🚀", prompt: "Add factorial digits ∑ 10^{-n!} and watch rational truncations smash through every bound 1/q^d!", formula: "L = sum_{n>=1} 10^(-n!)", keywords: "liouville transcendental number approximation" },
        { id: "pade-rational-approximants", tier: "phd", title: "Padé [m/n] vs Taylor", icon: "📉", prompt: "Compare Taylor polynomials hitting a wall at r=1 against Padé fractions jumping right past the pole!", formula: "P_m(x)/Q_n(x) = f(x) + O(x^(m+n+1))", keywords: "pade approximant rational taylor pole" },
      ],
    },
    {
      id: "u7-rational-probability-analysis",
      level: "ug",
      course: "Probability & Analysis on ℚ",
      title: "Unit 7 · Rational Odds, Singular Curves & Splines",
      icon: "🎲",
      isExtra: false,
      script: "units/u7-rational-probability-analysis.js",
      chapters: [
        { id: "bayes-rational-odds", tier: "ug", title: "Exact Rational Bayes Odds", icon: "🎲", prompt: "Slide prior & likelihood ratios on the Bayesian tree to update exact rational odds P(H|E)!", formula: "Odds(H|E) = Odds(H) * (P(E|H)/P(E|~H))", keywords: "bayes rational odds prior likelihood" },
        { id: "dirichlet-thomae-popcorn", tier: "ug", title: "Thomae's Popcorn Function", icon: "🍿", prompt: "Zoom into [0,1] and raise denominator Q — watch peaks f(p/q)=1/q shrink at irrationals!", formula: "f(p/q) = 1/q, f(irrational) = 0", keywords: "thomae popcorn riemann integrable" },
        { id: "bernoulli-rational-walk", tier: "ms", title: "Gambler's Ruin Rational Odds", icon: "🎰", prompt: "Drag bankroll k and win prob p/q to watch hitting probabilities solve a rational recurrence!", formula: "P_k = (1-(q/p)^k)/(1-(q/p)^N)", keywords: "gambler ruin markov rational probability" },
        { id: "stern-diatomic-fuscs", tier: "ug", title: "Calkin-Wilf & Stern's fusc(n)", icon: "🌿", prompt: "Step index n = 1..15 and watch adjacent Stern numbers s(n)/s(n+1) list every rational once!", formula: "s(2n)=s(n), s(2n+1)=s(n)+s(n+1)", keywords: "calkin wilf stern diatomic fusc" },
        { id: "bezier-rational-nurbs", tier: "ms", title: "Rational Bézier & Exact Circles", icon: "🛸", prompt: "Drag weight w₁ on the middle control point — watch w₁ = cos(θ) snap a parabola into an exact arc!", formula: "B(t) = sum w_i B_i P_i / sum w_i B_i", keywords: "rational bezier nurbs conic circle" },
        { id: "chebyshev-rational-minimax", tier: "ms", title: "Newman's Rational |x| Miracle", icon: "⚡", prompt: "Compare polynomial vs rational approximation of |x| — rationals beat polynomials exponentially near 0!", formula: "E_n(|x|) ~ exp(-pi sqrt(n))", keywords: "newman rational minimax approximation" },
        { id: "borel-cantelli-metric-diophantine", tier: "phd", title: "Khintchine Metric Theorem", icon: "📏", prompt: "Adjust exponent ε in ψ(q) = q^{-(1+ε)} and watch ∑ φ(q)ψ(q) switch from infinite to finite!", formula: "sum phi(q) psi(q) < inf => m = 0", keywords: "khintchine borel cantelli metric diophantine" },
        { id: "p-adic-mahler-interpolation", tier: "phd", title: "p-adic Mahler Binomial Basis", icon: "🔢", prompt: "Evaluate binomial coefficients C(x, n) at integers and extend continuously to ℤ_p!", formula: "f(x) = sum a_n C(x, n), |a_n|_p -> 0", keywords: "mahler interpolation p-adic binomial" },
      ],
    },
    {
      id: "u8-extra-frontier-studies",
      level: "hs",
      course: "Extra Material · Frontier & Case Studies",
      title: "Unit 8 · Music, Gears, Antikythera & Apéry",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-frontier-studies.js",
      chapters: [
        { id: "pythagorean-comma-tuning", tier: "hs", isExtra: true, title: "Pythagorean Comma & 12-TET", icon: "🎹", prompt: "Stack 12 pure fifths (3/2)¹² vs 7 octaves 2⁷ and hear why pianos must temper rational fifths!", formula: "(3/2)^12 / 2^7 = 531441 / 524288", keywords: "pythagorean comma tuning music 12-tet" },
        { id: "gear-ratio-farey-design", tier: "ug", isExtra: true, title: "Clockwork Gear-Ratio Design", icon: "⚙️", prompt: "Pick prime tooth counts N₁/N₂ along the Stern-Brocot tree to synthesize any target gear ratio!", formula: "ratio = (N1 * N3) / (N2 * N4)", keywords: "gear ratio compound train farey" },
        { id: "antikythera-metonic-ratios", tier: "hs", isExtra: true, title: "Antikythera Lunar Gear Ratios", icon: "🏛️", prompt: "Couple the 254-tooth sidereal moon gear and 19-year Metonic dial (235 synodic months)!", formula: "254 - 19 = 235 synodic months", keywords: "antikythera metonic lunar gear" },
        { id: "apery-zeta3-irrationality", tier: "phd", isExtra: true, title: "Apéry's ζ(3) Approximants", icon: "💎", prompt: "Step n = 1..5 in Apéry's miracle recurrence and watch |ζ(3) − aₙ/bₙ| beat 1/bₙ^(1+0.08)!", formula: "zeta(3) = sum 1/n^3, |zeta(3)-p/q| < q^(-1-delta)", keywords: "apery zeta 3 irrationality measure" },
        { id: "japanese-temple-sangaku", tier: "ug", isExtra: true, title: "Sangaku Kiss-Circle Curvatures", icon: "🏮", prompt: "Adjust initial integer curvatures (k₁, k₂, k₃) in Descartes' formula to generate an Apollonian gasket!", formula: "(k1+k2+k3+k4)^2 = 2(k1^2+k2^2+k3^2+k4^2)", keywords: "sangaku descartes apollonian circle curvature" },
        { id: "leap-year-continued-fraction", tier: "7-12", isExtra: true, title: "Calendar & Leap-Year Fractions", icon: "📅", prompt: "Test Julian (1/4), Gregorian (97/400), and Persian (8/33) leap cycles against 0.24219 days/yr!", formula: "365.24219 = 365 + [0; 4, 7, 1, 3, ...]", keywords: "leap year calendar continued fraction" },
        { id: "stern-diatomic-challenge", tier: "ms", isExtra: true, title: "Stern-Calkin Challenge Lab", icon: "🏆", prompt: "Climb UP or DOWN the Calkin-Wilf tree to hit a target fraction in the fewest binary moves!", formula: "(p,q) -> (p, p+q) or (p+q, q)", keywords: "challenge calkin wilf stern" },
        { id: "fair-cake-envy-free", tier: "3-6", isExtra: true, title: "Cut-and-Choose Cake Game", icon: "🍰", prompt: "Play I-Cut-You-Choose! Drag the knife so even a picky friend finds no slice bigger than yours!", formula: "max(cut) = min(choose) = 1/2", keywords: "envy free fair division cake game" },
        { id: "rational-billiards-unfolding", tier: "ms", isExtra: true, title: "Square Billiards & Unfolding", icon: "🎱", prompt: "Aim the cue ball at rational slope p/q vs √2 and watch unfolded lattice reflections close or fill!", formula: "slope = p/q <=> periodic billiard orbit", keywords: "billiards rational slope periodic ergodic" },
      ],
    },
  ];

  S.create({
    id: "fractions",
    title: "Pizza Picnic",
    icon: "🍕",
    subtitle: "Equal slices, number lines, area grids, Farey mediants & p-adic balls.",
    help: "Slice pizzas and fold ribbons (Ages 3–6), add fractions and percents (Ages 7–12), explore rational asymptotes and harmonic stacks (HS), build Dedekind cuts and Farey circles (UG–MS), lift p-adic roots (PhD), and discover musical tuning and Antikythera gears (Extra)!",
    units: UNITS,
    initialChapters: U1_CHAPTERS,
  });

  document.title = "Fractions · Pizza Picnic · Baby Apps";
})();
