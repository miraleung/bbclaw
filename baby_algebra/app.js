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
