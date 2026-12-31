/* Algebra · Mystery Balance — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };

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

  function ctrlRow(ctx, nodes) {
    for (const n of nodes) {
      if (n && n.tagName === "BUTTON") {
        n.style.flex = "1 1 auto";
        n.style.whiteSpace = "normal";
        n.style.lineHeight = "1.15";
      }
    }
    const row = ctx.E("div", { class: "alg-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  // 1. 3-6: Mystery Box Pan Balance (kx + a = b)
  function mountMysteryBalance(ctx) {
    let hidden = 3;
    let k = 2;
    let a = 2;
    let rhs = 8;
    let revealed = false;
    let shared = false;
    let tilt = 0;
    let testOneSideTip = false;
    let riderOffset = 0; // -1..1 draggable counterweight rider along beam

    const wrap = ctx.E("div", { class: "alg-ch1-wrap" });
    const beam = ctx.svg("A balanced scale", "0 0 640 180");
    beam.classList.add("balance-beam");
    const pans = ctx.E("div", { class: "split balance-pans" });
    wrap.append(beam, pans);
    ctx.stage.append(wrap);

    // Fulcrum & beam line (preserved selector `.balance-beam line`)
    const beamBar = ctx.shape(beam, "line", {
      x1: 110,
      y1: 86,
      x2: 530,
      y2: 86,
      stroke: "#0f6e56",
      "stroke-width": 13,
      "stroke-linecap": "round",
    });
    ctx.shape(beam, "polygon", {
      points: "320,96 270,168 370,168",
      fill: "#e5a018",
    });
    ctx.shape(beam, "circle", { cx: 320, cy: 86, r: 19, fill: "#91c8af" });
    const riderLayer = ctx.shape(beam, "g", {});

    function updateTilt() {
      const deg = tilt !== 0 ? tilt * 12 : Math.round(riderOffset * 12);
      beamBar.setAttribute("transform", `rotate(${deg} 320 86)`);
      beamBar.setAttribute("stroke", Math.abs(deg) > 1 ? "#dc5434" : "#0f6e56");
    }

    const riderHandle = ctx.handle(riderLayer, 320, 86, {
      color: "#d97706",
      r: 12,
      label: "⚖️",
      pulse: true,
      attrs: { "aria-label": "Slide balance rider to test tilting" },
      onDrag: {
        onMove: (px) => {
          riderOffset = clamp((px - 320) / 180, -1, 1);
          tilt = 0;
          moveHandle(riderHandle, 320 + riderOffset * 180, 86);
          updateTilt();
          if (Math.abs(riderOffset) > 0.15) {
            ctx.status(
              riderOffset < 0
                ? "⚖️ Left side weighted — slide back to center (0) to re-level!"
                : "⚖️ Right side weighted — slide back to center (0) to re-level!",
              "warn",
            );
          } else {
            ctx.status("⚖️ Perfectly level at the center!");
          }
        },
        onEnd: () => {
          if (Math.abs(riderOffset) < 0.2) {
            riderOffset = 0;
            moveHandle(riderHandle, 320, 86);
            updateTilt();
          }
        },
      },
    });

    const removeBtn = ctx.btn("− 🍎 BOTH sides", () => {
      if (a > 0) {
        a--;
        rhs--;
        tilt = 0;
        riderOffset = 0;
        ctx.sfx.pop();
        render();
      }
    }, { className: "alg-btn-mint" });

    const shareBtn = ctx.btn("🧺 Share boxes", () => {
      if (a === 0 && !shared) {
        rhs /= k;
        k = 1;
        shared = true;
        tilt = 0;
        riderOffset = 0;
        ctx.sfx.chime();
        render();
      }
    }, { className: "alg-btn-sky" });

    const openBtn = ctx.btn("📦 Open mystery box", () => {
      revealed = true;
      tilt = 0;
      riderOffset = 0;
      ctx.sfx.win();
      render();
    }, { className: "alg-btn-amber" });

    const tipBtn = ctx.btn("⚖️ Test 1-side tip", () => {
      testOneSideTip = !testOneSideTip;
      tipBtn.setAttribute("aria-pressed", String(testOneSideTip));
      tipBtn.classList.toggle("is-active", testOneSideTip);
      if (testOneSideTip && a > 0) {
        tilt = 1;
        updateTilt();
        ctx.sfx.boing();
        ctx.status("Tipped! Taking from only ONE side breaks balance. Tap again to level.", "warn");
      } else {
        tilt = 0;
        updateTilt();
        ctx.sfx.pop();
        render();
      }
    }, { pressed: false });

    function makeAppleButtons(count, isLeft) {
      return ctx.E(
        "div",
        { class: "algebra-apples" },
        Array.from({ length: count }, (_, idx) =>
          ctx.E("button", {
            type: "button",
            class: "algebra-apple",
            "aria-label": testOneSideTip
              ? `Test tipping ${isLeft ? "left" : "right"} apple ${idx + 1}`
              : `Tap ${isLeft ? "left" : "right"} apple ${idx + 1}`,
            text: "🍎",
            onclick: (event) => {
              event.stopPropagation();
              if (testOneSideTip && a > 0) {
                tilt = isLeft ? 1 : -1;
                updateTilt();
                ctx.sfx.boing();
                ctx.status(
                  `Oops! Taking only from the ${isLeft ? "left" : "right"} tips the scale! Turn off 1-side tip or take −🍎 from BOTH sides.`,
                  "warn",
                );
                return;
              }
              if (a > 0) {
                a--;
                rhs--;
                tilt = 0;
                riderOffset = 0;
                ctx.sfx.pop();
                render();
              } else if (k > 1) {
                shareBtn.click();
              } else {
                openBtn.click();
              }
            },
          }),
        ),
      );
    }

    function render() {
      updateTilt();
      moveHandle(riderHandle, 320 + riderOffset * 180, 86);

      const leftPan = ctx.E(
        "div",
        {
          class: "lesson-basket",
          onclick: () => {
            if (a > 0) {
              tilt = 1;
              updateTilt();
              ctx.sfx.boing();
              ctx.status(
                "Oops! Taking from ONLY the left tips the scale! Tap an 🍎 or −🍎 BOTH sides.",
                "warn",
              );
            } else if (k > 1) {
              shareBtn.click();
            } else {
              openBtn.click();
            }
          },
        },
        [
          ctx.E("strong", { text: "Left side" }),
          ctx.E(
            "div",
            { class: "alg-boxes-row" },
            Array.from({ length: k }, () =>
              ctx.E("span", {
                class: "alg-box-badge",
                text: revealed ? `[${hidden}]` : "📦",
              }),
            ),
          ),
          makeAppleButtons(a, true),
        ],
      );

      const rightPan = ctx.E(
        "div",
        {
          class: "lesson-basket",
          onclick: () => {
            if (a > 0) {
              tilt = -1;
              updateTilt();
              ctx.sfx.boing();
              ctx.status(
                "Oops! Taking from ONLY the right tips the scale! Tap an 🍎 or −🍎 BOTH sides.",
                "warn",
              );
            } else if (k > 1) {
              shareBtn.click();
            } else {
              openBtn.click();
            }
          },
        },
        [ctx.E("strong", { text: "Right side" }), makeAppleButtons(rhs, false)],
      );

      pans.replaceChildren(leftPan, rightPan);

      removeBtn.disabled = a === 0;
      shareBtn.disabled = a !== 0 || shared || k === 1;
      openBtn.disabled = a !== 0 || k !== 1;

      const eqText = `${k === 1 ? "📦" : `${k}×📦`}${a ? ` + ${a}` : ""} = ${rhs}`;
      ctx.status(
        revealed
          ? `🌟 The mystery box holds ${hidden} apples!`
          : a
            ? "Tap an 🍎 on either pan to take 1 away from BOTH sides evenly."
            : k > 1
              ? `Share ${rhs} apples equally between ${k} boxes!`
              : `One box equals ${rhs} apples — tap Open mystery box!`,
        revealed ? "good" : "",
      );

      addReadout(ctx, [
        ["Picture Equation", eqText],
        ["Algebra", `${k}x + ${a} = ${rhs}`],
        ["Box Value (x)", revealed ? String(hidden) : "?", revealed ? "#15803d" : "#d97706"],
      ]);
    }

    ctrlRow(ctx, [removeBtn, shareBtn]);
    ctrlRow(ctx, [openBtn, tipBtn]);
    ctrlRow(ctx, [
      ctx.btn("🎲 New puzzle", () => {
        hidden = 1 + Math.floor(Math.random() * 3);
        k = 1 + Math.floor(Math.random() * 3);
        a = 1 + Math.floor(Math.random() * 3);
        rhs = k * hidden + a;
        shared = revealed = false;
        tilt = 0;
        riderOffset = 0;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-violet" }),
    ]);

    render();
  }

  // 2. 3-6: Doubling & Halving Machines (interactive input-output pipe)
  function mountDoublingMachine(ctx) {
    const svg = ctx.svg("Doubling and halving function machine pipe", "0 0 640 400");
    ctx.stage.append(svg);

    let rule = "double"; // double | half | add3 | doublePlus1
    let inputVal = 4;
    let reversed = false;

    const pipeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ballsLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const rules = {
      double: { label: "× 2 (Double)", fn: (x) => x * 2, inv: (y) => y / 2, invLabel: "÷ 2" },
      half: { label: "÷ 2 (Half)", fn: (x) => x / 2, inv: (y) => y * 2, invLabel: "× 2" },
      add3: { label: "+ 3 (Add 3)", fn: (x) => x + 3, inv: (y) => y - 3, invLabel: "− 3" },
      doublePlus1: { label: "2x + 1", fn: (x) => 2 * x + 1, inv: (y) => (y - 1) / 2, invLabel: "(y−1)÷2" },
    };

    const inHandle = ctx.handle(handleLayer, 74 + ((inputVal - 1) / 7) * 140, 326, {
      color: "#0284c7",
      r: 13,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input number x into the machine" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 74) / 140) * 7) + 1, 1, 8);
          if (next !== inputVal) {
            inputVal = next;
            ctx.sfx.tone(240 + inputVal * 40, 0.07);
            render();
          }
        },
      },
    });

    function render() {
      pipeLayer.replaceChildren();
      ballsLayer.replaceChildren();

      const spec = rules[rule];
      const outVal = reversed ? spec.fn(inputVal) : spec.fn(inputVal);
      const dispIn = reversed ? outVal : inputVal;
      const dispOut = reversed ? inputVal : outVal;

      // Left input hopper, center machine box, right output tray
      ctx.shape(pipeLayer, "rect", { x: 46, y: 112, width: 170, height: 156, rx: 22, fill: "#d9effd", stroke: "#0284c7", "stroke-width": 2.5 });
      ctx.shape(pipeLayer, "rect", { x: 244, y: 92, width: 152, height: 196, rx: 26, fill: "#fde9c6", stroke: "#d97706", "stroke-width": 3 });
      ctx.shape(pipeLayer, "rect", { x: 424, y: 112, width: 170, height: 156, rx: 22, fill: "#d4f3e5", stroke: "#0f6e56", "stroke-width": 2.5 });

      // Connecting pipes
      ctx.shape(pipeLayer, "rect", { x: 214, y: 174, width: 32, height: 32, fill: "#94a3b8" });
      ctx.shape(pipeLayer, "rect", { x: 394, y: 174, width: 32, height: 32, fill: "#94a3b8" });
      ctx.shape(pipeLayer, "text", { x: 230, y: 196, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#ffffff" }, reversed ? "←" : "→");
      ctx.shape(pipeLayer, "text", { x: 410, y: 196, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#ffffff" }, reversed ? "←" : "→");

      ctx.shape(pipeLayer, "text", { x: 131, y: 140, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#0b4166" }, "Input");
      ctx.shape(pipeLayer, "text", { x: 131, y: 204, "text-anchor": "middle", "font-size": 42, "font-weight": 900, fill: "#0b4166" }, String(dispIn));

      ctx.shape(pipeLayer, "text", { x: 320, y: 148, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#662d04" }, reversed ? "Inverse Pipe" : "Rule Machine");
      ctx.shape(pipeLayer, "text", { x: 320, y: 204, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "#662d04" }, reversed ? spec.invLabel : spec.label.split(" ")[0] + " " + spec.label.split(" ")[1]);

      ctx.shape(pipeLayer, "text", { x: 509, y: 140, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#0a4634" }, "Output");
      ctx.shape(pipeLayer, "text", { x: 509, y: 204, "text-anchor": "middle", "font-size": 42, "font-weight": 900, fill: "#0a4634" }, String(dispOut));

      // Draw visual dots inside Input & Output
      const inDots = Math.min(12, Math.max(0, Math.round(dispIn)));
      for (let i = 0; i < inDots; i++) {
        ctx.shape(pipeLayer, "circle", {
          cx: 74 + (i % 6) * 22,
          cy: 234 + Math.floor(i / 6) * 18,
          r: 6.5,
          fill: "#0284c7",
        });
      }
      const outDots = Math.min(18, Math.max(0, Math.round(dispOut)));
      for (let i = 0; i < outDots; i++) {
        ctx.shape(pipeLayer, "circle", {
          cx: 452 + (i % 6) * 22,
          cy: 224 + Math.floor(i / 6) * 15,
          r: 5.5,
          fill: "#0f6e56",
        });
      }

      // Clickable 1..8 input buttons along bottom track
      ctx.shape(pipeLayer, "line", { x1: 74, y1: 326, x2: 214, y2: 326, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      for (let n = 1; n <= 8; n++) {
        const bx = 264 + (n - 1) * 44;
        const bGroup = ctx.shape(ballsLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Feed ${n} into machine`,
        });
        ctx.shape(bGroup, "circle", {
          cx: bx,
          cy: 326,
          r: 17,
          fill: n === inputVal ? "#0284c7" : "var(--surface-lowest)",
          stroke: "#0284c7",
          "stroke-width": 2,
        });
        ctx.shape(
          bGroup,
          "text",
          { x: bx, y: 331, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: n === inputVal ? "#ffffff" : "var(--ink)", "pointer-events": "none" },
          n,
        );
        bGroup.addEventListener("click", () => {
          inputVal = n;
          ctx.sfx.chime();
          render();
        });
      }

      moveHandle(inHandle, 74 + ((inputVal - 1) / 7) * 140, 326);

      ctx.status(
        reversed
          ? `Inverse machine undoes ${spec.label}: ${dispIn} → ${dispOut}!`
          : `Feed ${inputVal} through ${spec.label} → out pops ${outVal}!`,
      );
      addReadout(ctx, [
        ["Active Rule", reversed ? `Undo (${spec.invLabel})` : spec.label],
        ["Input", String(dispIn), "#0284c7"],
        ["Output", String(dispOut), "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "double", label: "× 2" },
          { value: "half", label: "÷ 2" },
          { value: "add3", label: "+ 3" },
          { value: "doublePlus1", label: "2x + 1" },
        ],
        rule,
        (v) => {
          rule = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔁 Flip Machine (Inverse)", () => {
        reversed = !reversed;
        ctx.sfx.whoosh();
        render();
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 3. 7-12: Negative Apples & Zero Pairs (ax + b = cx + d)
  function mountZeroPairs(ctx) {
    const svg = ctx.svg("Two-sided algebra mat with positive and negative zero pairs", "0 0 640 400");
    ctx.stage.append(svg);

    let lx = 2;
    let lPos = 3;
    let lNeg = 2;
    let rx = 1;
    let rPos = 5;
    let rNeg = 1;

    const matLayer = ctx.shape(svg, "g", {});
    const tokenLayer = ctx.shape(svg, "g", {});

    function netLeft() {
      return lPos - lNeg;
    }
    function netRight() {
      return rPos - rNeg;
    }

    function cancelPair(side) {
      if (side === "left" && lPos > 0 && lNeg > 0) {
        lPos--;
        lNeg--;
        ctx.sfx.chime();
        ctx.status("✨ Pop! +1 and −1 cancelled to 0 (a zero pair) on the left!", "good");
        render();
      } else if (side === "right" && rPos > 0 && rNeg > 0) {
        rPos--;
        rNeg--;
        ctx.sfx.chime();
        ctx.status("✨ Pop! +1 and −1 cancelled to 0 (a zero pair) on the right!", "good");
        render();
      }
    }

    function renderSide(x0, w, xCount, posCount, negCount, sideName) {
      ctx.shape(matLayer, "rect", {
        x: x0,
        y: 54,
        width: w,
        height: 286,
        rx: 22,
        fill: "var(--surface-lowest)",
        stroke: "var(--line-strong)",
        "stroke-width": 2,
      });
      ctx.shape(
        matLayer,
        "text",
        { x: x0 + w / 2, y: 82, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--muted)" },
        sideName === "left" ? "Left Side" : "Right Side",
      );

      // x boxes
      for (let i = 0; i < xCount; i++) {
        const bx = x0 + 36 + i * 64;
        ctx.shape(matLayer, "rect", { x: bx, y: 98, width: 52, height: 46, rx: 12, fill: "#fde9c6", stroke: "#d97706", "stroke-width": 2 });
        ctx.shape(matLayer, "text", { x: bx + 26, y: 128, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#662d04" }, "x");
      }

      // +1 tiles (gold) and -1 tiles (purple)
      const hasZeroPair = posCount > 0 && negCount > 0;
      for (let i = 0; i < posCount; i++) {
        const cx = x0 + 44 + (i % 5) * 44;
        const cy = 178 + Math.floor(i / 5) * 40;
        const g = ctx.shape(tokenLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Positive one token on ${sideName}`,
        });
        ctx.shape(g, "circle", { cx, cy, r: 17, fill: "#15803d", stroke: hasZeroPair ? "#fbbf24" : "#fff", "stroke-width": hasZeroPair ? 3 : 2 });
        ctx.shape(g, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#fff", "pointer-events": "none" }, "+1");
        g.addEventListener("click", () => {
          if (hasZeroPair) cancelPair(sideName);
          else {
            ctx.sfx.boing();
            ctx.status("Add a −1 or cancel pairs when both +1 and −1 appear on one side!");
          }
        });
      }

      for (let i = 0; i < negCount; i++) {
        const cx = x0 + 44 + (i % 5) * 44;
        const cy = 264 + Math.floor(i / 5) * 40;
        const g = ctx.shape(tokenLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Negative one token on ${sideName}`,
        });
        ctx.shape(g, "circle", { cx, cy, r: 17, fill: "#6d28d9", stroke: hasZeroPair ? "#fbbf24" : "#fff", "stroke-width": hasZeroPair ? 3 : 2 });
        ctx.shape(g, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#fff", "pointer-events": "none" }, "−1");
        g.addEventListener("click", () => {
          if (hasZeroPair) cancelPair(sideName);
          else {
            ctx.sfx.boing();
            ctx.status("Zero pairs need one +1 and one −1 on the SAME side!");
          }
        });
      }
    }

    function render() {
      matLayer.replaceChildren();
      tokenLayer.replaceChildren();

      renderSide(40, 252, lx, lPos, lNeg, "left");
      renderSide(348, 252, rx, rPos, rNeg, "right");

      ctx.shape(matLayer, "text", { x: 320, y: 210, "text-anchor": "middle", "font-size": 34, "font-weight": 900, fill: "#0f6e56" }, "=");

      const nl = netLeft();
      const nr = netRight();
      const solved = lx === 1 && rx === 0 && lPos === 0 && lNeg === 0 && (rPos === 0 || rNeg === 0);
      if (solved) ctx.sfx.win();

      const fmtSide = (xC, nC) => `${xC ? `${xC}x` : ""}${nC ? (xC ? (nC > 0 ? ` + ${nC}` : ` − ${-nC}`) : String(nC)) : xC ? "" : "0"}`;
      addReadout(ctx, [
        ["Equation", `${fmtSide(lx, nl)} = ${fmtSide(rx, nr)}`],
        ["Left Zero Pairs", String(Math.min(lPos, lNeg)), "#6d28d9"],
        ["Right Zero Pairs", String(Math.min(rPos, rNeg)), "#6d28d9"],
        ["Solution x", lx - rx !== 0 ? String((nr - nl) / (lx - rx)) : "—", solved ? "#15803d" : "#0284c7"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("✨ Pop Zero Pair", () => {
        if (lPos > 0 && lNeg > 0) cancelPair("left");
        else if (rPos > 0 && rNeg > 0) cancelPair("right");
      }, { className: "alg-btn-violet" }),
      ctx.btn("− x Both Sides", () => {
        if (lx > 0 && rx > 0) {
          lx--;
          rx--;
          ctx.sfx.pop();
          render();
        }
      }, { className: "alg-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Add −1 Both", () => {
        lNeg++;
        rNeg++;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-sky" }),
      ctx.btn("🎲 New Puzzle", () => {
        const sol = 1 + Math.floor(Math.random() * 4);
        lx = 2;
        rx = 1;
        lNeg = 1 + Math.floor(Math.random() * 2);
        lPos = lNeg + 1 + Math.floor(Math.random() * 2);
        rNeg = 1;
        rPos = rNeg + (lx - rx) * sol + (lPos - lNeg);
        ctx.sfx.pop();
        ctx.status("Tap matching +1 and −1 tokens to pop zero pairs, then isolate x!");
        render();
      }),
    ]);

    ctx.status("Tap any glowing +1 / −1 zero pair on a side to cancel it to 0!");
    render();
  }

  // 4. 7-12: Inequality Number Line (open/closed ray + ×(-1) flip)
  function mountInequalityLine(ctx) {
    const svg = ctx.svg("Inequality number line with open and closed ray", "0 0 640 400");
    ctx.stage.append(svg);

    let bound = 2;
    let isGreater = true; // x > bound vs x < bound
    let inclusive = false; // >= or <=

    const axisLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const rayLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const cy = 200;
    const step = 34; // -7 .. 7 -> [82, 558]
    const toX = (v) => ox + v * step;

    const bHandle = ctx.handle(handleLayer, toX(bound), cy, {
      color: "#0f6e56",
      r: 14,
      label: String(bound),
      pulse: true,
      attrs: { "aria-label": "Drag inequality boundary value" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - ox) / step), -6, 6);
          if (next !== bound) {
            bound = next;
            ctx.sfx.tone(260 + (bound + 6) * 25, 0.07);
            render();
          }
        },
      },
    });

    function render() {
      axisLayer.replaceChildren();
      rayLayer.replaceChildren();

      // Main number line [-7..7]
      ctx.shape(axisLayer, "line", { x1: 66, y1: cy, x2: 574, y2: cy, stroke: "var(--ink)", "stroke-width": 3 });
      for (let v = -7; v <= 7; v++) {
        const xx = toX(v);
        ctx.shape(axisLayer, "line", { x1: xx, y1: cy - 10, x2: xx, y2: cy + 10, stroke: v === 0 ? "#dc5434" : "var(--ink)", "stroke-width": v === 0 ? 3 : 1.5 });
        ctx.shape(axisLayer, "text", { x: xx, y: cy + 32, "text-anchor": "middle", "font-size": 13, "font-weight": v === 0 ? 900 : 700, fill: v === 0 ? "#dc5434" : "var(--ink)" }, v);
      }

      const bx = toX(bound);
      const endX = isGreater ? 578 : 62;
      const color = isGreater ? "#0f6e56" : "#6d28d9";

      ctx.shape(rayLayer, "line", {
        x1: bx,
        y1: cy,
        x2: endX,
        y2: cy,
        stroke: color,
        "stroke-width": 10,
        "stroke-linecap": "round",
        opacity: 0.72,
      });

      // Arrowhead
      const dir = isGreater ? 1 : -1;
      ctx.shape(rayLayer, "polygon", {
        points: `${endX + dir * 12},${cy} ${endX - dir * 8},${cy - 12} ${endX - dir * 8},${cy + 12}`,
        fill: color,
      });

      // Endpoint open vs closed indicator above handle
      ctx.shape(rayLayer, "circle", {
        cx: bx,
        cy: cy - 42,
        r: 10,
        fill: inclusive ? color : "var(--surface-lowest)",
        stroke: color,
        "stroke-width": 3.5,
      });
      ctx.shape(
        rayLayer,
        "text",
        { x: bx, y: cy - 62, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: color },
        inclusive ? "Included (≤ / ≥)" : "Open (< / >)",
      );

      moveHandle(bHandle, bx, cy, color);
      const lbl = bHandle.querySelector("text");
      if (lbl) lbl.textContent = String(bound);

      const sym = isGreater ? (inclusive ? "≥" : ">") : (inclusive ? "≤" : "<");
      const interval = isGreater
        ? `${inclusive ? "[" : "("}${bound}, +∞)`
        : `(−∞, ${bound}${inclusive ? "]" : ")"}`;

      ctx.status(`Inequality: x ${sym} ${bound}  —  try × (−1) to see why the arrow flips!`);
      addReadout(ctx, [
        ["Inequality", `x ${sym} ${bound}`, color],
        ["Interval", interval],
        ["Boundary", inclusive ? `Closed (${bound} included)` : `Open (${bound} excluded)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⇄ Flip × (−1)!", () => {
        bound = -bound;
        isGreater = !isGreater;
        ctx.sfx.whoosh();
        render();
      }, { className: "alg-btn-amber" }),
      ctx.btn("○/● Open / Closed", () => {
        inclusive = !inclusive;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Swap < ↔ >", () => {
        isGreater = !isGreater;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-mint" }),
    ]);

    render();
  }

  // 4b. 7-12: Exponent Laws & Radical Tiles
  function mountExponentLawsLab(ctx) {
    const svg = ctx.svg("Exponent laws and radical factor tiles workbench", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "prod"; // prod | quot | pow | neg | root
    let base = 2;
    let m = 3;
    let n = 2;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const mX0 = 84;
    const mW = 192; // m in 1..5
    const nX0 = 364;
    const nW = 192; // n in 1..4 (or 2..4 in root mode)
    const trackY = 334;

    const toMx = (val) => mX0 + ((val - 1) / 4) * mW;
    const toNx = (val) => {
      const minN = mode === "root" ? 2 : 1;
      const span = mode === "root" ? 2 : 3;
      return nX0 + ((val - minN) / span) * nW;
    };

    const mHandle = ctx.handle(handleLayer, toMx(m), trackY, {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 24,
      label: "m",
      pulse: true,
      attrs: { "aria-label": "Drag first exponent m" },
      onDrag: {
        onMove: (px) => {
          if (mode === "neg" || mode === "root") return;
          const next = clamp(Math.round(((px - mX0) / mW) * 4) + 1, 1, 5);
          if (next !== m) {
            m = next;
            ctx.sfx.tone(240 + m * 38, 0.06);
            render();
          }
        },
      },
    });

    const nHandle = ctx.handle(handleLayer, toNx(n), trackY, {
      color: "var(--alg-ink-blue)",
      r: 13,
      hitR: 24,
      label: "n",
      attrs: { "aria-label": "Drag second exponent or root index n" },
      onDrag: {
        onMove: (px) => {
          const minN = mode === "root" ? 2 : 1;
          const maxN = 4;
          const span = maxN - minN;
          const next = clamp(Math.round(((px - nX0) / nW) * span) + minN, minN, maxN);
          if (next !== n) {
            n = next;
            ctx.sfx.tone(280 + n * 42, 0.06);
            render();
          }
        },
      },
    });

    function drawTile(x, y, w, h, label, bg, fg, stroke, crossed = false) {
      ctx.shape(sceneLayer, "rect", {
        x,
        y,
        width: w,
        height: h,
        rx: 10,
        fill: bg,
        stroke,
        "stroke-width": 2.2,
        opacity: crossed ? 0.45 : 1,
      });
      ctx.shape(
        sceneLayer,
        "text",
        {
          x: x + w / 2,
          y: y + h / 2 + 6,
          "text-anchor": "middle",
          "font-size": w < 38 ? 14 : 17,
          "font-weight": 900,
          fill: fg,
        },
        label,
      );
      if (crossed) {
        ctx.shape(sceneLayer, "line", {
          x1: x + 5,
          y1: y + h - 5,
          x2: x + w - 5,
          y2: y + 5,
          stroke: "var(--alg-ink-crimson)",
          "stroke-width": 3,
          "stroke-linecap": "round",
        });
      }
    }

    function renderTrack(x0, w, minV, maxV, curVal, title, color, disabled, onPick) {
      ctx.shape(sceneLayer, "line", {
        x1: x0,
        y1: trackY,
        x2: x0 + w,
        y2: trackY,
        stroke: disabled ? "var(--alg-line)" : "var(--alg-line-strong)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      ctx.shape(
        sceneLayer,
        "text",
        {
          x: x0 + w / 2,
          y: trackY - 22,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: disabled ? "var(--alg-muted)" : color,
        },
        disabled ? `${title} (unused here)` : `${title} = ${curVal}`,
      );
      const span = Math.max(1, maxV - minV);
      for (let v = minV; v <= maxV; v++) {
        const tx = x0 + ((v - minV) / span) * w;
        const g = ctx.shape(clickLayer, "g", {
          class: disabled ? "" : "alg-svg-btn",
          role: disabled ? null : "button",
          tabindex: disabled ? null : 0,
          "aria-label": disabled ? null : `Set ${title} to ${v}`,
        });
        ctx.shape(g, "circle", {
          cx: tx,
          cy: trackY,
          r: 10,
          fill: v === curVal && !disabled ? color : "var(--alg-panel)",
          stroke: disabled ? "var(--alg-line)" : color,
          "stroke-width": 2,
          opacity: disabled ? 0.45 : 1,
        });
        ctx.shape(
          g,
          "text",
          {
            x: tx,
            y: trackY + 28,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": v === curVal && !disabled ? 900 : 700,
            fill: disabled ? "var(--alg-muted)" : v === curVal ? color : "var(--alg-ink)",
            "pointer-events": "none",
          },
          String(v),
        );
        if (!disabled) {
          g.addEventListener("click", () => {
            onPick(v);
          });
        }
      }
    }

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      if (mode === "root" && n < 2) n = 2;

      // Top Stage Card [40..600, y: 26..292]
      ctx.shape(sceneLayer, "rect", {
        x: 36,
        y: 26,
        width: 568,
        height: 264,
        rx: 20,
        fill: "var(--alg-panel)",
        stroke: "var(--alg-line)",
        "stroke-width": 1.8,
      });

      const sup = (k) => String(k).replace(/-/g, "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
      let lawTitle = "";
      let expandedStr = "";
      let valueStr = "";

      if (mode === "prod") {
        const total = m + n;
        const val = Math.pow(base, total);
        lawTitle = `${base}${sup(m)} · ${base}${sup(n)} = ${base}${sup(m)}+${sup(n)} = ${base}${sup(total)} = ${val}`;
        expandedStr = `${Array(m).fill(base).join("×")} · ${Array(n).fill(base).join("×")}`;
        valueStr = String(val);

        const tileW = Math.min(42, Math.floor(460 / Math.max(1, total)) - 12);
        const gap = 12;
        const stepX = tileW + gap;
        const startX = 320 - ((total * stepX - gap) / 2);
        ctx.shape(sceneLayer, "text", { x: 320, y: 112, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--alg-muted)" }, `Merge ${m} mint factors + ${n} sky factors → ${total} factors in all!`);
        for (let i = 0; i < total; i++) {
          const isM = i < m;
          drawTile(
            startX + i * stepX,
            142,
            tileW,
            52,
            String(base),
            isM ? "var(--alg-mint-bg)" : "var(--alg-sky-bg)",
            isM ? "var(--alg-mint-fg)" : "var(--alg-sky-fg)",
            isM ? "var(--alg-ink-teal)" : "var(--alg-ink-blue)",
          );
          if (i < total - 1) {
            ctx.shape(sceneLayer, "text", { x: startX + i * stepX + tileW + gap / 2, y: 174, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--alg-muted)" }, i === m - 1 ? "·" : "×");
          }
        }
        ctx.shape(sceneLayer, "rect", { x: startX - 4, y: 212, width: m * stepX - gap + 8, height: 24, rx: 8, fill: "var(--alg-mint-bg)" });
        ctx.shape(sceneLayer, "text", { x: startX - 4 + (m * stepX - gap + 8) / 2, y: 229, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `${base}${sup(m)}`);
        ctx.shape(sceneLayer, "rect", { x: startX + m * stepX - 4, y: 212, width: n * stepX - gap + 8, height: 24, rx: 8, fill: "var(--alg-sky-bg)" });
        ctx.shape(sceneLayer, "text", { x: startX + m * stepX - 4 + (n * stepX - gap + 8) / 2, y: 229, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--alg-sky-fg)" }, `${base}${sup(n)}`);
      } else if (mode === "quot") {
        const diff = m - n;
        const cancelCount = Math.min(m, n);
        const val = Math.pow(base, diff);
        lawTitle =
          diff > 0
            ? `${base}${sup(m)} ÷ ${base}${sup(n)} = ${base}${sup(diff)} = ${val}`
            : diff === 0
              ? `${base}${sup(m)} ÷ ${base}${sup(n)} = ${base}⁰ = 1`
              : `${base}${sup(m)} ÷ ${base}${sup(n)} = 1 / ${base}${sup(-diff)} = 1/${Math.pow(base, -diff)}`;
        expandedStr = `${cancelCount} pairs cancel → ${diff >= 0 ? `${diff} left on top` : `${-diff} left below`}`;
        valueStr = diff >= 0 ? String(val) : `1/${Math.pow(base, -diff)}`;

        const cols = Math.max(m, n);
        const tileW = 46;
        const gap = 10;
        const startX = 320 - ((cols * (tileW + gap) - gap) / 2);
        // Numerator row
        for (let i = 0; i < m; i++) {
          drawTile(startX + i * (tileW + gap), 104, tileW, 44, String(base), "var(--alg-mint-bg)", "var(--alg-mint-fg)", "var(--alg-ink-teal)", i < cancelCount);
        }
        // Fraction bar
        ctx.shape(sceneLayer, "line", { x1: Math.min(180, startX - 18), y1: 164, x2: Math.max(460, startX + cols * (tileW + gap) + 12), y2: 164, stroke: "var(--alg-ink)", "stroke-width": 3.5, "stroke-linecap": "round" });
        // Denominator row
        for (let j = 0; j < n; j++) {
          drawTile(startX + j * (tileW + gap), 178, tileW, 44, String(base), "var(--alg-sky-bg)", "var(--alg-sky-fg)", "var(--alg-ink-blue)", j < cancelCount);
        }
        ctx.shape(sceneLayer, "text", { x: 320, y: 256, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: diff === 0 ? "var(--alg-ink-amber)" : "var(--alg-ink-teal)" }, diff === 0 ? `Every factor cancelled! Anything nonzero to the 0 power equals 1.` : `${cancelCount} top-bottom pair${cancelCount > 1 ? "s" : ""} cancel (${base}/${base} = 1).`);
      } else if (mode === "pow") {
        const prod = m * n;
        const val = Math.pow(base, prod);
        lawTitle = `(${base}${sup(m)})${sup(n)} = ${base}${sup(m)}·${sup(n)} = ${base}${sup(prod)} = ${val}`;
        expandedStr = `${n} groups of ${base}${sup(m)} = ${prod} factors`;
        valueStr = val >= 1e7 ? val.toExponential(2) : String(val);

        const trayH = 38;
        const trayGap = 7;
        const totalH = n * trayH + (n - 1) * trayGap;
        const topY = 176 - totalH / 2;
        const tileW = Math.min(44, Math.floor(420 / m) - 8);
        const rowW = m * (tileW + 8) + 12;
        const trayX = 320 - rowW / 2;

        for (let r = 0; r < n; r++) {
          const ry = topY + r * (trayH + trayGap);
          ctx.shape(sceneLayer, "rect", { x: trayX, y: ry, width: rowW, height: trayH, rx: 10, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 1.6 });
          for (let c = 0; c < m; c++) {
            drawTile(trayX + 10 + c * (tileW + 8), ry + 5, tileW, trayH - 10, String(base), "var(--alg-panel)", "var(--alg-ink)", "var(--alg-ink-amber)");
          }
        }
        ctx.shape(sceneLayer, "text", { x: 320, y: 274, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-amber)" }, `${n} rows × ${m} tiles = ${prod} factors of ${base}`);
      } else if (mode === "neg") {
        const denom = Math.pow(base, n);
        lawTitle = `${base}${sup(-n)} = 1 / ${base}${sup(n)} = 1/${denom}`;
        expandedStr = `Flip ${n} time${n > 1 ? "s" : ""} across 1: ÷ ${base}`;
        valueStr = `1/${denom} (${fmt(1 / denom, 4)})`;

        ctx.shape(sceneLayer, "text", { x: 148, y: 146, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--alg-ink-crimson)" }, `${base}${sup(-n)}`);
        ctx.shape(sceneLayer, "text", { x: 148, y: 176, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, `Reciprocal`);
        ctx.shape(sceneLayer, "text", { x: 266, y: 168, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "var(--alg-ink)" }, "=");

        // Numerator 1
        drawTile(410, 102, 52, 42, "1", "var(--alg-amber-bg)", "var(--alg-amber-fg)", "var(--alg-ink-amber)");
        ctx.shape(sceneLayer, "line", { x1: 322, y1: 158, x2: 550, y2: 158, stroke: "var(--alg-ink)", "stroke-width": 3.5, "stroke-linecap": "round" });
        const stepX = 52;
        const startX = 436 - ((n * stepX - 8) / 2);
        for (let i = 0; i < n; i++) {
          drawTile(startX + i * stepX, 174, 44, 44, String(base), "var(--alg-violet-bg)", "var(--alg-violet-fg)", "var(--alg-ink-violet)");
        }
        ctx.shape(sceneLayer, "text", { x: 320, y: 256, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-violet)" }, `Each step down: ${base}² → ${base}¹ → ${base}⁰=1 → ${base}⁻¹=1/${base} → ${base}⁻ⁿ=1/${denom}`);
      } else {
        // root: fractional exponent V^(1/n) = root_n(a^n) = a
        const rad = Math.pow(base, n);
        lawTitle = `${rad}^(1/${n}) = ${n === 2 ? "√" : `${sup(n)}√`}${rad} = ${base}`;
        expandedStr = `${rad} splits into ${n} equal ×${base} boxes`;
        valueStr = `${base} (since ${base}${sup(n)} = ${rad})`;

        ctx.shape(sceneLayer, "text", { x: 320, y: 112, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--alg-muted)" }, `Split ${rad} into ${n} equal multiplying boxes — 1 box is the ${n}th root!`);
        const boxW = 64;
        const gap = 16;
        const startX = 320 - ((n * (boxW + gap) - gap) / 2);
        for (let i = 0; i < n; i++) {
          drawTile(
            startX + i * (boxW + gap),
            142,
            boxW,
            64,
            String(base),
            i === 0 ? "var(--alg-mint-bg)" : "var(--alg-sky-bg)",
            i === 0 ? "var(--alg-mint-fg)" : "var(--alg-sky-fg)",
            i === 0 ? "var(--alg-ink-teal)" : "var(--alg-ink-blue)",
          );
          if (i < n - 1) {
            ctx.shape(sceneLayer, "text", { x: startX + i * (boxW + gap) + boxW + gap / 2, y: 180, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--alg-ink)" }, "×");
          }
        }
        ctx.shape(sceneLayer, "text", { x: startX + boxW / 2, y: 234, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `1 of ${n} equal factors = ${base}`);
      }

      // Top headline equation inside SVG card
      ctx.shape(sceneLayer, "rect", { x: 64, y: 40, width: 512, height: 42, rx: 12, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 67, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--alg-ink)" }, lawTitle);

      // Bottom interactive handle tracks for m and n
      const mDisabled = mode === "neg" || mode === "root";
      renderTrack(mX0, mW, 1, 5, m, "m", "var(--alg-ink-teal)", mDisabled, (v) => {
        m = v;
        ctx.sfx.pop();
        render();
      });
      renderTrack(nX0, nW, mode === "root" ? 2 : 1, 4, n, mode === "root" ? "root n" : "n", "var(--alg-ink-blue)", false, (v) => {
        n = v;
        ctx.sfx.pop();
        render();
      });

      mHandle.style.display = mDisabled ? "none" : "";
      moveHandle(mHandle, toMx(m), trackY);
      moveHandle(nHandle, toNx(n), trackY);

      ctx.status(
        mode === "root"
          ? `Splitting ${Math.pow(base, n)} into ${n} equal factor boxes gives ${base}!`
          : `Exponent rule: ${lawTitle}`,
      );
      addReadout(ctx, [
        ["Rule", lawTitle],
        ["Factors", expandedStr, "var(--alg-ink-blue)"],
        ["Result", valueStr, "var(--alg-ink-teal)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "prod", label: "aᵐ·aⁿ" },
          { value: "quot", label: "aᵐ÷aⁿ" },
          { value: "pow", label: "(aᵐ)ⁿ" },
          { value: "neg", label: "a⁻ⁿ" },
          { value: "root", label: "a¹/ⁿ" },
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.chime();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "Base 2" },
          { value: "3", label: "Base 3" },
          { value: "5", label: "Base 5" },
        ],
        String(base),
        (v) => {
          base = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 5. HS: 2x2 Systems Intersection Lab (dragChapter)
  function mountSystemsIntersection(ctx) {
    const svg = ctx.svg("2x2 linear systems intersection lab", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 228;
    const oy = 200;
    const scale = 28; // x, y in [-5, 5] -> x in [88, 368], y in [60, 340]
    const toPx = (x, y) => [ox + x * scale, oy - y * scale];

    // Line 1: y = m1 * x + b1  (drag handle adjusts intercept/shift)
    // Line 2: y = m2 * x + b2
    let m1 = 1;
    let b1 = 1;
    let m2 = -0.5;
    let b2 = 4;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const linesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const matrixLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, ...toPx(0, b1), {
      color: "#0f6e56",
      r: 13,
      label: "L₁",
      pulse: true,
      attrs: { "aria-label": "Drag Line 1 height" },
      onDrag: {
        onMove: (_px, py) => {
          const nb = clamp(Math.round(((oy - py) / scale) * 2) / 2, -4, 4);
          if (nb !== b1) {
            b1 = nb;
            ctx.sfx.tone(240 + (b1 + 4) * 32, 0.06);
            render();
          }
        },
      },
    });

    const h2 = ctx.handle(handleLayer, ...toPx(2, m2 * 2 + b2), {
      color: "#6d28d9",
      r: 13,
      label: "L₂",
      attrs: { "aria-label": "Drag Line 2 slope and position" },
      onDrag: {
        onMove: (px, py) => {
          const gx = clamp((px - ox) / scale, -4, 4);
          const gy = clamp((oy - py) / scale, -4, 4);
          const nextM = clamp(Math.round(((gy - b2) / (gx || 0.5)) * 4) / 4, -2, 2);
          if (nextM !== m2) {
            m2 = nextM;
            ctx.sfx.tone(300 + (m2 + 2) * 50, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      linesLayer.replaceChildren();
      matrixLayer.replaceChildren();

      for (let g = -5; g <= 5; g++) {
        const [px] = toPx(g, 0);
        const [, py] = toPx(0, g);
        ctx.shape(gridLayer, "line", { x1: px, y1: 56, x2: px, y2: 344, stroke: g === 0 ? "var(--ink)" : "var(--line)", "stroke-width": g === 0 ? 2 : 1, opacity: g === 0 ? 0.5 : 0.65 });
        ctx.shape(gridLayer, "line", { x1: 84, y1: py, x2: 372, y2: py, stroke: g === 0 ? "var(--ink)" : "var(--line)", "stroke-width": g === 0 ? 2 : 1, opacity: g === 0 ? 0.5 : 0.65 });
      }

      const drawLine = (m, b, color) => {
        const pts = [];
        for (let x = -5; x <= 5; x += 0.25) {
          const y = m * x + b;
          if (y >= -5.2 && y <= 5.2) pts.push(toPx(x, clamp(y, -5, 5)));
        }
        if (pts.length >= 2) {
          ctx.shape(linesLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: color, "stroke-width": 4, "stroke-linecap": "round" });
        }
      };
      drawLine(m1, b1, "#0f6e56");
      drawLine(m2, b2, "#6d28d9");

      const det = m1 - m2; // from -m1 x + y = b1, -m2 x + y = b2 -> det = -m1 + m2
      let solStr = "Parallel (No Solution)";
      if (Math.abs(det) > 0.05) {
        const xi = (b2 - b1) / det;
        const yi = m1 * xi + b1;
        solStr = `(${fmt(xi, 2)}, ${fmt(yi, 2)})`;
        if (xi >= -5 && xi <= 5 && yi >= -5 && yi <= 5) {
          const [ix, iy] = toPx(xi, yi);
          ctx.shape(linesLayer, "circle", { cx: ix, cy: iy, r: 9, fill: "#d97706", stroke: "#fff", "stroke-width": 2.5 });
        }
      }

      moveHandle(h1, ...toPx(0, b1));
      moveHandle(h2, ...toPx(2, clamp(m2 * 2 + b2, -4.5, 4.5)));

      // Live elimination matrix panel on right [392..608]
      ctx.shape(matrixLayer, "rect", { x: 392, y: 74, width: 214, height: 252, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(matrixLayer, "text", { x: 499, y: 104, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Augmented Matrix");
      ctx.shape(matrixLayer, "text", { x: 499, y: 146, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#0f6e56" }, `[ ${fmt(-m1, 1)}   1  |  ${fmt(b1, 1)} ]`);
      ctx.shape(matrixLayer, "text", { x: 499, y: 178, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#6d28d9" }, `[ ${fmt(-m2, 1)}   1  |  ${fmt(b2, 1)} ]`);
      ctx.shape(matrixLayer, "line", { x1: 416, y1: 204, x2: 582, y2: 204, stroke: "var(--line)" });
      ctx.shape(matrixLayer, "text", { x: 499, y: 234, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Determinant Δ = ${fmt(m2 - m1, 2)}`);
      ctx.shape(matrixLayer, "text", { x: 499, y: 274, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: Math.abs(det) < 0.05 ? "#dc5434" : "#d97706" }, solStr);

      ctx.status(
        Math.abs(det) < 0.05
          ? "⚠️ Slopes match (Δ = 0) — parallel lines never meet!"
          : `Lines cross at ${solStr}, solving both equations at once!`,
        Math.abs(det) < 0.05 ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Line 1", `y = ${fmt(m1, 1)}x + ${fmt(b1, 1)}`, "#0f6e56"],
        ["Line 2", `y = ${fmt(m2, 2)}x + ${fmt(b2, 1)}`, "#6d28d9"],
        ["Intersection", solStr, "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("‖ Make Parallel (Δ=0)", () => {
        m2 = m1;
        b2 = b1 === 2 ? -1 : 2;
        ctx.sfx.whoosh();
        render();
      }, { className: "alg-btn-amber" }),
      ctx.btn("⟂ Perpendicular", () => {
        m2 = -1 / (m1 || 1);
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 6. HS: Completing the Square & Parabola Vertex
  function mountCompletingSquare(ctx) {
    const svg = ctx.svg("Completing the square geometric tiles and parabola vertex", "0 0 640 400");
    ctx.stage.append(svg);

    let b = 4;
    let c = 1;
    let completed = false;

    const tileLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const graphLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, 184 + b * 14, 180, {
      color: "#d97706",
      r: 13,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag linear width b to resize the rectangle" },
      onDrag: {
        onMove: (px) => {
          const nextB = clamp(Math.round((px - 170) / 14), 1, 6);
          if (nextB !== b) {
            b = nextB;
            ctx.sfx.tone(240 + b * 36, 0.07);
            render();
          }
        },
      },
    });

    function render() {
      tileLayer.replaceChildren();
      graphLayer.replaceChildren();

      // Left half [36..318]: Geometric tiles for x² + bx -> (x + b/2)²
      const sqOriginX = 68;
      const sqOriginY = 92;
      const xLen = 112;
      const wing = b * 14;
      const halfWing = wing / 2;

      ctx.shape(tileLayer, "text", { x: 174, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, completed ? `Completed: (x + ${fmt(b / 2, 1)})²` : `Split bx into two (${fmt(b / 2, 1)})x wings`);

      // x² square
      ctx.shape(tileLayer, "rect", { x: sqOriginX, y: sqOriginY, width: xLen, height: xLen, rx: 6, fill: "#d9effd", stroke: "#0284c7", "stroke-width": 2.5 });
      ctx.shape(tileLayer, "text", { x: sqOriginX + xLen / 2, y: sqOriginY + xLen / 2 + 6, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "#0b4166" }, "x²");

      // Right wing (b/2)x
      ctx.shape(tileLayer, "rect", { x: sqOriginX + xLen + 4, y: sqOriginY, width: halfWing, height: xLen, rx: 5, fill: "#d4f3e5", stroke: "#0f6e56", "stroke-width": 2 });
      // Bottom wing (b/2)x
      ctx.shape(tileLayer, "rect", { x: sqOriginX, y: sqOriginY + xLen + 4, width: xLen, height: halfWing, rx: 5, fill: "#d4f3e5", stroke: "#0f6e56", "stroke-width": 2 });

      // Missing / snapped corner (b/2)²
      ctx.shape(tileLayer, "rect", {
        x: sqOriginX + xLen + 4,
        y: sqOriginY + xLen + 4,
        width: halfWing,
        height: halfWing,
        rx: 5,
        fill: completed ? "#fde9c6" : "none",
        stroke: "#d97706",
        "stroke-width": 2.5,
        "stroke-dasharray": completed ? "" : "5 4",
      });
      if (completed) {
        ctx.shape(tileLayer, "text", { x: sqOriginX + xLen + 4 + halfWing / 2, y: sqOriginY + xLen + 8 + halfWing / 2, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "#662d04" }, fmt((b / 2) * (b / 2), 2));
      }

      moveHandle(bHandle, sqOriginX + xLen + halfWing, sqOriginY + xLen / 2);

      // Right half [342..608]: Parabola y = x² + bx + c
      const gx0 = 475;
      const gy0 = 260;
      const gs = 22;
      ctx.shape(graphLayer, "rect", { x: 344, y: 54, width: 260, height: 292, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(graphLayer, "line", { x1: 356, y1: gy0, x2: 592, y2: gy0, stroke: "var(--line-strong)" });
      ctx.shape(graphLayer, "line", { x1: gx0, y1: 68, x2: gx0, y2: 334, stroke: "var(--line-strong)" });

      const pts = [];
      for (let xx = -5.5; xx <= 2.5; xx += 0.1) {
        const yy = xx * xx + b * xx + c;
        if (yy >= -3.2 && yy <= 8.5) pts.push([gx0 + xx * gs, gy0 - yy * gs]);
      }
      ctx.shape(graphLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.8 });

      const vx = -b / 2;
      const vy = c - (b * b) / 4;
      const [vpx, vpy] = [gx0 + vx * gs, clamp(gy0 - vy * gs, 72, 330)];
      ctx.shape(graphLayer, "circle", { cx: vpx, cy: vpy, r: 6.5, fill: "#dc5434", stroke: "#fff", "stroke-width": 2 });
      ctx.shape(graphLayer, "text", { x: vpx, y: clamp(vpy + 18, 88, 336), "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#dc5434" }, `V(${fmt(vx, 1)}, ${fmt(vy, 1)})`);

      const disc = b * b - 4 * c;
      ctx.status(
        completed
          ? `Square completed by adding (${fmt(b / 2, 1)})² = ${fmt((b * b) / 4, 2)}!`
          : `Tap Snap Corner Tile to complete (x + ${fmt(b / 2, 1)})²!`,
        completed ? "good" : "",
      );
      addReadout(ctx, [
        ["Standard", `x² + ${b}x + ${c}`],
        ["Vertex Form", `(x + ${fmt(b / 2, 1)})² ${vy >= 0 ? `+ ${fmt(vy, 2)}` : `− ${fmt(-vy, 2)}`}`],
        ["Discriminant Δ", `${fmt(disc, 1)} (${disc > 0 ? "2 roots" : disc === 0 ? "1 double root" : "0 real roots"})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🧩 Snap Corner Tile", () => {
        completed = !completed;
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-amber" }),
      ctx.btn("Cycle c (−2..+4)", () => {
        c = c >= 4 ? -2 : c + 1;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 6b. HS: Log Laws & Slide-Rule Adder
  function mountLogSlideRule(ctx) {
    const svg = ctx.svg("Logarithmic slide rule adding lengths for multiplication and division", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "prod"; // prod | quot | pow
    let a = 2.0;
    let b = 3.0;
    let p = 2.0;

    const scaleLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // 3-decade D-scale [0.1 .. 100]: log10 in [-1, 2]
    const x0 = 56;
    const W = 528;
    const decW = W / 3; // 176 px per decade
    const toRawDx = (v) => x0 + ((Math.log10(Math.max(0.05, v)) + 1) / 3) * W;
    const toDx = (v) => {
      const safe = Math.max(0.1, Math.min(100, v));
      return x0 + ((Math.log10(safe) + 1) / 3) * W;
    };
    const fromDx = (px) => {
      const u = clamp((px - x0) / W, 0, 1);
      return Math.pow(10, -1 + u * 3);
    };

    const cBarY = 178;
    const dBarY = 244;

    const aHandle = ctx.handle(handleLayer, toDx(a), 144, {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag first log number a" },
      onDrag: {
        onMove: (px) => {
          const raw = clamp(fromDx(px), 1.0, 9.5);
          const next = Math.round(raw * 4) / 4;
          if (next !== a) {
            a = clamp(next, 1.0, 9.5);
            ctx.sfx.tone(240 + Math.log10(a) * 260, 0.05);
            render();
          }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, toDx(a * b), 332, {
      color: "var(--alg-ink-amber)",
      r: 13,
      hitR: 24,
      label: mode === "pow" ? "p" : "b",
      attrs: { "aria-label": "Drag second log number b or power p" },
      onDrag: {
        onMove: (px) => {
          if (mode === "pow") {
            const denomPx = Math.max(12, Math.log10(Math.max(1.15, a)) * decW);
            const pTarget = clamp((px - toDx(1)) / denomPx, 0.5, 2.5);
            const nextP = Math.round(pTarget * 4) / 4;
            if (nextP !== p) {
              p = clamp(nextP, 0.5, 2.5);
              ctx.sfx.tone(280 + p * 80, 0.05);
              render();
            }
          } else if (mode === "prod") {
            const targetVal = clamp(fromDx(px), a, 95);
            const nextB = clamp(Math.round((targetVal / a) * 4) / 4, 1.0, 9.5);
            if (nextB !== b) {
              b = nextB;
              ctx.sfx.tone(260 + Math.log10(b) * 240, 0.05);
              render();
            }
          } else {
            // quot: bHandle tracks result a / b at C=1 monotonically
            const minRes = a / 9.5;
            const maxRes = a;
            const targetRes = clamp(fromDx(px), minRes, maxRes);
            const nextB = clamp(Math.round((a / targetRes) * 4) / 4, 1.0, 9.5);
            if (nextB !== b) {
              b = nextB;
              ctx.sfx.tone(260 + Math.log10(b) * 240, 0.05);
              render();
            }
          }
        },
      },
    });

    function render() {
      scaleLayer.replaceChildren();

      const safeA = Math.max(1.0, a);
      const safeB = Math.max(1.0, b);
      const safeP = Math.max(0.5, p);

      const logA = Math.log10(safeA);
      const logB = Math.log10(safeB);
      const result =
        mode === "prod"
          ? safeA * safeB
          : mode === "quot"
            ? safeA / safeB
            : Math.pow(safeA, safeP);
      const logRes = Math.log10(Math.max(0.05, result));
      const offScale = result > 100.01;

      ctx.shape(scaleLayer, "rect", { x: 34, y: 22, width: 572, height: 344, rx: 20, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });

      // Top visual length bars [y: 50..88]
      const unit1X = toDx(1);
      const barY = 52;
      ctx.shape(scaleLayer, "line", { x1: unit1X, y1: 48, x2: unit1X, y2: 296, stroke: "var(--alg-line-strong)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      ctx.shape(scaleLayer, "text", { x: unit1X, y: 42, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-muted)" }, "0 = log₁₀(1)");

      if (mode === "prod") {
        const wA = logA * decW;
        const wB = logB * decW;
        ctx.shape(scaleLayer, "rect", { x: unit1X, y: barY, width: Math.max(4, wA), height: 24, rx: 6, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 1.8 });
        if (wA >= 44) ctx.shape(scaleLayer, "text", { x: unit1X + wA / 2, y: barY + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `log ${fmt(safeA, 1)}`);
        ctx.shape(scaleLayer, "rect", { x: unit1X + wA, y: barY, width: Math.max(4, wB), height: 24, rx: 6, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 1.8 });
        if (wB >= 48) ctx.shape(scaleLayer, "text", { x: unit1X + wA + wB / 2, y: barY + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-amber-fg)" }, `+log ${fmt(safeB, 1)}`);
      } else if (mode === "quot") {
        const wA = logA * decW;
        const wB = logB * decW;
        const xRes = toDx(result);
        ctx.shape(scaleLayer, "rect", { x: unit1X, y: barY, width: Math.max(4, wA), height: 22, rx: 6, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 1.8 });
        if (wA >= 44) ctx.shape(scaleLayer, "text", { x: unit1X + wA / 2, y: barY + 15, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `log ${fmt(safeA, 1)}`);
        ctx.shape(scaleLayer, "rect", { x: xRes, y: barY + 25, width: Math.max(4, wB), height: 18, rx: 6, fill: "var(--alg-rose-bg)", stroke: "var(--alg-ink-crimson)", "stroke-width": 1.8 });
        if (wB >= 50) ctx.shape(scaleLayer, "text", { x: xRes + wB / 2, y: barY + 38, "text-anchor": "middle", "font-size": 10.5, "font-weight": 900, fill: "var(--alg-rose-fg)" }, `−log ${fmt(safeB, 1)}`);
      } else {
        const wA = Math.max(4, logA * decW);
        const wTotal = Math.max(4, logRes * decW);
        const barW = Math.min(340, wTotal);
        ctx.shape(scaleLayer, "rect", { x: unit1X, y: barY, width: barW, height: 24, rx: 6, fill: "var(--alg-violet-bg)", stroke: "var(--alg-ink-violet)", "stroke-width": 1.8 });
        if (barW >= 62) ctx.shape(scaleLayer, "text", { x: unit1X + barW / 2, y: barY + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-violet-fg)" }, `${fmt(safeP, 1)}×log ${fmt(safeA, 1)}`);
        ctx.shape(scaleLayer, "rect", { x: unit1X, y: barY + 27, width: wA, height: 12, rx: 4, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 1.5 });
      }

      // Sliding Upper C-Scale [1..10]
      const cStartX = mode === "prod" ? toDx(safeA) : mode === "quot" ? toDx(safeA / safeB) : unit1X;
      const cWidth = mode === "pow" ? clamp(logRes * decW + 24, decW, 352) : decW;
      ctx.shape(scaleLayer, "rect", { x: cStartX - 10, y: cBarY, width: cWidth + 20, height: 48, rx: 10, fill: "var(--alg-sky-bg)", stroke: "var(--alg-ink-blue)", "stroke-width": 2 });
      ctx.shape(scaleLayer, "text", { x: cStartX - 4, y: cBarY - 6, "font-size": 11.5, "font-weight": 900, fill: "var(--alg-ink-blue)" }, mode === "pow" ? "Power Scale" : "Sliding C-Scale");

      if (mode !== "pow") {
        for (const t of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
          const tx = cStartX + Math.log10(t) * decW;
          ctx.shape(scaleLayer, "line", { x1: tx, y1: cBarY + 32, x2: tx, y2: cBarY + 48, stroke: "var(--alg-ink-blue)", "stroke-width": t === 1 || t === 10 ? 2.5 : 1.5 });
          if (t <= 6 || t === 8 || t === 10) {
            ctx.shape(scaleLayer, "text", { x: tx, y: cBarY + 24, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-sky-fg)" }, String(t));
          }
        }
      } else {
        ctx.shape(scaleLayer, "text", { x: cStartX + 12, y: cBarY + 29, "font-size": 13, "font-weight": 900, fill: "var(--alg-sky-fg)" }, `${fmt(safeA, 2)}^${fmt(safeP, 2)} = ${fmt(result, 2)}`);
      }

      // Fixed Lower D-Scale [0.1..100]
      ctx.shape(scaleLayer, "rect", { x: x0 - 10, y: dBarY, width: W + 20, height: 50, rx: 10, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line-strong)", "stroke-width": 2 });
      ctx.shape(scaleLayer, "text", { x: x0, y: dBarY + 42, "font-size": 11, "font-weight": 900, fill: "var(--alg-muted)" }, "Fixed D-Scale (log₁₀)");

      const dTicks = [0.1, 0.2, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 20, 30, 50, 100];
      for (const t of dTicks) {
        const tx = toDx(t);
        const major = t === 0.1 || t === 1 || t === 10 || t === 100;
        ctx.shape(scaleLayer, "line", { x1: tx, y1: dBarY, x2: tx, y2: dBarY + (major ? 18 : 12), stroke: major ? "var(--alg-ink)" : "var(--alg-line-strong)", "stroke-width": major ? 2.4 : 1.4 });
        ctx.shape(scaleLayer, "text", { x: tx, y: dBarY + 30, "text-anchor": "middle", "font-size": major ? 12 : 10.5, "font-weight": major ? 900 : 700, fill: "var(--alg-ink)" }, String(t));
      }

      // Bottom slider guide track for bHandle at y=332
      ctx.shape(scaleLayer, "line", { x1: x0, y1: 332, x2: x0 + W, y2: 332, stroke: "var(--alg-line)", "stroke-width": 3, "stroke-linecap": "round" });

      // Vertical readout hairline & result pill (above scales at y=98..122, zero handle overlap!)
      const rawResX = toRawDx(result);
      const resX = clamp(rawResX, x0, x0 + W);

      if (offScale) {
        // Off-scale right (> 100): show arrow past 100 instead of falsely pinning hairline onto tick 100
        ctx.shape(scaleLayer, "line", { x1: 548, y1: dBarY + 24, x2: 594, y2: dBarY + 24, stroke: "var(--alg-ink-amber)", "stroke-width": 3, "stroke-dasharray": "5 4" });
        ctx.shape(scaleLayer, "rect", { x: 432, y: 98, width: 158, height: 24, rx: 8, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 1.6 });
        ctx.shape(scaleLayer, "text", { x: 511, y: 114, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--alg-amber-fg)" }, `> 100 (${fmt(result, 2)}) →`);
      } else {
        ctx.shape(scaleLayer, "line", { x1: resX, y1: 122, x2: resX, y2: 332, stroke: "var(--alg-ink-amber)", "stroke-width": 2.8 });
        ctx.shape(scaleLayer, "rect", { x: clamp(resX - 44, 48, 504), y: 98, width: 88, height: 24, rx: 8, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 1.6 });
        ctx.shape(scaleLayer, "text", { x: clamp(resX, 92, 548), y: 114, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-amber-fg)" }, `= ${fmt(result, 2)}`);
      }

      // Handle positions (zero overlap with result badge at y=98..122)
      moveHandle(aHandle, toDx(safeA), 144);
      moveHandle(bHandle, clamp(resX, 60, 580), 332);
      const bLbl = bHandle.querySelector("text");
      if (bLbl) bLbl.textContent = mode === "pow" ? "p" : "b";

      const eqStr =
        mode === "prod"
          ? `log(${fmt(safeA, 2)}) + log(${fmt(safeB, 2)}) = log(${fmt(result, 2)})`
          : mode === "quot"
            ? `log(${fmt(safeA, 2)}) − log(${fmt(safeB, 2)}) = log(${fmt(result, 2)})`
            : `${fmt(safeP, 2)}·log(${fmt(safeA, 2)}) = log(${fmt(result, 2)})`;

      ctx.status(
        mode === "prod"
          ? `Align C=1 over ${fmt(safeA, 2)}: reading under ${fmt(safeB, 2)} lands on ${fmt(result, 2)}!`
          : mode === "quot"
            ? `Align C=${fmt(safeB, 2)} over ${fmt(safeA, 2)}: reading under C=1 gives ${fmt(result, 2)}!`
            : `Scaling log₁₀(${fmt(safeA, 2)}) by ${fmt(safeP, 2)} reaches ${fmt(result, 2)}!`,
      );
      addReadout(ctx, [
        ["Slide Rule Law", eqStr],
        ["Log Sum", `${fmt(logA, 3)} ${mode === "quot" ? "−" : mode === "prod" ? "+" : "×"} ${fmt(mode === "pow" ? safeP : logB, 3)} = ${fmt(logRes, 3)}`, "var(--alg-ink-blue)"],
        ["Answer", mode === "prod" ? `${fmt(safeA, 2)} × ${fmt(safeB, 2)} = ${fmt(result, 2)}` : mode === "quot" ? `${fmt(safeA, 2)} ÷ ${fmt(safeB, 2)} = ${fmt(result, 2)}` : `${fmt(safeA, 2)}^${fmt(safeP, 2)} = ${fmt(result, 2)}`, "var(--alg-ink-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "prod", label: "a × b" },
          { value: "quot", label: "a ÷ b" },
          { value: "pow", label: "aᵖ" },
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.chime();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("2 × 3 = 6", () => {
        mode = "prod";
        a = 2;
        b = 3;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-mint" }),
      ctx.btn("8 ÷ 2 = 4", () => {
        mode = "quot";
        a = 8;
        b = 2;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-sky" }),
      ctx.btn("3² = 9", () => {
        mode = "pow";
        a = 3;
        p = 2;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 6c. HS: Quadratic Discriminant & Roots (Real + Complex Conjugate Inset)
  function mountQuadraticDiscriminant(ctx) {
    const svg = ctx.svg("Quadratic parabola and discriminant splitting into real or complex roots", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 1.0;
    let h = 0.5;
    let k = -2.25;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Left parabola plane [38..388], center (213, 200), scale 34
    const ox = 213;
    const oy = 200;
    const sc = 34;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    const vHandle = ctx.handle(handleLayer, ...toPx(h, k), {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 24,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag parabola vertex (h, k)" },
      onDrag: {
        onMove: (px, py) => {
          const nh = clamp(Math.round(((px - ox) / sc) * 4) / 4, -2.5, 2.5);
          let nk = clamp(Math.round(((oy - py) / sc) * 4) / 4, -4.0, 4.0);
          if (Math.abs(nk) <= 0.16) nk = 0; // easy kiss snap
          if (nh !== h || nk !== k) {
            h = nh;
            k = nk;
            if (k === 0) ctx.sfx.win();
            else ctx.sfx.tone(240 + (4 - k) * 28, 0.05);
            render();
          }
        },
      },
    });

    const aHandle = ctx.handle(handleLayer, ...toPx(h + 1, k + a), {
      color: "var(--alg-ink-amber)",
      r: 12,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag curvature handle a" },
      onDrag: {
        onMove: (_px, py) => {
          const yAt = (oy - py) / sc;
          let nextA = Math.round((yAt - k) * 4) / 4;
          if (Math.abs(nextA) < 0.25) nextA = nextA >= 0 ? 0.25 : -0.25;
          nextA = clamp(nextA, -2.0, 2.0);
          if (nextA !== a) {
            a = nextA;
            ctx.sfx.tone(300 + a * 60, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();

      // Guard |a| >= 0.25
      if (Math.abs(a) < 0.25) a = a >= 0 ? 0.25 : -0.25;

      const b = -2 * a * h;
      const c = a * h * h + k;
      const disc = b * b - 4 * a * c; // equals -4*a*k

      // Left graph panel
      ctx.shape(plotLayer, "rect", { x: 34, y: 36, width: 358, height: 328, rx: 18, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      for (let g = -4; g <= 4; g++) {
        const [gx] = toPx(g, 0);
        const [, gy] = toPx(0, g);
        ctx.shape(plotLayer, "line", { x1: gx, y1: 46, x2: gx, y2: 354, stroke: g === 0 ? "var(--alg-line-strong)" : "var(--alg-line)", "stroke-width": g === 0 ? 1.8 : 1 });
        ctx.shape(plotLayer, "line", { x1: 44, y1: gy, x2: 382, y2: gy, stroke: g === 0 ? "var(--alg-ink)" : "var(--alg-line)", "stroke-width": g === 0 ? 2 : 1 });
      }

      // Parabola curve clipped cleanly inside [44..382, 46..354]
      const pts = [];
      for (let xx = -4.6; xx <= 4.6; xx += 0.08) {
        const yy = a * (xx - h) * (xx - h) + k;
        if (yy >= -4.5 && yy <= 4.5) pts.push(toPx(xx, yy));
      }
      if (pts.length >= 2) {
        ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--alg-ink-teal)", "stroke-width": 4, "stroke-linecap": "round" });
      }

      // Roots calculation
      let rootDesc = "";
      let re1 = h;
      let re2 = h;
      let im = 0;

      if (disc > 1e-4) {
        const sq = Math.sqrt(disc) / (2 * Math.abs(a));
        re1 = h - sq;
        re2 = h + sq;
        rootDesc = `x = ${fmt(re1, 2)}, ${fmt(re2, 2)}`;
        for (const rx of [re1, re2]) {
          if (rx >= -4.6 && rx <= 4.6) {
            const [rpx, rpy] = toPx(rx, 0);
            ctx.shape(plotLayer, "circle", { cx: rpx, cy: rpy, r: 7.5, fill: "var(--alg-ink-green)", stroke: "var(--alg-panel)", "stroke-width": 2 });
          }
        }
      } else if (Math.abs(disc) <= 1e-4) {
        rootDesc = `Double x = ${fmt(h, 2)}`;
        const [rpx, rpy] = toPx(h, 0);
        ctx.shape(plotLayer, "circle", { cx: rpx, cy: rpy, r: 8.5, fill: "var(--alg-ink-amber)", stroke: "var(--alg-panel)", "stroke-width": 2 });
      } else {
        im = Math.sqrt(Math.abs(disc)) / (2 * Math.abs(a));
        rootDesc = `${fmt(h, 2)} ± ${fmt(im, 2)}i`;
      }

      // Right inset: Discriminant & Argand Complex Plane [406..606]
      const cx0 = 506;
      const cy0 = 236;
      const cSc = 22;
      ctx.shape(plotLayer, "rect", { x: 406, y: 36, width: 200, height: 328, rx: 18, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "rect", { x: 418, y: 48, width: 176, height: 64, rx: 12, fill: disc > 1e-4 ? "var(--alg-mint-bg)" : Math.abs(disc) <= 1e-4 ? "var(--alg-amber-bg)" : "var(--alg-violet-bg)" });
      ctx.shape(plotLayer, "text", { x: 506, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: disc > 1e-4 ? "var(--alg-mint-fg)" : Math.abs(disc) <= 1e-4 ? "var(--alg-amber-fg)" : "var(--alg-violet-fg)" }, `Δ = ${fmt(disc, 2)}`);
      ctx.shape(plotLayer, "text", { x: 506, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: disc > 1e-4 ? "var(--alg-mint-fg)" : Math.abs(disc) <= 1e-4 ? "var(--alg-amber-fg)" : "var(--alg-violet-fg)" }, disc > 1e-4 ? "2 Real Roots (Δ > 0)" : Math.abs(disc) <= 1e-4 ? "1 Double Root (Δ = 0)" : "2 Complex Roots (Δ < 0)");

      // Argand axes inside inset
      ctx.shape(plotLayer, "text", { x: 506, y: 136, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-muted)" }, "Root Map in ℂ (Re vs Im)");
      ctx.shape(plotLayer, "line", { x1: 422, y1: cy0, x2: 590, y2: cy0, stroke: "var(--alg-line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: cx0, y1: 146, x2: cx0, y2: 326, stroke: "var(--alg-line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 586, y: cy0 - 6, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, fill: "var(--alg-muted)" }, "Re");
      ctx.shape(plotLayer, "text", { x: cx0 + 6, y: 156, "font-size": 10.5, "font-weight": 700, fill: "var(--alg-muted)" }, "Im");

      if (disc >= -1e-4) {
        const px1 = clamp(cx0 + re1 * cSc, 428, 584);
        const px2 = clamp(cx0 + re2 * cSc, 428, 584);
        ctx.shape(plotLayer, "circle", { cx: px1, cy: cy0, r: 7, fill: Math.abs(disc) <= 1e-4 ? "var(--alg-ink-amber)" : "var(--alg-ink-green)" });
        ctx.shape(plotLayer, "circle", { cx: px2, cy: cy0, r: 7, fill: Math.abs(disc) <= 1e-4 ? "var(--alg-ink-amber)" : "var(--alg-ink-green)" });
      } else {
        const px = clamp(cx0 + h * cSc, 430, 582);
        const pyTop = clamp(cy0 - im * cSc, 154, cy0 - 8);
        const pyBot = clamp(cy0 + im * cSc, cy0 + 8, 318);
        ctx.shape(plotLayer, "line", { x1: px, y1: pyTop, x2: px, y2: pyBot, stroke: "var(--alg-ink-violet)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(plotLayer, "circle", { cx: px, cy: pyTop, r: 7, fill: "var(--alg-ink-violet)" });
        ctx.shape(plotLayer, "circle", { cx: px, cy: pyBot, r: 7, fill: "var(--alg-ink-violet)" });
      }
      ctx.shape(plotLayer, "text", { x: 506, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink)" }, rootDesc);

      moveHandle(vHandle, ...toPx(h, clamp(k, -4.0, 4.0)));
      moveHandle(aHandle, ...toPx(h + 1, clamp(k + a, -4.0, 4.0)));

      ctx.status(
        disc > 1e-4
          ? `Δ = ${fmt(disc, 2)} > 0: parabola crosses the x-axis twice!`
          : Math.abs(disc) <= 1e-4
            ? `✨ Δ = 0: vertex kisses the x-axis at a single double root x = ${fmt(h, 2)}!`
            : `Δ = ${fmt(disc, 2)} < 0: parabola lifts off — roots split into complex pair ${rootDesc}!`,
        Math.abs(disc) <= 1e-4 ? "good" : "",
      );
      addReadout(ctx, [
        ["Equation", `${fmt(a, 2)}x² ${b >= 0 ? "+" : "−"} ${fmt(Math.abs(b), 2)}x ${c >= 0 ? "+" : "−"} ${fmt(Math.abs(c), 2)}`],
        ["Discriminant Δ", fmt(disc, 2), disc > 1e-4 ? "var(--alg-ink-green)" : Math.abs(disc) <= 1e-4 ? "var(--alg-ink-amber)" : "var(--alg-ink-violet)"],
        ["Roots", rootDesc],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2 Real Roots", () => {
        a = 1.0;
        h = 0.5;
        k = -2.25;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-mint" }),
      ctx.btn("Kiss (Δ=0)", () => {
        a = 1.0;
        h = 1.0;
        k = 0;
        ctx.sfx.win();
        render();
      }, { className: "alg-btn-amber" }),
      ctx.btn("Complex (Δ<0)", () => {
        a = 1.0;
        h = 0.5;
        k = 2.0;
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Flip Curve (a ↔ −a)", () => {
        a = -a;
        ctx.sfx.whoosh();
        render();
      }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 7. UG: Polynomial Roots & Multiplicity Bouncer
  function mountPolyMultiplicity(ctx) {
    const svg = ctx.svg("Polynomial roots and multiplicity bouncer", "0 0 640 400");
    ctx.stage.append(svg);

    let r1 = -2;
    let r2 = 0.5;
    let r3 = 2.5;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const oy = 200;
    const sx = 64; // x in [-4, 4] -> [64, 576]
    const sy = 18;
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    const makeRootHandle = (idx, color, lbl) =>
      ctx.handle(handleLayer, toPx(idx === 1 ? r1 : idx === 2 ? r2 : r3, 0)[0], oy, {
        color,
        r: 13,
        label: lbl,
        pulse: idx === 1,
        attrs: { "aria-label": `Drag polynomial root ${lbl}` },
        onDrag: {
          onMove: (px) => {
            const val = clamp(Math.round(((px - ox) / sx) * 4) / 4, -3.5, 3.5);
            if (idx === 1 && val !== r1) r1 = val;
            else if (idx === 2 && val !== r2) r2 = val;
            else if (idx === 3 && val !== r3) r3 = val;
            else return;
            ctx.sfx.tone(240 + (val + 3.5) * 40, 0.05);
            render();
          },
        },
      });

    const h1 = makeRootHandle(1, "#0f6e56", "r₁");
    const h2 = makeRootHandle(2, "#0284c7", "r₂");
    const h3 = makeRootHandle(3, "#6d28d9", "r₃");

    function render() {
      gridLayer.replaceChildren();
      curveLayer.replaceChildren();

      ctx.shape(gridLayer, "line", { x1: 48, y1: oy, x2: 592, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(gridLayer, "line", { x1: ox, y1: 44, x2: ox, y2: 356, stroke: "var(--line-strong)", "stroke-width": 1.5 });
      for (let gx = -4; gx <= 4; gx++) {
        const [px] = toPx(gx, 0);
        ctx.shape(gridLayer, "line", { x1: px, y1: 44, x2: px, y2: 356, stroke: "var(--line)", opacity: 0.55 });
        ctx.shape(gridLayer, "text", { x: px, y: oy + 22, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, gx);
      }

      const pts = [];
      for (let x = -4; x <= 4; x += 0.05) {
        const y = (x - r1) * (x - r2) * (x - r3);
        if (y >= -9 && y <= 9) pts.push(toPx(x, y));
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4.2 });

      moveHandle(h1, toPx(r1, 0)[0], oy);
      moveHandle(h2, toPx(r2, 0)[0], oy);
      moveHandle(h3, toPx(r3, 0)[0], oy);

      const d12 = Math.abs(r1 - r2) < 0.01;
      const d23 = Math.abs(r2 - r3) < 0.01;
      const d13 = Math.abs(r1 - r3) < 0.01;
      const multDesc =
        d12 && d23
          ? "Triple Root (m=3): Inflection cross!"
          : d12 || d23 || d13
            ? "Double Root (m=2): Bounces off x-axis!"
            : "3 Simple Roots (m=1): All cross cleanly!";

      ctx.status(multDesc, d12 || d23 || d13 ? "good" : "");
      addReadout(ctx, [
        ["Roots", `${fmt(r1, 2)}, ${fmt(r2, 2)}, ${fmt(r3, 2)}`],
        ["Behavior", multDesc.split(":")[0]],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Double Bounce (r₁=r₂)", () => {
        r1 = -1;
        r2 = -1;
        r3 = 2;
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-sky" }),
      ctx.btn("Triple Inflect (r₁=r₂=r₃)", () => {
        r1 = 0;
        r2 = 0;
        r3 = 0;
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Spread Simple Roots", () => {
        r1 = -2;
        r2 = 0.5;
        r3 = 2.5;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 8. UG: Dihedral Group D_4 Symmetry Square
  function mountDihedralD4(ctx) {
    const svg = ctx.svg("Dihedral group D4 square symmetry and Cayley table", "0 0 640 400");
    ctx.stage.append(svg);

    // Elements: 0:e, 1:r1(90), 2:r2(180), 3:r3(270), 4:H(flipY), 5:V(flipX), 6:D(diag), 7:A(anti-diag)
    const names = ["e", "r", "r²", "r³", "H", "V", "D", "D′"];
    // Permute corners [TL, TR, BR, BL]
    const base = [1, 2, 3, 4];
    const ops = [
      (p) => [p[0], p[1], p[2], p[3]], // e
      (p) => [p[3], p[0], p[1], p[2]], // r (90 CW)
      (p) => [p[2], p[3], p[0], p[1]], // r^2
      (p) => [p[1], p[2], p[3], p[0]], // r^3
      (p) => [p[3], p[2], p[1], p[0]], // H (flip top<->bottom)
      (p) => [p[1], p[0], p[3], p[2]], // V (flip left<->right)
      (p) => [p[0], p[3], p[2], p[1]], // D (main diag TL-BR)
      (p) => [p[2], p[1], p[0], p[3]], // D' (anti-diag TR-BL)
    ];

    function compose(g, h) {
      const target = ops[g](ops[h](base));
      return ops.findIndex((fn) => {
        const res = fn(base);
        return res.every((v, i) => v === target[i]);
      });
    }

    let current = 0;
    let lastOp = 0;

    const tileLayer = ctx.shape(svg, "g", {});
    const tableLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function applyOp(opIdx) {
      lastOp = opIdx;
      current = compose(opIdx, current);
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      tileLayer.replaceChildren();
      tableLayer.replaceChildren();

      const corners = ops[current](base);
      const colors = ["#0f6e56", "#0284c7", "#d97706", "#6d28d9"];

      // Painted tile on left [58..258, y: 100..300]
      const tx = 158;
      const ty = 200;
      const half = 88;
      ctx.shape(tileLayer, "rect", {
        x: tx - half,
        y: ty - half,
        width: half * 2,
        height: half * 2,
        rx: 20,
        fill: "var(--surface-lowest)",
        stroke: "var(--ink)",
        "stroke-width": 3,
      });

      // Asymmetric corner marker triangles
      const coords = [
        [tx - half + 26, ty - half + 26],
        [tx + half - 26, ty - half + 26],
        [tx + half - 26, ty + half - 26],
        [tx - half + 26, ty + half - 26],
      ];
      corners.forEach((val, idx) => {
        const [cx, cy] = coords[idx];
        const g = ctx.shape(tileLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Tap corner ${val} to rotate 90 degrees`,
        });
        ctx.shape(g, "circle", { cx, cy, r: 20, fill: colors[val - 1], stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#fff", "pointer-events": "none" }, val);
        g.addEventListener("click", () => applyOp(1));
      });
      ctx.shape(tileLayer, "text", { x: tx, y: ty + 8, "text-anchor": "middle", "font-size": 24, "font-weight": 900 }, names[current]);
      ctx.shape(tileLayer, "text", { x: tx, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `State: ${names[current]}`);

      // Cayley composition table on right [296..608, y: 54..366]
      const x0 = 304;
      const y0 = 60;
      const cell = 33;
      for (let r = -1; r < 8; r++) {
        for (let c = -1; c < 8; c++) {
          const rx = x0 + (c + 1) * cell;
          const ry = y0 + (r + 1) * cell;
          if (r === -1 && c === -1) {
            ctx.shape(tableLayer, "text", { x: rx + cell / 2, y: ry + 21, "text-anchor": "middle", "font-size": 13, "font-weight": 900 }, "∘");
            continue;
          }
          if (r === -1 || c === -1) {
            const idx = r === -1 ? c : r;
            const hl = (r === -1 && idx === lastOp) || (c === -1 && idx === current);
            ctx.shape(tableLayer, "rect", { x: rx + 1, y: ry + 1, width: cell - 2, height: cell - 2, rx: 6, fill: hl ? "#fde9c6" : "var(--surface-low)" });
            ctx.shape(tableLayer, "text", { x: rx + cell / 2, y: ry + 21, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: hl ? "#662d04" : "var(--ink)" }, names[idx]);
            continue;
          }
          const prod = compose(r, c);
          const isMatch = r === lastOp && c === compose(lastOp, current);
          const isRow = r === lastOp;
          ctx.shape(tableLayer, "rect", {
            x: rx + 1,
            y: ry + 1,
            width: cell - 2,
            height: cell - 2,
            rx: 5,
            fill: prod === current && isRow ? "#d4f3e5" : isRow ? "#eff6ff" : "var(--surface-lowest)",
            stroke: prod === current && isRow ? "#0f6e56" : "var(--line)",
            "stroke-width": prod === current && isRow ? 2 : 1,
          });
          ctx.shape(tableLayer, "text", { x: rx + cell / 2, y: ry + 21, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: isMatch ? "#0f6e56" : "var(--ink)" }, names[prod]);
        }
      }

      ctx.status(`Applied ${names[lastOp]} → tile symmetry is now ${names[current]} (corners [${corners.join(", ")}])`);
      addReadout(ctx, [
        ["Current Element", names[current]],
        ["Corner Order", `[${corners.join(", ")}]`],
        ["Group Order", "|D₄| = 8 (Non-abelian)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↻ Rotate 90° (r)", () => applyOp(1), { className: "alg-btn-mint" }),
      ctx.btn("↕ Flip H", () => applyOp(4), { className: "alg-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↔ Flip V", () => applyOp(5), { className: "alg-btn-sky" }),
      ctx.btn("⤢ Flip Diag", () => applyOp(6), { className: "alg-btn-violet" }),
      ctx.btn("Reset e", () => {
        current = 0;
        lastOp = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 8b. UG: Box Factoring & Vieta's Roots
  function mountPolynomialFactorGrid(ctx) {
    const svg = ctx.svg("Interactive factoring area box and Vieta's roots parabola", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "box"; // box: (x+p)(x+q) | root: (x-r)(x-s)
    let r = 2.0;
    let s = -1.0;
    let selectedTile = "const";

    const boxLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const graphLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Right parabola plot [336..604], origin (470, 224), scale x=30, y=14
    const gx0 = 470;
    const gy0 = 224;
    const gsx = 30;
    const gsy = 14;
    const toGx = (x) => gx0 + x * gsx;
    const toGy = (y) => gy0 - y * gsy;

    const rHandle = ctx.handle(handleLayer, toGx(r), gy0, {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 24,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag first root r" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - gx0) / gsx) * 2) / 2, -3.5, 3.5);
          if (next !== r) {
            r = next;
            ctx.sfx.tone(240 + (r + 3.5) * 35, 0.05);
            render();
          }
        },
      },
    });

    const sHandle = ctx.handle(handleLayer, toGx(s), gy0, {
      color: "var(--alg-ink-blue)",
      r: 13,
      hitR: 24,
      label: "s",
      attrs: { "aria-label": "Drag second root s" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - gx0) / gsx) * 2) / 2, -3.5, 3.5);
          if (next !== s) {
            s = next;
            ctx.sfx.tone(280 + (s + 3.5) * 35, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      boxLayer.replaceChildren();
      clickLayer.replaceChildren();
      graphLayer.replaceChildren();

      // Coefficients of (x - r)(x - s) = x^2 + b*x + c
      const p = -r; // factor shift in (x + p)
      const q = -s; // factor shift in (x + q)
      const b = -(r + s);
      const c = r * s;

      // Left Area Box Card [32..314, y: 40..358]
      ctx.shape(boxLayer, "rect", { x: 32, y: 40, width: 282, height: 318, rx: 18, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      const topExpr =
        mode === "box"
          ? `(x ${p >= 0 ? `+ ${fmt(p, 1)}` : `− ${fmt(-p, 1)}`})(x ${q >= 0 ? `+ ${fmt(q, 1)}` : `− ${fmt(-q, 1)}`})`
          : `(x ${r >= 0 ? `− ${fmt(r, 1)}` : `+ ${fmt(-r, 1)}`})(x ${s >= 0 ? `− ${fmt(s, 1)}` : `+ ${fmt(-s, 1)}`})`;
      ctx.shape(boxLayer, "text", { x: 173, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, topExpr);

      const bx = 86;
      const by = 104;
      const w1 = 104;
      const w2 = clamp(56 + Math.abs(p) * 14, 48, 102);
      const h1 = 104;
      const h2 = clamp(56 + Math.abs(q) * 14, 48, 102);

      // Column & row headers
      ctx.shape(boxLayer, "text", { x: bx + w1 / 2, y: by - 10, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-teal)" }, "x");
      ctx.shape(boxLayer, "text", { x: bx + w1 + 4 + w2 / 2, y: by - 10, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: p >= 0 ? "var(--alg-ink-teal)" : "var(--alg-ink-crimson)" }, p >= 0 ? `+${fmt(p, 1)}` : `−${fmt(-p, 1)}`);
      ctx.shape(boxLayer, "text", { x: bx - 14, y: by + h1 / 2 + 5, "text-anchor": "end", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-blue)" }, "x");
      ctx.shape(boxLayer, "text", { x: bx - 14, y: by + h1 + 4 + h2 / 2 + 5, "text-anchor": "end", "font-size": 13.5, "font-weight": 900, fill: q >= 0 ? "var(--alg-ink-blue)" : "var(--alg-ink-crimson)" }, q >= 0 ? `+${fmt(q, 1)}` : `−${fmt(-q, 1)}`);

      const tiles = [
        { id: "x2", x: bx, y: by, w: w1, h: h1, lbl: "x²", bg: "var(--alg-sky-bg)", fg: "var(--alg-sky-fg)", stroke: "var(--alg-ink-blue)", note: "x · x = x² (top-left square)" },
        { id: "px", x: bx + w1 + 4, y: by, w: w2, h: h1, lbl: `${p >= 0 ? "+" : "−"}${fmt(Math.abs(p), 1)}x`, bg: p >= 0 ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)", fg: p >= 0 ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)", stroke: p >= 0 ? "var(--alg-ink-teal)" : "var(--alg-ink-crimson)", note: `Linear wing: (${fmt(p, 1)})x` },
        { id: "qx", x: bx, y: by + h1 + 4, w: w1, h: h2, lbl: `${q >= 0 ? "+" : "−"}${fmt(Math.abs(q), 1)}x`, bg: q >= 0 ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)", fg: q >= 0 ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)", stroke: q >= 0 ? "var(--alg-ink-teal)" : "var(--alg-ink-crimson)", note: `Linear wing: (${fmt(q, 1)})x` },
        { id: "const", x: bx + w1 + 4, y: by + h1 + 4, w: w2, h: h2, lbl: `${c >= 0 ? "+" : "−"}${fmt(Math.abs(c), 2)}`, bg: c >= 0 ? "var(--alg-amber-bg)" : "var(--alg-rose-bg)", fg: c >= 0 ? "var(--alg-amber-fg)" : "var(--alg-rose-fg)", stroke: c >= 0 ? "var(--alg-ink-amber)" : "var(--alg-ink-crimson)", note: `Corner product: (${fmt(p, 1)})(${fmt(q, 1)}) = r·s = ${fmt(c, 2)}` },
      ];

      for (const t of tiles) {
        const isSel = selectedTile === t.id;
        const g = ctx.shape(clickLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Inspect tile ${t.lbl}`,
        });
        ctx.shape(g, "rect", {
          x: t.x,
          y: t.y,
          width: t.w,
          height: t.h,
          rx: 10,
          fill: t.bg,
          stroke: isSel ? "var(--alg-ink)" : t.stroke,
          "stroke-width": isSel ? 3 : 1.8,
        });
        ctx.shape(g, "text", { x: t.x + t.w / 2, y: t.y + t.h / 2 + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: t.fg, "pointer-events": "none" }, t.lbl);
        g.addEventListener("click", () => {
          selectedTile = t.id;
          ctx.sfx.pop();
          ctx.status(t.note);
          render();
        });
      }

      const activeInfo = tiles.find((t) => t.id === selectedTile) || tiles[3];
      ctx.shape(boxLayer, "text", { x: 173, y: 340, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--alg-muted)" }, activeInfo.note);

      // Right Parabola Card [332..608, y: 40..358]
      ctx.shape(graphLayer, "rect", { x: 332, y: 40, width: 276, height: 318, rx: 18, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      ctx.shape(graphLayer, "line", { x1: 346, y1: gy0, x2: 594, y2: gy0, stroke: "var(--alg-ink)", "stroke-width": 1.8 });
      ctx.shape(graphLayer, "line", { x1: gx0, y1: 68, x2: gx0, y2: 336, stroke: "var(--alg-line-strong)", "stroke-width": 1.4 });
      ctx.shape(graphLayer, "text", { x: 470, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, "Drag roots r & s on the x-axis");

      const pts = [];
      for (let xx = -4.0; xx <= 4.0; xx += 0.1) {
        const yy = (xx - r) * (xx - s);
        if (yy >= -7.2 && yy <= 10.5) pts.push([toGx(xx), toGy(yy)]);
      }
      if (pts.length >= 2) {
        ctx.shape(graphLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--alg-ink-teal)", "stroke-width": 3.8, "stroke-linecap": "round" });
      }
      // y-intercept marker (0, c)
      if (c >= -7.2 && c <= 10.5) {
        ctx.shape(graphLayer, "circle", { cx: gx0, cy: toGy(c), r: 6, fill: "var(--alg-ink-amber)", stroke: "var(--alg-panel)", "stroke-width": 2 });
      }

      const coincide = Math.abs(r - s) < 0.25;
      const rY = coincide ? gy0 - 17 : gy0;
      const sY = coincide ? gy0 + 17 : gy0;
      if (coincide) {
        ctx.shape(graphLayer, "line", { x1: toGx(r), y1: rY, x2: toGx(r), y2: sY, stroke: "var(--alg-line-strong)", "stroke-width": 2 });
      }
      moveHandle(rHandle, toGx(r), rY);
      moveHandle(sHandle, toGx(s), sY);

      const polyStr = `x² ${b >= 0 ? "+" : "−"} ${fmt(Math.abs(b), 1)}x ${c >= 0 ? "+" : "−"} ${fmt(Math.abs(c), 2)}`;
      ctx.status(`Vieta's Link: r + s = ${fmt(r + s, 1)} (= −b),  r·s = ${fmt(c, 2)} (= c)!`);
      addReadout(ctx, [
        ["Expanded", polyStr],
        ["Sum r + s = −b", `${fmt(r, 1)} + ${fmt(s, 1)} = ${fmt(r + s, 1)}`, "var(--alg-ink-teal)"],
        ["Product r·s = c", `${fmt(r, 1)} × ${fmt(s, 1)} = ${fmt(c, 2)}`, "var(--alg-ink-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "box", label: "(x+p)(x+q)" },
          { value: "root", label: "(x−r)(x−s)" },
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Sum=0 (x²−4)", () => {
        r = 2;
        s = -2;
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-sky" }),
      ctx.btn("Double (x−2)²", () => {
        r = 2;
        s = 2;
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-mint" }),
      ctx.btn("Vieta (2, 3)", () => {
        r = 2;
        s = 3;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 9. MS: Fundamental Theorem of Algebra Root Dragger (Argand Plane + Real Polynomial)
  function mountFtaArgand(ctx) {
    const svg = ctx.svg("Fundamental Theorem of Algebra complex conjugate root dragger", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = 0.5;
    let beta = 1.5;
    let r3 = -1.5;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Left: Argand C-plane [40..310], center (175, 200), scale 44
    const ax = 175;
    const ay = 200;
    const as = 44;
    const toC = (re, im) => [ax + re * as, ay - im * as];

    // Right: Real graph [334..604], center (469, 220), sx 40, sy 18
    const rx0 = 469;
    const ry0 = 220;
    const rsx = 38;
    const rsy = 16;

    const zHandle = ctx.handle(handleLayer, ...toC(alpha, beta), {
      color: "#6d28d9",
      r: 13,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag complex root z in Argand plane" },
      onDrag: {
        onMove: (px, py) => {
          alpha = clamp(Math.round(((px - ax) / as) * 4) / 4, -2.5, 2.5);
          beta = clamp(Math.round(((ay - py) / as) * 4) / 4, 0, 2.5);
          ctx.sfx.tone(240 + beta * 90, 0.05);
          render();
        },
      },
    });

    const rHandle = ctx.handle(handleLayer, ...toC(r3, 0), {
      color: "#0f6e56",
      r: 12,
      label: "r₃",
      attrs: { "aria-label": "Drag real root r3" },
      onDrag: {
        onMove: (px) => {
          r3 = clamp(Math.round(((px - ax) / as) * 4) / 4, -2.5, 2.5);
          ctx.sfx.tone(260 + (r3 + 2.5) * 40, 0.05);
          render();
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();

      // Argand box
      ctx.shape(bgLayer, "rect", { x: 40, y: 54, width: 270, height: 292, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(bgLayer, "line", { x1: 52, y1: ay, x2: 298, y2: ay, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "line", { x1: ax, y1: 68, x2: ax, y2: 332, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "text", { x: 175, y: 76, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Complex Root Plane (ℂ)");

      // Conjugate root z-bar
      const [zx, zy] = toC(alpha, beta);
      const [zbx, zby] = toC(alpha, -beta);
      ctx.shape(curveLayer, "line", { x1: zx, y1: zy, x2: zbx, y2: zby, stroke: "#6d28d9", "stroke-dasharray": "4 4", opacity: 0.6 });
      ctx.shape(curveLayer, "circle", { cx: zbx, cy: zby, r: 9, fill: "#6d28d9", stroke: "#fff", "stroke-width": 2 });
      ctx.shape(curveLayer, "text", { x: zbx + 14, y: zby + 4, "font-size": 12, "font-weight": 800, fill: "#6d28d9" }, "z̄");

      moveHandle(zHandle, zx, zy);
      moveHandle(rHandle, toC(r3, 0)[0], ay);

      // Real graph box
      ctx.shape(bgLayer, "rect", { x: 330, y: 54, width: 272, height: 292, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(bgLayer, "line", { x1: 344, y1: ry0, x2: 590, y2: ry0, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "line", { x1: rx0, y1: 68, x2: rx0, y2: 332, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "text", { x: 466, y: 76, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Real Cubic P(x)");

      // P(x) = (x - r3)((x - alpha)^2 + beta^2)
      const pts = [];
      for (let x = -3.1; x <= 3.1; x += 0.08) {
        const y = (x - r3) * ((x - alpha) * (x - alpha) + beta * beta);
        if (y >= -6.8 && y <= 9.2) pts.push([rx0 + x * rsx, ry0 - y * rsy]);
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.8 });

      // Coefficients of x^3 + c2 x^2 + c1 x + c0
      const c2 = -(r3 + 2 * alpha);
      const c1 = alpha * alpha + beta * beta + 2 * alpha * r3;
      const c0 = -r3 * (alpha * alpha + beta * beta);

      ctx.status(
        beta === 0
          ? `β = 0 → All 3 roots are real! Curve touches x-axis at x = ${fmt(alpha, 2)}!`
          : `Complex conjugate roots ${fmt(alpha, 2)} ± ${fmt(beta, 2)}i keep P(x) strictly real!`,
      );
      addReadout(ctx, [
        ["Conjugate Pair", `${fmt(alpha, 2)} ± ${fmt(beta, 2)}i`, "#6d28d9"],
        ["Real Root r₃", fmt(r3, 2), "#0f6e56"],
        ["P(x) Coeffs", `x³ + (${fmt(c2, 1)})x² + (${fmt(c1, 1)})x + (${fmt(c0, 1)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Drop β → 0 (All Real)", () => {
        beta = 0;
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-violet" }),
      ctx.btn("Lift Complex Pair", () => {
        beta = 1.5;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-mint" }),
    ]);

    render();
  }

  // 10. MS: Finite Field GF(p) Arithmetic Wheel
  function mountFiniteFieldGfp(ctx) {
    const svg = ctx.svg("Finite field GF(p) clock wheel inverses", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 7;
    let chosen = 3;

    const ringLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const nodeLayer = ctx.shape(svg, "g", {});

    const cx = 320;
    const cy = 200;
    const R = 136;

    function modInv(a, mod) {
      if (a % mod === 0) return null;
      for (let x = 1; x < mod; x++) {
        if ((a * x) % mod === 1) return x;
      }
      return null;
    }

    function render() {
      ringLayer.replaceChildren();
      nodeLayer.replaceChildren();

      ctx.shape(ringLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--line-strong)", "stroke-width": 2 });

      const addInv = (p - chosen) % p;
      const mulInv = modInv(chosen, p);

      const pos = (i) => {
        const ang = (i / p) * Math.PI * 2 - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      };

      // Chords for additive inverse (blue) & multiplicative inverse (green)
      const [xA, yA] = pos(chosen);
      const [xAdd, yAdd] = pos(addInv);
      ctx.shape(ringLayer, "line", { x1: xA, y1: yA, x2: xAdd, y2: yAdd, stroke: "#0284c7", "stroke-width": 3, "stroke-dasharray": "6 4" });
      if (mulInv !== null) {
        const [xMul, yMul] = pos(mulInv);
        ctx.shape(ringLayer, "line", { x1: xA, y1: yA, x2: xMul, y2: yMul, stroke: "#0f6e56", "stroke-width": 3.5 });
      }

      for (let i = 0; i < p; i++) {
        const [nx, ny] = pos(i);
        const isSel = i === chosen;
        const isAdd = i === addInv && i !== chosen;
        const isMul = i === mulInv && i !== chosen;
        const fill = isSel ? "#d97706" : isMul ? "#0f6e56" : isAdd ? "#0284c7" : "var(--surface-lowest)";
        const ink = isSel || isMul || isAdd ? "#ffffff" : "var(--ink)";

        const g = ctx.shape(nodeLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Select element ${i} mod ${p}`,
        });
        ctx.shape(g, "circle", { cx: nx, cy: ny, r: 21, fill, stroke: isSel ? "#662d04" : "var(--line-strong)", "stroke-width": isSel ? 3 : 2 });
        ctx.shape(g, "text", { x: nx, y: ny + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: ink, "pointer-events": "none" }, i);
        g.addEventListener("click", () => {
          chosen = i;
          ctx.sfx.tone(240 + i * 35, 0.08);
          render();
        });
      }

      // Power orbit string a, a^2, ...
      const pows = [];
      if (chosen !== 0) {
        let cur = chosen % p;
        for (let k = 0; k < p - 1; k++) {
          pows.push(cur);
          if (cur === 1) break;
          cur = (cur * chosen) % p;
        }
      }

      ctx.shape(ringLayer, "text", { x: cx, y: cy - 8, "text-anchor": "middle", "font-size": 18, "font-weight": 900 }, `GF(${p})`);
      ctx.shape(ringLayer, "text", { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f6e56" }, mulInv !== null ? `${chosen}·${mulInv} ≡ 1` : "0 has no ×⁻¹");

      ctx.status(`In GF(${p}), tap any number! ${chosen} + ${addInv} ≡ 0, and ${mulInv !== null ? `${chosen} × ${mulInv} ≡ 1` : "0 has no ×-inverse"}`);
      addReadout(ctx, [
        ["Field", `𝔽_${p} = ℤ/${p}ℤ`],
        ["Additive Inverse (−a)", String(addInv), "#0284c7"],
        ["Mult. Inverse (a⁻¹)", mulInv !== null ? String(mulInv) : "None (0)", "#0f6e56"],
        ["Power Cycle", pows.length ? pows.join(" → ") : "0"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "5", label: "GF(5)" },
          { value: "7", label: "GF(7)" },
          { value: "11", label: "GF(11)" },
        ],
        String(p),
        (v) => {
          p = Number(v);
          chosen = chosen % p;
          render();
        },
      ),
    ]);

    render();
  }

  // 11. PhD: Galois Automorphism Permutations
  function mountGaloisPermutations(ctx) {
    const svg = ctx.svg("Galois automorphism permutations of sqrt(2) and sqrt(3)", "0 0 640 400");
    ctx.stage.append(svg);

    let s2 = 1; // ±1 sign on sqrt(2)
    let s3 = 1; // ±1 sign on sqrt(3)

    const diagLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnLayer = ctx.shape(svg, "g", {});

    function render() {
      diagLayer.replaceChildren();
      btnLayer.replaceChildren();

      const r2 = Math.SQRT2;
      const r3 = Math.sqrt(3);
      const roots = [
        { label: "+√2 + √3", val: s2 * r2 + s3 * r3, x: 164, y: 112, c: "#0f6e56" },
        { label: "−√2 + √3", val: -s2 * r2 + s3 * r3, x: 476, y: 112, c: "#0284c7" },
        { label: "+√2 − √3", val: s2 * r2 - s3 * r3, x: 164, y: 284, c: "#d97706" },
        { label: "−√2 − √3", val: -s2 * r2 - s3 * r3, x: 476, y: 284, c: "#6d28d9" },
      ];

      ctx.shape(diagLayer, "rect", { x: 86, y: 58, width: 468, height: 284, rx: 22, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(diagLayer, "line", { x1: 164, y1: 112, x2: 476, y2: 112, stroke: "#0284c7", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(diagLayer, "line", { x1: 164, y1: 284, x2: 476, y2: 284, stroke: "#0284c7", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(diagLayer, "line", { x1: 164, y1: 112, x2: 164, y2: 284, stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(diagLayer, "line", { x1: 476, y1: 112, x2: 476, y2: 284, stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      ctx.shape(diagLayer, "text", { x: 320, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0284c7" }, "σ₁: √2 ↦ −√2");
      ctx.shape(diagLayer, "text", { x: 320, y: 204, "text-anchor": "middle", "font-size": 16, "font-weight": 900 }, "Gal(ℚ(√2, √3)/ℚ) ≅ ℤ₂ × ℤ₂");
      ctx.shape(diagLayer, "text", { x: 320, y: 226, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "Minimal Poly: x⁴ − 10x² + 1 = 0");

      roots.forEach((rt, idx) => {
        const g = ctx.shape(btnLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Root ${rt.label}`,
        });
        ctx.shape(g, "rect", { x: rt.x - 66, y: rt.y - 26, width: 132, height: 52, rx: 14, fill: rt.c });
        ctx.shape(g, "text", { x: rt.x, y: rt.y - 2, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#ffffff", "pointer-events": "none" }, fmt(rt.val, 3));
        ctx.shape(g, "text", { x: rt.x, y: rt.y + 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "#ffffff", "pointer-events": "none" }, `r${idx + 1}`);
        g.addEventListener("click", () => {
          s2 = -s2;
          ctx.sfx.whoosh();
          render();
        });
      });

      const e1 = roots.reduce((s, r) => s + r.val, 0);
      const e2 =
        roots[0].val * roots[1].val +
        roots[0].val * roots[2].val +
        roots[0].val * roots[3].val +
        roots[1].val * roots[2].val +
        roots[1].val * roots[3].val +
        roots[2].val * roots[3].val;
      const e4 = roots.reduce((p, r) => p * r.val, 1);

      ctx.status(`Permuted signs (s₂=${s2 > 0 ? "+" : "−"}, s₃=${s3 > 0 ? "+" : "−"}): symmetric sums e₁, e₂, e₄ stay fixed in ℚ!`);
      addReadout(ctx, [
        ["Active Signs", `(${s2 > 0 ? "+" : "−"}√2, ${s3 > 0 ? "+" : "−"}√3)`],
        ["Sum e₁ = Σ rᵢ", fmt(e1, 2), "#0f6e56"],
        ["Pair Sum e₂", fmt(e2, 2), "#0284c7"],
        ["Product e₄ = Π rᵢ", fmt(e4, 2), "#6d28d9"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Swap √2 ↔ −√2 (σ₁)", () => {
        s2 = -s2;
        ctx.sfx.whoosh();
        render();
      }, { className: "alg-btn-sky" }),
      ctx.btn("Swap √3 ↔ −√3 (σ₂)", () => {
        s3 = -s3;
        ctx.sfx.whoosh();
        render();
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 12. PhD: Commutative Ring Ideals & Quotient Grid (Z[i] ≅ Z[x]/(x^2+1))
  function mountRingIdeals(ctx) {
    const svg = ctx.svg("Gaussian integer ring Z[i] ideal lattice and quotient cosets", "0 0 640 400");
    ctx.stage.append(svg);

    let gen = [2, 1]; // generator a + bi
    let selected = [1, 2];

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ptsLayer = ctx.shape(svg, "g", {});

    const ox = 230;
    const oy = 200;
    const step = 36; // [-3..3] x [-3..3] -> x [122..338], y [92..308]
    const toPx = (a, b) => [ox + a * step, oy - b * step];

    function normSq(a, b) {
      return a * a + b * b;
    }

    function divideGaussian(za, zb, ga, gb) {
      const n = normSq(ga, gb);
      const qRe = Math.round((za * ga + zb * gb) / n);
      const qIm = Math.round((zb * ga - za * gb) / n);
      const rRe = za - (qRe * ga - qIm * gb);
      const rIm = zb - (qRe * gb + qIm * ga);
      return { qRe, qIm, rRe, rIm };
    }

    function render() {
      gridLayer.replaceChildren();
      ptsLayer.replaceChildren();

      ctx.shape(gridLayer, "rect", { x: 84, y: 54, width: 292, height: 292, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(gridLayer, "line", { x1: 96, y1: oy, x2: 364, y2: oy, stroke: "var(--line-strong)" });
      ctx.shape(gridLayer, "line", { x1: ox, y1: 68, x2: ox, y2: 332, stroke: "var(--line-strong)" });

      const [ga, gb] = gen;
      const cosetColors = ["#d4f3e5", "#d9effd", "#fde9c6", "#ede6fe", "#fce0ee"];

      for (let a = -3; a <= 3; a++) {
        for (let b = -3; b <= 3; b++) {
          const [px, py] = toPx(a, b);
          const { rRe, rIm } = divideGaussian(a, b, ga, gb);
          const inIdeal = rRe === 0 && rIm === 0;
          const isGen = a === ga && b === gb;
          const isSel = a === selected[0] && b === selected[1];
          const cosetHash = Math.abs(rRe * 3 + rIm * 5) % cosetColors.length;

          const g = ctx.shape(ptsLayer, "g", {
            class: "alg-svg-btn",
            role: "button",
            tabindex: 0,
            "aria-label": `Select lattice point ${a} plus ${b}i`,
          });
          ctx.shape(g, "circle", {
            cx: px,
            cy: py,
            r: isSel ? 13 : inIdeal ? 10 : 7,
            fill: inIdeal ? "#d97706" : cosetColors[cosetHash],
            stroke: isSel ? "#0f6e56" : isGen ? "#662d04" : "var(--line-strong)",
            "stroke-width": isSel ? 3.2 : 1.5,
          });
          g.addEventListener("click", () => {
            selected = [a, b];
            ctx.sfx.pop();
            render();
          });
        }
      }

      // Quotient summary panel [398..606]
      const { qRe, qIm, rRe, rIm } = divideGaussian(selected[0], selected[1], ga, gb);
      const qSize = normSq(ga, gb);

      ctx.shape(gridLayer, "rect", { x: 396, y: 66, width: 210, height: 268, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(gridLayer, "text", { x: 501, y: 98, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "ℤ[x]/(x²+1) ≅ ℤ[i]");
      ctx.shape(gridLayer, "text", { x: 501, y: 132, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "#662d04" }, `Ideal I = (${ga} + ${gb}i)`);
      ctx.shape(gridLayer, "text", { x: 501, y: 162, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f6e56" }, `|ℤ[i]/I| = N(g) = ${qSize}`);
      ctx.shape(gridLayer, "line", { x1: 418, y1: 184, x2: 584, y2: 184, stroke: "var(--line)" });
      ctx.shape(gridLayer, "text", { x: 501, y: 214, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Selected: ${selected[0]} + ${selected[1]}i`);
      ctx.shape(gridLayer, "text", { x: 501, y: 244, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#0284c7" }, `Quotient: ${qRe} + ${qIm}i`);
      ctx.shape(gridLayer, "text", { x: 501, y: 274, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#6d28d9" }, `Coset mod I: ${rRe} + ${rIm}i`);

      ctx.status(`Ideal (${ga} + ${gb}i) splits ℤ[i] into ${qSize} cosets — tap any dot to inspect its coset!`);
      addReadout(ctx, [
        ["Generator g", `${ga} + ${gb}i`, "#d97706"],
        ["Quotient Size", `N(g) = ${qSize} cosets`, "#0f6e56"],
        ["Remainder mod I", `${rRe} + ${rIm}i`, "#6d28d9"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1,1", label: "(1+i)" },
          { value: "2,0", label: "(2)" },
          { value: "2,1", label: "(2+i)" },
          { value: "1,2", label: "(1+2i)" },
        ],
        `${gen[0]},${gen[1]}`,
        (v) => {
          gen = v.split(",").map(Number);
          render();
        },
      ),
    ]);

    render();
  }

  S.create({
    id: "algebra",
    title: "Mystery Balance",
    icon: "⚖️",
    subtitle: "Keep both sides level — from mystery boxes to systems, groups & rings.",
    help: "Tip pans, pluck apples, drag curve handles, and watch algebra click from Ages 3–6 to PhD!",
    chapters: [
      {
        id: "mystery-balance",
        tier: "3-6",
        icon: "⚖️",
        title: "Mystery Box Balance",
        prompt: "Keep both sides equal — tap an apple on either pan to take 1 from BOTH sides!",
        speech: {
          en: "Keep the scale level by taking the same number from both sides!",
          fr: "Garde la balance en équilibre en enlevant la même quantité des deux côtés !",
          zh: "两边同时拿走同样多的苹果，保持天平平衡，就能揭开神秘盒子的秘密！",
          yue: "兩邊一齊攞走一樣多嘅蘋果，保持天平平衡，就可以搵出神秘盒入面有幾多個！",
        },
        biggerIdea: {
          summary:
            "Every equation is a fair balance scale. Whatever you subtract or divide on the left side, you must do to the right side too so both sides stay equal.",
          formula: "k·x + a = b  ⇒  k·x = b − a  ⇒  x = (b − a) / k",
          note: "Tap ⚖️ Test 1-side tip or slide the rider on the beam to see why unfair moves tilt!",
        },
        mount: (ctx) => mountMysteryBalance(wrapCtx(ctx)),
      },
      {
        id: "doubling-halving",
        tier: "3-6",
        icon: "⚙️",
        title: "Doubling & Halving Pipes",
        prompt: "Feed a number into the rule pipe, watch it double or halve, then run it backwards!",
        speech: {
          en: "Drop a number into the rule pipe and flip the machine to undo it!",
          fr: "Envoie un nombre dans le tuyau magique, puis inverse la machine !",
          zh: "把数字送进规则管道里加倍或减半，再反转机器变回原来的数！",
          yue: "將數字放入規則管道度加倍或者減半，再反轉部機變返原本個數！",
        },
        biggerIdea: {
          summary:
            "Algebraic rules work like two-way machines: doubling (×2) is undone by halving (÷2), and adding 3 is undone by subtracting 3.",
          formula: "f(x) = 2x  ⇔  f⁻¹(y) = y / 2",
          note: "Tap any number 1–8 or drag x along the bottom track.",
        },
        mount: (ctx) => mountDoublingMachine(wrapCtx(ctx)),
      },
      {
        id: "zero-pairs",
        tier: "7-12",
        icon: "🍎",
        title: "Negative Apples & Zero Pairs",
        prompt: "Tap glowing +1 and −1 pairs to cancel them to zero, then solve for x!",
        speech: {
          en: "Positive one and negative one team up to vanish into zero!",
          fr: "Plus un et moins un s'annulent pour former une paire nulle !",
          zh: "一个正一和一个负一凑成零对，抵消归零！",
          yue: "一個正一同一粒負一拍埋一齊變做零對，抵消變零！",
        },
        biggerIdea: {
          summary:
            "Integers extend counting below zero. Adding +1 and −1 gives 0, letting you clean up messy two-sided equations step by step.",
          formula: "(+1) + (−1) = 0,   ax + b = cx + d  ⇒  (a − c)x = d − b",
          note: "Look for sides that hold both green +1 and purple −1 tokens.",
        },
        mount: (ctx) => mountZeroPairs(wrapCtx(ctx)),
      },
      {
        id: "inequality-line",
        tier: "7-12",
        icon: "📏",
        title: "Inequality Number Line",
        prompt: "Slide the boundary dot, toggle open/closed, and flip signs with × (−1)!",
        speech: {
          en: "Multiply both sides by minus one and watch the inequality arrow flip around!",
          fr: "Multiplie par moins un et regarde la flèche de l'inéquation se retourner !",
          zh: "两边同乘以负一，数轴上的箭头立刻掉转方向！",
          yue: "兩邊一齊乘負一，數線上嘅箭咀即刻調轉方向！",
        },
        biggerIdea: {
          summary:
            "Multiplying by −1 reflects the entire number line across 0, reversing left and right — which is why < always flips into >!",
          formula: "a < b  ⇒  −a > −b",
          note: "Use Open/Closed to switch between strict (<, >) and inclusive (≤, ≥).",
        },
        mount: (ctx) => mountInequalityLine(wrapCtx(ctx)),
      },
      {
        id: "exponent-laws-lab",
        tier: "7-12",
        icon: "⚡",
        title: "Exponent Laws & Radical Tiles",
        prompt: "Drag m and n (or tap any tick) to watch factor tiles merge, cancel, flip upside-down, or split into equal roots!",
        speech: {
          en: "Watch exponent tiles snap together when multiplying, cancel out when dividing, and flip into fractions for negative powers!",
          fr: "Regarde les tuiles d'exposants se rassembler, s'annuler ou s'inverser en fractions !",
          zh: "拖动指数手柄 m 和 n，看乘方积木合并、相消、翻成分数，还能拆成相等的方根组！",
          yue: "拉動指數手柄 m 同 n，睇住乘方積木合併、相消、反轉變分數，仲可以拆成等份方根！",
        },
        biggerIdea: {
          summary:
            "Exponents are shorthand for repeated multiplying. When you multiply matching bases, their tile rows join up; when you divide, matching top and bottom tiles cancel straight to 1.",
          formula: "aᵐ·aⁿ = aᵐ⁺ⁿ,   aᵐ÷aⁿ = aᵐ⁻ⁿ,   (aᵐ)ⁿ = aᵐⁿ,   a⁻ⁿ = 1/aⁿ,   (aⁿ)^(1/n) = a",
          note: "Try setting m = n in Quotient mode to watch every tile cancel and prove a⁰ = 1!",
        },
        mount: (ctx) => mountExponentLawsLab(wrapCtx(ctx)),
      },
      {
        id: "systems-intersection",
        tier: "hs",
        icon: "🎯",
        title: "2×2 Systems Intersection",
        prompt: "Drag L₁ and L₂ until they meet — watch the elimination matrix track their crossing!",
        speech: {
          en: "Where two lines cross, both equations become true at the exact same point!",
          fr: "Là où les deux droites se croisent, les deux équations sont vraies ensemble !",
          zh: "两条直线相交的那一点，同时满足两个线性方程！",
          yue: "兩條直線相交嗰一點，同時滿足兩條方程！",
        },
        biggerIdea: {
          summary:
            "Solving a 2×2 linear system means finding the point (x, y) on both lines simultaneously. When slopes match, the determinant Δ = 0 and parallel lines never meet.",
          formula: "Δ = a₁b₂ − a₂b₁ ≠ 0  ⇒  unique intersection (x*, y*)",
          note: "Try ‖ Make Parallel to watch Δ hit 0.00.",
        },
        mount: (ctx) => mountSystemsIntersection(wrapCtx(ctx)),
      },
      {
        id: "completing-square",
        tier: "hs",
        icon: "🧩",
        title: "Completing the Square",
        prompt: "Drag b to split the wings and snap the missing corner tile to find the vertex!",
        speech: {
          en: "Split the middle rectangle in two, add the missing corner square, and spot the parabola's vertex!",
          fr: "Partage le rectangle en deux ailes et ajoute le petit carré manquant pour trouver le sommet !",
          zh: "把中间矩形对半拆开，补上缺少的小正方形，直接读出抛物线顶点！",
          yue: "將中間長方形分開兩邊，補返缺少嘅小正方形，直接睇出拋物線頂點！",
        },
        biggerIdea: {
          summary:
            "Algebraic completing the square is literally geometry: splitting bx into two (b/2)x strips leaves a missing (b/2)² corner that turns x² + bx into a perfect square.",
          formula: "x² + bx + c = (x + b/2)² + (c − b²/4)",
          note: "Watch the red vertex V(h, k) track the lowest point of the parabola.",
        },
        mount: (ctx) => mountCompletingSquare(wrapCtx(ctx)),
      },
      {
        id: "log-slide-rule",
        tier: "hs",
        icon: "📏",
        title: "Log Laws & Slide-Rule Adder",
        prompt: "Slide the top ruler to multiply and divide just by adding and subtracting ruler lengths!",
        speech: {
          en: "Slide the logarithmic C-scale over 2, read under 3, and watch addition turn into multiplication!",
          fr: "Fais glisser la règle logarithmique pour multiplier rien qu'en additionnant des longueurs !",
          zh: "滑动对数计算尺，把长度相加变成乘法，把长度相减变成除法！",
          yue: "滑動對數計算尺，將長度相加變做乘法，長度相減變做除法！",
        },
        biggerIdea: {
          summary:
            "Logarithms turn multiplication into plain addition. On a slide rule, spacing numbers by log₁₀(x) lets two sliding rulers multiply and divide with zero buttons—just lengths!",
          formula: "log₁₀(ab) = log₁₀(a) + log₁₀(b),   log₁₀(a/b) = log₁₀(a) − log₁₀(b),   log₁₀(aᵖ) = p·log₁₀(a)",
          note: "Notice 1 sits at log₁₀(1) = 0, and every tenfold jump (1 → 10 → 100) has the exact same width!",
        },
        mount: (ctx) => mountLogSlideRule(wrapCtx(ctx)),
      },
      {
        id: "quadratic-discriminant-roots",
        tier: "hs",
        icon: "🎯",
        title: "Quadratic Discriminant & Roots",
        prompt: "Lift or lower the parabola vertex V and watch two real roots kiss and leap into the complex plane!",
        speech: {
          en: "Lift the parabola above the axis and watch its two roots bounce into a mirror pair of complex numbers!",
          fr: "Soulève la parabole au-dessus de l'axe et observe les racines devenir des nombres complexes conjugués !",
          zh: "上下拖动抛物线顶点，看两个实根碰在一起，再跃入复平面变成共轭复根！",
          yue: "上下拖動拋物線頂點，睇住兩個實根撞埋一齊，再跳入複平面變做共軛複根！",
        },
        biggerIdea: {
          summary:
            "The discriminant Δ = b² − 4ac tells a parabola's story at a glance: positive Δ cuts the x-axis twice, zero Δ kisses it once, and negative Δ lifts the curve clear off the ground into imaginary roots.",
          formula: "x = (−b ± √Δ) / (2a),   Δ = b² − 4ac = −4ak",
          note: "When Δ < 0, the Argand inset shows h ± i√(|Δ|)/(2|a|) lifting symmetrically off the real line.",
        },
        mount: (ctx) => mountQuadraticDiscriminant(wrapCtx(ctx)),
      },
      {
        id: "polynomial-multiplicity",
        tier: "ug",
        icon: "🏀",
        title: "Roots & Multiplicity Bouncer",
        prompt: "Drag roots r₁, r₂, r₃ together — watch double roots bounce and triple roots flatten!",
        speech: {
          en: "Merge two roots together and watch the curve bounce cleanly off the x-axis!",
          fr: "Rapproche deux racines et regarde la courbe rebondir sur l'axe des x !",
          zh: "把两个根拖到一起，看曲线在二重根处反弹，在三重根处平缓穿过！",
          yue: "將兩個根拉埋一齊，睇下曲線點樣喺二重根反彈、喺三重根平緩穿過！",
        },
        biggerIdea: {
          summary:
            "Odd-multiplicity factors like (x − r)¹ or (x − r)³ change sign and cross the axis; even-multiplicity factors like (x − r)² never change sign, so they kiss and bounce.",
          formula: "P(x) = (x − r₁)(x − r₂)(x − r₃)",
          note: "Compare simple roots, double bounce, and triple inflection presets.",
        },
        mount: (ctx) => mountPolyMultiplicity(wrapCtx(ctx)),
      },
      {
        id: "dihedral-d4",
        tier: "ug",
        icon: "💠",
        title: "Dihedral Group D₄ Square",
        prompt: "Rotate and flip the symmetry tile — watch the Cayley table light up!",
        speech: {
          en: "Rotate and flip a square, and discover why order matters in non-abelian symmetry!",
          fr: "Tourne et retourne le carré pour explorer sa table de Cayley non commutative !",
          zh: "旋转和翻转正方形，在凯莱乘法表中发现不可交换的对称群！",
          yue: "旋轉同翻轉正方形，喺凱萊表入面發現次序會影響結果嘅對稱群！",
        },
        biggerIdea: {
          summary:
            "A square has 8 rigid symmetries (4 rotations + 4 reflections) forming the dihedral group D₄. Notice rotating then flipping differs from flipping then rotating!",
          formula: "r⁴ = e,   H² = e,   H·r = r⁻¹·H",
          note: "Tap any colored corner or use the control buttons to compose symmetries.",
        },
        mount: (ctx) => mountDihedralD4(wrapCtx(ctx)),
      },
      {
        id: "polynomial-factor-grid",
        tier: "ug",
        icon: "🧩",
        title: "Box Factoring & Vieta's Roots",
        prompt: "Drag roots r and s on the graph and tap the 4 area tiles to link box area to Vieta's sum & product!",
        speech: {
          en: "Slide the two roots and see how the four area box tiles always add up to the middle coefficient and multiply to the corner!",
          fr: "Déplace les deux racines et observe comment les quatre carreaux de la boîte donnent la somme et le produit de Viète !",
          zh: "拖动抛物线的两个根，在四格面积方块里一眼看穿韦达定理的和与积！",
          yue: "拉動拋物線嘅兩個根，喺四格面積方塊入面一眼睇穿韋達定理嘅和同積！",
        },
        biggerIdea: {
          summary:
            "Multiplying (x − r)(x − s) fills a cozy four-room rectangle: x², two side wings −rx and −sx, and a corner tile rs. That is why the roots always sum to −b and multiply to c!",
          formula: "(x − r)(x − s) = x² − (r + s)x + r·s   ⇒   r + s = −b,  r·s = c",
          note: "Toggle between (x + p)(x + q) box form and (x − r)(x − s) root form to compare signs.",
        },
        mount: (ctx) => mountPolynomialFactorGrid(wrapCtx(ctx)),
      },
      {
        id: "fta-argand",
        tier: "ms",
        icon: "🧭",
        title: "Fundamental Theorem of Algebra",
        prompt: "Drag complex conjugate roots z and z̄ in ℂ and watch real cubic P(x) respond!",
        speech: {
          en: "Complex roots travel in mirror pairs so every real polynomial always factors completely!",
          fr: "Les racines complexes vont par paires conjuguées pour factoriser tout polynôme réel !",
          zh: "实系数多项式的复根总是共轭成对出现，在复平面里刚好分解完全！",
          yue: "實係數多項式嘅複根一定會共軛成對出現，喺複平面入面完全分解！",
        },
        biggerIdea: {
          summary:
            "Over ℝ, a cubic can cross the x-axis just once; over ℂ, the Fundamental Theorem guarantees n roots (counting multiplicity). Non-real roots always arrive as conjugate pairs α ± iβ.",
          formula: "P(x) = (x − r₃)((x − α)² + β²)",
          note: "Drag z down to the horizontal axis (β = 0) to see two real roots emerge.",
        },
        mount: (ctx) => mountFtaArgand(wrapCtx(ctx)),
      },
      {
        id: "finite-field-gfp",
        tier: "ms",
        icon: "🎡",
        title: "Finite Field GF(p) Wheel",
        prompt: "Tap any number on the prime wheel to find its additive & multiplicative inverses!",
        speech: {
          en: "On a prime clock, every nonzero number has a partner that multiplies back to one!",
          fr: "Sur une horloge modulo un nombre premier, chaque élément non nul possède un inverse !",
          zh: "在素数模时钟里，每个非零数字都有唯一一个乘法逆元可以乘回一！",
          yue: "喺質數模時鐘入面，每個非零數字都有唯一一個乘法逆元可以乘返去一！",
        },
        biggerIdea: {
          summary:
            "Modulo a prime p, arithmetic wraps cleanly into a finite field 𝔽_p where you can add, subtract, multiply, and divide by every nonzero element (via Fermat's Little Theorem a^{p−2}).",
          formula: "a + (−a) ≡ 0 (mod p),   a · a⁻¹ ≡ 1 (mod p)",
          note: "Switch between GF(5), GF(7), and GF(11) and trace the power cycles.",
        },
        mount: (ctx) => mountFiniteFieldGfp(wrapCtx(ctx)),
      },
      {
        id: "galois-permutations",
        tier: "phd",
        icon: "🧬",
        title: "Galois Automorphisms",
        prompt: "Permute conjugate roots ±√2 ± √3 and verify every symmetric polynomial stays fixed!",
        speech: {
          en: "Galois symmetries shuffle irrational roots while leaving every rational sum and product untouched!",
          fr: "Les automorphismes de Galois permutent les racines tout en laissant les polynômes symétriques invariants !",
          zh: "伽罗瓦自同构群置换无理根，却让所有基本对称多项式保持有理不变！",
          yue: "伽羅瓦自同構群會交換無理根，但所有對稱多項式都會保持不變！",
        },
        biggerIdea: {
          summary:
            "Field automorphisms in Gal(ℚ(√2, √3)/ℚ) must fix ℚ pointwise, so they can only flip √2 ↦ −√2 and √3 ↦ −√3. Anything unchanged by all 4 symmetries lives back in ℚ!",
          formula: "Gal(ℚ(√2, √3)/ℚ) ≅ ℤ₂ × ℤ₂",
          note: "Watch e₁, e₂, and e₄ stay constant no matter which permutation you trigger.",
        },
        mount: (ctx) => mountGaloisPermutations(wrapCtx(ctx)),
      },
      {
        id: "ring-ideals",
        tier: "phd",
        icon: "🔷",
        title: "Ring Ideals & Quotient Grid",
        prompt: "Pick an ideal generator in ℤ[i] ≅ ℤ[x]/(x²+1) and tap lattice points to see cosets!",
        speech: {
          en: "An ideal tiles the Gaussian integer grid into repeating quotient cosets!",
          fr: "Un idéal découpe le réseau des entiers de Gauss en classes du quotient !",
          zh: "高斯整数环中的主理想把二维格点划分成有限个整齐的商环陪集！",
          yue: "高斯整數環入面嘅理想將二維格點整齊咁分成有限個商環陪集！",
        },
        biggerIdea: {
          summary:
            "Modding ℤ[x] by (x² + 1) creates the Gaussian integers ℤ[i]. A principal ideal I = (g) forms a rotated sub-lattice whose quotient ring ℤ[i]/I has exactly N(g) = a² + b² cosets.",
          formula: "|ℤ[i] / (a + bi)| = a² + b²",
          note: "Gold dots belong to the ideal (0 mod I); colored dots show each remainder coset.",
        },
        mount: (ctx) => mountRingIdeals(wrapCtx(ctx)),
      },
    ],
  });

  document.title = "Algebra · Mystery Balance · Baby Apps";
})();
