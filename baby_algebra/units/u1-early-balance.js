/* Unit 1 (Ages 3–6): Mystery Balances & Pattern Rules — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp, fmt } = C;

  function helpers() {
    return window.AlgebraLab;
  }

  // 1. 3-6: Mystery Box Pan Balance (kx + a = b)
  function mountMysteryBalance(ctx) {
    const H = helpers();
    let hidden = 3;
    let k = 2;
    let a = 2;
    let rhs = 8;
    let revealed = false;
    let shared = false;
    let tilt = 0;
    let testOneSideTip = false;
    let riderOffset = 0;

    const wrap = ctx.E("div", { class: "alg-ch1-wrap" });
    const beam = ctx.svg("A balanced scale", "0 0 640 180");
    beam.classList.add("balance-beam");
    const pans = ctx.E("div", { class: "split balance-pans" });
    wrap.append(beam, pans);
    ctx.stage.append(wrap);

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
      hitR: 24,
      label: "⚖️",
      pulse: true,
      attrs: { "aria-label": "Slide balance rider to test tilting" },
      onDrag: {
        onMove: (px) => {
          riderOffset = clamp((px - 320) / 180, -1, 1);
          tilt = 0;
          H.moveHandle(riderHandle, 320 + riderOffset * 180, 86);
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
            H.moveHandle(riderHandle, 320, 86);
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
      H.moveHandle(riderHandle, 320 + riderOffset * 180, 86);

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

      H.addReadout(ctx, [
        ["Picture Equation", eqText],
        ["Algebra", `${k}x + ${a} = ${rhs}`],
        ["Box Value (x)", revealed ? String(hidden) : "?", revealed ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [removeBtn, shareBtn]);
    H.ctrlRow(ctx, [openBtn, tipBtn]);
    H.ctrlRow(ctx, [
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

  // 2. 3-6: Doubling & Halving Machines
  function mountDoublingMachine(ctx) {
    const H = helpers();
    const svg = ctx.svg("Doubling and halving function machine pipe", "0 0 640 400");
    ctx.stage.append(svg);

    let rule = "double";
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
      hitR: 24,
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
      const outVal = spec.fn(inputVal);
      const dispIn = reversed ? outVal : inputVal;
      const dispOut = reversed ? inputVal : outVal;

      ctx.shape(pipeLayer, "rect", { x: 46, y: 112, width: 170, height: 156, rx: 22, fill: "var(--alg-sky-bg)", stroke: "var(--alg-ink-blue)", "stroke-width": 2.5 });
      ctx.shape(pipeLayer, "rect", { x: 244, y: 92, width: 152, height: 196, rx: 26, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 3 });
      ctx.shape(pipeLayer, "rect", { x: 424, y: 112, width: 170, height: 156, rx: 22, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 2.5 });

      ctx.shape(pipeLayer, "rect", { x: 214, y: 174, width: 32, height: 32, fill: "#475569" });
      ctx.shape(pipeLayer, "rect", { x: 394, y: 174, width: 32, height: 32, fill: "#475569" });
      ctx.shape(pipeLayer, "text", { x: 230, y: 196, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#ffffff" }, reversed ? "←" : "→");
      ctx.shape(pipeLayer, "text", { x: 410, y: 196, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#ffffff" }, reversed ? "←" : "→");

      ctx.shape(pipeLayer, "text", { x: 131, y: 140, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--alg-sky-fg)" }, "Input");
      ctx.shape(pipeLayer, "text", { x: 131, y: 204, "text-anchor": "middle", "font-size": 42, "font-weight": 900, fill: "var(--alg-sky-fg)" }, String(dispIn));

      ctx.shape(pipeLayer, "text", { x: 320, y: 148, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--alg-amber-fg)" }, reversed ? "Inverse Pipe" : "Rule Machine");
      ctx.shape(pipeLayer, "text", { x: 320, y: 204, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--alg-amber-fg)" }, reversed ? spec.invLabel : spec.label.split(" ")[0] + " " + spec.label.split(" ")[1]);

      ctx.shape(pipeLayer, "text", { x: 509, y: 140, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--alg-mint-fg)" }, "Output");
      ctx.shape(pipeLayer, "text", { x: 509, y: 204, "text-anchor": "middle", "font-size": 42, "font-weight": 900, fill: "var(--alg-mint-fg)" }, String(dispOut));

      const inDots = Math.min(12, Math.max(0, Math.round(dispIn)));
      for (let i = 0; i < inDots; i++) {
        ctx.shape(pipeLayer, "circle", { cx: 74 + (i % 6) * 22, cy: 234 + Math.floor(i / 6) * 18, r: 6.5, fill: "var(--alg-ink-blue)" });
      }
      const outDots = Math.min(18, Math.max(0, Math.round(dispOut)));
      for (let i = 0; i < outDots; i++) {
        ctx.shape(pipeLayer, "circle", { cx: 452 + (i % 6) * 22, cy: 224 + Math.floor(i / 6) * 15, r: 5.5, fill: "var(--alg-ink-teal)" });
      }

      ctx.shape(pipeLayer, "line", { x1: 74, y1: 326, x2: 214, y2: 326, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      for (let n = 1; n <= 8; n++) {
        const bx = 264 + (n - 1) * 44;
        const bGroup = ctx.shape(ballsLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Feed ${n} into machine`,
        });
        ctx.shape(bGroup, "circle", { cx: bx, cy: 326, r: 17, fill: n === inputVal ? "#035c8d" : "var(--surface-lowest)", stroke: "var(--alg-ink-blue)", "stroke-width": 2 });
        ctx.shape(bGroup, "text", { x: bx, y: 331, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: n === inputVal ? "#ffffff" : "var(--ink)", "pointer-events": "none" }, n);
        bGroup.addEventListener("click", () => {
          inputVal = n;
          ctx.sfx.chime();
          render();
        });
      }

      H.moveHandle(inHandle, 74 + ((inputVal - 1) / 7) * 140, 326);

      ctx.status(
        reversed
          ? `Inverse machine undoes ${spec.label}: ${dispIn} → ${dispOut}!`
          : `Feed ${inputVal} through ${spec.label} → out pops ${outVal}!`,
      );
      H.addReadout(ctx, [
        ["Active Rule", reversed ? `Undo (${spec.invLabel})` : spec.label],
        ["Input", String(dispIn), "var(--alg-ink-blue)"],
        ["Output", String(dispOut), "var(--alg-ink-teal)"],
      ]);
    }

    H.ctrlRow(ctx, [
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
    H.ctrlRow(ctx, [
      ctx.btn("🔁 Flip Machine (Inverse)", () => {
        reversed = !reversed;
        ctx.sfx.whoosh();
        render();
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 3. 3-6: Missing-Bead Necklaces (Repeating Pattern Algebra)
  function mountMissingBeadNecklaces(ctx) {
    const H = helpers();
    const svg = ctx.svg("Missing bead pattern necklace", "0 0 640 400");
    ctx.stage.append(svg);

    const motifs = {
      ab: { label: "A–B", unit: [0, 1] },
      aab: { label: "A–A–B", unit: [0, 0, 1] },
      abc: { label: "A–B–C", unit: [0, 1, 2] },
      abba: { label: "A–B–B–A", unit: [0, 1, 1, 0] },
    };
    const palette = [
      { name: "Ruby", fill: "#b91c1c", textVar: "var(--alg-ink-crimson)", icon: "●" },
      { name: "Sky", fill: "#035c8d", textVar: "var(--alg-ink-blue)", icon: "◆" },
      { name: "Gold", fill: "#9a3e06", textVar: "var(--alg-ink-amber)", icon: "★" },
    ];

    let patternKey = "aab";
    let missingIdx = 5;
    let guessColor = 0;
    let probeN = 10;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const nX0 = 96;
    const nW = 448;
    const trackY = 330;
    const toNx = (n) => nX0 + ((n - 1) / 14) * nW;

    const probeHandle = ctx.handle(handleLayer, toNx(probeN), trackY, {
      color: "var(--alg-ink-violet)",
      r: 13,
      hitR: 25,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag N probe to predict bead color" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - nX0) / nW) * 14) + 1, 1, 15);
          if (next !== probeN) {
            probeN = next;
            ctx.sfx.tone(260 + probeN * 24, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      clickLayer.replaceChildren();

      const unit = motifs[patternKey].unit;
      const period = unit.length;
      const targetColor = unit[missingIdx % period];
      const matched = guessColor === targetColor;

      // Necklace curve
      ctx.shape(bgLayer, "rect", { x: 28, y: 24, width: 584, height: 262, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(bgLayer, "path", {
        d: "M 58 148 Q 320 226 582 148",
        fill: "none",
        stroke: "var(--alg-line-strong)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });

      const totalBeads = 10;
      for (let i = 0; i < totalBeads; i++) {
        const t = i / (totalBeads - 1);
        const bx = 68 + t * 504;
        const by = 148 + 38 * Math.sin(t * Math.PI);
        const cIdx = i === missingIdx ? guessColor : unit[i % period];
        const bead = palette[cIdx];

        const g = ctx.shape(clickLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": i === missingIdx ? "Tap missing bead to change color" : `Bead ${i + 1}`,
        });
        if (i === missingIdx) {
          ctx.shape(g, "circle", {
            cx: bx,
            cy: by,
            r: 25,
            fill: "none",
            stroke: matched ? "#15803d" : "#d97706",
            "stroke-width": 3,
            "stroke-dasharray": matched ? "" : "5 4",
          });
        }
        ctx.shape(g, "circle", {
          cx: bx,
          cy: by,
          r: 18,
          fill: bead.fill,
          stroke: "#ffffff",
          "stroke-width": 2.5,
        });
        ctx.shape(g, "text", { x: bx, y: by + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#ffffff", "pointer-events": "none" }, bead.icon);
        ctx.shape(bgLayer, "text", { x: bx, y: by + 35, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-muted)" }, String(i + 1));

        g.addEventListener("click", () => {
          if (i === missingIdx) {
            guessColor = (guessColor + 1) % 3;
            if (guessColor === targetColor) ctx.sfx.win();
            else ctx.sfx.pop();
          } else {
            missingIdx = i;
            guessColor = (unit[i % period] + 1) % 3;
            ctx.sfx.pop();
          }
          render();
        });
      }

      // Repeat block bracket on first period
      const firstEnd = 68 + ((period - 1) / (totalBeads - 1)) * 504;
      const blkW = Math.max(198, firstEnd - 28);
      ctx.shape(bgLayer, "rect", { x: 48, y: 66, width: blkW, height: 34, rx: 10, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)" });
      ctx.shape(bgLayer, "text", { x: 48 + blkW / 2, y: 88, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `Repeat Block (length ${period})`);

      // Bottom N-probe ruler [1..15]
      ctx.shape(bgLayer, "line", { x1: nX0, y1: trackY, x2: nX0 + nW, y2: trackY, stroke: "var(--alg-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      for (let n = 1; n <= 15; n++) {
        const tx = toNx(n);
        ctx.shape(bgLayer, "circle", { cx: tx, cy: trackY, r: 5, fill: palette[unit[(n - 1) % period]].fill });
        if (n === 1 || n % 2 === 0 || n === 15) {
          ctx.shape(bgLayer, "text", { x: tx, y: trackY + 26, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--alg-muted)" }, String(n));
        }
      }
      const predColor = palette[unit[(probeN - 1) % period]];
      C.callout(ctx, bgLayer, 320, 260, `Bead #${probeN} matches #${((probeN - 1) % period) + 1}: ${predColor.name} ${predColor.icon}`, {
        bg: "var(--alg-panel-alt)",
        stroke: predColor.fill,
        fontSize: 12.5,
      });

      H.moveHandle(probeHandle, toNx(probeN), trackY);

      ctx.status(
        matched
          ? `🌟 Bead #${missingIdx + 1} matches the ${motifs[patternKey].label} pattern!`
          : `Tap the glowing ring at bead #${missingIdx + 1} until it completes ${motifs[patternKey].label}!`,
        matched ? "good" : "",
      );
      H.addReadout(ctx, [
        ["Rule", `${motifs[patternKey].label} (period ${period})`],
        ["Missing Bead", `#${missingIdx + 1} → ${matched ? "Matched!" : "Keep tapping"}`, matched ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
        [`Predict #${probeN}`, `${predColor.name} ${predColor.icon}`, predColor.textVar],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "ab", label: "ABAB" },
          { value: "aab", label: "AAB" },
          { value: "abc", label: "ABC" },
          { value: "abba", label: "ABBA" },
        ],
        patternKey,
        (v) => {
          patternKey = v;
          guessColor = (motifs[patternKey].unit[missingIdx % motifs[patternKey].unit.length] + 1) % 3;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("🎨 Cycle Missing Bead", () => {
        guessColor = (guessColor + 1) % 3;
        const t = motifs[patternKey].unit[missingIdx % motifs[patternKey].unit.length];
        if (guessColor === t) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 4. 3-6: Fair-Trade Toy Swap Balance (Substitution of Equals)
  function mountFairTradeSwap(ctx) {
    const H = helpers();
    const svg = ctx.svg("Fair trade toy swap scale", "0 0 640 400");
    ctx.stage.append(svg);

    // Rules: 1 Bear = 2 Ducks; 1 Duck = 3 Stars => Bear = 6 Stars
    let leftBears = 1;
    let leftDucks = 1; // total = 9 stars
    let rightDucks = 1;
    let rightStars = 3; // starts unbalanced at 6 stars, goal = 9 stars

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const starHandle = ctx.handle(handleLayer, 490, 326, {
      color: "#d97706",
      r: 13,
      hitR: 25,
      label: "⭐",
      pulse: true,
      attrs: { "aria-label": "Drag star count on right pan" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - 370) / 28), 0, 9);
          if (next !== rightStars) {
            rightStars = next;
            if (leftBears * 6 + leftDucks * 3 === rightDucks * 3 + rightStars) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      const leftVal = leftBears * 6 + leftDucks * 3;
      const rightVal = rightDucks * 3 + rightStars;
      const diff = clamp(rightVal - leftVal, -5, 5);
      const balanced = leftVal === rightVal;
      const angle = diff * 2.5;

      // Top trade legend
      ctx.shape(sceneLayer, "rect", { x: 40, y: 24, width: 560, height: 48, rx: 14, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 180, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, "1 🧸 = 2 🦆");
      ctx.shape(sceneLayer, "text", { x: 460, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, "1 🦆 = 3 ⭐");

      // Fulcrum & tilted beam
      ctx.shape(sceneLayer, "polygon", { points: "320,248 286,304 354,304", fill: "#e5a018" });
      const beamG = ctx.shape(sceneLayer, "g", { transform: `rotate(${angle} 320 242)` });
      ctx.shape(beamG, "line", { x1: 112, y1: 242, x2: 528, y2: 242, stroke: balanced ? "#0f6e56" : "#dc5434", "stroke-width": 10, "stroke-linecap": "round" });
      ctx.shape(beamG, "rect", { x: 64, y: 120, width: 196, height: 116, rx: 18, fill: "var(--alg-panel)", stroke: "#0284c7", "stroke-width": 2.2 });
      ctx.shape(beamG, "rect", { x: 380, y: 120, width: 196, height: 116, rx: 18, fill: "var(--alg-panel)", stroke: balanced ? "#0f6e56" : "#d97706", "stroke-width": 2.2 });

      const leftText = `${"🧸".repeat(leftBears)} ${"🦆".repeat(leftDucks)}`.trim() || "Empty";
      const rightText = `${"🦆".repeat(rightDucks)} ${"⭐".repeat(Math.min(6, rightStars))}${rightStars > 6 ? ` (+${rightStars - 6}⭐)` : ""}`.trim() || "Empty";
      ctx.shape(beamG, "text", { x: 162, y: 150, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, "Left Basket");
      ctx.shape(beamG, "text", { x: 162, y: 188, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--alg-ink)" }, leftText);
      ctx.shape(beamG, "text", { x: 478, y: 150, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, "Right Trade Basket");
      ctx.shape(beamG, "text", { x: 478, y: 188, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--alg-ink)" }, rightText);

      // Clickable swap buttons right on the stage for ducks
      const addDuckBtn = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": "Add one duck to right basket" });
      ctx.shape(addDuckBtn, "rect", { x: 84, y: 312, width: 120, height: 42, rx: 12, fill: "var(--alg-sky-bg)", stroke: "var(--alg-ink-blue)", "stroke-width": 1.8 });
      ctx.shape(addDuckBtn, "text", { x: 144, y: 338, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-sky-fg)", "pointer-events": "none" }, "+1 🦆 Right");
      addDuckBtn.addEventListener("click", () => {
        rightDucks = (rightDucks + 1) % 5;
        if (leftBears * 6 + leftDucks * 3 === rightDucks * 3 + rightStars) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      });

      ctx.shape(sceneLayer, "line", { x1: 370, y1: 326, x2: 622, y2: 326, stroke: "var(--alg-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(sceneLayer, "text", { x: 295, y: 331, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-muted)" }, `Stars: ${rightStars}`);
      H.moveHandle(starHandle, 370 + rightStars * 28, 326);

      ctx.status(
        balanced
          ? `🌟 Fair trade! Both sides equal ${leftVal} stars!`
          : leftVal > rightVal
            ? `Right side is lighter (${rightVal} vs ${leftVal} stars) — add 🦆 or drag ⭐!`
            : `Right side is heavier (${rightVal} vs ${leftVal} stars) — lighten the right pan!`,
        balanced ? "good" : "warn",
      );
      H.addReadout(ctx, [
        ["Left Value", `${leftVal} ⭐`],
        ["Right Value", `${rightVal} ⭐`, balanced ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
        ["Trade Status", balanced ? "Equal Trade!" : "Not Equal Yet", balanced ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("🦆 ↔ 3⭐ (Unpack)", () => {
        if (rightDucks > 0 && rightStars <= 6) {
          rightDucks--;
          rightStars += 3;
          ctx.sfx.chime();
          render();
        }
      }, { className: "alg-btn-mint" }),
      ctx.btn("🎲 New Trade", () => {
        leftBears = 1 + Math.floor(Math.random() * 2);
        leftDucks = Math.floor(Math.random() * 2);
        rightDucks = 1;
        rightStars = 1;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-violet" }),
    ]);

    render();
  }

  // 5. 3-6: Magic Number Bridge (a + x = T)
  function mountMagicNumberBridge(ctx) {
    const H = helpers();
    const svg = ctx.svg("Missing plank bridge puzzle", "0 0 640 400");
    ctx.stage.append(svg);

    let target = 9;
    let givenA = 4;
    let plankX = 2;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const startX = 110;
    const unitPx = 36; // 12 units = 432px -> [110..542]
    const bridgeY = 200;

    const xHandle = ctx.handle(handleLayer, startX + (givenA + plankX) * unitPx, bridgeY, {
      color: "#d97706",
      r: 14,
      hitR: 26,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag bridge plank length x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - startX) / unitPx) - givenA, 1, 10);
          if (next !== plankX) {
            plankX = next;
            if (givenA + plankX === target) ctx.sfx.win();
            else ctx.sfx.tone(240 + plankX * 30, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();

      const totalNow = givenA + plankX;
      const fits = totalNow === target;

      // Sky & river background
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "rect", { x: startX, y: 246, width: target * unitPx, height: 96, rx: 14, fill: "var(--alg-sky-bg)" });
      ctx.shape(sceneLayer, "rect", { x: 34, y: bridgeY, width: startX - 34, height: 142, rx: 14, fill: "var(--alg-mint-bg)" });
      ctx.shape(sceneLayer, "rect", { x: startX + target * unitPx, y: bridgeY, width: 606 - (startX + target * unitPx), height: 142, rx: 14, fill: "var(--alg-mint-bg)" });

      // Frog & flag
      ctx.shape(sceneLayer, "text", { x: 72, y: bridgeY - 12, "text-anchor": "middle", "font-size": 32 }, fits ? "🐸" : "🐸");
      ctx.shape(sceneLayer, "text", { x: startX + target * unitPx + 28, y: bridgeY - 14, "text-anchor": "middle", "font-size": 28 }, fits ? "🏁" : "🚩");

      // Ruler ticks across gap
      for (let i = 0; i <= 12; i++) {
        const tx = startX + i * unitPx;
        if (tx > 588) break;
        ctx.shape(sceneLayer, "line", { x1: tx, y1: 234, x2: tx, y2: 248, stroke: "var(--alg-line-strong)", "stroke-width": 1.8 });
        ctx.shape(sceneLayer, "text", { x: tx, y: 264, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-ink)" }, String(i));
      }

      // Plank a (teal) + Plank x (amber)
      ctx.shape(sceneLayer, "rect", { x: startX, y: bridgeY - 18, width: givenA * unitPx, height: 34, rx: 8, fill: "#0b5d48" });
      ctx.shape(sceneLayer, "text", { x: startX + (givenA * unitPx) / 2, y: bridgeY + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#ffffff" }, String(givenA));

      const xStart = startX + givenA * unitPx;
      ctx.shape(sceneLayer, "rect", {
        x: xStart + 2,
        y: bridgeY - 18,
        width: plankX * unitPx - 2,
        height: 34,
        rx: 8,
        fill: fits ? "#116932" : "#9a3e06",
      });
      ctx.shape(sceneLayer, "text", { x: xStart + (plankX * unitPx) / 2, y: bridgeY + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#ffffff" }, `x=${plankX}`);

      // Target bracket above
      ctx.shape(sceneLayer, "line", { x1: startX, y1: 112, x2: startX + target * unitPx, y2: 112, stroke: "var(--alg-ink-blue)", "stroke-width": 3 });
      C.callout(ctx, sceneLayer, startX + (target * unitPx) / 2, 86, `River Gap = ${target}`, { bg: "var(--alg-sky-bg)", color: "var(--alg-sky-fg)", stroke: "var(--alg-ink-blue)", fontSize: 13 });

      H.moveHandle(xHandle, clamp(startX + (givenA + plankX) * unitPx, 120, 588), bridgeY);

      ctx.status(
        fits
          ? `🌟 Bridge snaps shut! ${givenA} + ${plankX} = ${target} — frog hops across!`
          : totalNow < target
            ? `Too short (${totalNow} < ${target})! Stretch plank x wider!`
            : `Too long (${totalNow} > ${target})! Slide plank x shorter!`,
        fits ? "good" : "warn",
      );
      H.addReadout(ctx, [
        ["Equation", `${givenA} + x = ${target}`],
        ["Plank x", String(plankX), fits ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
        ["Total Bridge", `${totalNow} / ${target}`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("🎲 New River Gap", () => {
        target = 6 + Math.floor(Math.random() * 6);
        givenA = 1 + Math.floor(Math.random() * (target - 2));
        plankX = 1;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 6. 3-6: Mystery Crate Stack (k · x = T)
  function mountMysteryCrateStack(ctx) {
    const H = helpers();
    const svg = ctx.svg("Mystery crate stack multiplication balance", "0 0 640 400");
    ctx.stage.append(svg);

    let crateCount = 3;
    let targetTotal = 12;
    let crateH = 2;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const baseY = 342;
    const pxPerUnit = 16;

    const hHandle = ctx.handle(handleLayer, 260, baseY - crateCount * crateH * pxPerUnit, {
      color: "#0f6e56",
      r: 14,
      hitR: 26,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag mystery crate height x up or down" },
      onDrag: {
        onMove: (_px, py) => {
          const totalUnits = clamp(Math.round((baseY - py) / pxPerUnit), crateCount, 18);
          const next = clamp(Math.round(totalUnits / crateCount), 1, 6);
          if (next !== crateH) {
            crateH = next;
            if (crateCount * crateH === targetTotal) ctx.sfx.win();
            else ctx.sfx.tone(240 + crateH * 45, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      const stackTotal = crateCount * crateH;
      const matched = stackTotal === targetTotal;

      ctx.shape(sceneLayer, "rect", { x: 30, y: 24, width: 580, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "line", { x1: 72, y1: baseY, x2: 568, y2: baseY, stroke: "var(--alg-ink)", "stroke-width": 3 });

      // Target tower on right
      const targetY = baseY - targetTotal * pxPerUnit;
      ctx.shape(sceneLayer, "rect", { x: 404, y: targetY, width: 108, height: targetTotal * pxPerUnit, rx: 10, fill: "var(--alg-sky-bg)", stroke: "#0284c7", "stroke-width": 2.5 });
      ctx.shape(sceneLayer, "text", { x: 458, y: targetY - 10, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-blue)" }, `Goal: ${targetTotal}`);

      // Laser level line from target top
      ctx.shape(sceneLayer, "line", { x1: 112, y1: targetY, x2: 528, y2: targetY, stroke: matched ? "#15803d" : "#dc5434", "stroke-width": 2, "stroke-dasharray": "6 4" });

      // Left crate stack
      const unitPx = crateH * pxPerUnit;
      for (let i = 0; i < crateCount; i++) {
        const cy = baseY - (i + 1) * unitPx;
        ctx.shape(sceneLayer, "rect", {
          x: 138,
          y: cy + 2,
          width: 110,
          height: unitPx - 3,
          rx: 8,
          fill: matched ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)",
          stroke: matched ? "#0f6e56" : "#d97706",
          "stroke-width": 2.4,
        });
        ctx.shape(sceneLayer, "text", { x: 193, y: cy + unitPx / 2 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: matched ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)" }, `x = ${crateH}`);
      }

      const topY = baseY - stackTotal * pxPerUnit;
      H.moveHandle(hHandle, 260, clamp(topY, 54, baseY - 20));

      ctx.status(
        matched
          ? `🌟 Level match! ${crateCount} × ${crateH} = ${targetTotal}!`
          : `Stretch each crate up or down so ${crateCount} × x reaches ${targetTotal}!`,
        matched ? "good" : "",
      );
      H.addReadout(ctx, [
        ["Equation", `${crateCount} · x = ${targetTotal}`],
        ["Crate Size (x)", String(crateH), matched ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
        ["Stack Height", `${stackTotal} / ${targetTotal}`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2 Crates" },
          { value: "3", label: "3 Crates" },
          { value: "4", label: "4 Crates" },
        ],
        String(crateCount),
        (v) => {
          crateCount = Number(v);
          targetTotal = crateCount * (2 + Math.floor(Math.random() * 3));
          crateH = 1;
          render();
        },
      ),
    ]);

    render();
  }

  // 7. 3-6: Pattern Machine Hop-Steps (s + n·d)
  function mountPatternRobotSteps(ctx) {
    const H = helpers();
    const svg = ctx.svg("Hopping pattern robot on a number trail", "0 0 640 400");
    ctx.stage.append(svg);

    let start = 1;
    let stepD = 2;
    const hops = 3;
    let berry = 10;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 56;
    const gap = 35; // 0..15 -> [56..581]
    const pathY = 232;
    const toX = (n) => x0 + n * gap;

    const sHandle = ctx.handle(handleLayer, toX(start), pathY, {
      color: "#0284c7",
      r: 13,
      hitR: 25,
      label: "s",
      pulse: true,
      attrs: { "aria-label": "Drag start stone s" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - x0) / gap), 0, 6);
          if (next !== start) {
            start = next;
            if (start + hops * stepD === berry) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const dHandle = ctx.handle(handleLayer, toX(start + stepD), 144, {
      color: "#0f6e56",
      r: 13,
      hitR: 25,
      label: "+d",
      attrs: { "aria-label": "Drag first hop size d" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - x0) / gap) - start, 1, 4);
          if (next !== stepD) {
            stepD = next;
            if (start + hops * stepD === berry) ctx.sfx.win();
            else ctx.sfx.tone(260 + stepD * 45, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "line", { x1: 42, y1: pathY, x2: 598, y2: pathY, stroke: "var(--alg-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      for (let i = 0; i <= 15; i++) {
        const sx = toX(i);
        ctx.shape(sceneLayer, "circle", { cx: sx, cy: pathY, r: i === berry ? 15 : 8, fill: i === berry ? "#fde9c6" : "var(--surface-lowest)", stroke: i === berry ? "#d97706" : "var(--alg-line-strong)", "stroke-width": 2 });
        ctx.shape(sceneLayer, "text", { x: sx, y: pathY + 28, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--alg-ink)" }, String(i));
      }
      ctx.shape(sceneLayer, "text", { x: toX(berry), y: pathY - 22, "text-anchor": "middle", "font-size": 22 }, "🍓");

      for (let h = 0; h < hops; h++) {
        const a = start + h * stepD;
        const b = a + stepD;
        if (b <= 15) {
          const ax = toX(a);
          const bx = toX(b);
          ctx.shape(sceneLayer, "path", {
            d: `M ${ax} ${pathY - 8} Q ${(ax + bx) / 2} ${pathY - 76} ${bx} ${pathY - 8}`,
            fill: "none",
            stroke: h === 0 ? "#0f6e56" : "#0284c7",
            "stroke-width": 3,
            "stroke-dasharray": h === 0 ? "" : "6 4",
          });
          ctx.shape(sceneLayer, "text", { x: (ax + bx) / 2, y: pathY - 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `+${stepD}`);
        }
      }

      const land = start + hops * stepD;
      const win = land === berry;
      if (land <= 15) {
        ctx.shape(sceneLayer, "text", { x: toX(land), y: pathY + 58, "text-anchor": "middle", "font-size": 24 }, win ? "🐇" : "🤖");
      }

      H.moveHandle(sHandle, toX(start), pathY);
      H.moveHandle(dHandle, toX(clamp(start + stepD, 1, 15)), 144);

      ctx.status(
        win
          ? `🌟 Landed on the berry! ${start} + ${hops}×${stepD} = ${berry}!`
          : `Drag start s or hop +d so ${hops} equal hops land on 🍓 (${berry})!`,
        win ? "good" : "",
      );
      H.addReadout(ctx, [
        ["Pattern Rule", `${start} + ${hops} × ${stepD} = ${land}`],
        ["Target Berry", String(berry), win ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("🎲 Move Berry", () => {
        const s0 = 1 + Math.floor(Math.random() * 4);
        const d0 = 2 + Math.floor(Math.random() * 2);
        berry = s0 + hops * d0;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 8. 3-6: Two-Pan Fruit Riddle (Simultaneous Clues)
  function mountTwoPanFruitRiddle(ctx) {
    const H = helpers();
    const svg = ctx.svg("Two-scale fruit puzzle", "0 0 640 400");
    ctx.stage.append(svg);

    let targetApple = 3;
    let targetBanana = 4;
    let guessA = 2;
    let guessB = 2;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackY = 324;
    const toAx = (v) => 76 + ((v - 1) / 5) * 200;
    const toBx = (v) => 364 + ((v - 1) / 5) * 200;

    const aHandle = ctx.handle(handleLayer, toAx(guessA), trackY, {
      color: "#dc5434",
      r: 13,
      hitR: 25,
      label: "🍎",
      pulse: true,
      attrs: { "aria-label": "Drag apple value" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 76) / 200) * 5) + 1, 1, 6);
          if (next !== guessA) {
            guessA = next;
            if (guessA === targetApple && guessB === targetBanana) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, toBx(guessB), trackY, {
      color: "#d97706",
      r: 13,
      hitR: 25,
      label: "🍌",
      attrs: { "aria-label": "Drag banana value" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 364) / 200) * 5) + 1, 1, 6);
          if (next !== guessB) {
            guessB = next;
            if (guessA === targetApple && guessB === targetBanana) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawMiniScale(cx, cy, leftLabel, leftVal, rightVal, title) {
      const diff = clamp(rightVal - leftVal, -4, 4);
      const level = leftVal === rightVal;
      ctx.shape(sceneLayer, "rect", { x: cx - 130, y: 36, width: 260, height: 222, rx: 18, fill: "var(--alg-panel)", stroke: level ? "#0f6e56" : "var(--alg-line)", "stroke-width": level ? 2.5 : 1.8 });
      ctx.shape(sceneLayer, "text", { x: cx, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: level ? "var(--alg-ink-green)" : "var(--alg-ink)" }, title);
      ctx.shape(sceneLayer, "polygon", { points: `${cx},${cy + 14} ${cx - 22},${cy + 50} ${cx + 22},${cy + 50}`, fill: "#e5a018" });
      const bg = ctx.shape(sceneLayer, "g", { transform: `rotate(${diff * 3.5} ${cx} ${cy})` });
      ctx.shape(bg, "line", { x1: cx - 96, y1: cy, x2: cx + 96, y2: cy, stroke: level ? "#0f6e56" : "#dc5434", "stroke-width": 8, "stroke-linecap": "round" });
      ctx.shape(bg, "text", { x: cx - 64, y: cy - 16, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--alg-ink)" }, leftLabel);
      ctx.shape(bg, "text", { x: cx - 64, y: cy + 28, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, `= ${leftVal}`);
      ctx.shape(bg, "text", { x: cx + 64, y: cy - 16, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--alg-ink-blue)" }, String(rightVal));
    }

    function render() {
      sceneLayer.replaceChildren();
      const s1Target = targetApple * 2;
      const s2Target = targetApple + targetBanana;
      const s1Now = guessA * 2;
      const s2Now = guessA + guessB;
      const ok1 = s1Now === s1Target;
      const ok2 = s2Now === s2Target;

      drawMiniScale(174, 152, "🍎 + 🍎", s1Now, s1Target, `Clue 1: 🍎 + 🍎 = ${s1Target}`);
      drawMiniScale(466, 152, "🍎 + 🍌", s2Now, s2Target, `Clue 2: 🍎 + 🍌 = ${s2Target}`);

      ctx.shape(sceneLayer, "line", { x1: 76, y1: trackY, x2: 276, y2: trackY, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      ctx.shape(sceneLayer, "line", { x1: 364, y1: trackY, x2: 564, y2: trackY, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      ctx.shape(sceneLayer, "text", { x: 176, y: trackY - 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-crimson)" }, `🍎 = ${guessA}`);
      ctx.shape(sceneLayer, "text", { x: 464, y: trackY - 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-amber)" }, `🍌 = ${guessB}`);

      H.moveHandle(aHandle, toAx(guessA), trackY);
      H.moveHandle(bHandle, toBx(guessB), trackY);

      ctx.status(
        ok1 && ok2
          ? `🌟 Both clues balanced! 🍎 = ${guessA} and 🍌 = ${guessB}!`
          : ok1
            ? `Clue 1 fits! Now slide 🍌 so ${guessA} + 🍌 = ${s2Target}.`
            : `Start with Clue 1: two 🍎 make ${s1Target}!`,
        ok1 && ok2 ? "good" : "",
      );
      H.addReadout(ctx, [
        ["Clue 1", `2🍎 = ${s1Target} (yours: ${s1Now})`, ok1 ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
        ["Clue 2", `🍎+🍌 = ${s2Target} (yours: ${s2Now})`, ok2 ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("🎲 New Fruit Riddle", () => {
        targetApple = 2 + Math.floor(Math.random() * 4);
        targetBanana = 1 + Math.floor(Math.random() * 5);
        guessA = 1;
        guessB = 1;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-mint" }),
    ]);

    render();
  }

  const chapters = [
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
        summary: "Every equation is a fair balance scale. Whatever you subtract or divide on the left side, you must do to the right side too so both sides stay equal.",
        formula: "k·x + a = b  ⇒  k·x = b − a  ⇒  x = (b − a) / k",
        note: "Tap ⚖️ Test 1-side tip or slide the rider on the beam to see why unfair moves tilt!",
      },
      mount: (ctx) => mountMysteryBalance(helpers().wrapCtx(ctx)),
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
        summary: "Algebraic rules work like two-way machines: doubling (×2) is undone by halving (÷2), and adding 3 is undone by subtracting 3.",
        formula: "f(x) = 2x  ⇔  f⁻¹(y) = y / 2",
        note: "Tap any number 1–8 or drag x along the bottom track.",
      },
      mount: (ctx) => mountDoublingMachine(helpers().wrapCtx(ctx)),
    },
    {
      id: "missing-bead-necklaces",
      tier: "3-6",
      icon: "📿",
      title: "Missing-Bead Necklaces",
      prompt: "Tap the dashed ring to replace the missing bead, then slide N to predict future beads!",
      speech: {
        en: "Spot the repeating bead block and predict what bead number ten will be!",
        fr: "Repère le motif qui se répète sur le collier et devine la perle manquante !",
        zh: "找出项链上重复排列的珠子规律，补上空缺，再预测第 N 颗珠子的颜色！",
        yue: "搵出頸鏈上面重複排列嘅珠仔規律，補返空缺，再預測第 N 粒珠嘅顏色！",
      },
      biggerIdea: {
        summary: "Repeating patterns hide algebra inside clocks: once you know the length of one repeating block, modular remainders tell you any bead far down the string.",
        formula: "bead(n) = block[ (n − 1) mod p ]",
        note: "Switch between ABAB, AAB, ABC, and ABBA patterns.",
      },
      mount: (ctx) => mountMissingBeadNecklaces(helpers().wrapCtx(ctx)),
    },
    {
      id: "fair-trade-swap",
      tier: "3-6",
      icon: "🧸",
      title: "Fair-Trade Swap Balance",
      prompt: "Trade toys using equal swap rules until both baskets hold the exact same value!",
      speech: {
        en: "Swap bears for ducks and ducks for stars until both trading pans balance!",
        fr: "Échange des ours contre des canards et des étoiles pour équilibrer les deux plateaux !",
        zh: "按照等量交换规则把玩具换成星星，让天平两边价值完全相等！",
        yue: "跟住等價交換規則將玩具換成星星，令天平兩邊價值完全一樣！",
      },
      biggerIdea: {
        summary: "Substitution is one of algebra's superpowers: if 1 bear equals 2 ducks and 1 duck equals 3 stars, you can swap freely without changing the total weight.",
        formula: "B = 2D,  D = 3S  ⇒  B = 6S",
        note: "Drag the ⭐ handle or tap +1 🦆 Right to match the left basket.",
      },
      mount: (ctx) => mountFairTradeSwap(helpers().wrapCtx(ctx)),
    },
    {
      id: "magic-number-bridge",
      tier: "3-6",
      icon: "🐸",
      title: "Magic Number Bridge",
      prompt: "Drag plank x longer or shorter until the two planks bridge the exact river gap!",
      speech: {
        en: "Stretch the mystery plank so both pieces add up to cross the river!",
        fr: "Allonge la planche mystère pour que les deux morceaux traversent exactement la rivière !",
        zh: "拉动神秘木板 x 的长度，让两块木板加起来刚好跨过小河！",
        yue: "拉動神秘木板 x 嘅長度，令兩塊木板加埋啱啱好跨過條河！",
      },
      biggerIdea: {
        summary: "Solving a + x = T means finding the missing piece that bridges from a to T.",
        formula: "a + x = T  ⇔  x = T − a",
        note: "Watch the frog cheer when the total bridge equals the river width.",
      },
      mount: (ctx) => mountMagicNumberBridge(helpers().wrapCtx(ctx)),
    },
    {
      id: "mystery-crate-stack",
      tier: "3-6",
      icon: "📦",
      title: "Mystery Crate Stack",
      prompt: "Drag crate height x up and down until the stacked crates match the blue tower!",
      speech: {
        en: "Resize all the equal crates together until the stack matches the target height!",
        fr: "Change la hauteur des caisses égales jusqu'à atteindre exactement la tour bleue !",
        zh: "上下拖动箱子高度 x，让几个一样高的神秘箱子叠起来刚好等于蓝色目标塔！",
        yue: "上下拉動箱子高度 x，令幾個一樣高嘅神秘箱疊起嚟啱啱好等於藍色目標塔！",
      },
      biggerIdea: {
        summary: "Multiplication and division are two views of equal groups: k crates of height x make k·x, so dividing the goal by k reveals x.",
        formula: "k · x = T  ⇔  x = T / k",
        note: "Switch between 2, 3, and 4 equal crates.",
      },
      mount: (ctx) => mountMysteryCrateStack(helpers().wrapCtx(ctx)),
    },
    {
      id: "pattern-robot-steps",
      tier: "3-6",
      icon: "🐇",
      title: "Pattern Hop-Steps",
      prompt: "Drag start s and hop +d so three equal hops land right on the strawberry!",
      speech: {
        en: "Set the starting stone and hop size so three equal jumps reach the berry!",
        fr: "Choisis la pierre de départ et la taille du saut pour attraper la fraise en trois bonds !",
        zh: "拖动起点 s 和每次跳跃的步长 +d，让三次相等的跳跃刚好落在草莓上！",
        yue: "拉動起點 s 同每次跳躍步長 +d，令三次一樣大嘅跳躍啱啱好踩中士多啤梨！",
      },
      biggerIdea: {
        summary: "Linear sequences grow by adding the same hop +d at every step, starting from s.",
        formula: "aₙ = s + n · d",
        note: "Notice how changing s shifts the whole path while +d stretches every arch.",
      },
      mount: (ctx) => mountPatternRobotSteps(helpers().wrapCtx(ctx)),
    },
    {
      id: "two-pan-fruit-riddle",
      tier: "3-6",
      icon: "🍌",
      title: "Two-Pan Fruit Riddle",
      prompt: "Slide 🍎 and 🍌 weights until BOTH clue scales balance level at the same time!",
      speech: {
        en: "Solve the apple scale first, then match the banana scale so both stay level!",
        fr: "Trouve d'abord la valeur de la pomme, puis équilibre la seconde balance avec la banane !",
        zh: "先解开第一架天平里的苹果重量，再算出第二架天平里的香蕉重量！",
        yue: "先解開第一部天平入面嘅蘋果重量，再計出第二部天平入面嘅香蕉重量！",
      },
      biggerIdea: {
        summary: "Even young learners can solve two equations in two unknowns by unlocking the simpler clue first and plugging that answer into the second clue.",
        formula: "2A = c₁,  A + B = c₂  ⇒  A = c₁/2,  B = c₂ − A",
        note: "Both scales turn green when your fruit values satisfy both clues at once.",
      },
      mount: (ctx) => mountTwoPanFruitRiddle(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("algebra", "u1-early-balance", chapters);
})();
