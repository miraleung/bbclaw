/* Algebra · Mystery Balance — 68 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines?.common;
  const clamp = C ? C.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = C
    ? C.fmt
    : (v, d = 2) => {
        if (!Number.isFinite(v)) return "0";
        const n = Math.abs(v) < 1e-9 ? 0 : v;
        return n.toFixed(d);
      };
  const safeDiv = C ? C.safeDiv : (n, d, fb = 0) => (d === 0 || !Number.isFinite(n / d) ? fb : n / d);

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
    if (C && typeof C.readout === "function") {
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

  window.AlgebraLab = {
    clamp,
    fmt,
    safeDiv,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
  };

  // --- Unit 1 (Synchronous Initial Chapters for instant 0-fetch boot) ---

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
    ctx.shape(beam, "polygon", { points: "320,96 270,168 370,168", fill: "#e5a018" });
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
              ctx.status("Oops! Taking from ONLY the left tips the scale! Tap an 🍎 or −🍎 BOTH sides.", "warn");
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
              ctx.E("span", { class: "alg-box-badge", text: revealed ? `[${hidden}]` : "📦" }),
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
              ctx.status("Oops! Taking from ONLY the right tips the scale! Tap an 🍎 or −🍎 BOTH sides.", "warn");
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
        ["Box Value (x)", revealed ? String(hidden) : "?", revealed ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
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

  // 2. 3-6: Doubling & Halving Machines
  function mountDoublingMachine(ctx) {
    const svg = ctx.svg("Doubling and halving function machine pipe", "0 0 640 400");
    ctx.stage.append(svg);

    let rule = "double";
    let inputVal = 4;
    let reversed = false;

    const pipeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ballsLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const rules = {
      double: { label: "× 2 (Double)", fn: (x) => x * 2, invLabel: "÷ 2" },
      half: { label: "÷ 2 (Half)", fn: (x) => x / 2, invLabel: "× 2" },
      add3: { label: "+ 3 (Add 3)", fn: (x) => x + 3, invLabel: "− 3" },
      doublePlus1: { label: "2x + 1", fn: (x) => 2 * x + 1, invLabel: "(y−1)÷2" },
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
          if (next !== inputVal) { inputVal = next; ctx.sfx.tone(240 + inputVal * 40, 0.07); render(); }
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
      for (let i = 0; i < inDots; i++) ctx.shape(pipeLayer, "circle", { cx: 74 + (i % 6) * 22, cy: 234 + Math.floor(i / 6) * 18, r: 6.5, fill: "var(--alg-ink-blue)" });
      const outDots = Math.min(18, Math.max(0, Math.round(dispOut)));
      for (let i = 0; i < outDots; i++) ctx.shape(pipeLayer, "circle", { cx: 452 + (i % 6) * 22, cy: 224 + Math.floor(i / 6) * 15, r: 5.5, fill: "var(--alg-ink-teal)" });

      ctx.shape(pipeLayer, "line", { x1: 74, y1: 326, x2: 214, y2: 326, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      for (let n = 1; n <= 8; n++) {
        const bx = 264 + (n - 1) * 44;
        const bGroup = ctx.shape(ballsLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Feed ${n} into machine` });
        ctx.shape(bGroup, "circle", { cx: bx, cy: 326, r: 17, fill: n === inputVal ? "#035c8d" : "var(--surface-lowest)", stroke: "var(--alg-ink-blue)", "stroke-width": 2 });
        ctx.shape(bGroup, "text", { x: bx, y: 331, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: n === inputVal ? "#ffffff" : "var(--ink)", "pointer-events": "none" }, n);
        bGroup.addEventListener("click", () => { inputVal = n; ctx.sfx.chime(); render(); });
      }

      moveHandle(inHandle, 74 + ((inputVal - 1) / 7) * 140, 326);

      ctx.status(reversed ? `Inverse machine undoes ${spec.label}: ${dispIn} → ${dispOut}!` : `Feed ${inputVal} through ${spec.label} → out pops ${outVal}!`);
      addReadout(ctx, [
        ["Active Rule", reversed ? `Undo (${spec.invLabel})` : spec.label],
        ["Input", String(dispIn), "var(--alg-ink-blue)"],
        ["Output", String(dispOut), "var(--alg-ink-teal)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "double", label: "× 2" }, { value: "half", label: "÷ 2" }, { value: "add3", label: "+ 3" }, { value: "doublePlus1", label: "2x + 1" }], rule, (v) => { rule = v; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔁 Flip Machine (Inverse)", () => { reversed = !reversed; ctx.sfx.whoosh(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 3. 3-6: Missing-Bead Necklaces
  function mountMissingBeadNecklaces(ctx) {
    const svg = ctx.svg("Missing bead pattern necklace", "0 0 640 400");
    ctx.stage.append(svg);

    const motifs = { ab: { label: "A–B", unit: [0, 1] }, aab: { label: "A–A–B", unit: [0, 0, 1] }, abc: { label: "A–B–C", unit: [0, 1, 2] }, abba: { label: "A–B–B–A", unit: [0, 1, 1, 0] } };
    const palette = [
      { name: "Ruby", fill: "#b91c1c", textVar: "var(--alg-ink-crimson)", icon: "●" },
      { name: "Sky", fill: "#035c8d", textVar: "var(--alg-ink-blue)", icon: "◆" },
      { name: "Gold", fill: "#9a3e06", textVar: "var(--alg-ink-amber)", icon: "★" },
    ];

    let patternKey = "aab", missingIdx = 5, guessColor = 0, probeN = 10;
    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const nX0 = 96, nW = 448, trackY = 330;
    const toNx = (n) => nX0 + ((n - 1) / 14) * nW;

    const probeHandle = ctx.handle(handleLayer, toNx(probeN), trackY, {
      color: "var(--alg-ink-violet)", r: 13, hitR: 25, label: "N", pulse: true, attrs: { "aria-label": "Drag N probe to predict bead color" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - nX0) / nW) * 14) + 1, 1, 15);
          if (next !== probeN) { probeN = next; ctx.sfx.tone(260 + probeN * 24, 0.05); render(); }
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

      ctx.shape(bgLayer, "rect", { x: 28, y: 24, width: 584, height: 262, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(bgLayer, "path", { d: "M 58 148 Q 320 226 582 148", fill: "none", stroke: "var(--alg-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      for (let i = 0; i < 10; i++) {
        const t = i / 9;
        const bx = 68 + t * 504;
        const by = 148 + 38 * Math.sin(t * Math.PI);
        const bead = palette[i === missingIdx ? guessColor : unit[i % period]];
        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": i === missingIdx ? "Tap missing bead" : `Bead ${i + 1}` });
        if (i === missingIdx) ctx.shape(g, "circle", { cx: bx, cy: by, r: 25, fill: "none", stroke: matched ? "#15803d" : "#d97706", "stroke-width": 3, "stroke-dasharray": matched ? "" : "5 4" });
        ctx.shape(g, "circle", { cx: bx, cy: by, r: 18, fill: bead.fill, stroke: "#ffffff", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: bx, y: by + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#ffffff", "pointer-events": "none" }, bead.icon);
        ctx.shape(bgLayer, "text", { x: bx, y: by + 35, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-muted)" }, String(i + 1));
        g.addEventListener("click", () => {
          if (i === missingIdx) { guessColor = (guessColor + 1) % 3; if (guessColor === targetColor) ctx.sfx.win(); else ctx.sfx.pop(); }
          else { missingIdx = i; guessColor = (unit[i % period] + 1) % 3; ctx.sfx.pop(); }
          render();
        });
      }

      const firstEnd = 68 + ((period - 1) / 9) * 504;
      const blkW = Math.max(198, firstEnd - 28);
      ctx.shape(bgLayer, "rect", { x: 48, y: 66, width: blkW, height: 34, rx: 10, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)" });
      ctx.shape(bgLayer, "text", { x: 48 + blkW / 2, y: 88, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `Repeat Block (length ${period})`);

      ctx.shape(bgLayer, "line", { x1: nX0, y1: trackY, x2: nX0 + nW, y2: trackY, stroke: "var(--alg-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      for (let n = 1; n <= 15; n++) {
        const tx = toNx(n);
        ctx.shape(bgLayer, "circle", { cx: tx, cy: trackY, r: 5, fill: palette[unit[(n - 1) % period]].fill });
        if (n === 1 || n % 2 === 0 || n === 15) ctx.shape(bgLayer, "text", { x: tx, y: trackY + 26, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--alg-muted)" }, String(n));
      }
      const predColor = palette[unit[(probeN - 1) % period]];
      C?.callout(ctx, bgLayer, 320, 260, `Bead #${probeN} matches #${((probeN - 1) % period) + 1}: ${predColor.name} ${predColor.icon}`, { bg: "var(--alg-panel-alt)", stroke: predColor.fill, fontSize: 12.5 });
      moveHandle(probeHandle, toNx(probeN), trackY);

      ctx.status(matched ? `🌟 Bead #${missingIdx + 1} matches the ${motifs[patternKey].label} pattern!` : `Tap the glowing ring at bead #${missingIdx + 1} until it completes ${motifs[patternKey].label}!`, matched ? "good" : "");
      addReadout(ctx, [["Rule", `${motifs[patternKey].label} (period ${period})`], ["Missing Bead", `#${missingIdx + 1} → ${matched ? "Matched!" : "Keep tapping"}`, matched ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"], [`Predict #${probeN}`, `${predColor.name} ${predColor.icon}`, predColor.textVar]]);
    }

    ctrlRow(ctx, [ctx.chipGroup([{ value: "ab", label: "ABAB" }, { value: "aab", label: "AAB" }, { value: "abc", label: "ABC" }, { value: "abba", label: "ABBA" }], patternKey, (v) => { patternKey = v; guessColor = (motifs[patternKey].unit[missingIdx % motifs[patternKey].unit.length] + 1) % 3; render(); })]);
    ctrlRow(ctx, [ctx.btn("🎨 Cycle Missing Bead", () => { guessColor = (guessColor + 1) % 3; const t = motifs[patternKey].unit[missingIdx % motifs[patternKey].unit.length]; if (guessColor === t) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { className: "alg-btn-amber" })]);
    render();
  }

  // 4. 3-6: Fair-Trade Swap Balance
  function mountFairTradeSwap(ctx) {
    const svg = ctx.svg("Fair trade toy swap scale", "0 0 640 400");
    ctx.stage.append(svg);
    let leftBears = 1, leftDucks = 1, rightDucks = 1, rightStars = 3;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const starHandle = ctx.handle(handleLayer, 490, 326, {
      color: "#d97706", r: 13, hitR: 25, label: "⭐", pulse: true, attrs: { "aria-label": "Drag star count on right pan" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - 370) / 28), 0, 9);
          if (next !== rightStars) { rightStars = next; if (leftBears * 6 + leftDucks * 3 === rightDucks * 3 + rightStars) ctx.sfx.win(); else ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();
      const leftVal = leftBears * 6 + leftDucks * 3;
      const rightVal = rightDucks * 3 + rightStars;
      const balanced = leftVal === rightVal;
      const angle = clamp(rightVal - leftVal, -5, 5) * 2.5;

      ctx.shape(sceneLayer, "rect", { x: 40, y: 24, width: 560, height: 48, rx: 14, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 180, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, "1 🧸 = 2 🦆");
      ctx.shape(sceneLayer, "text", { x: 460, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, "1 🦆 = 3 ⭐");

      ctx.shape(sceneLayer, "polygon", { points: "320,248 286,304 354,304", fill: "#e5a018" });
      const beamG = ctx.shape(sceneLayer, "g", { transform: `rotate(${angle} 320 242)` });
      ctx.shape(beamG, "line", { x1: 112, y1: 242, x2: 528, y2: 242, stroke: balanced ? "#0f6e56" : "#dc5434", "stroke-width": 10, "stroke-linecap": "round" });
      ctx.shape(beamG, "rect", { x: 64, y: 120, width: 196, height: 116, rx: 18, fill: "var(--alg-panel)", stroke: "#0284c7", "stroke-width": 2.2 });
      ctx.shape(beamG, "rect", { x: 380, y: 120, width: 196, height: 116, rx: 18, fill: "var(--alg-panel)", stroke: balanced ? "#0f6e56" : "#d97706", "stroke-width": 2.2 });

      ctx.shape(beamG, "text", { x: 162, y: 150, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, "Left Basket");
      ctx.shape(beamG, "text", { x: 162, y: 188, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--alg-ink)" }, `${"🧸".repeat(leftBears)} ${"🦆".repeat(leftDucks)}`.trim() || "Empty");
      ctx.shape(beamG, "text", { x: 478, y: 150, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, "Right Trade Basket");
      ctx.shape(beamG, "text", { x: 478, y: 188, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--alg-ink)" }, `${"🦆".repeat(rightDucks)} ${"⭐".repeat(Math.min(6, rightStars))}${rightStars > 6 ? ` (+${rightStars - 6}⭐)` : ""}`.trim() || "Empty");

      const addDuckBtn = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": "Add one duck to right basket" });
      ctx.shape(addDuckBtn, "rect", { x: 84, y: 312, width: 120, height: 42, rx: 12, fill: "var(--alg-sky-bg)", stroke: "var(--alg-ink-blue)", "stroke-width": 1.8 });
      ctx.shape(addDuckBtn, "text", { x: 144, y: 338, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-sky-fg)", "pointer-events": "none" }, "+1 🦆 Right");
      addDuckBtn.addEventListener("click", () => { rightDucks = (rightDucks + 1) % 5; if (leftBears * 6 + leftDucks * 3 === rightDucks * 3 + rightStars) ctx.sfx.win(); else ctx.sfx.pop(); render(); });

      ctx.shape(sceneLayer, "line", { x1: 370, y1: 326, x2: 622, y2: 326, stroke: "var(--alg-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(sceneLayer, "text", { x: 295, y: 331, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-muted)" }, `Stars: ${rightStars}`);
      moveHandle(starHandle, 370 + rightStars * 28, 326);

      ctx.status(balanced ? `🌟 Fair trade! Both sides equal ${leftVal} stars!` : leftVal > rightVal ? `Right side is lighter (${rightVal} vs ${leftVal} stars) — add 🦆 or drag ⭐!` : `Right side is heavier (${rightVal} vs ${leftVal} stars) — lighten the right pan!`, balanced ? "good" : "warn");
      addReadout(ctx, [["Left Value", `${leftVal} ⭐`], ["Right Value", `${rightVal} ⭐`, balanced ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"], ["Trade Status", balanced ? "Equal Trade!" : "Not Equal Yet", balanced ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("🦆 ↔ 3⭐ (Unpack)", () => { if (rightDucks > 0 && rightStars <= 6) { rightDucks--; rightStars += 3; ctx.sfx.chime(); render(); } }, { className: "alg-btn-mint" }),
      ctx.btn("🎲 New Trade", () => { leftBears = 1 + Math.floor(Math.random() * 2); leftDucks = Math.floor(Math.random() * 2); rightDucks = 1; rightStars = 1; ctx.sfx.pop(); render(); }, { className: "alg-btn-violet" }),
    ]);
    render();
  }

  // 5. 3-6: Magic Number Bridge
  function mountMagicNumberBridge(ctx) {
    const svg = ctx.svg("Missing plank bridge puzzle", "0 0 640 400");
    ctx.stage.append(svg);
    let target = 9, givenA = 4, plankX = 2;
    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const startX = 110, unitPx = 36, bridgeY = 200;

    const xHandle = ctx.handle(handleLayer, startX + (givenA + plankX) * unitPx, bridgeY, {
      color: "#d97706", r: 14, hitR: 26, label: "x", pulse: true, attrs: { "aria-label": "Drag bridge plank length x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - startX) / unitPx) - givenA, 1, 10);
          if (next !== plankX) { plankX = next; if (givenA + plankX === target) ctx.sfx.win(); else ctx.sfx.tone(240 + plankX * 30, 0.06); render(); }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      const totalNow = givenA + plankX;
      const fits = totalNow === target;
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "rect", { x: startX, y: 246, width: target * unitPx, height: 96, rx: 14, fill: "var(--alg-sky-bg)" });
      ctx.shape(sceneLayer, "rect", { x: 34, y: bridgeY, width: startX - 34, height: 142, rx: 14, fill: "var(--alg-mint-bg)" });
      ctx.shape(sceneLayer, "rect", { x: startX + target * unitPx, y: bridgeY, width: 606 - (startX + target * unitPx), height: 142, rx: 14, fill: "var(--alg-mint-bg)" });
      ctx.shape(sceneLayer, "text", { x: 72, y: bridgeY - 12, "text-anchor": "middle", "font-size": 32 }, "🐸");
      ctx.shape(sceneLayer, "text", { x: startX + target * unitPx + 28, y: bridgeY - 14, "text-anchor": "middle", "font-size": 28 }, fits ? "🏁" : "🚩");

      for (let i = 0; i <= 12; i++) {
        const tx = startX + i * unitPx;
        if (tx > 588) break;
        ctx.shape(sceneLayer, "line", { x1: tx, y1: 234, x2: tx, y2: 248, stroke: "var(--alg-line-strong)", "stroke-width": 1.8 });
        ctx.shape(sceneLayer, "text", { x: tx, y: 264, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-ink)" }, String(i));
      }

      ctx.shape(sceneLayer, "rect", { x: startX, y: bridgeY - 18, width: givenA * unitPx, height: 34, rx: 8, fill: "#0b5d48" });
      ctx.shape(sceneLayer, "text", { x: startX + (givenA * unitPx) / 2, y: bridgeY + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#ffffff" }, String(givenA));
      const xStart = startX + givenA * unitPx;
      ctx.shape(sceneLayer, "rect", { x: xStart + 2, y: bridgeY - 18, width: plankX * unitPx - 2, height: 34, rx: 8, fill: fits ? "#116932" : "#9a3e06" });
      ctx.shape(sceneLayer, "text", { x: xStart + (plankX * unitPx) / 2, y: bridgeY + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#ffffff" }, `x=${plankX}`);

      ctx.shape(sceneLayer, "line", { x1: startX, y1: 112, x2: startX + target * unitPx, y2: 112, stroke: "var(--alg-ink-blue)", "stroke-width": 3 });
      C?.callout(ctx, sceneLayer, startX + (target * unitPx) / 2, 86, `River Gap = ${target}`, { bg: "var(--alg-sky-bg)", color: "var(--alg-sky-fg)", stroke: "var(--alg-ink-blue)", fontSize: 13 });
      moveHandle(xHandle, clamp(startX + (givenA + plankX) * unitPx, 120, 588), bridgeY);

      ctx.status(fits ? `🌟 Bridge snaps shut! ${givenA} + ${plankX} = ${target} — frog hops across!` : totalNow < target ? `Too short (${totalNow} < ${target})! Stretch plank x wider!` : `Too long (${totalNow} > ${target})! Slide plank x shorter!`, fits ? "good" : "warn");
      addReadout(ctx, [["Equation", `${givenA} + x = ${target}`], ["Plank x", String(plankX), fits ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"], ["Total Bridge", `${totalNow} / ${target}`]]);
    }

    ctrlRow(ctx, [ctx.btn("🎲 New River Gap", () => { target = 6 + Math.floor(Math.random() * 6); givenA = 1 + Math.floor(Math.random() * (target - 2)); plankX = 1; ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" })]);
    render();
  }

  // 6. 3-6: Mystery Crate Stack
  function mountMysteryCrateStack(ctx) {
    const svg = ctx.svg("Mystery crate stack multiplication balance", "0 0 640 400");
    ctx.stage.append(svg);
    let crateCount = 3, targetTotal = 12, crateH = 2;
    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const baseY = 342, pxPerUnit = 16;

    const hHandle = ctx.handle(handleLayer, 260, baseY - crateCount * crateH * pxPerUnit, {
      color: "#0f6e56", r: 14, hitR: 26, label: "x", pulse: true, attrs: { "aria-label": "Drag mystery crate height x" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round(clamp(Math.round((baseY - py) / pxPerUnit), crateCount, 18) / crateCount), 1, 6);
          if (next !== crateH) { crateH = next; if (crateCount * crateH === targetTotal) ctx.sfx.win(); else ctx.sfx.tone(240 + crateH * 45, 0.06); render(); }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      const stackTotal = crateCount * crateH;
      const matched = stackTotal === targetTotal;
      ctx.shape(sceneLayer, "rect", { x: 30, y: 24, width: 580, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "line", { x1: 72, y1: baseY, x2: 568, y2: baseY, stroke: "var(--alg-ink)", "stroke-width": 3 });
      const targetY = baseY - targetTotal * pxPerUnit;
      ctx.shape(sceneLayer, "rect", { x: 404, y: targetY, width: 108, height: targetTotal * pxPerUnit, rx: 10, fill: "var(--alg-sky-bg)", stroke: "#0284c7", "stroke-width": 2.5 });
      ctx.shape(sceneLayer, "text", { x: 458, y: targetY - 10, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-blue)" }, `Goal: ${targetTotal}`);
      ctx.shape(sceneLayer, "line", { x1: 112, y1: targetY, x2: 528, y2: targetY, stroke: matched ? "#15803d" : "#dc5434", "stroke-width": 2, "stroke-dasharray": "6 4" });

      const unitPx = crateH * pxPerUnit;
      for (let i = 0; i < crateCount; i++) {
        const cy = baseY - (i + 1) * unitPx;
        ctx.shape(sceneLayer, "rect", { x: 138, y: cy + 2, width: 110, height: unitPx - 3, rx: 8, fill: matched ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)", stroke: matched ? "#0f6e56" : "#d97706", "stroke-width": 2.4 });
        ctx.shape(sceneLayer, "text", { x: 193, y: cy + unitPx / 2 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: matched ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)" }, `x = ${crateH}`);
      }

      moveHandle(hHandle, 260, clamp(baseY - stackTotal * pxPerUnit, 54, baseY - 20));
      ctx.status(matched ? `🌟 Level match! ${crateCount} × ${crateH} = ${targetTotal}!` : `Stretch each crate up or down so ${crateCount} × x reaches ${targetTotal}!`, matched ? "good" : "");
      addReadout(ctx, [["Equation", `${crateCount} · x = ${targetTotal}`], ["Crate Size (x)", String(crateH), matched ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"], ["Stack Height", `${stackTotal} / ${targetTotal}`]]);
    }

    ctrlRow(ctx, [ctx.chipGroup([{ value: "2", label: "2 Crates" }, { value: "3", label: "3 Crates" }, { value: "4", label: "4 Crates" }], String(crateCount), (v) => { crateCount = Number(v); targetTotal = crateCount * (2 + Math.floor(Math.random() * 3)); crateH = 1; render(); })]);
    render();
  }

  // 7. 3-6: Pattern Machine Hop-Steps
  function mountPatternRobotSteps(ctx) {
    const svg = ctx.svg("Hopping pattern robot on a number trail", "0 0 640 400");
    ctx.stage.append(svg);
    let start = 1, stepD = 2, berry = 10;
    const hops = 3;
    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const x0 = 56, gap = 35, pathY = 232;
    const toX = (n) => x0 + n * gap;

    const sHandle = ctx.handle(handleLayer, toX(start), pathY, {
      color: "#0284c7", r: 13, hitR: 25, label: "s", pulse: true, attrs: { "aria-label": "Drag start stone s" },
      onDrag: { onMove: (px) => { const next = clamp(Math.round((px - x0) / gap), 0, 6); if (next !== start) { start = next; if (start + hops * stepD === berry) ctx.sfx.win(); else ctx.sfx.pop(); render(); } } },
    });
    const dHandle = ctx.handle(handleLayer, toX(start + stepD), 144, {
      color: "#0f6e56", r: 13, hitR: 25, label: "+d", attrs: { "aria-label": "Drag first hop size d" },
      onDrag: { onMove: (px) => { const next = clamp(Math.round((px - x0) / gap) - start, 1, 4); if (next !== stepD) { stepD = next; if (start + hops * stepD === berry) ctx.sfx.win(); else ctx.sfx.tone(260 + stepD * 45, 0.06); render(); } } },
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
        const a = start + h * stepD, b = a + stepD;
        if (b <= 15) {
          const ax = toX(a), bx = toX(b);
          ctx.shape(sceneLayer, "path", { d: `M ${ax} ${pathY - 8} Q ${(ax + bx) / 2} ${pathY - 76} ${bx} ${pathY - 8}`, fill: "none", stroke: h === 0 ? "#0f6e56" : "#0284c7", "stroke-width": 3, "stroke-dasharray": h === 0 ? "" : "6 4" });
          ctx.shape(sceneLayer, "text", { x: (ax + bx) / 2, y: pathY - 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `+${stepD}`);
        }
      }

      const land = start + hops * stepD, win = land === berry;
      if (land <= 15) ctx.shape(sceneLayer, "text", { x: toX(land), y: pathY + 58, "text-anchor": "middle", "font-size": 24 }, win ? "🐇" : "🤖");
      moveHandle(sHandle, toX(start), pathY);
      moveHandle(dHandle, toX(clamp(start + stepD, 1, 15)), 144);

      ctx.status(win ? `🌟 Landed on the berry! ${start} + ${hops}×${stepD} = ${berry}!` : `Drag start s or hop +d so ${hops} equal hops land on 🍓 (${berry})!`, win ? "good" : "");
      addReadout(ctx, [["Pattern Rule", `${start} + ${hops} × ${stepD} = ${land}`], ["Target Berry", String(berry), win ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"]]);
    }

    ctrlRow(ctx, [ctx.btn("🎲 Move Berry", () => { berry = (1 + Math.floor(Math.random() * 4)) + hops * (2 + Math.floor(Math.random() * 2)); ctx.sfx.pop(); render(); }, { className: "alg-btn-amber" })]);
    render();
  }

  // 8. 3-6: Two-Pan Fruit Riddle
  function mountTwoPanFruitRiddle(ctx) {
    const svg = ctx.svg("Two-scale fruit puzzle", "0 0 640 400");
    ctx.stage.append(svg);
    let targetApple = 3, targetBanana = 4, guessA = 2, guessB = 2;
    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const trackY = 324;
    const toAx = (v) => 76 + ((v - 1) / 5) * 200;
    const toBx = (v) => 364 + ((v - 1) / 5) * 200;

    const aHandle = ctx.handle(handleLayer, toAx(guessA), trackY, {
      color: "#dc5434", r: 13, hitR: 25, label: "🍎", pulse: true, attrs: { "aria-label": "Drag apple value" },
      onDrag: { onMove: (px) => { const next = clamp(Math.round(((px - 76) / 200) * 5) + 1, 1, 6); if (next !== guessA) { guessA = next; if (guessA === targetApple && guessB === targetBanana) ctx.sfx.win(); else ctx.sfx.pop(); render(); } } },
    });
    const bHandle = ctx.handle(handleLayer, toBx(guessB), trackY, {
      color: "#d97706", r: 13, hitR: 25, label: "🍌", attrs: { "aria-label": "Drag banana value" },
      onDrag: { onMove: (px) => { const next = clamp(Math.round(((px - 364) / 200) * 5) + 1, 1, 6); if (next !== guessB) { guessB = next; if (guessA === targetApple && guessB === targetBanana) ctx.sfx.win(); else ctx.sfx.pop(); render(); } } },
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
      const s1Target = targetApple * 2, s2Target = targetApple + targetBanana;
      const s1Now = guessA * 2, s2Now = guessA + guessB;
      const ok1 = s1Now === s1Target, ok2 = s2Now === s2Target;
      drawMiniScale(174, 152, "🍎 + 🍎", s1Now, s1Target, `Clue 1: 🍎 + 🍎 = ${s1Target}`);
      drawMiniScale(466, 152, "🍎 + 🍌", s2Now, s2Target, `Clue 2: 🍎 + 🍌 = ${s2Target}`);
      ctx.shape(sceneLayer, "line", { x1: 76, y1: trackY, x2: 276, y2: trackY, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      ctx.shape(sceneLayer, "line", { x1: 364, y1: trackY, x2: 564, y2: trackY, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      ctx.shape(sceneLayer, "text", { x: 176, y: trackY - 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-crimson)" }, `🍎 = ${guessA}`);
      ctx.shape(sceneLayer, "text", { x: 464, y: trackY - 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-amber)" }, `🍌 = ${guessB}`);
      moveHandle(aHandle, toAx(guessA), trackY);
      moveHandle(bHandle, toBx(guessB), trackY);

      ctx.status(ok1 && ok2 ? `🌟 Both clues balanced! 🍎 = ${guessA} and 🍌 = ${guessB}!` : ok1 ? `Clue 1 fits! Now slide 🍌 so ${guessA} + 🍌 = ${s2Target}.` : `Start with Clue 1: two 🍎 make ${s1Target}!`, ok1 && ok2 ? "good" : "");
      addReadout(ctx, [["Clue 1", `2🍎 = ${s1Target} (yours: ${s1Now})`, ok1 ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"], ["Clue 2", `🍎+🍌 = ${s2Target} (yours: ${s2Now})`, ok2 ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"]]);
    }

    ctrlRow(ctx, [ctx.btn("🎲 New Fruit Riddle", () => { targetApple = 2 + Math.floor(Math.random() * 4); targetBanana = 1 + Math.floor(Math.random() * 5); guessA = 1; guessB = 1; ctx.sfx.pop(); render(); }, { className: "alg-btn-mint" })]);
    render();
  }

  const initialChapters = [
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
        summary: "Algebraic rules work like two-way machines: doubling (×2) is undone by halving (÷2), and adding 3 is undone by subtracting 3.",
        formula: "f(x) = 2x  ⇔  f⁻¹(y) = y / 2",
        note: "Tap any number 1–8 or drag x along the bottom track.",
      },
      mount: (ctx) => mountDoublingMachine(wrapCtx(ctx)),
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
      mount: (ctx) => mountMissingBeadNecklaces(wrapCtx(ctx)),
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
      mount: (ctx) => mountFairTradeSwap(wrapCtx(ctx)),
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
      mount: (ctx) => mountMagicNumberBridge(wrapCtx(ctx)),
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
      mount: (ctx) => mountMysteryCrateStack(wrapCtx(ctx)),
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
      mount: (ctx) => mountPatternRobotSteps(wrapCtx(ctx)),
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
      mount: (ctx) => mountTwoPanFruitRiddle(wrapCtx(ctx)),
    },
  ];

  S.create({
    id: "algebra",
    title: "Mystery Balance",
    icon: "⚖️",
    subtitle: "Keep both sides level — from mystery boxes to systems, groups, Galois & elliptic curves.",
    help: "Tip pans, pluck apples, drag curve handles, and explore algebra from Ages 3–6 to PhD!",
    initialChapters,
    units: [
      {
        id: "u1-early-balance",
        level: "3-6",
        course: "Early Algebra",
        title: "Unit 1 · Mystery Balances & Pattern Rules",
        shortTitle: "Unit 1 · Balances",
        icon: "⚖️",
        script: "units/u1-early-balance.js",
        chapters: initialChapters.map((c) => ({
          id: c.id,
          tier: c.tier,
          title: c.title,
          icon: c.icon,
          prompt: c.prompt,
          formula: c.biggerIdea.formula,
        })),
      },
      {
        id: "u2-linear-foundations",
        level: "7-12",
        course: "Pre-Algebra & Linear Foundations",
        title: "Unit 2 · Integers, Tiles & Linear Equations",
        shortTitle: "Unit 2 · Linear",
        icon: "📏",
        script: "units/u2-linear-foundations.js",
        chapters: [
          { id: "zero-pairs", tier: "7-12", title: "Negative Apples & Zero Pairs", icon: "🍎", prompt: "Tap glowing +1 and −1 pairs to cancel them to zero, then solve for x!", formula: "(+1) + (−1) = 0" },
          { id: "inequality-line", tier: "7-12", title: "Inequality Number Line", icon: "📏", prompt: "Slide the boundary dot, toggle open/closed, and flip signs with × (−1)!", formula: "a < b ⇒ −a > −b" },
          { id: "exponent-laws-lab", tier: "7-12", title: "Exponent Laws & Radical Tiles", icon: "⚡", prompt: "Drag m and n to watch factor tiles merge, cancel, flip, or split into equal roots!", formula: "aᵐ·aⁿ = aᵐ⁺ⁿ, a⁻ⁿ = 1/aⁿ" },
          { id: "two-step-pan-balance", tier: "7-12", title: "Two-Step Pan Balance", icon: "⚖️", prompt: "Undo the constant first, then divide both sides — or drag x until both pans match!", formula: "ax + b = c ⇒ x = (c − b)/a" },
          { id: "distributive-area-tiles", tier: "7-12", title: "Distributive Area Tiles", icon: "🧱", prompt: "Drag handles a, b, and c to stretch the two-room rectangle and see a(b + c) = ab + ac!", formula: "a(b + c) = ab + ac" },
          { id: "slope-ramp-climber", tier: "7-12", title: "Coordinate Slope Ramps", icon: "📐", prompt: "Drag points P₁ and P₂ on the grid to measure rise over run and build y = mx + b!", formula: "m = (y₂ − y₁)/(x₂ − x₁)" },
          { id: "function-machine-composition", tier: "7-12", title: "Dual Function Machines", icon: "🔗", prompt: "Drag input x and swap machine order to see why g(f(x)) differs from f(g(x))!", formula: "g(f(x)) ≠ f(g(x))" },
          { id: "proportional-gear-ratios", tier: "7-12", title: "Ratio & Direct Variation", icon: "⚙️", prompt: "Drag point P along the ray and compare proportional y = kx against shifted y = kx + b!", formula: "y = k·x ⇒ y/x = k" },
          { id: "compound-inequalities-abs", tier: "7-12", title: "Absolute Value Bands", icon: "🎯", prompt: "Drag center c and radius r to explore distance bands |x − c| ≤ r and |x − c| ≥ r!", formula: "|x − c| ≤ r ⇔ c−r ≤ x ≤ c+r" },
        ],
      },
      {
        id: "u3-hs-quadratics-systems",
        level: "hs",
        course: "High School Algebra I & II",
        title: "Unit 3 · Systems, Quadratics & Logs",
        shortTitle: "Unit 3 · Quadratics",
        icon: "🎯",
        script: "units/u3-hs-quadratics-systems.js",
        chapters: [
          { id: "systems-intersection", tier: "hs", title: "2×2 Systems Intersection", icon: "🎯", prompt: "Drag L₁ and L₂ until they meet — watch the elimination matrix track their crossing!", formula: "Δ = a₁b₂ − a₂b₁ ≠ 0" },
          { id: "completing-square", tier: "hs", title: "Completing the Square", icon: "🧩", prompt: "Drag b to split the wings and snap the missing corner tile to find the vertex!", formula: "x² + bx + c = (x + b/2)² + (c − b²/4)" },
          { id: "log-slide-rule", tier: "hs", title: "Log Laws & Slide-Rule Adder", icon: "📏", prompt: "Slide the top ruler to multiply and divide just by adding and subtracting ruler lengths!", formula: "log(ab) = log(a) + log(b)" },
          { id: "quadratic-discriminant-roots", tier: "hs", title: "Quadratic Discriminant & Roots", icon: "🎯", prompt: "Lift or lower the parabola vertex V and watch two real roots kiss and leap into the complex plane!", formula: "Δ = b² − 4ac" },
          { id: "linear-programming-feasible", tier: "hs", title: "Linear Inequalities & Polygons", icon: "🔷", prompt: "Drag point P inside the green feasible polygon to maximize Z = w₁x + w₂y at a corner!", formula: "max cᵀx subject to Ax ≤ b" },
          { id: "exponential-log-mirror", tier: "hs", title: "Exponential & Log Mirror", icon: "🔁", prompt: "Drag point P along y = bˣ and watch its reflection across y = x trace y = log_b(x)!", formula: "y = bˣ ⇔ x = log_b(y)" },
          { id: "rational-asymptotes-holes", tier: "hs", title: "Rational Asymptotes & Holes", icon: "🕳️", prompt: "Drag zero z onto pole p₁ or p₂ to watch an infinite asymptote collapse into a removable hole!", formula: "f(x) = 2(x−z)/((x−p₁)(x−p₂))" },
          { id: "conic-sections-algebra", tier: "hs", title: "Conic Equations Explorer", icon: "🪐", prompt: "Drag semi-axes a and b and switch + to − to morph an ellipse into a hyperbola!", formula: "x²/a² ± y²/b² = 1" },
          { id: "geometric-series-partial-sums", tier: "hs", title: "Geometric Series & Sums", icon: "📶", prompt: "Drag ratio r below and above 1 to watch finite partial sums converge to a/(1 − r) or explode!", formula: "Σ a·rᵏ = a/(1−r), |r|<1" },
        ],
      },
      {
        id: "u4-polynomial-algebra",
        level: "ug",
        course: "College Algebra & Polynomials",
        title: "Unit 4 · Polynomials, Interpolation & Vector Spaces",
        shortTitle: "Unit 4 · Polynomials",
        icon: "🧩",
        script: "units/u4-polynomial-algebra.js",
        chapters: [
          { id: "polynomial-multiplicity", tier: "ug", title: "Roots & Multiplicity Bouncer", icon: "🏀", prompt: "Drag roots r₁, r₂, r₃ together — watch double roots bounce and triple roots flatten!", formula: "P(x) = (x−r₁)(x−r₂)(x−r₃)" },
          { id: "polynomial-factor-grid", tier: "ug", title: "Box Factoring & Vieta's Roots", icon: "🧩", prompt: "Drag roots r and s on the graph and tap the 4 area tiles to link box area to Vieta's sum & product!", formula: "r + s = −b, r·s = c" },
          { id: "polynomial-long-division-horner", tier: "ug", title: "Horner's Rule & Remainder", icon: "🧮", prompt: "Drag divisor c along the x-axis to see synthetic division's remainder match P(c)!", formula: "P(x) = (x−c)Q(x) + P(c)" },
          { id: "partial-fraction-decomposition", tier: "ug", title: "Partial Fraction Splitting", icon: "⚗️", prompt: "Drag poles p₁ and p₂ to see how simple fractions A/(x−p₁) + B/(x−p₂) combine!", formula: "A/(x−p₁) + B/(x−p₂)" },
          { id: "chebyshev-polynomial-waves", tier: "ug", title: "Chebyshev Waves Tₙ(x)", icon: "〰️", prompt: "Drag probe x and step degree n to watch Tₙ(x) bounce equally between −1 and +1!", formula: "Tₙ(cos θ) = cos(nθ)" },
          { id: "vandermonde-interpolation", tier: "ug", title: "Vandermonde Interpolation", icon: "📍", prompt: "Drag the 4 points P₀..P₃ anywhere — one unique cubic threads every dot unless two share x!", formula: "det(V) = ∏(xⱼ − xᵢ)" },
          { id: "vector-space-basis-span", tier: "ug", title: "Vector Space Basis & Span", icon: "🧭", prompt: "Drag basis vectors e₁ and e₂ to warp the unit circle and watch span collapse when det(A) = 0!", formula: "Span(v₁,v₂)=ℝ² ⇔ det≠0" },
          { id: "binomial-pascal-algebra", tier: "ug", title: "Binomial Theorem & Pascal", icon: "🔺", prompt: "Drag b and step degree n to inspect every Pascal term C(n,k)·bᵏ and test b = −1 cancellation!", formula: "(a+b)ⁿ = Σ C(n,k)aⁿ⁻ᵏbᵏ" },
        ],
      },
      {
        id: "u5-groups-rings-fields",
        level: "ug",
        course: "Abstract Algebra I",
        title: "Unit 5 · Groups, Rings & Field Extensions",
        shortTitle: "Unit 5 · Groups & Rings",
        icon: "💠",
        script: "units/u5-groups-rings-fields.js",
        chapters: [
          { id: "dihedral-d4", tier: "ug", title: "Dihedral Group D₄ Square", icon: "💠", prompt: "Rotate and flip the symmetry tile — watch the Cayley table light up!", formula: "r⁴ = e, H² = e, Hr = r⁻¹H" },
          { id: "cyclic-groups-generators", tier: "ug", title: "Cyclic Groups & Generators", icon: "⭐", prompt: "Tap any number g on the clock to trace ⟨g⟩ and discover which elements generate all of ℤₙ!", formula: "|⟨g⟩| = n / gcd(g, n)" },
          { id: "symmetric-group-s3-braids", tier: "ug", title: "Symmetric Group S₃ & Parity", icon: "🪢", prompt: "Swap the three strands to build every permutation in S₃ and inspect its cycle sign!", formula: "|S₃| = 6, sgn(σ) = ±1" },
          { id: "lagrange-coset-partitions", tier: "ug", title: "Cosets & Lagrange's Theorem", icon: "🧱", prompt: "Pick a subgroup H ≤ ℤ₁₂ and tap elements to see cosets tile the group in equal rows!", formula: "|G| = |H| · [G : H]" },
          { id: "group-homomorphism-kernel", tier: "ug", title: "Homomorphisms & Kernel", icon: "🎯", prompt: "Tap any element on ℤ₁₂ to see its coset fiber collapse onto ℤ_k via φ(x) = x mod k!", formula: "G / ker(φ) ≅ Im(φ)" },
          { id: "rsa-euler-totient-ring", tier: "ug", title: "Rings ℤ/nℤ: Units & Divisors", icon: "💍", prompt: "Tap numbers on the modular ring to separate invertible units from zero divisors!", formula: "U(n) = {a : gcd(a,n)=1}" },
          { id: "field-extension-q-sqrt2", tier: "ug", title: "Field Extension ℚ(√2)", icon: "🔷", prompt: "Drag α = a + b√2 across the grid to inspect its conjugate ᾱ, norm a² − 2b², and inverse!", formula: "(a+b√2)⁻¹ = (a−b√2)/(a²−2b²)" },
          { id: "quaternion-group-q8", tier: "ug", title: "Quaternion Group Q₈", icon: "🌀", prompt: "Tap i, j, k or any of the 8 quaternions to multiply on the left and test ij = k vs ji = −k!", formula: "i² = j² = k² = ijk = −1" },
          { id: "euclidean-domain-bezout", tier: "ug", title: "Euclid & Bézout Ideals", icon: "📐", prompt: "Drag corner (a, b) to tile the rectangle with squares down to gcd(a, b) and find ax + by = gcd!", formula: "a·x + b·y = gcd(a, b)" },
        ],
      },
      {
        id: "u6-graduate-galois-rep",
        level: "ms",
        course: "Graduate Algebra & Representation Theory",
        title: "Unit 6 · FTA, Galois, Sylow & Gröbner Bases",
        shortTitle: "Unit 6 · Grad Algebra",
        icon: "🧭",
        script: "units/u6-graduate-galois-rep.js",
        chapters: [
          { id: "fta-argand", tier: "ms", title: "Fundamental Theorem of Algebra", icon: "🧭", prompt: "Drag complex conjugate roots z and z̄ in ℂ and watch real cubic P(x) respond!", formula: "P(x) = (x−r₃)((x−α)²+β²)" },
          { id: "finite-field-gfp", tier: "ms", title: "Finite Field GF(p) Wheel", icon: "🎡", prompt: "Tap any number on the prime wheel to find its additive & multiplicative inverses!", formula: "a · a⁻¹ ≡ 1 (mod p)" },
          { id: "galois-radical-solvability", tier: "ms", title: "Solvability by Radicals", icon: "🏛️", prompt: "Step down the commutator series [G, G] for S₃, S₄, and S₅ to see why quintics break radicals!", formula: "[A₅, A₅] = A₅" },
          { id: "sylow-subgroups-orbits", tier: "ms", title: "Sylow Subgroups & Orbits", icon: "🛰️", prompt: "Test Sylow's two counting laws n_p ≡ 1 (mod p) and n_p | m across finite group orders!", formula: "n_p ≡ 1 (mod p), n_p | m" },
          { id: "grobner-basis-elimination", tier: "ms", title: "Gröbner Basis Elimination", icon: "✂️", prompt: "Drag the hyperbola point c and change radius R to see lex elimination project roots onto the x-axis!", formula: "⟨x²+y²−R², xy−c⟩ ∩ ℂ[x]" },
          { id: "representation-characters", tier: "ms", title: "Group Characters & Schur", icon: "🎭", prompt: "Tap irreducible rows of S₃ to build a representation χ and watch ⟨χ, χᵢ⟩ recover multiplicities!", formula: "⟨χᵢ, χⱼ⟩ = δᵢⱼ" },
          { id: "module-smith-normal-form", tier: "ms", title: "Smith Normal Form over ℤ", icon: "📊", prompt: "Step integer row and column operations to diagonalize M into invariant factors d₁ | d₂!", formula: "U·M·V = diag(d₁, d₂)" },
          { id: "noetherian-hilbert-basis", tier: "ms", title: "Monomial Staircase & Dickson", icon: "🗂️", prompt: "Tap exponent pairs (i, j) on the grid to add monomials xⁱyʲ and watch minimal corners shrink!", formula: "I = ⟨x^{i₁}y^{j₁}, …, x^{i_r}y^{j_r}⟩" },
        ],
      },
      {
        id: "u7-phd-elliptic-lie-homological",
        level: "phd",
        course: "Arithmetic, Lie & Homological Algebra",
        title: "Unit 7 · Elliptic Curves, Lie Brackets & Categories",
        shortTitle: "Unit 7 · PhD Algebra",
        icon: "🧬",
        script: "units/u7-phd-elliptic-lie-homological.js",
        chapters: [
          { id: "galois-permutations", tier: "phd", title: "Galois Automorphisms", icon: "🧬", prompt: "Permute conjugate roots ±√2 ± √3 and verify every symmetric polynomial stays fixed!", formula: "Gal(ℚ(√2, √3)/ℚ) ≅ ℤ₂ × ℤ₂" },
          { id: "ring-ideals", tier: "phd", title: "Ring Ideals & Quotient Grid", icon: "🔷", prompt: "Pick an ideal generator in ℤ[i] ≅ ℤ[x]/(x²+1) and tap lattice points to see cosets!", formula: "|ℤ[i] / (a + bi)| = a² + b²" },
          { id: "elliptic-curve-group-law", tier: "phd", title: "Elliptic Curve Group Law", icon: "♾️", prompt: "Drag points P and Q along y² = x³ + ax + b to trace the chord, third root R, and reflected sum P + Q!", formula: "y² = x³ + ax + b" },
          { id: "lie-brackets-commutator", tier: "phd", title: "Lie Brackets & Commutator Flow", icon: "🔄", prompt: "Drag flow step t and coupling κ to watch non-commuting flows leave a Lie bracket gap [X, Y]!", formula: "exp(tX)exp(tY)exp(−tX)exp(−tY) ≈ exp(t²[X,Y])" },
          { id: "homological-exact-sequences", tier: "phd", title: "Exact Sequences & Rank Sum", icon: "🔗", prompt: "Tap A, B, and C or break exactness to test im(f) = ker(g) and the alternating Euler sum!", formula: "0 → A → B → C → 0, im f = ker g" },
          { id: "category-commutative-squares", tier: "phd", title: "Category Commutative Squares", icon: "🔲", prompt: "Tap objects A and B to test when f(a) = g(b) makes the square commute and unlocks the universal arrow!", formula: "f∘π₁ = g∘π₂ ⇒ ∃! u: T → P" },
          { id: "tensor-product-universal", tier: "phd", title: "Tensor Product & Rank-1 Maps", icon: "⊗", prompt: "Drag vectors u and v to match a rank-1 matrix u ⊗ v, then test why rank-2 tensors cannot split!", formula: "rank(u ⊗ v) ≤ 1" },
          { id: "adic-valuation-ultrametric", tier: "phd", title: "p-adic Valuation & Ultrametric", icon: "🌳", prompt: "Pick prime p and tap integers to measure |x|_p = p^{−v_p(x)} and test why every triangle is isosceles!", formula: "|x+y|_p ≤ max(|x|_p, |y|_p)" },
        ],
      },
      {
        id: "u8-extra-frontier-labs",
        level: "ug",
        isExtra: true,
        course: "Extra Material · Frontier & Challenge Labs",
        title: "Unit 8 · Cryptography, Codes & Challenge Labs",
        shortTitle: "Unit 8 · Extra Labs",
        icon: "🌟",
        script: "units/u8-extra-frontier-labs.js",
        chapters: [
          { id: "extra-diffie-hellman-ecc", tier: "ug", isExtra: true, title: "Diffie-Hellman & ECC Keys", icon: "🔐", prompt: "Drag Alice's secret a and Bob's secret b to compute matching shared secrets over public wires!", formula: "(gᵃ)ᵇ ≡ (gᵇ)ᵃ (mod p)" },
          { id: "extra-rubiks-commutator", tier: "ug", isExtra: true, title: "Rubik's Commutator [R, U]", icon: "🧊", prompt: "Click cube faces or ⚡ Commutator [R, U] = R U R⁻¹ U⁻¹ to see how group theory isolates small cycles!", formula: "([R, U])⁶ = e" },
          { id: "extra-pagerank-perron", tier: "ms", isExtra: true, title: "PageRank & Perron-Frobenius", icon: "🕸️", prompt: "Tap web nodes to toggle links and iterate π ← Gπ to find the dominant Perron eigenvector!", formula: "Gᵀπ = π" },
          { id: "extra-parity-check-hamming", tier: "ug", isExtra: true, title: "Hamming Parity-Check Codes", icon: "📡", prompt: "Tap any of the 7 bits to flip it, read the binary syndrome H·rᵀ, and auto-correct the exact bit!", formula: "s = H·rᵀ (mod 2)" },
          { id: "extra-cardano-depressed-cubic", tier: "hs", isExtra: true, title: "Challenge: Cardano's Cubic Split", icon: "📜", prompt: "Drag (p, q) in x³ + px + q = 0 to see Cardano's split and Bombelli's casus irreducibilis!", formula: "x = ∛(−q/2+√Δ) + ∛(−q/2−√Δ)" },
          { id: "extra-shamir-secret-sharing", tier: "hs", isExtra: true, title: "Shamir's Secret Sharing", icon: "🗝️", prompt: "Drag the 3 share values S₁, S₂, S₃ to reconstruct the hidden y-intercept secret P(0)!", formula: "P(0) = S" },
          { id: "extra-balance-puzzles-multi", tier: "3-6", isExtra: true, title: "Challenge: 3-Scale Animal Circus", icon: "🐾", prompt: "Solve three linked animal scales together by dragging 🐱, 🐶, and 🐰 until all 3 beams sit flat!", formula: "2C=8, C+D=7, D+B=8" },
          { id: "extra-diophantine-frobenius", tier: "7-12", isExtra: true, title: "Frobenius Coin Problem", icon: "🥨", prompt: "Choose two pack sizes (a, b) and tap numbers 1..30 to hunt for the largest impossible total!", formula: "g(a,b) = ab − a − b" },
          { id: "extra-grothendieck-spec-spectrum", tier: "phd", isExtra: true, title: "Prime Spectrum Spec(ℤ[x])", icon: "🌌", prompt: "Tap maximal ideals (p, x − a) on Mumford's arithmetic surface Spec(ℤ[x]) to inspect residue fibers!", formula: "Spec(ℤ[x])" },
        ],
      },
    ],
  });

  document.title = "Algebra · Mystery Balance · Baby Apps";
})();
