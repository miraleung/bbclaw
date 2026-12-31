/* Logic Lab — 68 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
(() => {
  const S = window.StemStudio;
  const Eng = window.StemEngines || {};
  const C = Eng.common || {};
  const Circuits = Eng.circuits || {};
  const Algo = Eng.algo || {};
  const Prob = Eng.prob || {};

  const clamp = C.clamp || ((v, lo, hi) => Math.max(lo, Math.min(hi, v)));
  const fmt =
    C.fmt ||
    ((v, d = 2) => {
      if (typeof v === "string") return v;
      if (!Number.isFinite(v)) return "0";
      return v.toFixed(d);
    });
  const safeDiv =
    C.safeDiv ||
    ((n, d, fb = 0) => (!Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d));

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--l-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", fmt(x, 1));
      c.setAttribute("cy", fmt(y, 1));
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", fmt(x, 1));
      t.setAttribute("y", fmt(Number(y) + 5, 1));
    }
  }

  function addReadout(ctx, rows) {
    if (C.readout) {
      C.readout(ctx, rows);
      return;
    }
    ctx.readout.replaceChildren(
      ...rows.map(([label, val, color]) => {
        const vNode = ctx.E("span", { class: "stem-readout-val", text: String(val) });
        if (color) vNode.style.color = color;
        return ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          vNode,
        ]);
      }),
    );
  }

  function ctrlRow(ctx, nodes, cls = "l-ctrl-row") {
    const row = ctx.E("div", { class: cls }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (C.callout) {
      return C.callout(ctx, parent, x, y, text, {
        bg: "var(--l-card)",
        stroke: "var(--l-line)",
        color: "var(--l-ink)",
        ...opts,
      });
    }
    const g = ctx.shape(parent, "g", {});
    ctx.shape(g, "text", { x, y, "text-anchor": "middle", "font-size": opts.fontSize || 12, fill: opts.color || "var(--l-ink)" }, text);
    return { g };
  }

  function makeClickable(el, onClick, ariaLabel, pressed = null) {
    if (!el) return el;
    el.classList.add("l-clickable");
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    if (ariaLabel) el.setAttribute("aria-label", ariaLabel);
    if (pressed !== null) el.setAttribute("aria-pressed", String(Boolean(pressed)));
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      onClick(e);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        onClick(e);
      }
    });
    return el;
  }

  function svgBtn(ctx, parent, x, y, w, h, label, onClick, opts = {}) {
    const bw = Math.max(44, w);
    const bh = Math.max(44, h);
    const bx = clamp(x, 6, 634 - bw);
    const by = clamp(y, 6, 394 - bh);
    const active = Boolean(opts.active);
    const fill = opts.fill || (active ? "var(--l-on-soft)" : "var(--l-card)");
    const stroke = opts.stroke || (active ? "var(--l-on)" : "var(--l-line)");
    const ink = opts.ink || (active ? "var(--l-on-ink)" : "var(--l-ink)");
    const g = ctx.shape(parent, "g", {});
    ctx.shape(g, "rect", {
      x: fmt(bx, 1),
      y: fmt(by, 1),
      width: fmt(bw, 1),
      height: fmt(bh, 1),
      rx: opts.rx ?? 12,
      fill,
      stroke,
      "stroke-width": active ? 2.6 : 1.6,
    });
    if (opts.sub) {
      ctx.shape(
        g,
        "text",
        {
          x: fmt(bx + bw / 2, 1),
          y: fmt(by + bh * 0.42, 1),
          "text-anchor": "middle",
          "font-size": opts.fontSize || 13,
          "font-weight": 800,
          fill: ink,
        },
        label,
      );
      ctx.shape(
        g,
        "text",
        {
          x: fmt(bx + bw / 2, 1),
          y: fmt(by + bh * 0.78, 1),
          "text-anchor": "middle",
          "font-size": opts.subSize || 11,
          "font-weight": 700,
          fill: opts.subInk || "var(--l-muted)",
        },
        opts.sub,
      );
    } else {
      ctx.shape(
        g,
        "text",
        {
          x: fmt(bx + bw / 2, 1),
          y: fmt(by + bh / 2 + (opts.fontSize || 13) * 0.35, 1),
          "text-anchor": "middle",
          "font-size": opts.fontSize || 13,
          "font-weight": 800,
          fill: ink,
        },
        label,
      );
    }
    return makeClickable(g, onClick, opts.ariaLabel || label, opts.pressed ?? (active ? true : null));
  }

  function drawWire(ctx, parent, d, high, width = 4) {
    return ctx.shape(parent, "path", {
      d,
      fill: "none",
      stroke: high ? "var(--l-on)" : "var(--l-line)",
      "stroke-width": high ? width + 0.8 : width,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });
  }

  function drawGateBox(ctx, parent, cx, cy, kind, outHigh, w = 88, h = 58) {
    const g = ctx.shape(parent, "g", {});
    const stroke = outHigh ? "var(--l-on)" : "var(--l-axis)";
    const fill = outHigh ? "var(--l-on-soft)" : "var(--l-card)";
    const x = cx - w / 2;
    const y = cy - h / 2;
    ctx.shape(g, "rect", {
      x,
      y,
      width: w,
      height: h,
      rx: 14,
      fill,
      stroke,
      "stroke-width": 2.6,
    });
    const hasBubble = kind === "NAND" || kind === "NOR" || kind === "XNOR" || kind === "NOT";
    if (hasBubble) {
      ctx.shape(g, "circle", {
        cx: x + w + 7,
        cy,
        r: 6,
        fill: "var(--l-card)",
        stroke,
        "stroke-width": 2.4,
      });
    }
    ctx.shape(
      g,
      "text",
      {
        x: cx,
        y: cy + 5,
        "text-anchor": "middle",
        "font-size": 15,
        "font-weight": 900,
        fill: outHigh ? "var(--l-on-ink)" : "var(--l-ink)",
      },
      kind,
    );
    return g;
  }

  window.BabyLogicKit = {
    S,
    Eng,
    C,
    Circuits,
    Algo,
    Prob,
    clamp,
    fmt,
    safeDiv,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    callout,
    makeClickable,
    svgBtn,
    drawWire,
    drawGateBox,
  };

  // =========================================================================
  // UNIT 1 (3-6 · First Logic & Switches) — Synchronous Initial Chapters
  // =========================================================================

  // 1.1 (Ch.0 · Preserved Contract): Light Switch Gates Lab
  function mountLogicGatesLab(ctx) {
    let a = false;
    let b = false;
    let gate = "AND";
    let invert = false;

    const words = {
      AND: "Both switches must be ON.",
      OR: "At least one switch is ON.",
      XOR: "Exactly one switch is ON.",
      NAND: "On unless BOTH are ON.",
      NOR: "Both switches must be OFF.",
      XNOR: "Switches A and B match.",
      NOT: "Flips switch A to its opposite.",
    };

    const wrap = ctx.E("div", { class: "logic-ch0-wrap" });
    const svg = ctx.svg("Logic gate light circuit", "0 0 640 220");
    svg.classList.add("logic-ch0-svg");
    const tableWrap = ctx.E("div", { class: "logic-table-wrap" });
    wrap.append(svg, tableWrap);
    ctx.stage.append(wrap);

    const layer = ctx.shape(svg, "g", {});

    let btnA, btnB, btnInv, gateChipGroup;

    function evalOut(aa, bb) {
      return Circuits.evalGate ? Circuits.evalGate(gate, aa, bb, invert) : Boolean(aa && bb);
    }

    function syncControls() {
      if (btnA) {
        btnA.textContent = "A: " + (a ? "1 · On" : "0 · Off");
        btnA.setAttribute("aria-pressed", String(a));
        btnA.classList.toggle("is-active", a);
      }
      if (btnB) {
        const disabled = gate === "NOT";
        btnB.textContent = disabled ? "B: (unused)" : "B: " + (b ? "1 · On" : "0 · Off");
        btnB.setAttribute("aria-pressed", String(b));
        btnB.disabled = disabled;
        btnB.classList.toggle("is-active", !disabled && b);
      }
      if (btnInv) {
        btnInv.textContent = invert ? "NOT Bubble: ON" : "Add / remove NOT";
        btnInv.setAttribute("aria-pressed", String(invert));
        btnInv.classList.toggle("is-active", invert);
      }
    }

    function render() {
      layer.replaceChildren();
      const firstOut = Circuits.evalGate ? Circuits.evalGate(gate, a, b, false) : Boolean(a && b);
      const finalOut = evalOut(a, b);
      const singleInput = gate === "NOT";

      // Wires
      drawWire(ctx, layer, singleInput ? "M 134 110 L 258 110" : "M 134 68 L 200 68 L 200 94 L 258 94", a, 4.5);
      if (!singleInput) {
        drawWire(ctx, layer, "M 134 152 L 200 152 L 200 126 L 258 126", b, 4.5);
      }
      drawWire(ctx, layer, invert ? "M 358 110 L 400 110" : "M 358 110 L 500 110", firstOut, 4.5);
      if (invert) {
        drawWire(ctx, layer, "M 476 110 L 500 110", finalOut, 4.5);
      }

      // Switch A (interactive SVG button >= 44x44)
      svgBtn(
        ctx,
        layer,
        24,
        38,
        112,
        58,
        "Switch A",
        () => {
          a = !a;
          ctx.sfx.pop();
          render();
        },
        {
          sub: a ? "1 · ON" : "0 · OFF",
          active: a,
          fill: a ? "var(--l-on-soft)" : "var(--l-card)",
          stroke: a ? "var(--l-on)" : "var(--l-line)",
          ink: a ? "var(--l-on-ink)" : "var(--l-ink)",
          subInk: a ? "var(--l-on-ink)" : "var(--l-muted)",
          ariaLabel: "Toggle input switch A",
          pressed: a,
        },
      );

      // Switch B
      svgBtn(
        ctx,
        layer,
        24,
        122,
        112,
        58,
        "Switch B",
        () => {
          if (singleInput) return;
          b = !b;
          ctx.sfx.pop();
          render();
        },
        {
          sub: singleInput ? "Not used" : b ? "1 · ON" : "0 · OFF",
          active: !singleInput && b,
          fill: singleInput ? "var(--l-panel)" : b ? "var(--l-on-soft)" : "var(--l-card)",
          stroke: singleInput ? "var(--l-line)" : b ? "var(--l-on)" : "var(--l-line)",
          ink: singleInput ? "var(--l-muted)" : b ? "var(--l-on-ink)" : "var(--l-ink)",
          subInk: singleInput ? "var(--l-muted)" : b ? "var(--l-on-ink)" : "var(--l-muted)",
          ariaLabel: "Toggle input switch B",
          pressed: !singleInput && b,
        },
      );

      // Gate symbol
      drawGateBox(ctx, layer, 304, 110, gate, firstOut, 92, 62);

      // Optional NOT inverter gate
      if (invert) {
        const invBtn = drawGateBox(ctx, layer, 434, 110, "NOT", finalOut, 64, 50);
        makeClickable(
          invBtn,
          () => {
            invert = !invert;
            ctx.sfx.whoosh();
            render();
          },
          "Remove NOT inverter after gate",
          true,
        );
      } else {
        svgBtn(
          ctx,
          layer,
          402,
          79,
          66,
          62,
          "+NOT",
          () => {
            invert = true;
            ctx.sfx.whoosh();
            render();
          },
          {
            fontSize: 12,
            fill: "var(--l-panel)",
            stroke: "var(--l-line)",
            ink: "var(--l-muted)",
            ariaLabel: "Add NOT inverter after gate",
            pressed: false,
          },
        );
      }

      // Output Lamp
      const lampX = 556;
      const lampY = 110;
      if (finalOut) {
        ctx.shape(layer, "circle", { cx: lampX, cy: lampY, r: 46, fill: "var(--l-amber-soft)", opacity: 0.72 });
      }
      ctx.shape(layer, "circle", {
        cx: lampX,
        cy: lampY,
        r: 31,
        fill: finalOut ? "#facc15" : "var(--l-panel)",
        stroke: finalOut ? "#b45309" : "var(--l-line)",
        "stroke-width": 3,
      });
      ctx.shape(
        layer,
        "text",
        {
          x: lampX,
          y: lampY + 5,
          "text-anchor": "middle",
          "font-size": 15,
          "font-weight": 900,
          fill: finalOut ? "#422006" : "var(--l-muted)",
        },
        finalOut ? "ON" : "OFF",
      );
      ctx.shape(
        layer,
        "text",
        {
          x: lampX,
          y: lampY + 50,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: finalOut ? "var(--l-on-ink)" : "var(--l-muted)",
        },
        finalOut ? "1 · Light ON" : "0 · Resting",
      );

      // Compact 4-row truth table (preserves discoveries.cjs tbody tr contract)
      if (Circuits.buildTruthTable) {
        const tbl = Circuits.buildTruthTable(ctx, tableWrap, {
          gate,
          invert,
          a,
          b,
          outputLabel: "Light",
        });
        const bodyRows = tbl.querySelectorAll("tbody tr");
        const combos = [
          [false, false],
          [false, true],
          [true, false],
          [true, true],
        ];
        bodyRows.forEach((tr, idx) => {
          tr.setAttribute("tabindex", "0");
          tr.setAttribute("aria-label", `Set A=${combos[idx][0] ? 1 : 0}, B=${combos[idx][1] ? 1 : 0}`);
          const applyRow = () => {
            a = combos[idx][0];
            if (!singleInput) b = combos[idx][1];
            ctx.sfx.pop();
            render();
          };
          tr.addEventListener("click", applyRow);
          tr.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              applyRow();
            }
          });
        });
      }

      syncControls();
      ctx.status(
        (finalOut ? "Light ON! " : "Light off. ") + words[gate] + (invert ? " (Flipped by NOT)" : ""),
        finalOut ? "good" : "",
      );
      addReadout(ctx, [
        ["Rule", gate + (invert ? " → NOT" : ""), "var(--l-on-ink)"],
        ["Output", finalOut ? "1 · ON" : "0 · OFF", finalOut ? "var(--l-on-ink)" : "var(--l-muted)"],
      ]);
    }

    gateChipGroup = ctx.chipGroup(["AND", "OR", "XOR", "NAND", "NOR", "XNOR", "NOT"], gate, (v) => {
      gate = v;
      render();
    });
    gateChipGroup.classList.add("l-gate-chips");
    ctx.controls.append(gateChipGroup);

    btnA = ctx.btn("A: 0 · Off", () => {
      a = !a;
      ctx.sfx.pop();
      render();
    }, { pressed: false });
    btnB = ctx.btn("B: 0 · Off", () => {
      if (gate === "NOT") return;
      b = !b;
      ctx.sfx.pop();
      render();
    }, { pressed: false });
    btnInv = ctx.btn("Add / remove NOT", () => {
      invert = !invert;
      ctx.sfx.whoosh();
      render();
    }, { pressed: false });
    ctrlRow(ctx, [btnA, btnB]);
    ctrlRow(ctx, [btnInv]);

    render();
  }

  // 1.2: Two-Switch Train & Bridge (AND series vs OR parallel)
  function mountLightSwitchAndOr(ctx) {
    let mode = "AND";
    let swA = false;
    let swB = false;

    const svg = ctx.svg("Two-switch train bridge", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const cross = mode === "AND" ? swA && swB : swA || swB;

      // River & ground
      ctx.shape(layer, "rect", { x: 20, y: 274, width: 600, height: 84, rx: 14, fill: "var(--l-sky-soft)", stroke: "var(--l-line)", "stroke-width": 1.5 });
      ctx.shape(layer, "rect", { x: 20, y: 248, width: 120, height: 42, rx: 8, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 1.8 });
      ctx.shape(layer, "rect", { x: 500, y: 248, width: 120, height: 42, rx: 8, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 1.8 });

      if (mode === "AND") {
        // Series bridges A then B
        ctx.shape(layer, "rect", { x: 140, y: 256, width: 170, height: 14, rx: 6, fill: swA ? "var(--l-on)" : "var(--l-off-soft)", stroke: "var(--l-axis)", "stroke-width": 1.5, transform: swA ? "" : "rotate(-28 140 262)" });
        ctx.shape(layer, "rect", { x: 324, y: 256, width: 176, height: 14, rx: 6, fill: swB ? "var(--l-on)" : "var(--l-off-soft)", stroke: "var(--l-axis)", "stroke-width": 1.5, transform: swB ? "" : "rotate(-28 324 262)" });
        ctx.shape(layer, "text", { x: 225, y: 242, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--l-ink)" }, "Bridge A");
        ctx.shape(layer, "text", { x: 412, y: 242, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--l-ink)" }, "Bridge B");
      } else {
        // Parallel upper & lower bridges
        ctx.shape(layer, "rect", { x: 146, y: 214, width: 348, height: 14, rx: 6, fill: swA ? "var(--l-on)" : "var(--l-off-soft)", stroke: "var(--l-axis)", "stroke-width": 1.5, transform: swA ? "" : "rotate(-16 146 220)" });
        ctx.shape(layer, "rect", { x: 146, y: 274, width: 348, height: 14, rx: 6, fill: swB ? "var(--l-on)" : "var(--l-off-soft)", stroke: "var(--l-axis)", "stroke-width": 1.5, transform: swB ? "" : "rotate(-16 146 280)" });
        ctx.shape(layer, "text", { x: 320, y: 204, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--l-ink)" }, "Top Track A");
        ctx.shape(layer, "text", { x: 320, y: 308, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--l-ink)" }, "Bottom Track B");
      }

      // Train position
      const trainX = cross ? 548 : 80;
      const trainY = mode === "OR" && !swA && swB && cross ? 250 : 226;
      ctx.shape(layer, "rect", { x: trainX - 34, y: trainY - 22, width: 68, height: 34, rx: 10, fill: cross ? "var(--l-on-soft)" : "var(--l-card)", stroke: cross ? "var(--l-on)" : "var(--l-axis)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: trainX, y: trainY, "text-anchor": "middle", "font-size": 18, fill: "var(--l-ink)" }, "🚂");

      // Interactive switch cards
      svgBtn(ctx, layer, 96, 44, 180, 68, "Switch A", () => { swA = !swA; ctx.sfx.pop(); render(); }, {
        sub: swA ? "Closed (1)" : "Open (0)",
        active: swA,
        ariaLabel: "Toggle bridge switch A",
        pressed: swA,
      });
      svgBtn(ctx, layer, 364, 44, 180, 68, "Switch B", () => { swB = !swB; ctx.sfx.pop(); render(); }, {
        sub: swB ? "Closed (1)" : "Open (0)",
        active: swB,
        ariaLabel: "Toggle bridge switch B",
        pressed: swB,
      });

      callout(ctx, layer, 320, 148, mode === "AND" ? "Series (A AND B): BOTH bridges needed!" : "Parallel (A OR B): EITHER track works!", {
        fontSize: 13,
        bg: cross ? "var(--l-on-soft)" : "var(--l-panel)",
        color: cross ? "var(--l-on-ink)" : "var(--l-ink)",
      });

      ctx.status(cross ? "Toot-toot! Train rolled safely to the station!" : "Bridge gap ahead — flip the right switch!", cross ? "good" : "");
      addReadout(ctx, [
        ["Track Rule", mode === "AND" ? "Series (AND)" : "Parallel (OR)"],
        ["Switches", `A=${swA ? 1 : 0}, B=${swB ? 1 : 0}`],
        ["Train", cross ? "Arrived!" : "Waiting", cross ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["AND", "Series (AND)"], ["OR", "Parallel (OR)"]], "AND", (v) => {
        mode = v;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Flip A", () => { swA = !swA; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip B", () => { swB = !swB; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 1.3: Opposite Magic Door (NOT & Double Negation)
  function mountSecretDoorNotFlip(ctx) {
    let input = false;
    let notCount = 1;

    const svg = ctx.svg("NOT inverter chain door", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      let cur = input;
      const states = [cur];
      for (let i = 0; i < notCount; i++) {
        cur = !cur;
        states.push(cur);
      }
      const unlocked = cur;

      // Key input switch
      svgBtn(ctx, layer, 24, 152, 108, 72, "Key", () => { input = !input; ctx.sfx.pop(); render(); }, {
        sub: input ? "1 · ON" : "0 · OFF",
        active: input,
        ariaLabel: "Flip starting key signal",
        pressed: input,
      });

      const startX = 132;
      const endX = 486;
      const span = endX - startX;
      const step = span / (notCount + 1);

      let prevX = startX;
      for (let i = 0; i < notCount; i++) {
        const cx = startX + step * (i + 1);
        drawWire(ctx, layer, `M ${prevX} 188 L ${cx - 32} 188`, states[i], 5);
        drawGateBox(ctx, layer, cx, 188, "NOT", states[i + 1], 62, 50);
        callout(ctx, layer, cx, 248, states[i + 1] ? "Flips → 1" : "Flips → 0", { fontSize: 11 });
        prevX = cx + 38;
      }
      drawWire(ctx, layer, `M ${prevX} 188 L 494 188`, unlocked, 5);

      // Castle door
      ctx.shape(layer, "rect", {
        x: 494,
        y: 114,
        width: 118,
        height: 152,
        rx: 20,
        fill: unlocked ? "var(--l-on-soft)" : "var(--l-panel)",
        stroke: unlocked ? "var(--l-on)" : "var(--l-axis)",
        "stroke-width": 3,
      });
      ctx.shape(layer, "text", { x: 553, y: 184, "text-anchor": "middle", "font-size": 36, fill: "var(--l-ink)" }, unlocked ? "🔓" : "🔒");
      ctx.shape(layer, "text", { x: 553, y: 234, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: unlocked ? "var(--l-on-ink)" : "var(--l-muted)" }, unlocked ? "OPEN!" : "LOCKED");

      const expr = "¬".repeat(notCount) + (input ? "1" : "0") + " = " + (unlocked ? "1" : "0");
      callout(ctx, layer, 320, 62, expr, { fontSize: 16 });

      ctx.status(
        notCount % 2 === 0
          ? `${notCount} NOT gates cancel out! Output matches the key.`
          : `${notCount} NOT gate${notCount > 1 ? "s" : ""} flip the key to its opposite!`,
        unlocked ? "good" : "",
      );
      addReadout(ctx, [
        ["Key Signal", input ? "1 · ON" : "0 · OFF"],
        ["NOT Bubbles", String(notCount)],
        ["Door", unlocked ? "Unlocked (1)" : "Locked (0)", unlocked ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Flip Key", () => { input = !input; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("−1 NOT", () => { notCount = Math.max(0, notCount - 1); ctx.sfx.whoosh(); render(); }),
      ctx.btn("+1 NOT", () => { notCount = Math.min(4, notCount + 1); ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 1.4: Sorting Hats & Toy Venn Rings
  function mountSortingHatsVenn(ctx) {
    let rule = "AND";
    const toys = [
      { id: 0, name: "Strawberry", icon: "🍓", red: true, round: false, x: 110, y: 332 },
      { id: 1, name: "Apple", icon: "🍎", red: true, round: true, x: 250, y: 332 },
      { id: 2, name: "Blueball", icon: "🫐", red: false, round: true, x: 390, y: 332 },
      { id: 3, name: "Star", icon: "⭐", red: false, round: false, x: 530, y: 332 },
    ];

    const svg = ctx.svg("Toy Venn rings sorting", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    function matches(t) {
      if (rule === "AND") return t.red && t.round;
      if (rule === "OR") return t.red || t.round;
      if (rule === "ONLY_RED") return t.red && !t.round;
      return !t.red && !t.round;
    }

    function inRedRing(x, y) {
      return Math.hypot(x - 245, y - 165) <= 118;
    }
    function inRoundRing(x, y) {
      return Math.hypot(x - 395, y - 165) <= 118;
    }

    function snapToy(t) {
      // Snap neatly or leave where placed inside viewBox
      t.x = clamp(t.x, 42, 598);
      t.y = clamp(t.y, 44, 358);
    }

    const toyHandles = toys.map((t) =>
      ctx.handle(handleLayer, t.x, t.y, {
        color: t.red ? "#dc2626" : "#0284c7",
        r: 18,
        hitR: 25,
        label: t.icon,
        pulse: t.id === 1,
        attrs: { "aria-label": `Drag ${t.name}` },
        onDrag: {
          onMove: (px, py) => {
            t.x = clamp(px, 42, 598);
            t.y = clamp(py, 44, 358);
            render();
          },
          onEnd: () => {
            snapToy(t);
            ctx.sfx.pop();
            render();
          },
        },
      }),
    );

    function render() {
      layer.replaceChildren();
      const highlightAnd = rule === "AND";
      const highlightOr = rule === "OR";

      ctx.shape(layer, "circle", {
        cx: 245,
        cy: 165,
        r: 118,
        fill: highlightOr || rule === "ONLY_RED" ? "var(--l-coral-soft)" : "var(--l-panel)",
        opacity: 0.6,
        stroke: "var(--l-coral)",
        "stroke-width": 3,
      });
      ctx.shape(layer, "circle", {
        cx: 395,
        cy: 165,
        r: 118,
        fill: highlightOr ? "var(--l-sky-soft)" : "var(--l-panel)",
        opacity: 0.55,
        stroke: "var(--l-sky)",
        "stroke-width": 3,
      });
      if (highlightAnd) {
        ctx.shape(layer, "ellipse", { cx: 320, cy: 165, rx: 42, ry: 92, fill: "var(--l-on-soft)", opacity: 0.85, stroke: "var(--l-on)", "stroke-width": 2.4 });
      }

      callout(ctx, layer, 175, 48, "RED", { fontSize: 13, color: "var(--l-coral-ink)" });
      callout(ctx, layer, 465, 48, "ROUND", { fontSize: 13, color: "var(--l-sky-ink)" });
      callout(ctx, layer, 320, 165, "BOTH", { fontSize: 11, color: "var(--l-on-ink)" });

      let correctCount = 0;
      toys.forEach((t) => {
        const insideR = inRedRing(t.x, t.y);
        const insideO = inRoundRing(t.x, t.y);
        const rightSpot = insideR === t.red && insideO === t.round;
        if (rightSpot) correctCount++;
        moveHandle(toyHandles[t.id], t.x, t.y, rightSpot ? "var(--l-on)" : "var(--l-amber)");
        const badge = matches(t) ? "★" : "";
        if (badge) {
          ctx.shape(layer, "text", { x: t.x + 20, y: t.y - 16, "font-size": 14, "font-weight": 900, fill: "var(--l-amber)" }, badge);
        }
      });

      const ruleLabels = {
        AND: "Red AND Round (🍎)",
        OR: "Red OR Round (🍓 🍎 🫐)",
        ONLY_RED: "Red AND NOT Round (🍓)",
        NEITHER: "NOT Red AND NOT Round (⭐)",
      };
      ctx.status(
        correctCount === 4
          ? `All 4 toys sorted! ${ruleLabels[rule]}`
          : `Drag each toy into its right ring (${correctCount}/4 sorted).`,
        correctCount === 4 ? "good" : "",
      );
      addReadout(ctx, [
        ["Sorted", `${correctCount} / 4`, correctCount === 4 ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
        ["Spotlight", ruleLabels[rule]],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["AND", "Red ∧ Round"],
          ["OR", "Red ∨ Round"],
          ["ONLY_RED", "Red ∧ ¬Round"],
          ["NEITHER", "¬Red ∧ ¬Round"],
        ],
        "AND",
        (v) => {
          rule = v;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Auto-Sort Rings", () => {
        toys[0].x = 185; toys[0].y = 165;
        toys[1].x = 320; toys[1].y = 165;
        toys[2].x = 455; toys[2].y = 165;
        toys[3].x = 550; toys[3].y = 330;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 1.5: Raincoat Promise (P -> Q)
  function mountIfThenRaincoat(ctx) {
    let raining = true;
    let coat = true;

    const svg = ctx.svg("If it rains then wear raincoat", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const promiseKept = !raining || coat;

      // Sky & character card
      ctx.shape(layer, "rect", {
        x: 34,
        y: 26,
        width: 572,
        height: 224,
        rx: 20,
        fill: raining ? "var(--l-sky-soft)" : "var(--l-amber-soft)",
        stroke: "var(--l-line)",
        "stroke-width": 2,
      });

      ctx.shape(layer, "text", { x: 160, y: 120, "text-anchor": "middle", "font-size": 60, fill: "var(--l-ink)" }, raining ? "🌧️" : "☀️");
      ctx.shape(layer, "text", { x: 160, y: 170, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--l-ink)" }, raining ? "P = True (Raining)" : "P = False (Sunny)");

      ctx.shape(layer, "text", { x: 320, y: 132, "text-anchor": "middle", "font-size": 34, "font-weight": 900, fill: "var(--l-ink)" }, "⇒");

      ctx.shape(layer, "text", { x: 470, y: 120, "text-anchor": "middle", "font-size": 60, fill: "var(--l-ink)" }, coat ? "🧥" : "👕");
      ctx.shape(layer, "text", { x: 470, y: 170, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--l-ink)" }, coat ? "Q = True (Coat On)" : "Q = False (T-Shirt)");

      ctx.shape(layer, "rect", {
        x: 120,
        y: 196,
        width: 400,
        height: 40,
        rx: 12,
        fill: promiseKept ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        stroke: promiseKept ? "var(--l-on)" : "var(--l-coral)",
        "stroke-width": 2,
      });
      ctx.shape(
        layer,
        "text",
        {
          x: 320,
          y: 221,
          "text-anchor": "middle",
          "font-size": 15,
          "font-weight": 900,
          fill: promiseKept ? "var(--l-on-ink)" : "var(--l-coral-ink)",
        },
        promiseKept
          ? raining
            ? "Promise Kept! (Dry in the rain)"
            : "Promise Kept! (Sunny day, rule wasn't broken)"
          : "Promise BROKEN! (Raining with no raincoat)",
      );

      svgBtn(ctx, layer, 76, 276, 210, 74, "Toggle Weather (P)", () => { raining = !raining; ctx.sfx.pop(); render(); }, {
        sub: raining ? "Raining (True)" : "Sunny (False)",
        active: raining,
        pressed: raining,
      });
      svgBtn(ctx, layer, 354, 276, 210, 74, "Toggle Coat (Q)", () => { coat = !coat; ctx.sfx.pop(); render(); }, {
        sub: coat ? "Raincoat (True)" : "No Coat (False)",
        active: coat,
        pressed: coat,
      });

      ctx.status(promiseKept ? "P → Q is TRUE (promise kept)." : "P → Q is FALSE! Only T → F breaks the promise.", promiseKept ? "good" : "warn");
      addReadout(ctx, [
        ["Weather P", raining ? "T (Rain)" : "F (Sun)"],
        ["Coat Q", coat ? "T (Coat)" : "F (Shirt)"],
        ["P → Q", promiseKept ? "TRUE (1)" : "FALSE (0)", promiseKept ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Rain / Sun (P)", () => { raining = !raining; ctx.sfx.pop(); render(); }),
      ctx.btn("Coat On / Off (Q)", () => { coat = !coat; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 1.6: All vs Some Cookie Jars (Quantifiers)
  function mountAllVsSomeCookies(ctx) {
    const jars = [true, true, false, true]; // true = chocolate chip, false = plain
    let claim = "ALL";

    const svg = ctx.svg("Cookie jar quantifier explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function evalClaim() {
      if (claim === "ALL") return jars.every(Boolean);
      if (claim === "SOME") return jars.some(Boolean);
      if (claim === "NONE") return jars.every((v) => !v);
      return !jars.every(Boolean); // NOT_ALL
    }

    function render() {
      layer.replaceChildren();
      const chocoCount = jars.filter(Boolean).length;
      const holds = evalClaim();

      jars.forEach((hasChoco, i) => {
        const x = 44 + i * 144;
        const y = 96;
        const g = svgBtn(
          ctx,
          layer,
          x,
          y,
          120,
          164,
          "",
          () => {
            jars[i] = !jars[i];
            ctx.sfx.pop();
            render();
          },
          {
            active: hasChoco,
            ariaLabel: `Toggle cookie jar ${i + 1}: ${hasChoco ? "Chocolate" : "Plain"}`,
            pressed: hasChoco,
          },
        );
        ctx.shape(g, "text", { x: x + 60, y: y + 34, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: hasChoco ? "var(--l-on-ink)" : "var(--l-ink)", "pointer-events": "none" }, `Jar ${i + 1}`);
        ctx.shape(g, "text", { x: x + 60, y: y + 92, "text-anchor": "middle", "font-size": 34, fill: "var(--l-ink)", "pointer-events": "none" }, hasChoco ? "🍪" : "⭕");
        ctx.shape(g, "text", { x: x + 60, y: y + 140, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: hasChoco ? "var(--l-on-ink)" : "var(--l-muted)", "pointer-events": "none" }, hasChoco ? "Choco" : "Plain");
      });

      const texts = {
        ALL: "ALL jars have chocolate cookies (∀x Choco(x))",
        SOME: "SOME jar has a chocolate cookie (∃x Choco(x))",
        NONE: "NO jars have chocolate cookies (∀x ¬Choco(x))",
        NOT_ALL: "NOT ALL jars have chocolate (∃x ¬Choco(x))",
      };
      ctx.shape(layer, "rect", {
        x: 44,
        y: 290,
        width: 552,
        height: 62,
        rx: 16,
        fill: holds ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        stroke: holds ? "var(--l-on)" : "var(--l-coral)",
        "stroke-width": 2,
      });
      ctx.shape(layer, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: holds ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, texts[claim]);
      ctx.shape(layer, "text", { x: 320, y: 339, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: holds ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, holds ? "TRUE for these 4 jars!" : "FALSE — tap a jar to test!");

      ctx.status(holds ? "Claim is TRUE! Notice how 1 counterexample flips ALL." : "Claim is FALSE! Tap any jar to change its cookie.", holds ? "good" : "warn");
      addReadout(ctx, [
        ["Choco Jars", `${chocoCount} / 4`],
        ["Statement", claim],
        ["Truth", holds ? "TRUE (1)" : "FALSE (0)", holds ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["ALL", "ALL (∀)"],
          ["SOME", "SOME (∃)"],
          ["NONE", "NONE (¬∃)"],
          ["NOT_ALL", "NOT ALL"],
        ],
        "ALL",
        (v) => {
          claim = v;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Fill All 🍪", () => { jars.fill(true); ctx.sfx.win(); render(); }),
      ctx.btn("Empty All", () => { jars.fill(false); ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 1.7: Pattern Rule Detectives
  function mountPatternRuleDetectives(ctx) {
    let op = "AND";
    let needBlue = true;
    let negateSecond = false;

    const creatures = [
      { name: "Blue Star", icon: "🔷", blue: true, star: true },
      { name: "Gold Star", icon: "⭐", blue: false, star: true },
      { name: "Blue Ball", icon: "🔵", blue: true, star: false },
      { name: "Red Heart", icon: "❤️", blue: false, star: false },
    ];

    const svg = ctx.svg("Robot rule filter conveyor", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function passes(c) {
      const p1 = needBlue ? c.blue : !c.blue;
      const p2 = negateSecond ? !c.star : c.star;
      if (op === "AND") return p1 && p2;
      if (op === "OR") return p1 || p2;
      return p1 !== p2;
    }

    function render() {
      layer.replaceChildren();
      const ruleStr = `(${needBlue ? "Blue" : "NOT Blue"}) ${op} (${negateSecond ? "NOT Star" : "Star"})`;
      callout(ctx, layer, 320, 44, "Gate Rule: " + ruleStr, { fontSize: 14.5 });

      let passCount = 0;
      creatures.forEach((c, i) => {
        const ok = passes(c);
        if (ok) passCount++;
        const x = 38 + i * 146;
        ctx.shape(layer, "rect", {
          x,
          y: 96,
          width: 126,
          height: 172,
          rx: 18,
          fill: ok ? "var(--l-on-soft)" : "var(--l-panel)",
          stroke: ok ? "var(--l-on)" : "var(--l-line)",
          "stroke-width": ok ? 2.8 : 1.5,
        });
        ctx.shape(layer, "text", { x: x + 63, y: 158, "text-anchor": "middle", "font-size": 40, fill: "var(--l-ink)" }, c.icon);
        ctx.shape(layer, "text", { x: x + 63, y: 196, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-ink)" }, c.name);
        ctx.shape(layer, "text", { x: x + 63, y: 242, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: ok ? "var(--l-on-ink)" : "var(--l-muted)" }, ok ? "✅ PASS" : "⛔ STOP");
      });

      svgBtn(ctx, layer, 76, 300, 224, 62, "Flip Trait 1", () => { needBlue = !needBlue; ctx.sfx.pop(); render(); }, {
        sub: needBlue ? "Blue" : "NOT Blue",
        active: needBlue,
      });
      svgBtn(ctx, layer, 340, 300, 224, 62, "Flip Trait 2", () => { negateSecond = !negateSecond; ctx.sfx.pop(); render(); }, {
        sub: negateSecond ? "NOT Star" : "Star",
        active: !negateSecond,
      });

      ctx.status(`${passCount} of 4 creatures pass the detective rule!`, passCount > 0 ? "good" : "");
      addReadout(ctx, [
        ["Combiner", op],
        ["Passing", `${passCount} / 4`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["AND", "AND"], ["OR", "OR"], ["XOR", "XOR"]], "AND", (v) => {
        op = v;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Flip Trait 1", () => { needBlue = !needBlue; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip Trait 2", () => { negateSecond = !negateSecond; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 1.8: Truth Value Balance Scale
  function mountTruthBalanceScale(ctx) {
    let leftA = true;
    let leftB = false;
    let op = "AND";
    let rightVal = true;

    const svg = ctx.svg("Truth value balance scale", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function leftRes() {
      return Circuits.evalGate ? Circuits.evalGate(op, leftA, leftB, false) : leftA && leftB;
    }

    function render() {
      layer.replaceChildren();
      const lv = leftRes() ? 1 : 0;
      const rv = rightVal ? 1 : 0;
      const diff = rv - lv; // +1 right heavier, -1 left heavier, 0 balanced
      const angle = diff * 11;

      // Fulcrum
      ctx.shape(layer, "polygon", { points: "320,234 290,320 350,320", fill: "var(--l-amber)", stroke: "var(--l-ink)", "stroke-width": 2 });
      const beam = ctx.shape(layer, "g", { transform: `rotate(${angle} 320 234)` });
      ctx.shape(beam, "line", { x1: 110, y1: 234, x2: 530, y2: 234, stroke: "var(--l-ink)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(beam, "rect", { x: 64, y: 170, width: 132, height: 58, rx: 14, fill: lv ? "var(--l-on-soft)" : "var(--l-panel)", stroke: "var(--l-on)", "stroke-width": 2 });
      ctx.shape(beam, "text", { x: 130, y: 204, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--l-ink)" }, `${leftA ? 1 : 0} ${op} ${leftB ? 1 : 0} = ${lv}`);

      ctx.shape(beam, "rect", { x: 444, y: 170, width: 132, height: 58, rx: 14, fill: rv ? "var(--l-sky-soft)" : "var(--l-panel)", stroke: "var(--l-sky)", "stroke-width": 2 });
      ctx.shape(beam, "text", { x: 510, y: 204, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--l-ink)" }, `Target = ${rv}`);

      svgBtn(ctx, layer, 66, 44, 144, 62, "Flip Left A", () => { leftA = !leftA; ctx.sfx.pop(); render(); }, { sub: leftA ? "1 (True)" : "0 (False)", active: leftA });
      svgBtn(ctx, layer, 232, 44, 144, 62, "Flip Left B", () => { leftB = !leftB; ctx.sfx.pop(); render(); }, { sub: leftB ? "1 (True)" : "0 (False)", active: leftB });
      svgBtn(ctx, layer, 430, 44, 144, 62, "Flip Target", () => { rightVal = !rightVal; ctx.sfx.pop(); render(); }, { sub: rightVal ? "1 (True)" : "0 (False)", active: rightVal });

      const balanced = lv === rv;
      callout(ctx, layer, 320, 356, balanced ? "BALANCED! Left truth equals Right truth!" : "Tilted — adjust A, B, or Target to balance!", {
        fontSize: 13.5,
        bg: balanced ? "var(--l-on-soft)" : "var(--l-amber-soft)",
        color: balanced ? "var(--l-on-ink)" : "var(--l-amber-ink)",
      });

      ctx.status(balanced ? "Scale balanced! Both sides have the same truth value." : "Scale tilted! Try matching 0 or 1 on both pans.", balanced ? "good" : "");
      addReadout(ctx, [
        ["Left Pan", `${lv} (${lv ? "True" : "False"})`],
        ["Right Pan", `${rv} (${rv ? "True" : "False"})`],
        ["Status", balanced ? "Equal (=)" : "Unequal (≠)", balanced ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["AND", "AND"], ["OR", "OR"], ["XOR", "XOR"]], "AND", (v) => {
        op = v;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Flip A", () => { leftA = !leftA; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip B", () => { leftB = !leftB; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip Target", () => { rightVal = !rightVal; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  const unit1Chapters = [
    {
      id: "logic-gates-lab",
      tier: "3-6",
      icon: "💡",
      title: "Light Switch Gates Lab",
      prompt: "Flip switches A and B, choose a logic gate, and watch the lamp and truth table respond!",
      speech: {
        en: "Flip switches A and B, pick a logic gate, and see when the little lamp turns on!",
        fr: "Bascule les interrupteurs A et B, choisis une porte logique et regarde la lampe s'allumer !",
        zh: "拨动开关A和B，选择一个逻辑门，看看小灯泡什么时候会亮起来！",
        yue: "撥動開關A同B，揀一個邏輯門，睇下盞燈泡幾時會著啦！",
      },
      biggerIdea: {
        summary:
          "Logic gates are tiny decision makers that turn input switches (1 = on, 0 = off) into one clear output light. AND needs both switches on; OR needs at least one; XOR needs only one!",
        formula: "AND: A∧B | OR: A∨B | XOR: A⊕B | NAND: ¬(A∧B) | NOR: ¬(A∨B) | XNOR: A↔B | NOT: ¬A",
        note: "Adding a NOT bubble after any gate flips its truth table column upside down.",
      },
      mount: (ctx) => mountLogicGatesLab(wrapCtx(ctx)),
    },
    {
      id: "light-switch-and-or",
      tier: "3-6",
      icon: "🚂",
      title: "Two-Switch Train Bridge",
      prompt: "Flip bridges A and B in Series (AND) or Parallel (OR) so the toy train reaches the station!",
      speech: {
        en: "Flip bridge switches A and B to guide the toy train safely across the river!",
        fr: "Bascule les ponts A et B en série ou en parallèle pour faire passer le petit train !",
        zh: "切换串联与门桥梁或并联或门轨道，让小火车安全开到车站！",
        yue: "切換串聯橋或者並聯路軌，等架火車仔安全過河到站！",
      },
      biggerIdea: {
        summary:
          "Series bridges are an AND rule: both gaps must close for the train to cross. Parallel tracks are an OR rule: closing either track creates a safe path!",
        formula: "Series = A ∧ B   |   Parallel = A ∨ B",
        note: "Real electrical switches and railway blocks use series and parallel wiring for safety.",
      },
      mount: (ctx) => mountLightSwitchAndOr(wrapCtx(ctx)),
    },
    {
      id: "secret-door-not-flip",
      tier: "3-6",
      icon: "🔐",
      title: "Opposite Magic Door",
      prompt: "Flip the key and stack NOT bubbles to unlock the castle door—spot what two NOTs do!",
      speech: {
        en: "Flip the key and stack NOT bubbles to see how double opposites cancel out!",
        fr: "Inverse la clé et empile des portes NON pour voir deux contraires s'annuler !",
        zh: "拨动钥匙并增减非门气泡，看看两个相反翻转为什么会变回原来的样子！",
        yue: "撥動鎖匙再加減非門氣泡，睇下兩個相反點解會變返原本咁！",
      },
      biggerIdea: {
        summary:
          "Every NOT gate flips 1 to 0 and 0 to 1. Flipping twice brings you right back where you started—just like turning around twice!",
        formula: "¬0 = 1,  ¬1 = 0,  ¬(¬A) = A",
        note: "An even number of NOT inverters preserves the signal; an odd number flips it.",
      },
      mount: (ctx) => mountSecretDoorNotFlip(wrapCtx(ctx)),
    },
    {
      id: "sorting-hats-venn",
      tier: "3-6",
      icon: "⭕",
      title: "Sorting Toy Venn Rings",
      prompt: "Drag each toy into the Red ring, the Round ring, the middle overlap, or outside both!",
      speech: {
        en: "Drag every toy into the Red ring, the Round ring, or the middle where both rules meet!",
        fr: "Glisse chaque jouet dans le cercle Rouge, le cercle Rond ou au milieu !",
        zh: "把每个玩具拖进红色圈、圆形圈，或者同时满足两者的中间交集里！",
        yue: "將每件玩具拖入紅色圈、圓形圈，或者中間重疊嗰格！",
      },
      biggerIdea: {
        summary:
          "Venn rings sort objects by rules. The overlap holds items that are BOTH Red AND Round; the two rings together hold items that are Red OR Round!",
        formula: "A ∩ B = {x : x ∈ A ∧ x ∈ B}   |   A ∪ B = {x : x ∈ A ∨ x ∈ B}",
        note: "Anything outside both rings obeys NOT Red AND NOT Round.",
      },
      mount: (ctx) => mountSortingHatsVenn(wrapCtx(ctx)),
    },
    {
      id: "if-then-raincoat",
      tier: "3-6",
      icon: "☔",
      title: "Raincoat Promise (P → Q)",
      prompt: "Switch rain and raincoat on or off to discover the ONE way an If-Then promise gets broken!",
      speech: {
        en: "Test rain and raincoat switches to see when an If-Then promise stays true or breaks!",
        fr: "Teste la pluie et l'imperméable pour voir quand la promesse Si-Alors est brisée !",
        zh: "切换下雨和穿雨衣，找出“如果下雨就穿雨衣”的承诺唯一会被打破的情况！",
        yue: "切換落雨同著雨褸，搵出「如果落雨就著雨褸」唯一會破功嘅情況！",
      },
      biggerIdea: {
        summary:
          "If it rains, wear a raincoat! On sunny days you didn't break the promise either way—only raining WITHOUT a raincoat breaks If-Then.",
        formula: "P → Q  ≡  ¬P ∨ Q   (False only when P = T and Q = F)",
        note: "When P is false, P → Q is vacuously true because no rain triggered the promise.",
      },
      mount: (ctx) => mountIfThenRaincoat(wrapCtx(ctx)),
    },
    {
      id: "all-vs-some-cookies",
      tier: "3-6",
      icon: "🍪",
      title: "All vs Some Cookie Jars",
      prompt: "Tap cookie jars to swap chocolate and plain cookies—test ALL, SOME, NONE, and NOT ALL!",
      speech: {
        en: "Tap the cookie jars to see how one single jar can prove SOME or disprove ALL!",
        fr: "Touche les bocaux pour voir comment un seul biscuit prouve Quelques ou contredit Tous !",
        zh: "点一点饼干罐，看看为什么只要一个例外就能推翻“全部”，却能证明“至少有一个”！",
        yue: "撳下餅乾罐，睇下點解只要一個反例就推翻「全部」，但足以證明「有啲」！",
      },
      biggerIdea: {
        summary:
          "ALL is strict—one plain jar breaks it! SOME is easygoing—just one chocolate cookie jar makes SOME true.",
        formula: "¬(∀x P(x)) ≡ ∃x ¬P(x)   |   ¬(∃x P(x)) ≡ ∀x ¬P(x)",
        note: "Swapping ALL ↔ SOME with negation is the quantifier version of De Morgan's Law.",
      },
      mount: (ctx) => mountAllVsSomeCookies(wrapCtx(ctx)),
    },
    {
      id: "pattern-rule-detectives",
      tier: "3-6",
      icon: "🕵️",
      title: "Rule Detective Locks",
      prompt: "Set the robot detective's logic rule and watch which shapes pass or stop at the gate!",
      speech: {
        en: "Build a detective rule with AND, OR, XOR, and NOT to filter which shapes pass the gate!",
        fr: "Construis une règle de détective avec ET, OU, OU exclusif et NON pour filtrer les formes !",
        zh: "用“并且、或者、异或、非”组合侦探规则，看看哪些图形能通过检查门！",
        yue: "用「同埋、或者、異或、非」組合偵探規則，睇下邊啲圖形過到關！",
      },
      biggerIdea: {
        summary:
          "Combining simple color and shape checks with AND, OR, and NOT lets computers filter millions of items in a snap.",
        formula: "Filter(x) = Trait₁(x) ⊗ Trait₂(x)",
        note: "Search bars, spam filters, and game triggers all run on combinations of Boolean predicates.",
      },
      mount: (ctx) => mountPatternRuleDetectives(wrapCtx(ctx)),
    },
    {
      id: "truth-balance-scale",
      tier: "3-6",
      icon: "⚖️",
      title: "Truth Balance Scale",
      prompt: "Flip A, B, and Target until the left logic pan and right truth weight balance level!",
      speech: {
        en: "Flip the switches and target weight to balance the truth scale level!",
        fr: "Bascule les interrupteurs et le poids cible pour équilibrer la balance de vérité !",
        zh: "拨动开关和右边目标砝码，让天平两边的真假值相等并保持水平！",
        yue: "撥動開關同右邊目標砝碼，令天平兩邊嘅真假值相等保持平衡！",
      },
      biggerIdea: {
        summary:
          "When two logical sides produce the exact same truth value—both 1 or both 0—they are equivalent, and the scale balances flat!",
        formula: "P ≡ Q   ⟺   (P ↔ Q) = 1",
        note: "Equivalence (↔) is the equals sign of logic.",
      },
      mount: (ctx) => mountTruthBalanceScale(wrapCtx(ctx)),
    },
  ];

  window.BabyLogicUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-first-logic",
      level: "3-6",
      course: "First Logic & Switches",
      title: "Unit 1 · Switches, Rules & Venn Rings",
      shortTitle: "Unit 1 · Switches",
      icon: "💡",
      script: "units/u1-first-logic.js",
      chapters: unit1Chapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
      })),
    },
    {
      id: "u2-boolean-circuits",
      level: "7-12",
      course: "Boolean Logic & Digital Puzzles",
      title: "Unit 2 · Truth Tables, De Morgan & Adders",
      shortTitle: "Unit 2 · Circuits",
      icon: "🔌",
      script: "units/u2-boolean-circuits.js",
      chapters: [
        { id: "truth-table-builder", tier: "7-12", title: "Truth Table Builder", icon: "📋", prompt: "Toggle the 4 output bits to invent any of the 16 Boolean rules!", formula: "2^(2^2) = 16 binary functions" },
        { id: "demorgan-bubble-push", tier: "7-12", title: "De Morgan Bubble Push", icon: "🔄", prompt: "Push the NOT bubble through AND or OR gates and watch the symbol flip!", formula: "¬(A∧B) ≡ ¬A∨¬B  |  ¬(A∨B) ≡ ¬A∧¬B" },
        { id: "binary-half-adder", tier: "7-12", title: "Binary Half-Adder", icon: "➕", prompt: "Flip bits A and B to add binary digits with an XOR Sum and AND Carry!", formula: "Sum = A ⊕ B,  Carry = A ∧ B" },
        { id: "mux-2-to-1", tier: "7-12", title: "2-to-1 Multiplexer Switch", icon: "🔀", prompt: "Flip selector S to route either wire D0 or D1 straight to output Y!", formula: "Y = (¬S ∧ D₀) ∨ (S ∧ D₁)" },
        { id: "knight-knave-island", tier: "7-12", title: "Knight & Knave Island", icon: "🏝️", prompt: "Assign Knight (truth) or Knave (lie) to each islander until every speech holds!", formula: "Consistent(A, B) ⟺ Claims match roles" },
        { id: "venn-three-sets", tier: "7-12", title: "Three-Circle Venn Sets", icon: "🎯", prompt: "Tap 3-circle Venn regions or switch set formulas to shade exact subsets!", formula: "|A∪B∪C| inclusion-exclusion" },
        { id: "contrapositive-vs-converse", tier: "7-12", title: "Contrapositive vs Converse", icon: "🧭", prompt: "Test P and Q across all 4 rows to see why ¬Q → ¬P matches P → Q!", formula: "(P → Q) ≡ (¬Q → ¬P)  ≢  (Q → P)" },
        { id: "circuit-simplifier", tier: "7-12", title: "Circuit Equivalence Simplifier", icon: "✂️", prompt: "Apply Boolean laws to prune redundant gates without changing a single truth row!", formula: "A ∧ (A ∨ B) = A,  A ∨ (¬A ∧ B) = A ∨ B" },
        { id: "parity-bit-checker", tier: "7-12", title: "Even/Odd Parity Checker", icon: "📡", prompt: "Flip 4 message bits and inject a wire glitch to watch XOR parity catch the error!", formula: "P = d₀ ⊕ d₁ ⊕ d₂ ⊕ d₃" },
      ],
    },
    {
      id: "u3-formal-digital-logic",
      level: "hs",
      course: "Formal & Digital Logic",
      title: "Unit 3 · K-Maps, Sequential Memory & Proofs",
      shortTitle: "Unit 3 · Formal",
      icon: "📐",
      script: "units/u3-formal-digital-logic.js",
      chapters: [
        { id: "tautology-satisfiability", tier: "hs", title: "Tautology & Satisfiability", icon: "✅", prompt: "Switch formulas and scan truth rows to spot Tautologies, Contingencies, and Contradictions!", formula: "⊨ φ (all 1) | SAT (some 1) | UNSAT (all 0)" },
        { id: "cnf-dnf-converter", tier: "hs", title: "CNF & DNF Normal Forms", icon: "🧱", prompt: "Tap 3-variable truth rows to assemble canonical Sum-of-Products DNF and Product-of-Sums CNF!", formula: "DNF = ⋁ minterms  |  CNF = ⋀ maxterms" },
        { id: "karnaugh-map-4var", tier: "hs", title: "4-Variable Karnaugh Map", icon: "🗺️", prompt: "Tap Gray-code K-map cells to wrap power-of-2 loops and read the minimal SOP!", formula: "Adjacent Gray cells differ in 1 bit" },
        { id: "sr-latch-d-flipflop", tier: "hs", title: "SR Latch & D Flip-Flop", icon: "💾", prompt: "Pulse S, R, or clock CLK with D to store a 1-bit memory inside cross-coupled gates!", formula: "Q_next = S ∨ (¬R ∧ Q)  |  Q_next = D on ↑CLK" },
        { id: "ripple-carry-adder-4bit", tier: "hs", title: "4-Bit Ripple-Carry Adder", icon: "🔢", prompt: "Toggle 4-bit inputs A and B to watch carry ripples propagate bit-by-bit across 4 full adders!", formula: "S_i = A_i ⊕ B_i ⊕ C_i,  C_{i+1} = Maj(A_i,B_i,C_i)" },
        { id: "quantifier-order-game", tier: "hs", title: "Quantifier Order (∀∃ vs ∃∀)", icon: "🌐", prompt: "Tap grid cells to compare 'Everyone has a partner' vs 'One partner for everyone'!", formula: "∃y ∀x R(x,y)  ⇒  ∀x ∃y R(x,y) (converse fails!)" },
        { id: "modus-ponens-resolution", tier: "hs", title: "Modus Ponens & Resolution", icon: "🌳", prompt: "Pick inference pairs to fire Modus Ponens, Modus Tollens, and propositional Resolution!", formula: "(A ∨ P), (B ∨ ¬P)  ⊢  (A ∨ B)" },
        { id: "digital-comparator-2bit", tier: "hs", title: "2-Bit Digital Comparator", icon: "⚖️", prompt: "Set 2-bit numbers A and B and trace the gate tree lighting A>B, A=B, or A<B!", formula: "EQ = (A₁↔B₁) ∧ (A₀↔B₀)" },
        { id: "seven-segment-decoder", tier: "hs", title: "7-Segment BCD Decoder", icon: "📟", prompt: "Toggle BCD bits D C B A (0–9) and inspect how segments a–g light up!", formula: "a..g = Boolean SOP of (D,C,B,A)" },
      ],
    },
    {
      id: "u4-sat-automata-deduction",
      level: "ug",
      course: "SAT, Automata & Deduction",
      title: "Unit 4 · DPLL, 2-SAT, LTL, Fitch & BDDs",
      shortTitle: "Unit 4 · SAT & LTL",
      icon: "🎓",
      script: "units/u4-sat-automata-deduction.js",
      chapters: [
        { id: "quine-mccluskey-primes", tier: "ug", title: "Quine-McCluskey Prime Implicants", icon: "🧩", prompt: "Toggle minterms and step Hamming-weight pairing to extract every prime implicant!", formula: "ab' + ab = a (Hamming distance 1 merge)" },
        { id: "dpll-sat-backtracking", tier: "ug", title: "DPLL SAT Backtracking", icon: "🌲", prompt: "Step unit propagation, variable branching, and conflict backtracking on CNF clauses!", formula: "DPLL = UnitProp + PureLit + Split" },
        { id: "two-sat-implication-scc", tier: "ug", title: "2-SAT Implication Graph & SCCs", icon: "🕸️", prompt: "Toggle 2-SAT clauses to build ¬a→b arrows and spot x and ¬x trapped in one SCC!", formula: "SAT ⟺ ∀x, SCC(x) ≠ SCC(¬x)" },
        { id: "moore-mealy-fsm", tier: "ug", title: "Moore & Mealy Machines", icon: "🤖", prompt: "Feed 0 and 1 bits into a 101 sequence detector and compare Moore vs Mealy outputs!", formula: "Moore: λ(q)  |  Mealy: λ(q, a)" },
        { id: "ltl-temporal-timeline", tier: "ug", title: "Temporal Logic (LTL □, ◇, ○, U)", icon: "⏱️", prompt: "Tap timeline steps t₀..t₅ to toggle p and q and evaluate □p, ◇p, ○p, and p U q!", formula: "□p ≡ ¬◇¬p  |  p U q = q ∨ (p ∧ ○(p U q))" },
        { id: "fitch-natural-deduction", tier: "ug", title: "Natural Deduction & Fitch Boxes", icon: "📦", prompt: "Step inside assumption boxes to build valid proofs using →I, →E, ∧I, and RAA!", formula: "[P ⊢ Q] ⇒ P → Q" },
        { id: "herbrand-compactness", tier: "ug", title: "Herbrand Universe & Compactness", icon: "♾️", prompt: "Expand Herbrand term depth k=0,1,2… until a finite subset exposes a contradiction!", formula: "Unstat(T) ⟺ Unsat(T_0) for finite T_0 ⊆ T" },
        { id: "horn-prolog-unification", tier: "ug", title: "Horn Clauses & Prolog Unification", icon: "🔍", prompt: "Switch Prolog queries and step Robinson unification + SLD resolution across Horn rules!", formula: "H :- B₁, B₂  ≡  H ∨ ¬B₁ ∨ ¬B₂" },
        { id: "ordered-bdd-reduction", tier: "ug", title: "Ordered BDD Reduction", icon: "📉", prompt: "Flip variable order and apply Shannon elimination + merge rules to shrink the OBDD!", formula: "f = x·f|_{x=1} ∨ ¬x·f|_{x=0}" },
      ],
    },
    {
      id: "u5-modal-constructive-verification",
      level: "ms",
      course: "Modal, Constructive & Verification",
      title: "Unit 5 · Kripke, Curry-Howard, Linear & Hoare",
      shortTitle: "Unit 5 · Modal",
      icon: "⚙️",
      script: "units/u5-modal-constructive-verification.js",
      chapters: [
        { id: "modal-kripke-frames", tier: "ms", title: "Modal Kripke Frames (□P → P)", icon: "🌐", prompt: "Toggle world truths and accessibility arrows to test T (□P→P), 4 (□P→□□P), and 5!", formula: "w ⊨ □P ⟺ ∀v (wRv ⇒ v ⊨ P)" },
        { id: "curry-howard-types", tier: "ms", title: "Curry-Howard Proofs as Types", icon: "λ", prompt: "Wire typed λ-functions to inhabit A→B, A×B, A+B, and function composition!", formula: "Proof : Proposition  ≅  Program : Type" },
        { id: "intuitionistic-heyting", tier: "ms", title: "Intuitionistic Logic (No LEM)", icon: "🌱", prompt: "Toggle monotonic knowledge states on a poset and see why P ∨ ¬P fails constructively!", formula: "w ⊭ P ∨ ¬P  even when ∀u≥w (u⊨P ⇒ …)" },
        { id: "linear-logic-resources", tier: "ms", title: "Linear Logic (A ⊸ B)", icon: "🎟️", prompt: "Spend exact single-use resource tokens—spot why A ⊸ A ⊗ A fails without !A!", formula: "A ⊗ B (both)  |  A & B (choice)  |  !A (reuse)" },
        { id: "ctl-branching-model-check", tier: "ms", title: "CTL Branching Model Checking", icon: "🌿", prompt: "Toggle state labels in a branching tree and evaluate EX, AX, EF, AF, EG, and AG!", formula: "AG p = νZ. p ∧ AX Z  |  EF p = μZ. p ∨ EX Z" },
        { id: "hoare-loop-invariant", tier: "ms", title: "Hoare Triples & Loop Invariants", icon: "🔁", prompt: "Step a while-loop and test candidate invariants for Init, Preservation, and Exit!", formula: "{I ∧ B} C {I}  ⇒  {I} while B do C {I ∧ ¬B}" },
        { id: "tseitin-resolution-completeness", tier: "ms", title: "Tseitin Transform & Resolution", icon: "🔗", prompt: "Choose circuit gates and watch auxiliary variables encode equisatisfiable 3-CNF linearly!", formula: "g ↔ (a ∧ b)  ⇒  (¬g∨a)∧(¬g∨b)∧(g∨¬a∨¬b)" },
        { id: "fuzzy-lukasiewicz-logic", tier: "ms", title: "Łukasiewicz & Fuzzy Truth", icon: "🎚️", prompt: "Drag continuous truth handles μ(A), μ(B) ∈ [0,1] across Gödel, Product, and Łukasiewicz norms!", formula: "T_Ł(a,b) = max(0, a + b − 1)" },
      ],
    },
    {
      id: "u6-proof-theory-epistemic",
      level: "phd",
      course: "Proof Theory, Epistemic & Verification",
      title: "Unit 6 · Sequents, Gödel, Heap & Lean Tactics",
      shortTitle: "Unit 6 · Proofs",
      icon: "📜",
      script: "units/u6-proof-theory-epistemic.js",
      chapters: [
        { id: "sequent-lk-cut-elim", tier: "ms", title: "Sequent Calculus LK Cut-Elimination", icon: "📜", prompt: "Step Gentzen's cut-reduction rule to eliminate lemmas and keep only subformulas!", formula: "Γ ⊢ Δ, A   A, Σ ⊢ Π  ⇒  Γ, Σ ⊢ Δ, Π" },
        { id: "godel-diagonalization", tier: "phd", title: "Gödel Numbering & Fixed Point", icon: "🔑", prompt: "Encode symbols into prime-power products and build the self-referential sentence G!", formula: "G ↔ ¬Prov_PA(⌈G⌉)" },
        { id: "peano-vs-presburger", tier: "ms", title: "Peano vs Presburger Decidability", icon: "🧮", prompt: "Switch between (ℕ, +) quantifier elimination and (ℕ, +, ×) to see where decidability breaks!", formula: "Th(ℕ, +) decidable  vs  Th(ℕ, +, ×) undecidable" },
        { id: "epistemic-muddy-children", tier: "ms", title: "Epistemic Muddy Children", icon: "🧒", prompt: "Set muddy children count k and broadcast public announcements to prune Kripke edges!", formula: "k muddy children ⇒ step k−1 'don't know' rounds" },
        { id: "dynamic-logic-pdl", tier: "ms", title: "Dynamic Logic & Programs ([α]φ)", icon: "⚡", prompt: "Test regular program actions a;b, a∪b, a* on a state graph for safety [α]φ and liveness ⟨α⟩φ!", formula: "[α*]φ  ↔  φ ∧ [α][α*]φ" },
        { id: "separation-logic-heap", tier: "phd", title: "Separation Logic (P * Q) Frame Rule", icon: "🧠", prompt: "Mutate disjoint heap pointers x ↦ v and verify the Frame Rule isolates untouched memory!", formula: "{P} C {Q}  ⇒  {P * R} C {Q * R}" },
        { id: "description-logic-alc", tier: "phd", title: "Description Logic Ontologies (ALC)", icon: "🏛️", prompt: "Tap ontology axioms and run ALC tableau expansion to catch concept clashes!", formula: "∃R.C ⊑ D  ≡  (∃R.C ⊓ ¬D) = ⊥" },
        { id: "tactic-proof-stepper", tier: "phd", title: "Coq / Lean Tactic Proof Stepper", icon: "🧭", prompt: "Apply intro, split, left, apply, and exact tactics to discharge every live subgoal!", formula: "Γ ⊢ P → Q  —[intro h]→  Γ, h:P ⊢ Q" },
      ],
    },
    {
      id: "u7-advanced-foundations",
      level: "phd",
      course: "Doctoral Foundations of Logic",
      title: "Unit 7 · HoTT, Quantum, Topos & Reverse Math",
      shortTitle: "Unit 7 · Doctoral",
      icon: "🔬",
      script: "units/u7-advanced-foundations.js",
      chapters: [
        { id: "pigeonhole-resolution-bounds", tier: "phd", title: "Pigeonhole Resolution Lower Bounds", icon: "🕊️", prompt: "Adjust pigeons m > n holes to watch resolution clause width and refutation size explode!", formula: "Res(PHP_n^{n+1}) ≥ 2^{Ω(n)}" },
        { id: "hott-paths-equality", tier: "phd", title: "HoTT Paths as Equality", icon: "➰", prompt: "Drag path control points and inspect composition p · q, inverse p⁻¹, and univalence!", formula: "(A ≃ B) ≃ (A =_𝒰 B)" },
        { id: "quantum-birkhoff-lattice", tier: "phd", title: "Quantum Non-Distributive Lattice", icon: "⚛️", prompt: "Drag Hilbert subspace angles P, Q, R to break Boolean distributivity P∧(Q∨R)!", formula: "P ∧ (Q ∨ R)  ≠  (P ∧ Q) ∨ (P ∧ R)" },
        { id: "paraconsistent-belnap-4val", tier: "phd", title: "Paraconsistent & Belnap 4-Valued", icon: "💠", prompt: "Assign {T, F, Both, Neither} on Belnap's bilattice and stop Ex Falso Quodlibet!", formula: "A ∧ ¬A ⊭ B  in FDE / LP" },
        { id: "nonmonotonic-default-logic", tier: "phd", title: "Non-Monotonic Default Logic", icon: "🐧", prompt: "Add new facts (Bird → Penguin) and watch previously accepted conclusions retract!", formula: "A : B / B  (retracted when ¬B inferred)" },
        { id: "nelson-oppen-smt", tier: "phd", title: "SMT Nelson-Oppen Combination", icon: "⚙️", prompt: "Step equality propagation between EUF and Linear Arithmetic until both agree or clash!", formula: "T₁ ∪ T₂ convex ⇒ share interface equalities" },
        { id: "topos-subobject-heyting", tier: "phd", title: "Topos Internal Heyting Algebra", icon: "📐", prompt: "Toggle truth values in Ω = {0, ½, 1} of Set^{•→•} and inspect internal ¬¬P ≠ P!", formula: "Ω(•→•) = {0 ≤ ½ ≤ 1},  ¬½ = 0,  ¬¬½ = 1" },
        { id: "reverse-math-big-five", tier: "phd", title: "Reverse Mathematics (RCA₀..Π¹₁-CA₀)", icon: "🏔️", prompt: "Select classic analysis theorems to classify which Big Five subsystem each requires!", formula: "RCA₀ ⊊ WKL₀ ⊊ ACA₀ ⊊ ATR₀ ⊊ Π¹₁-CA₀" },
      ],
    },
    {
      id: "u8-logic-frontiers",
      level: "phd",
      course: "Extra Material · Case Studies & Challenge Labs",
      title: "Unit 8 · Extra Material: Hardware, ZK & Frontiers",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-logic-frontiers.js",
      chapters: [
        { id: "traffic-light-ltl-safety", tier: "3-6", isExtra: true, title: "Case Study: Traffic-Light LTL Safety", icon: "🚦", prompt: "Tap North and East cars to test the intersection—never let both lights turn green!", formula: "□¬(NS_Green ∧ EW_Green) ∧ □(Wait → ◇Green)" },
        { id: "verilog-alu-synthesis", tier: "7-12", isExtra: true, title: "Hardware Verilog ALU Synthesis", icon: "🖥️", prompt: "Switch opcodes ADD, SUB, AND, XOR, SLT on 4-bit inputs and trace live ALU flags!", formula: "Y = Mux_op(A+B, A−B, A∧B, A⊕B, A<B)" },
        { id: "z3-smt-timetable", tier: "hs", isExtra: true, title: "Z3 SMT Timetable Solver", icon: "📅", prompt: "Assign classes to rooms/slots under clash constraints and run SMT propagation!", formula: "⋀ (Slot_i ≠ Slot_j ∨ Room_i ≠ Room_j)" },
        { id: "zk-boolean-circuit", tier: "ug", isExtra: true, title: "Zero-Knowledge Circuit Proof", icon: "🕵️", prompt: "Mask wire bits with random pads, then challenge one gate per round without revealing secrets!", formula: "Soundness error ≤ (1 − 1/m)^k" },
        { id: "railway-interlocking-logic", tier: "ug", isExtra: true, title: "Railway Interlocking Safety", icon: "🚆", prompt: "Toggle track occupancy sensors and route levers—interlocks block conflicting signals!", formula: "Clear(R₁) → ¬Occupied(R₁) ∧ ¬Clear(R₂)" },
        { id: "kripke-reflexive-break-lab", tier: "ms", isExtra: true, title: "Challenge: Break □P → P", icon: "🧩", prompt: "Remove the self-loop on w₀ and flip world truths so □P holds at w₀ while P is false!", formula: "¬Reflexive(R) ⇒ ⊭ (□P → P)" },
        { id: "smart-contract-invariant-audit", tier: "ms", isExtra: true, title: "Smart-Contract Invariant Audit", icon: "📜", prompt: "Reorder Check-Effects-Interactions steps to trigger or patch a reentrancy drain!", formula: "□(Balance ≥ Σ UserDeposits)" },
        { id: "dna-strand-displacement-gates", tier: "phd", isExtra: true, title: "DNA Strand-Displacement Gates", icon: "🧬", prompt: "Introduce DNA input strands A and B to trigger toehold-mediated strand displacement!", formula: "A + B + Gate → Waste + OutputStrand" },
        { id: "epistemic-byzantine-agreement", tier: "phd", isExtra: true, title: "Epistemic Byzantine Agreement", icon: "🛡️", prompt: "Mark faulty traitor generals and run agreement rounds to test the n ≥ 3f + 1 bound!", formula: "Agreement requires n ≥ 3f + 1" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "logic",
    title: "Logic Lab",
    icon: "💡",
    subtitle: "68 interactive labs from light switches to Kripke frames & HoTT",
    help: "Flip switches, drag Venn toys, step SAT & proof trees, and explore 8 units of logic from ages 3 to PhD.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
