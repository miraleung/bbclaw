/* Number Playground — 14 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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
    const row = ctx.E("div", { class: "m-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function gcd(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y) [x, y] = [y, x % y];
    return x || 1;
  }

  function isPrime(n) {
    const k = Math.trunc(n);
    if (k < 2) return false;
    for (let d = 2; d * d <= k; d++) if (k % d === 0) return false;
    return true;
  }

  // 1. 3-6: Numberblocks Towers (Preserves browser.cjs contract + synced 0-20 SVG line)
  function mountNumberblocks(ctx) {
    const E = ctx.E;
    let first = 3;
    let second = 2;
    let subtract = false;

    const palette = [
      "#b8c5c0",
      "#c81e1e",
      "#f2994a",
      "#f2c94c",
      "#53b86b",
      "#4ba3e3",
      "#4338ca",
      "#7e22ce",
      "#e36ba8",
      "#7c8fa6",
      "#ffffff",
    ];

    function speakNum(n) {
      const entry = window.BabyVocabulary?.lookup(String(n))?.[0];
      ctx.B.stop();
      if (entry) ctx.B.speakMultilingual(entry, "en");
      else ctx.B.speak(String(n), "en-CA");
    }

    const wrap = E("div", { class: "nb-stage-wrap" });
    const row = E("div", { class: "tower-equation", dir: "ltr" });
    const numSvg = ctx.svg("Live 0 to 20 jump arc number line", "0 0 640 130");
    numSvg.classList.add("nb-numline-svg");

    const left = E("button", {
      type: "button",
      class: "number-stack",
      onclick: () => {
        first = (first + 1) % 11;
        if (subtract) second = Math.min(first, second);
        ctx.sfx.pop();
        draw();
        speakNum(first);
      },
    });
    const right = E("button", {
      type: "button",
      class: "number-stack",
      onclick: () => {
        second = (second + 1) % ((subtract ? first : 10) + 1);
        ctx.sfx.pop();
        draw();
        speakNum(second);
      },
    });

    const stepBox = (label, onDec, onInc) =>
      E("div", { class: "stack-steppers" }, [
        E("button", {
          type: "button",
          "aria-label": "Decrease " + label,
          text: "−",
          onclick: onDec,
        }),
        E("button", {
          type: "button",
          "aria-label": "Increase " + label,
          text: "+",
          onclick: onInc,
        }),
      ]);

    const leftWrap = E("div", { class: "stack-col" }, [
      left,
      stepBox(
        "first tower",
        () => {
          first = Math.max(0, first - 1);
          if (subtract) second = Math.min(first, second);
          ctx.sfx.pop();
          draw();
          speakNum(first);
        },
        () => {
          first = Math.min(10, first + 1);
          ctx.sfx.pop();
          draw();
          speakNum(first);
        },
      ),
    ]);

    const rightWrap = E("div", { class: "stack-col" }, [
      right,
      stepBox(
        "second tower",
        () => {
          second = Math.max(0, second - 1);
          ctx.sfx.pop();
          draw();
          speakNum(second);
        },
        () => {
          second = Math.min(subtract ? first : 10, second + 1);
          ctx.sfx.pop();
          draw();
          speakNum(second);
        },
      ),
    ]);

    const sign = E("button", {
      type: "button",
      class: "operation",
      onclick: () => {
        subtract = !subtract;
        if (subtract) second = Math.min(first, second);
        ctx.sfx.whoosh();
        draw();
      },
    });

    const answer = E("button", {
      type: "button",
      class: "number-stack answer-stack",
      onclick: play,
    });

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");

    function tower(count, coral, extraClass = "", colorCount = count) {
      return E(
        "span",
        { class: "tower " + extraClass, "aria-hidden": "true" },
        Array.from({ length: count }, (_, i) => {
          const isFirst = i < coral;
          const fill =
            extraClass === "outlined"
              ? ""
              : isFirst
                ? palette[Math.min(10, Math.max(1, coral))]
                : palette[Math.min(10, Math.max(1, count - coral || colorCount))];
          const darkFill = fill === "#c81e1e" || fill === "#4338ca" || fill === "#7e22ce";
          const block = E("i", {
            class:
              (isFirst ? "coral" : "aqua") +
              (i === count - 1 ? " top-face" : "") +
              (fill === "#ffffff" ? " ten-block" : ""),
            style:
              "grid-row:" +
              (5 - (i % 5)) +
              ";grid-column:" +
              (1 + Math.floor(i / 5)) +
              (fill ? ";background:" + fill + ";color:" + (darkFill ? "#ffffff" : "#19221f") : ""),
          });
          if (i === count - 1 && extraClass !== "outlined") block.textContent = "··";
          return block;
        }),
      );
    }

    function drawNumberLine(played = false) {
      numSvg.replaceChildren();
      ctx.shape(numSvg, "rect", {
        x: 10,
        y: 6,
        width: 620,
        height: 118,
        rx: 14,
        fill: "var(--m-svg-panel)",
        stroke: "var(--m-svg-line)",
        "stroke-width": 1.5,
      });

      const x0 = 38;
      const xMax = 602;
      const step = (xMax - x0) / 20;
      const axisY = 92;
      const xOf = (n) => x0 + n * step;

      ctx.shape(numSvg, "line", {
        x1: x0,
        y1: axisY,
        x2: xMax,
        y2: axisY,
        stroke: "var(--m-svg-axis)",
        "stroke-width": 2.5,
      });

      for (let i = 0; i <= 20; i++) {
        const tx = xOf(i);
        const major = i % 5 === 0;
        ctx.shape(numSvg, "line", {
          x1: tx,
          y1: axisY - (major ? 8 : 5),
          x2: tx,
          y2: axisY + (major ? 8 : 5),
          stroke: "var(--m-svg-axis)",
          "stroke-width": major ? 2 : 1.3,
        });
        ctx.shape(
          numSvg,
          "text",
          {
            x: tx,
            y: axisY + 22,
            "text-anchor": "middle",
            "font-size": major ? 12 : 10,
            "font-weight": major ? 800 : 600,
            fill: "var(--m-svg-ink)",
          },
          String(i),
        );
      }

      const total = subtract ? first - second : first + second;
      const ax = xOf(first);
      const bx = xOf(total);

      if (first > 0) {
        ctx.shape(numSvg, "path", {
          d: `M${xOf(0)} ${axisY} Q${(xOf(0) + ax) / 2} ${axisY - 38} ${ax} ${axisY}`,
          fill: "none",
          stroke: "var(--m-blue)",
          "stroke-width": 3,
        });
        ctx.shape(
          numSvg,
          "text",
          {
            x: (xOf(0) + ax) / 2,
            y: axisY - 26,
            "text-anchor": "middle",
            "font-size": 12,
            "font-weight": 800,
            fill: "var(--m-blue-ink)",
          },
          String(first),
        );
      }

      if (second > 0) {
        const arcH = subtract ? 54 : 46;
        ctx.shape(numSvg, "path", {
          d: `M${ax} ${axisY} Q${(ax + bx) / 2} ${axisY - arcH} ${bx} ${axisY}`,
          fill: "none",
          stroke: subtract ? "var(--m-orange)" : "var(--m-green)",
          "stroke-width": 3.2,
          "stroke-dasharray": played ? "none" : "5 4",
        });
        ctx.shape(
          numSvg,
          "text",
          {
            x: (ax + bx) / 2,
            y: axisY - arcH * 0.65,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": 800,
            fill: subtract ? "var(--m-orange-ink)" : "var(--m-green-ink)",
          },
          (subtract ? "−" : "+") + second,
        );
      }

      ctx.shape(numSvg, "circle", {
        cx: ax,
        cy: axisY,
        r: 6,
        fill: "var(--m-blue)",
        stroke: "var(--m-svg-card)",
        "stroke-width": 2,
      });
      ctx.shape(numSvg, "circle", {
        cx: bx,
        cy: axisY,
        r: 7.5,
        fill: played ? "var(--m-green)" : "var(--m-gold)",
        stroke: "var(--m-svg-card)",
        "stroke-width": 2,
      });
    }

    function draw() {
      left.setAttribute("aria-label", "Change first tower, " + first);
      right.setAttribute("aria-label", "Change second tower, " + second);
      left.replaceChildren(tower(first, first, "", first), String(first));
      right.replaceChildren(
        tower(second, 0, subtract ? "outlined" : "", second),
        String(second),
      );
      sign.textContent = subtract ? "−" : "+";
      sign.setAttribute(
        "aria-label",
        subtract
          ? "Subtraction. Switch to addition"
          : "Addition. Switch to subtraction",
      );
      answer.setAttribute("aria-label", "Play equation");
      answer.replaceChildren(
        E("span", { class: "tower play-mark", "aria-hidden": "true", text: "▶" }),
        "?",
      );
      ctx.status("Tap stacks or −/+, then press ▶ to watch blocks hop!");
      drawNumberLine(false);
      addReadout(ctx, [
        ["First Tower", first, "var(--m-blue-ink)"],
        ["Operation", subtract ? "Take away (−)" : "Put together (+)"],
        ["Second Tower", second, "var(--m-orange-ink)"],
        ["Equation", `${first} ${subtract ? "−" : "+"} ${second} = ?`, "var(--m-gold-ink)"],
      ]);
    }

    function animateFrom(source, destination, delay) {
      const from = source.getBoundingClientRect();
      const to = destination.getBoundingClientRect();
      return destination.animate(
        [
          { transform: `translate(${from.x - to.x}px,${from.y - to.y}px)` },
          { transform: "translate(0,0)" },
        ],
        { duration: 420, delay, fill: "backwards", easing: "ease-in-out" },
      );
    }

    function play() {
      draw();
      const total = subtract ? first - second : first + second;
      const fromLeft = [...left.querySelectorAll("i")];
      const fromRight = [...right.querySelectorAll("i")];
      const pieces = tower(total, subtract ? total : first, "", total);
      const number = E("span", { class: "answer-number", text: "?" });
      answer.replaceChildren(pieces, number);

      const finishResult = () => {
        number.textContent = String(total);
        answer.setAttribute("aria-label", "Play equation again. Answer " + total);
        ctx.status(
          subtract
            ? `${first} take away ${second} leaves ${total}.`
            : `${first} and ${second} together make ${total}.`,
          "good",
        );
        drawNumberLine(true);
        addReadout(ctx, [
          ["First Tower", first, "var(--m-blue-ink)"],
          ["Operation", subtract ? "Take away (−)" : "Put together (+)"],
          ["Second Tower", second, "var(--m-orange-ink)"],
          ["Answer", `${first} ${subtract ? "−" : "+"} ${second} = ${total}`, "var(--m-green-ink)"],
        ]);
        ctx.sfx.win();
        speakNum(total);
      };

      if (reduce.matches) {
        finishResult();
        return;
      }

      const movement = [];
      if (subtract) {
        fromLeft.slice(total).forEach((tile, index) => {
          if (fromRight[index]) {
            fromRight[index].classList.remove("aqua");
            fromRight[index].classList.add("coral", "taken");
            tile.classList.add("ghost");
            movement.push(animateFrom(tile, fromRight[index], index * 32));
          }
        });
      }
      const sources = subtract ? fromLeft : [...fromLeft, ...fromRight];
      [...pieces.children].forEach((tile, index) => {
        if (sources[index]) {
          sources[index].classList.add("ghost");
          movement.push(
            animateFrom(
              sources[index],
              tile,
              (subtract && second ? 440 : 0) + index * 20,
            ),
          );
        }
      });
      Promise.allSettled(movement.map((a) => a.finished)).then(() => {
        if (number.isConnected) finishResult();
      });
    }

    row.append(leftWrap, sign, rightWrap, E("b", { text: "=" }), answer);
    wrap.append(row, numSvg);
    ctx.stage.append(wrap);

    ctrlRow(ctx, [
      ctx.btn("3 + 2", () => {
        first = 3;
        second = 2;
        subtract = false;
        ctx.sfx.pop();
        draw();
      }),
      ctx.btn("5 + 5", () => {
        first = 5;
        second = 5;
        subtract = false;
        ctx.sfx.pop();
        draw();
      }),
      ctx.btn("8 − 3", () => {
        first = 8;
        second = 3;
        subtract = true;
        ctx.sfx.pop();
        draw();
      }),
      ctx.btn("10 − 4", () => {
        first = 10;
        second = 4;
        subtract = true;
        ctx.sfx.pop();
        draw();
      }),
    ]);

    draw();
  }

  // 2. 3-6: Ten-Frame Number Bonds (Targets 10 or 20)
  function mountTenFrameBonds(ctx) {
    let target = 10;
    let blue = 4;

    const svg = ctx.svg("Ten-frame number bonds", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 110;
    const barX1 = 530;
    const barY = 342;

    const splitHandle = ctx.handle(handleLayer, barX0, barY, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag to split blue and amber tokens" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - barX0) / (barX1 - barX0)) * target), 0, target);
          if (next !== blue) {
            blue = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      blue = clamp(blue, 0, target);
      const amber = target - blue;

      // Top rainbow bond diagram
      ctx.shape(layer, "rect", {
        x: 34,
        y: 18,
        width: 572,
        height: 112,
        rx: 18,
        fill: "var(--m-svg-panel)",
        stroke: "var(--m-svg-line)",
        "stroke-width": 1.6,
      });

      ctx.shape(layer, "path", {
        d: "M 180 96 Q 320 26 460 96",
        fill: "none",
        stroke: "var(--m-green)",
        "stroke-width": 5,
        opacity: 0.65,
      });
      ctx.shape(layer, "circle", { cx: 320, cy: 52, r: 22, fill: "var(--m-green-soft)", stroke: "var(--m-green)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-green-ink)" }, String(target));

      ctx.shape(layer, "circle", { cx: 180, cy: 92, r: 21, fill: "var(--m-blue-soft)", stroke: "var(--m-blue)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 180, y: 98, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-blue-ink)" }, String(blue));

      ctx.shape(layer, "circle", { cx: 460, cy: 92, r: 21, fill: "var(--m-orange-soft)", stroke: "var(--m-orange)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 460, y: 98, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-orange-ink)" }, String(amber));

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 112, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-svg-ink)" },
        `${blue} + ${amber} = ${target}`,
      );

      // Draw 1 or 2 ten-frames
      const frames = target === 20 ? 2 : 1;
      const cellSize = 48;
      const gap = 6;
      const frameW = 5 * cellSize + 4 * gap + 18;
      const startX = frames === 1 ? (640 - frameW) / 2 : 34;
      const frameY = 152;

      for (let f = 0; f < frames; f++) {
        const fx = startX + f * (frameW + 24);
        ctx.shape(layer, "rect", {
          x: fx,
          y: frameY,
          width: frameW,
          height: 2 * cellSize + gap + 18,
          rx: 14,
          fill: "var(--m-svg-card)",
          stroke: "var(--m-svg-axis)",
          "stroke-width": 2,
        });
        for (let idx = 0; idx < 10; idx++) {
          const r = Math.floor(idx / 5);
          const c = idx % 5;
          const cx = fx + 9 + c * (cellSize + gap) + cellSize / 2;
          const cy = frameY + 9 + r * (cellSize + gap) + cellSize / 2;
          const globalIdx = f * 10 + idx;
          const isBlue = globalIdx < blue;

          ctx.shape(layer, "rect", {
            x: cx - cellSize / 2,
            y: cy - cellSize / 2,
            width: cellSize,
            height: cellSize,
            rx: 9,
            fill: "var(--m-svg-panel)",
            stroke: "var(--m-svg-line)",
            "stroke-width": 1.2,
          });

          const token = ctx.shape(layer, "circle", {
            cx,
            cy,
            r: 17,
            fill: isBlue ? "var(--m-blue)" : "var(--m-orange)",
            stroke: "var(--m-svg-card)",
            "stroke-width": 2,
            class: "m-clickable",
            role: "button",
            tabindex: 0,
            "aria-label": `Slot ${globalIdx + 1}`,
          });
          token.onclick = () => {
            blue = globalIdx + 1 === blue ? globalIdx : globalIdx + 1;
            ctx.sfx.pop();
            render();
          };
        }
      }

      // Split bar at bottom
      ctx.shape(layer, "line", { x1: barX0, y1: barY, x2: barX1, y2: barY, stroke: "var(--m-svg-line)", "stroke-width": 8, "stroke-linecap": "round" });
      const hx = barX0 + (blue / target) * (barX1 - barX0);
      ctx.shape(layer, "line", { x1: barX0, y1: barY, x2: hx, y2: barY, stroke: "var(--m-blue)", "stroke-width": 8, "stroke-linecap": "round" });
      moveHandle(splitHandle, hx, barY);

      ctx.status(
        blue === amber ? `Half and half! ${blue} + ${amber} = ${target}.` : `${blue} blue and ${amber} amber make ${target}.`,
        blue === amber ? "good" : "",
      );
      addReadout(ctx, [
        ["Blue Tokens", blue, "var(--m-blue-ink)"],
        ["Amber Tokens", amber, "var(--m-orange-ink)"],
        ["Whole Target", target, "var(--m-green-ink)"],
        ["Number Bond", `${blue} + ${amber} = ${target}`],
      ]);
    }

    const modeGroup = ctx.chipGroup(
      [
        ["10", "Make 10"],
        ["20", "Make 20"],
      ],
      "10",
      (v) => {
        target = Number(v);
        blue = Math.min(blue, target);
        render();
      },
    );
    ctx.controls.append(modeGroup);
    ctrlRow(ctx, [
      ctx.btn("−1 Blue", () => {
        blue = clamp(blue - 1, 0, target);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+1 Blue", () => {
        blue = clamp(blue + 1, 0, target);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Swap a ↔ b", () => {
        blue = target - blue;
        ctx.sfx.whoosh();
        render();
      }),
    ]);
    render();
  }

  // 3. 7-12: Number Line & Negative Jumps (dragChapter!)
  function mountNumberLineJumps(ctx) {
    let startA = 3;
    let jumpB = -5;
    let skipCount = 1; // 1 = single jump, 2/3/4 = repeated skip jumps
    let skipGroup = null;

    const svg = ctx.svg("Number line and negative jumps", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const xMin = 44;
    const xMax = 596;
    const lineY = 248;
    const valToX = (v) => xMin + ((v + 10) / 30) * (xMax - xMin);
    const xToVal = (px) => clamp(Math.round(((px - xMin) / (xMax - xMin)) * 30 - 10), -10, 20);

    const handleA = ctx.handle(handleLayer, valToX(startA), lineY, {
      color: "#0284c7",
      r: 14,
      hitR: 24,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag start frog A" },
      onDrag: {
        onMove: (px) => {
          const nextA = xToVal(px);
          if (nextA !== startA) {
            startA = nextA;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const handleB = ctx.handle(handleLayer, valToX(clamp(startA + jumpB, -10, 20)), 142, {
      color: "#ea580c",
      r: 14,
      hitR: 24,
      label: "B",
      attrs: { "aria-label": "Drag jump target B" },
      onDrag: {
        onMove: (px) => {
          const targetEnd = xToVal(px);
          const nextB = clamp(targetEnd - startA, -15, 15);
          if (nextB !== jumpB || skipCount !== 1) {
            jumpB = nextB;
            skipCount = 1;
            skipGroup?.setValue("1");
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const totalJump = jumpB * skipCount;
      const land = startA + totalJump;
      const clampedLand = clamp(land, -10, 20);

      // Equation banner card
      ctx.shape(layer, "rect", {
        x: 34,
        y: 18,
        width: 572,
        height: 64,
        rx: 16,
        fill: "var(--m-svg-panel)",
        stroke: "var(--m-svg-line)",
        "stroke-width": 1.6,
      });
      const opStr =
        skipCount === 1
          ? `${startA} + (${jumpB}) = ${land}`
          : `${startA} + ${skipCount}×(${jumpB}) = ${land}`;
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 58, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--m-svg-ink)" },
        opStr,
      );

      // Negative region tint
      ctx.shape(layer, "rect", {
        x: xMin - 20,
        y: 196,
        width: valToX(0) - (xMin - 20),
        height: 98,
        rx: 12,
        fill: "var(--m-red-soft)",
        opacity: 0.42,
      });
      ctx.shape(layer, "text", { x: xMin + 10, y: 215, "font-size": 11.5, "font-weight": 800, fill: "var(--m-red-ink)" }, "Negative (< 0)");

      // Zero marker
      ctx.shape(layer, "line", {
        x1: valToX(0),
        y1: 190,
        x2: valToX(0),
        y2: 292,
        stroke: "var(--m-red)",
        "stroke-width": 2,
        "stroke-dasharray": "4 4",
      });

      // Number line axis & ticks -10..20
      ctx.shape(layer, "line", { x1: xMin, y1: lineY, x2: xMax, y2: lineY, stroke: "var(--m-svg-axis)", "stroke-width": 3 });
      for (let v = -10; v <= 20; v++) {
        const tx = valToX(v);
        const major = v % 5 === 0;
        ctx.shape(layer, "line", {
          x1: tx,
          y1: lineY - (major ? 10 : 5),
          x2: tx,
          y2: lineY + (major ? 10 : 5),
          stroke: v === 0 ? "var(--m-red)" : "var(--m-svg-axis)",
          "stroke-width": major ? 2.2 : 1.2,
        });
        if (major || v === startA || v === clampedLand) {
          ctx.shape(
            layer,
            "text",
            {
              x: tx,
              y: lineY + 26,
              "text-anchor": "middle",
              "font-size": major ? 12.5 : 11,
              "font-weight": major ? 800 : 700,
              fill: v < 0 ? "var(--m-red-ink)" : "var(--m-svg-ink)",
            },
            String(v),
          );
        }
      }

      // Draw skip arcs (skip degenerate zero-width arcs when already clamped at edge)
      let cur = startA;
      for (let s = 0; s < skipCount; s++) {
        const nxt = clamp(cur + jumpB, -10, 20);
        if (cur !== nxt) {
          const x1 = valToX(cur);
          const x2 = valToX(nxt);
          const arcTop = Math.max(98, lineY - Math.min(115, 28 + Math.abs(x2 - x1) * 0.45));
          const stroke = jumpB >= 0 ? "var(--m-green)" : "var(--m-orange)";
          const ink = jumpB >= 0 ? "var(--m-green-ink)" : "var(--m-orange-ink)";
          ctx.shape(layer, "path", {
            d: `M${x1} ${lineY} Q${(x1 + x2) / 2} ${arcTop} ${x2} ${lineY}`,
            fill: "none",
            stroke,
            "stroke-width": 3.5,
          });
          ctx.shape(
            layer,
            "text",
            {
              x: (x1 + x2) / 2,
              y: (lineY + arcTop) / 2 - 4,
              "text-anchor": "middle",
              "font-size": 12.5,
              "font-weight": 900,
              fill: ink,
            },
            (jumpB >= 0 ? "+" : "") + jumpB,
          );
        }
        cur = nxt;
      }

      // Landing marker
      const landX = valToX(clampedLand);
      ctx.shape(layer, "circle", {
        cx: landX,
        cy: lineY,
        r: 7,
        fill: land >= 0 ? "var(--m-green)" : "var(--m-orange)",
        stroke: "var(--m-svg-card)",
        "stroke-width": 2,
      });
      ctx.shape(
        layer,
        "text",
        {
          x: clamp(landX, 72, 568),
          y: lineY + 66,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: land >= 0 ? "var(--m-green-ink)" : "var(--m-orange-ink)",
        },
        land !== clampedLand ? `Off chart (${land})` : `Land: ${land}`,
      );

      moveHandle(handleA, valToX(startA), lineY);
      moveHandle(handleB, valToX(clamp(startA + jumpB, -10, 20)), 142);

      ctx.status(
        jumpB < 0
          ? `Hopping left by ${Math.abs(totalJump)} lands on ${land}.`
          : `Hopping right by ${totalJump} lands on ${land}.`,
        land === 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Start A", startA, "var(--m-blue-ink)"],
        ["Jump B", (jumpB >= 0 ? "+" : "") + jumpB, "var(--m-orange-ink)"],
        ["Repeat", `${skipCount}×`],
        ["Landing", land, land < 0 ? "var(--m-red-ink)" : "var(--m-green-ink)"],
      ]);
    }

    skipGroup = ctx.chipGroup(
      [
        ["1", "1× Jump"],
        ["2", "2× Skip"],
        ["3", "3× Skip"],
        ["4", "4× Skip"],
      ],
      "1",
      (v) => {
        skipCount = Number(v);
        render();
      },
    );
    ctx.controls.append(skipGroup);
    ctrlRow(ctx, [
      ctx.btn("Flip Jump ±", () => {
        jumpB = -jumpB;
        ctx.sfx.whoosh();
        render();
      }),
      ctx.btn("3 + (−5)", () => {
        startA = 3;
        jumpB = -5;
        skipCount = 1;
        skipGroup.setValue("1");
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("−4 + 9", () => {
        startA = -4;
        jumpB = 9;
        skipCount = 1;
        skipGroup.setValue("1");
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 4. 7-12: Place Value & Regrouping (Hundreds, Tens, Ones)
  function mountPlaceValueBlocks(ctx) {
    let hundreds = 1;
    let tens = 1;
    let ones = 14;
    let statusOverride = "";

    const svg = ctx.svg("Place value base-10 blocks", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function totalVal() {
      return hundreds * 100 + tens * 10 + ones;
    }

    function addBlock(kind) {
      statusOverride = "";
      if (kind === "hundreds") {
        if (hundreds >= 9) {
          statusOverride = "Max 9 hundreds (900) reached!";
        } else {
          hundreds++;
        }
      } else if (kind === "tens") {
        if (tens >= 19) statusOverride = "Tap Carry 10 → 1 to bundle tens!";
        else tens++;
      } else {
        if (ones >= 19) statusOverride = "Tap Carry 10 → 1 to bundle ones!";
        else ones++;
      }
      ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();

      const cols = [
        { key: "hundreds", x: 24, w: 184, title: "Hundreds (100) +", count: hundreds, ink: "var(--m-purple-ink)", soft: "var(--m-purple-soft)" },
        { key: "tens", x: 228, w: 184, title: "Tens (10) +", count: tens, ink: "var(--m-blue-ink)", soft: "var(--m-blue-soft)" },
        { key: "ones", x: 432, w: 184, title: "Ones (1) +", count: ones, ink: "var(--m-orange-ink)", soft: "var(--m-orange-soft)" },
      ];

      for (const col of cols) {
        const colGroup = ctx.shape(layer, "g", {
          class: "m-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": `Add one to ${col.key}`,
        });
        ctx.shape(colGroup, "rect", {
          x: col.x,
          y: 20,
          width: col.w,
          height: 300,
          rx: 16,
          fill: "var(--m-svg-panel)",
          stroke: "var(--m-svg-line)",
          "stroke-width": 1.6,
        });
        ctx.shape(colGroup, "rect", {
          x: col.x + 8,
          y: 28,
          width: col.w - 16,
          height: 34,
          rx: 10,
          fill: col.soft,
        });
        ctx.shape(
          colGroup,
          "text",
          { x: col.x + col.w / 2, y: 50, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: col.ink },
          col.title,
        );
        ctx.shape(
          colGroup,
          "text",
          { x: col.x + col.w / 2, y: 306, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: col.ink },
          `${col.count}`,
        );
        colGroup.onclick = () => addBlock(col.key);
      }

      // Draw Hundreds flats (up to 9 in a 3x3 grid)
      for (let i = 0; i < Math.min(hundreds, 9); i++) {
        const fx = 38 + (i % 3) * 54;
        const fy = 78 + Math.floor(i / 3) * 62;
        ctx.shape(layer, "rect", {
          x: fx,
          y: fy,
          width: 48,
          height: 48,
          rx: 6,
          fill: "var(--m-purple)",
          stroke: "var(--m-svg-card)",
          "stroke-width": 1.6,
          "pointer-events": "none",
        });
        for (let g = 1; g < 4; g++) {
          ctx.shape(layer, "line", { x1: fx + g * 12, y1: fy, x2: fx + g * 12, y2: fy + 48, stroke: "var(--m-svg-card)", opacity: 0.35, "pointer-events": "none" });
          ctx.shape(layer, "line", { x1: fx, y1: fy + g * 12, x2: fx + 48, y2: fy + g * 12, stroke: "var(--m-svg-card)", opacity: 0.35, "pointer-events": "none" });
        }
      }

      // Draw Tens rods (up to 19)
      for (let i = 0; i < tens; i++) {
        const rx = 240 + (i % 10) * 16;
        const ry = 76 + Math.floor(i / 10) * 100;
        ctx.shape(layer, "rect", {
          x: rx,
          y: ry,
          width: 12,
          height: 92,
          rx: 3,
          fill: i < 10 ? "var(--m-blue)" : "var(--m-gold)",
          stroke: "var(--m-svg-card)",
          "stroke-width": 1.2,
          "pointer-events": "none",
        });
      }

      // Draw Ones cubes (up to 19)
      for (let i = 0; i < ones; i++) {
        const ox = 446 + (i % 5) * 32;
        const oy = 78 + Math.floor(i / 5) * 44;
        ctx.shape(layer, "rect", {
          x: ox,
          y: oy,
          width: 24,
          height: 24,
          rx: 5,
          fill: i < 10 ? "var(--m-orange)" : "var(--m-green)",
          stroke: "var(--m-svg-card)",
          "stroke-width": 1.4,
          "pointer-events": "none",
        });
      }

      // Bottom expanded form strip
      const total = totalVal();
      ctx.shape(layer, "rect", {
        x: 24,
        y: 334,
        width: 592,
        height: 48,
        rx: 14,
        fill: "var(--m-svg-card)",
        stroke: "var(--m-svg-line)",
        "stroke-width": 1.5,
      });
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 365, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" },
        `${hundreds * 100} + ${tens * 10} + ${ones} = ${total}`,
      );

      const needsCarry = ones >= 10 || tens >= 10;
      if (statusOverride) {
        ctx.status(statusOverride, "warn");
      } else {
        ctx.status(
          needsCarry
            ? "10+ in a column! Tap Carry 10 → 1 to bundle."
            : `Value: ${hundreds}H + ${tens}T + ${ones}O = ${total}.`,
          needsCarry ? "warn" : "good",
        );
      }
      addReadout(ctx, [
        ["Hundreds", hundreds, "var(--m-purple-ink)"],
        ["Tens", tens, "var(--m-blue-ink)"],
        ["Ones", ones, "var(--m-orange-ink)"],
        ["Total Value", total, "var(--m-green-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("+1", () => addBlock("ones")),
      ctx.btn("+10", () => addBlock("tens")),
      ctx.btn("+100", () => addBlock("hundreds")),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Carry 10 → 1", () => {
        statusOverride = "";
        if (ones >= 10 && tens < 19) {
          ones -= 10;
          tens += 1;
          ctx.sfx.win();
        } else if (tens >= 10) {
          if (hundreds >= 9) {
            statusOverride = "Max 9 hundreds! Remove a hundred first.";
            ctx.sfx.pop();
          } else {
            tens -= 10;
            hundreds += 1;
            ctx.sfx.win();
          }
        } else {
          ctx.sfx.pop();
        }
        render();
      }, { className: "m-btn-mint" }),
      ctx.btn("Borrow 1 → 10", () => {
        statusOverride = "";
        if (tens >= 1 && ones <= 9) {
          tens -= 1;
          ones += 10;
          ctx.sfx.whoosh();
        } else if (hundreds >= 1 && tens <= 9) {
          hundreds -= 1;
          tens += 10;
          ctx.sfx.whoosh();
        } else {
          ctx.sfx.pop();
        }
        render();
      }, { className: "m-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("−1", () => {
        statusOverride = "";
        if (ones > 0) ones--;
        else if (tens > 0) {
          tens--;
          ones = 9;
        } else if (hundreds > 0) {
          hundreds--;
          tens = 9;
          ones = 9;
        }
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("124 Demo", () => {
        statusOverride = "";
        hundreds = 1;
        tens = 1;
        ones = 14;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Clear", () => {
        statusOverride = "";
        hundreds = 0;
        tens = 0;
        ones = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 5. 7-12: Multiplication Arrays & Distributive Area Split
  function mountMultiplicationArrays(ctx) {
    let rows = 6;
    let cols = 14;
    let split = true;

    const svg = ctx.svg("Multiplication array and area model", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 112;
    const gy0 = 42;
    const cell = 22;

    const cornerHandle = ctx.handle(handleLayer, gx0 + cols * cell, gy0 + rows * cell, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "⤢",
      pulse: true,
      attrs: { "aria-label": "Drag corner to resize rows and columns" },
      onDrag: {
        onMove: (px, py) => {
          const nc = clamp(Math.round((px - gx0) / cell), 1, 14);
          const nr = clamp(Math.round((py - gy0) / cell), 1, 12);
          if (nc !== cols || nr !== rows) {
            cols = nc;
            rows = nr;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const hasSplitC = split && cols > 10;
      const hasSplitR = split && rows > 10;

      // Dimension labels (left & top)
      if (hasSplitR) {
        ctx.shape(layer, "text", { x: gx0 - 14, y: gy0 + (10 * cell) / 2 + 5, "text-anchor": "end", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, "10");
        ctx.shape(layer, "text", { x: gx0 - 14, y: gy0 + (10 + (rows - 10) / 2) * cell + 14, "text-anchor": "end", "font-size": 14, "font-weight": 800, fill: "var(--m-purple-ink)" }, String(rows - 10));
      } else {
        ctx.shape(
          layer,
          "text",
          { x: gx0 - 14, y: gy0 + (rows * cell) / 2 + 5, "text-anchor": "end", "font-size": 16, "font-weight": 900, fill: "var(--m-purple-ink)" },
          `${rows}`,
        );
      }

      if (hasSplitC) {
        ctx.shape(layer, "text", { x: gx0 + (10 * cell) / 2, y: gy0 - 12, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, "10");
        ctx.shape(layer, "text", { x: gx0 + (10 + (cols - 10) / 2) * cell + 8, y: gy0 - 12, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-orange-ink)" }, String(cols - 10));
      } else {
        ctx.shape(layer, "text", { x: gx0 + (cols * cell) / 2, y: gy0 - 12, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-blue-ink)" }, `${cols}`);
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const rightPart = hasSplitC && c >= 10;
          const bottomPart = hasSplitR && r >= 10;
          const dx = rightPart ? 10 : 0;
          const dy = bottomPart ? 10 : 0;
          let fill = "var(--m-blue)";
          if (rightPart && bottomPart) fill = "var(--m-green)";
          else if (rightPart) fill = "var(--m-orange)";
          else if (bottomPart) fill = "var(--m-purple)";

          ctx.shape(layer, "rect", {
            x: gx0 + c * cell + dx + 1.5,
            y: gy0 + r * cell + dy + 1.5,
            width: cell - 3,
            height: cell - 3,
            rx: 5,
            fill,
            opacity: 0.88,
          });
        }
      }

      const endX = gx0 + cols * cell + (hasSplitC ? 10 : 0);
      const endY = gy0 + rows * cell + (hasSplitR ? 10 : 0);
      moveHandle(cornerHandle, endX, endY);

      // Summary equation bar at bottom
      const prod = rows * cols;
      let formulaTxt = `${rows} × ${cols} = ${prod}`;
      if (hasSplitC && !hasSplitR) {
        formulaTxt = `${rows} × (10 + ${cols - 10}) = ${rows * 10} + ${rows * (cols - 10)} = ${prod}`;
      } else if (hasSplitC && hasSplitR) {
        formulaTxt = `(10 + ${rows - 10}) × (10 + ${cols - 10}) = 100 + ${(cols - 10) * 10} + ${(rows - 10) * 10} + ${(rows - 10) * (cols - 10)} = ${prod}`;
      } else if (!hasSplitC && hasSplitR) {
        formulaTxt = `(10 + ${rows - 10}) × ${cols} = ${10 * cols} + ${(rows - 10) * cols} = ${prod}`;
      }

      ctx.shape(layer, "rect", {
        x: 34,
        y: 346,
        width: 572,
        height: 40,
        rx: 12,
        fill: "var(--m-svg-panel)",
        stroke: "var(--m-svg-line)",
        "stroke-width": 1.4,
      });
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 372, "text-anchor": "middle", "font-size": 15.5, "font-weight": 900, fill: "var(--m-svg-ink)" },
        formulaTxt,
      );

      ctx.status(`Array of ${rows} rows × ${cols} columns = ${prod} tiles.`, "good");
      addReadout(ctx, [
        ["Rows × Cols", `${rows} × ${cols}`, "var(--m-blue-ink)"],
        ["Total Area", prod, "var(--m-green-ink)"],
        ["Split Mode", split ? "Tens + Ones ON" : "Solid Grid"],
      ]);
    }

    const splitBtn = ctx.btn("Split: ON", () => {
      split = !split;
      syncSplitBtn();
      ctx.sfx.whoosh();
      render();
    }, { pressed: split, className: "m-btn-mint" });

    function syncSplitBtn() {
      splitBtn.textContent = split ? "Split: ON" : "Split: OFF";
      splitBtn.setAttribute("aria-pressed", String(split));
    }

    ctrlRow(ctx, [
      splitBtn,
      ctx.btn("6 × 14", () => {
        rows = 6;
        cols = 14;
        split = true;
        syncSplitBtn();
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("12 × 13", () => {
        rows = 12;
        cols = 13;
        split = true;
        syncSplitBtn();
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 6. 7-12: Factor Rectangles & Primes
  function mountFactorRectangles(ctx) {
    let N = 12;
    let w = 4;

    const svg = ctx.svg("Factor rectangles and primes", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 90;
    const barX1 = 550;
    const barY = 330;

    const widthHandle = ctx.handle(handleLayer, barX0, barY, {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "w",
      pulse: true,
      attrs: { "aria-label": "Drag width w to test rectangle tiling" },
      onDrag: {
        onMove: (px) => {
          const nw = clamp(Math.round(1 + ((px - barX0) / (barX1 - barX0)) * (N - 1)), 1, N);
          if (nw !== w) {
            w = nw;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function allFactors(n) {
      const pairs = [];
      for (let d = 1; d <= n; d++) if (n % d === 0) pairs.push(`${d}×${n / d}`);
      return pairs;
    }

    function render() {
      layer.replaceChildren();
      w = clamp(w, 1, N);
      const q = Math.floor(N / w);
      const rem = N % w;
      const exact = rem === 0;
      const primeN = isPrime(N);

      const maxGridW = 500;
      const maxGridH = 266;
      const totalRows = q + (rem > 0 ? 1 : 0);
      const cell = clamp(Math.floor(Math.min(maxGridW / w, maxGridH / totalRows)), 9, 32);
      const gx0 = (640 - w * cell) / 2;
      const gy0 = 30;

      for (let i = 0; i < N; i++) {
        const r = Math.floor(i / w);
        const c = i % w;
        const isRem = r === q;
        ctx.shape(layer, "rect", {
          x: gx0 + c * cell + 1.5,
          y: gy0 + r * cell + 1.5,
          width: cell - 3,
          height: cell - 3,
          rx: Math.max(2, Math.floor(cell * 0.18)),
          fill: isRem ? "var(--m-red)" : exact ? "var(--m-green)" : "var(--m-blue)",
          opacity: 0.9,
        });
      }

      if (exact) {
        ctx.shape(layer, "rect", {
          x: gx0 - 4,
          y: gy0 - 4,
          width: w * cell + 8,
          height: q * cell + 8,
          rx: 10,
          fill: "none",
          stroke: "var(--m-green)",
          "stroke-width": 2.6,
        });
      }

      // Width slider track
      ctx.shape(layer, "line", { x1: barX0, y1: barY, x2: barX1, y2: barY, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      const hx = N === 1 ? barX0 : barX0 + ((w - 1) / (N - 1)) * (barX1 - barX0);
      moveHandle(widthHandle, hx, barY);

      const pairs = allFactors(N);
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 374, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-svg-ink)" },
        `All exact rectangles for ${N}: ${pairs.join(" , ")}`,
      );

      ctx.status(
        exact
          ? `Exact fit! ${w} × ${q} = ${N}${primeN ? " (Prime: only 1×N fits!)" : "."}`
          : `${w} × ${q} leaves ${rem} extra tile${rem > 1 ? "s" : ""}—not a clean factor!`,
        exact ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Number N", `${N} (${primeN ? "Prime" : "Composite"})`, primeN ? "var(--m-purple-ink)" : "var(--m-blue-ink)"],
        ["Width w", w],
        ["Tiling", exact ? `${w} × ${q}` : `${w}×${q} + ${rem} left`, exact ? "var(--m-green-ink)" : "var(--m-red-ink)"],
        ["Factor Count", `${pairs.length} rectangles`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("−1 N", () => {
        N = clamp(N - 1, 2, 24);
        w = clamp(w, 1, N);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+1 N", () => {
        N = clamp(N + 1, 2, 24);
        ctx.sfx.pop();
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ...[6, 7, 11, 12, 16, 24].map((val) =>
        ctx.btn(String(val), () => {
          N = val;
          w = Math.min(w, N);
          ctx.sfx.pop();
          render();
        }),
      ),
    ]);

    render();
  }

  // 7. hs: Prime Sieve of Eratosthenes (1-100)
  function mountPrimeSieve(ctx) {
    const sievedBy = new Array(101).fill(0); // 0 = unmarked, >0 = smallest prime factor crossing it
    const chosenPrimes = new Set();
    const primeFills = {
      2: "var(--m-blue-fill)",
      3: "var(--m-orange-fill)",
      5: "var(--m-green-fill)",
      7: "var(--m-purple-fill)",
    };
    const primeStrokes = {
      2: "var(--m-blue)",
      3: "var(--m-orange)",
      5: "var(--m-green)",
      7: "var(--m-purple)",
    };

    const svg = ctx.svg("Sieve of Eratosthenes 1 to 100", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function sievePrime(p) {
      if (p < 2 || p > 100 || sievedBy[p] !== 0) return;
      chosenPrimes.add(p);
      for (let m = p * 2; m <= 100; m += p) {
        if (sievedBy[m] === 0) sievedBy[m] = p;
      }
      ctx.sfx.whoosh();
      render();
    }

    function nextUnmarkedPrime() {
      for (let k = 2; k <= 10; k++) {
        if (sievedBy[k] === 0 && !chosenPrimes.has(k)) return k;
      }
      return null;
    }

    function render() {
      layer.replaceChildren();
      const gx0 = 26;
      const gy0 = 20;
      const cell = 36;

      for (let n = 1; n <= 100; n++) {
        const r = Math.floor((n - 1) / 10);
        const c = (n - 1) % 10;
        const x = gx0 + c * cell;
        const y = gy0 + r * cell;
        const crossed = sievedBy[n] > 0;
        const circled = chosenPrimes.has(n);

        let fill = "var(--m-svg-card)";
        let stroke = "var(--m-svg-line)";
        let textFill = "var(--m-svg-ink)";

        if (n === 1) {
          fill = "var(--m-svg-panel)";
          textFill = "var(--m-svg-muted)";
        } else if (circled) {
          fill = primeFills[n] || "var(--m-green-fill)";
          stroke = primeStrokes[n] || "var(--m-green)";
          textFill = "var(--m-tile-ink)";
        } else if (crossed) {
          fill = "var(--m-svg-panel)";
          textFill = "var(--m-svg-muted)";
        }

        const tile = ctx.shape(layer, "g", {
          class: n >= 2 && !crossed ? "m-clickable" : "",
          role: n >= 2 ? "button" : undefined,
          "aria-label": `Number ${n}`,
        });
        ctx.shape(tile, "rect", {
          x: x + 1.5,
          y: y + 1.5,
          width: cell - 3,
          height: cell - 3,
          rx: 6,
          fill,
          stroke,
          "stroke-width": circled ? 2 : 1.1,
          opacity: crossed ? 0.55 : 1,
        });
        ctx.shape(
          tile,
          "text",
          {
            x: x + cell / 2,
            y: y + cell / 2 + 5,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": circled ? 900 : 700,
            fill: textFill,
          },
          String(n),
        );
        if (crossed) {
          ctx.shape(tile, "line", {
            x1: x + 6,
            y1: y + cell - 6,
            x2: x + cell - 6,
            y2: y + 6,
            stroke: primeStrokes[sievedBy[n]] || "var(--m-red)",
            "stroke-width": 2,
            opacity: 0.78,
          });
        }
        if (n >= 2 && !crossed && !chosenPrimes.has(n)) {
          tile.onclick = () => sievePrime(n);
        }
      }

      // Side summary panel inside SVG
      ctx.shape(layer, "rect", {
        x: 406,
        y: 22,
        width: 210,
        height: 356,
        rx: 16,
        fill: "var(--m-svg-panel)",
        stroke: "var(--m-svg-line)",
        "stroke-width": 1.6,
      });
      ctx.shape(layer, "text", { x: 511, y: 52, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Sieve Progress");

      const remaining = [];
      for (let n = 2; n <= 100; n++) if (sievedBy[n] === 0) remaining.push(n);
      const compositesCleared = 99 - remaining.length;

      ctx.shape(layer, "text", { x: 420, y: 84, "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Primes sieved:");
      const sievedArr = [...chosenPrimes].sort((a, b) => a - b);
      const line1 = sievedArr.length ? sievedArr.slice(0, 6).join(", ") : "None yet";
      const line2 = sievedArr.length > 6 ? sievedArr.slice(6, 12).join(", ") : "";
      ctx.shape(layer, "text", { x: 420, y: 106, "font-size": 14, "font-weight": 900, fill: "var(--m-blue-ink)" }, line1);
      if (line2) {
        ctx.shape(layer, "text", { x: 420, y: 125, "font-size": 13, "font-weight": 900, fill: "var(--m-blue-ink)" }, line2);
      }

      ctx.shape(layer, "text", { x: 420, y: 156, "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, `Cleared: ${compositesCleared} / 74`);
      ctx.shape(layer, "text", { x: 420, y: 182, "font-size": 13, "font-weight": 800, fill: "var(--m-green-ink)" }, `Standing: ${remaining.length}`);

      const done = remaining.length === 25;
      ctx.shape(
        layer,
        "text",
        { x: 420, y: 222, "font-size": 12.5, "font-weight": 800, fill: done ? "var(--m-green-ink)" : "var(--m-gold-ink)" },
        done ? "All 25 primes found!" : "Tap 2, 3, 5, 7 to sweep!",
      );
      ctx.shape(layer, "text", { x: 420, y: 254, "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Why stop at 7?");
      ctx.shape(layer, "text", { x: 420, y: 274, "font-size": 12, "font-weight": 600, fill: "var(--m-svg-muted)" }, "Next prime 11 has");
      ctx.shape(layer, "text", { x: 420, y: 292, "font-size": 12, "font-weight": 600, fill: "var(--m-svg-muted)" }, "11² = 121 > 100!");

      ctx.status(
        done ? "Sieve complete! Only the 25 primes ≤ 100 remain." : "Tap a prime tile (start with 2) to cross out multiples.",
        done ? "good" : "",
      );
      addReadout(ctx, [
        ["Sieving Primes", chosenPrimes.size ? sievedArr.join(", ") : "—"],
        ["Composites Crossed", `${compositesCleared} / 74`],
        ["Numbers Standing", remaining.length, done ? "var(--m-green-ink)" : "var(--m-blue-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Sweep 2", () => sievePrime(2), { className: "m-btn-sky" }),
      ctx.btn("Sweep 3", () => sievePrime(3), { className: "m-btn-amber" }),
      ctx.btn("Sweep 5", () => sievePrime(5), { className: "m-btn-mint" }),
      ctx.btn("Sweep 7", () => sievePrime(7), { className: "m-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Next Prime", () => {
        const p = nextUnmarkedPrime();
        if (p) sievePrime(p);
      }, { primary: true }),
      ctx.btn("↺ Reset Grid", () => {
        sievedBy.fill(0);
        chosenPrimes.clear();
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 8. hs: Figurate Sums & Fibonacci Spiral
  function mountSequencesFigurate(ctx) {
    let mode = "triangular"; // triangular | square | fibonacci
    let n = 5;

    const svg = ctx.svg("Figurate numbers and Fibonacci spiral", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 90;
    const barX1 = 550;
    const barY = 356;

    const nHandle = ctx.handle(handleLayer, barX0, barY, {
      color: "#0f7657",
      r: 13,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag term index n" },
      onDrag: {
        onMove: (px) => {
          const maxN = mode === "fibonacci" ? 8 : 10;
          const next = clamp(Math.round(1 + ((px - barX0) / (barX1 - barX0)) * (maxN - 1)), 1, maxN);
          if (next !== n) {
            n = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function fibList(count) {
      const arr = [];
      let a = 1;
      let b = 1;
      for (let i = 0; i < count; i++) {
        arr.push(a);
        [a, b] = [b, a + b];
      }
      return arr;
    }

    function render() {
      layer.replaceChildren();
      const maxN = mode === "fibonacci" ? 8 : 10;
      n = clamp(n, 1, maxN);

      if (mode === "triangular") {
        const tn = (n * (n + 1)) / 2;
        const step = 25;
        const cx = 210;
        const cy = 62;
        for (let r = 1; r <= n; r++) {
          for (let c = 0; c < r; c++) {
            const x = cx + (c - (r - 1) / 2) * step;
            const y = cy + (r - 1) * step;
            ctx.shape(layer, "circle", {
              cx: x,
              cy: y,
              r: 9,
              fill: r === n ? "var(--m-orange)" : "var(--m-blue)",
            });
          }
        }
        // Twin triangle preview
        ctx.shape(layer, "rect", { x: 374, y: 48, width: 226, height: 240, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
        ctx.shape(layer, "text", { x: 487, y: 92, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `T_${n} = 1 + 2 + … + ${n}`);
        ctx.shape(layer, "text", { x: 487, y: 138, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "var(--m-blue-ink)" }, `${tn}`);
        ctx.shape(layer, "text", { x: 487, y: 184, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-green-ink)" }, `= ${n} × ${n + 1} / 2`);
        ctx.shape(layer, "text", { x: 487, y: 226, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Two triangles pack a");
        ctx.shape(layer, "text", { x: 487, y: 246, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, `${n} × (${n} + 1) rectangle!`);

        ctx.status(`Triangular number T_${n} = ${tn}.`, "good");
        addReadout(ctx, [
          ["Term n", n],
          [`T_${n}`, tn, "var(--m-blue-ink)"],
          ["Formula", `${n}(${n + 1})/2 = ${tn}`],
        ]);
      } else if (mode === "square") {
        const sn = n * n;
        const step = 24;
        const gx0 = 78;
        const gy0 = 56;
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            const shell = Math.max(r, c);
            ctx.shape(layer, "rect", {
              x: gx0 + c * step,
              y: gy0 + r * step,
              width: step - 3,
              height: step - 3,
              rx: 5,
              fill: shell === n - 1 ? "var(--m-orange)" : shell % 2 === 0 ? "var(--m-blue)" : "var(--m-green)",
            });
          }
        }
        ctx.shape(layer, "rect", { x: 374, y: 48, width: 226, height: 240, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
        ctx.shape(layer, "text", { x: 487, y: 92, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `S_${n} = ${n}² = ${sn}`);
        ctx.shape(layer, "text", { x: 487, y: 138, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--m-orange-ink)" }, `New L-layer = ${2 * n - 1}`);
        ctx.shape(layer, "text", { x: 487, y: 184, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-blue-ink)" }, `T_${n - 1} + T_${n} = ${(n * (n - 1)) / 2} + ${(n * (n + 1)) / 2}`);
        ctx.shape(layer, "text", { x: 487, y: 228, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-green-ink)" }, `= ${sn}`);

        ctx.status(`Square S_${n} = ${sn} = sum of first ${n} odd numbers.`, "good");
        addReadout(ctx, [
          ["Side n", n],
          [`S_${n} = n²`, sn, "var(--m-green-ink)"],
          ["Latest Odd Layer", 2 * n - 1, "var(--m-orange-ink)"],
        ]);
      } else {
        const fibs = fibList(n);
        const fills = ["var(--m-blue-soft)", "var(--m-gold-soft)", "var(--m-green-soft)", "var(--m-purple-soft)", "var(--m-orange-soft)", "var(--m-red-soft)"];
        // Compute bounding boxes in unit coordinates
        const boxes = [{ x: 0, y: 0, s: fibs[0] }];
        let minX = 0,
          minY = 0,
          maxX = fibs[0],
          maxY = fibs[0];
        for (let i = 1; i < fibs.length; i++) {
          const s = fibs[i];
          const dir = i % 4; // 1=right, 2=down, 3=left, 0=up
          let bx = 0,
            by = 0;
          if (dir === 1) {
            bx = maxX;
            by = minY;
            maxX += s;
          } else if (dir === 2) {
            bx = minX;
            by = maxY;
            maxY += s;
          } else if (dir === 3) {
            bx = minX - s;
            by = minY;
            minX -= s;
          } else {
            bx = minX;
            by = minY - s;
            minY -= s;
          }
          boxes.push({ x: bx, y: by, s });
        }
        const totalW = maxX - minX;
        const totalH = maxY - minY;
        const scale = Math.min(340 / totalW, 256 / totalH);
        const ox = 46 + (340 - totalW * scale) / 2 - minX * scale;
        const oy = 38 + (256 - totalH * scale) / 2 - minY * scale;

        let spiralD = "";
        boxes.forEach((b, i) => {
          const sx = ox + b.x * scale;
          const sy = oy + b.y * scale;
          const ss = b.s * scale;
          ctx.shape(layer, "rect", {
            x: sx,
            y: sy,
            width: ss,
            height: ss,
            fill: fills[i % fills.length],
            stroke: "var(--m-svg-axis)",
            "stroke-width": 1.6,
          });
          if (ss >= 20) {
            ctx.shape(
              layer,
              "text",
              { x: sx + ss / 2, y: sy + ss / 2 + 5, "text-anchor": "middle", "font-size": clamp(ss * 0.34, 11, 18), "font-weight": 900, fill: "var(--m-svg-ink)" },
              String(b.s),
            );
          }
          const dir = i % 4;
          let x1 = sx,
            y1 = sy,
            x2 = sx,
            y2 = sy;
          if (dir === 0) {
            x1 = sx;
            y1 = sy + ss;
            x2 = sx + ss;
            y2 = sy;
          } else if (dir === 1) {
            x1 = sx;
            y1 = sy;
            x2 = sx + ss;
            y2 = sy + ss;
          } else if (dir === 2) {
            x1 = sx + ss;
            y1 = sy;
            x2 = sx;
            y2 = sy + ss;
          } else {
            x1 = sx + ss;
            y1 = sy + ss;
            x2 = sx;
            y2 = sy;
          }
          spiralD += (i === 0 ? `M${x1} ${y1}` : "") + ` A${ss} ${ss} 0 0 1 ${x2} ${y2}`;
        });
        if (spiralD) {
          ctx.shape(layer, "path", {
            d: spiralD,
            fill: "none",
            stroke: "var(--m-gold-ink)",
            "stroke-width": 3,
            "stroke-linecap": "round",
          });
        }

        ctx.shape(layer, "rect", { x: 406, y: 38, width: 206, height: 262, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
        ctx.shape(layer, "text", { x: 509, y: 74, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Fibonacci Tiles");
        ctx.shape(layer, "text", { x: 509, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, fibs.join(", "));
        const ratio = n >= 2 ? (fibs[n - 1] / fibs[n - 2]).toFixed(4) : "—";
        ctx.shape(layer, "text", { x: 509, y: 158, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-gold-ink)" }, `Ratio: ${ratio}`);
        ctx.shape(layer, "text", { x: 509, y: 186, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Golden φ ≈ 1.6180");

        ctx.status(`F_${n} = ${fibs[n - 1]}, consecutive ratio → ${ratio}.`, "good");
        addReadout(ctx, [
          ["Terms", n],
          [`F_${n}`, fibs[n - 1], "var(--m-blue-ink)"],
          ["F_n / F_{n-1}", ratio, "var(--m-gold-ink)"],
        ]);
      }

      // Bottom n-handle track
      ctx.shape(layer, "line", { x1: barX0, y1: barY, x2: barX1, y2: barY, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      const hx = barX0 + ((n - 1) / (maxN - 1)) * (barX1 - barX0);
      moveHandle(nHandle, hx, barY);
    }

    const seqGroup = ctx.chipGroup(
      [
        ["triangular", "Triangular T_n"],
        ["square", "Square S_n"],
        ["fibonacci", "Fibonacci F_n"],
      ],
      "triangular",
      (v) => {
        mode = v;
        render();
      },
    );
    ctx.controls.append(seqGroup);
    ctrlRow(ctx, [
      ctx.btn("−1 Term", () => {
        n = Math.max(1, n - 1);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+1 Term", () => {
        n = Math.min(mode === "fibonacci" ? 8 : 10, n + 1);
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 9. ug: Modular Clock Arithmetic
  function mountModularClock(ctx) {
    let mod = 12;
    let a = 5;
    let b = 4;
    let op = "add"; // add | mul | pow

    const svg = ctx.svg("Modular clock arithmetic", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 204;
    const cy = 200;
    const R = 132;

    const posOuter = (k) => {
      const ang = (k / mod) * 2 * Math.PI - Math.PI / 2;
      return { x: cx + (R + 28) * Math.cos(ang), y: cy + (R + 28) * Math.sin(ang) };
    };

    const aHandle = ctx.handle(handleLayer, cx, cy - (R + 28), {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag clock hand for value a" },
      onDrag: {
        onMove: (px, py) => {
          let ang = Math.atan2(py - cy, px - cx) + Math.PI / 2;
          if (ang < 0) ang += 2 * Math.PI;
          const next = Math.round((ang / (2 * Math.PI)) * mod) % mod;
          if (next !== a) {
            a = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function modPow(base, exp, m) {
      let res = 1 % m;
      let cur = ((base % m) + m) % m;
      let e = exp;
      while (e > 0) {
        if (e & 1) res = (res * cur) % m;
        cur = (cur * cur) % m;
        e >>= 1;
      }
      return res;
    }

    function render() {
      layer.replaceChildren();
      a = ((a % mod) + mod) % mod;

      ctx.shape(layer, "circle", { cx, cy, r: R + 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 2 });
      ctx.shape(layer, "circle", { cx, cy, r: R - 26, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)", "stroke-width": 1.2 });

      const posOf = (k) => {
        const ang = (k / mod) * 2 * Math.PI - Math.PI / 2;
        return { x: cx + (R - 4) * Math.cos(ang), y: cy + (R - 4) * Math.sin(ang) };
      };

      // Trace path around clock
      const pts = [];
      let res = 0;
      if (op === "add") {
        let cur = a;
        pts.push(cur);
        for (let i = 0; i < b; i++) {
          cur = (cur + 1) % mod;
          pts.push(cur);
        }
        res = (a + b) % mod;
      } else if (op === "mul") {
        let cur = 0;
        pts.push(cur);
        for (let i = 0; i < b; i++) {
          cur = (cur + a) % mod;
          pts.push(cur);
        }
        res = (a * b) % mod;
      } else {
        let cur = 1 % mod;
        pts.push(cur);
        for (let i = 0; i < b; i++) {
          cur = (cur * a) % mod;
          pts.push(cur);
        }
        res = modPow(a, b, mod);
      }

      // Draw chords
      for (let i = 0; i < pts.length - 1; i++) {
        const p1 = posOf(pts[i]);
        const p2 = posOf(pts[i + 1]);
        ctx.shape(layer, "line", {
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
          stroke: op === "add" ? "var(--m-blue)" : op === "mul" ? "var(--m-orange)" : "var(--m-purple)",
          "stroke-width": 2.8,
          opacity: 0.72,
        });
      }

      for (let k = 0; k < mod; k++) {
        const p = posOf(k);
        const isRes = k === res;
        const isA = k === a;
        const node = ctx.shape(layer, "g", { class: "m-clickable" });
        ctx.shape(node, "circle", {
          cx: p.x,
          cy: p.y,
          r: isRes ? 17 : 14,
          fill: isRes ? "var(--m-green-fill)" : isA ? "var(--m-blue-fill)" : "var(--m-svg-card)",
          stroke: isRes ? "var(--m-green)" : isA ? "var(--m-blue)" : "var(--m-svg-axis)",
          "stroke-width": 2,
        });
        ctx.shape(
          node,
          "text",
          {
            x: p.x,
            y: p.y + 5,
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 900,
            fill: isRes || isA ? "var(--m-tile-ink)" : "var(--m-svg-ink)",
          },
          String(k),
        );
        node.onclick = () => {
          a = k;
          ctx.sfx.pop();
          render();
        };
      }

      const ha = posOuter(a);
      const pa = posOf(a);
      ctx.shape(layer, "line", { x1: pa.x, y1: pa.y, x2: ha.x, y2: ha.y, stroke: "var(--m-blue)", "stroke-width": 2.5 });
      moveHandle(aHandle, ha.x, ha.y);

      // Right info card
      ctx.shape(layer, "rect", { x: 400, y: 46, width: 216, height: 308, rx: 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 1.6 });
      const expr = op === "add" ? `${a} + ${b}` : op === "mul" ? `${a} × ${b}` : `${a}^${b}`;
      ctx.shape(layer, "text", { x: 508, y: 92, "text-anchor": "middle", "font-size": 21, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${expr} ≡ ${res}`);
      ctx.shape(layer, "text", { x: 508, y: 120, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-blue-ink)" }, `(mod ${mod})`);

      const coprime = gcd(a, mod) === 1;
      let invTxt = "No inverse";
      if (coprime) {
        for (let x = 1; x < mod; x++) if ((a * x) % mod === 1) invTxt = `${a}⁻¹ ≡ ${x} (mod ${mod})`;
      }
      ctx.shape(layer, "text", { x: 508, y: 174, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: coprime ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, `gcd(${a}, ${mod}) = ${gcd(a, mod)}`);
      ctx.shape(layer, "text", { x: 508, y: 202, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-svg-ink)" }, invTxt);
      ctx.shape(layer, "text", { x: 508, y: 256, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Orbit steps:");
      ctx.shape(layer, "text", { x: 508, y: 278, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-ink)" }, pts.slice(0, 7).join(" → "));

      ctx.status(`${expr} ≡ ${res} (mod ${mod}).`, "good");
      addReadout(ctx, [
        ["Modulus m", mod],
        ["Expression", `${expr} (mod ${mod})`],
        ["Residue", res, "var(--m-green-ink)"],
        ["Inverse", invTxt],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["add", "+ Add"],
          ["mul", "× Multiply"],
          ["pow", "a^b Power"],
        ],
        "add",
        (v) => {
          op = v;
          render();
        },
      ),
    );
    ctx.controls.append(
      ctx.chipGroup(
        [
          ["5", "mod 5"],
          ["7", "mod 7"],
          ["8", "mod 8"],
          ["12", "mod 12"],
        ],
        "12",
        (v) => {
          mod = Number(v);
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 b", () => {
        b = Math.max(0, b - 1);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+1 b", () => {
        b = Math.min(12, b + 1);
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 10. ug: Multi-Base Abacus (Bases 2, 8, 10, 16)
  function mountBaseConverter(ctx) {
    let val = 42;
    let base = 2;

    const svg = ctx.svg("Multi-base binary and hexadecimal abacus", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 70;
    const barX1 = 570;
    const barY = 342;

    const valHandle = ctx.handle(handleLayer, barX0, barY, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag decimal value 0 to 255" },
      onDrag: {
        onMove: (px) => {
          const nv = clamp(Math.round(((px - barX0) / (barX1 - barX0)) * 255), 0, 255);
          if (nv !== val) {
            val = nv;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();

      // Top: 8 clickable binary bits (2^7 .. 2^0)
      ctx.shape(layer, "text", { x: 320, y: 34, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-svg-muted)" }, "Tap any Binary Bit (Base 2)");
      for (let i = 0; i < 8; i++) {
        const bitWeight = 1 << (7 - i);
        const on = (val & bitWeight) !== 0;
        const bx = 46 + i * 70;
        const by = 48;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Toggle bit ${bitWeight}` });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: 58,
          height: 76,
          rx: 12,
          fill: on ? "var(--m-blue-fill)" : "var(--m-svg-panel)",
          stroke: on ? "var(--m-blue)" : "var(--m-svg-line)",
          "stroke-width": 2,
        });
        ctx.shape(g, "text", { x: bx + 29, y: by + 34, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: on ? "var(--m-tile-ink)" : "var(--m-svg-ink)" }, on ? "1" : "0");
        ctx.shape(g, "text", { x: bx + 29, y: by + 60, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: on ? "var(--m-tile-sub-ink)" : "var(--m-svg-muted)" }, String(bitWeight));
        g.onclick = () => {
          val = val ^ bitWeight;
          ctx.sfx.pop();
          render();
        };
      }

      // Middle: Selected Base Conversion Panel
      ctx.shape(layer, "rect", { x: 36, y: 148, width: 568, height: 156, rx: 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 1.6 });
      const str = val.toString(base).toUpperCase().padStart(base === 2 ? 8 : 2, "0");
      const digits = str.split("");
      const cardW = Math.min(110, 536 / digits.length - 6);
      const startX = 320 - (digits.length * (cardW + 6) - 6) / 2;

      ctx.shape(layer, "text", { x: 320, y: 174, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--m-svg-ink)" }, `Base ${base} Positional Breakdown`);

      digits.forEach((d, idx) => {
        const power = digits.length - 1 - idx;
        const dx = startX + idx * (cardW + 6);
        ctx.shape(layer, "rect", { x: dx, y: 188, width: cardW, height: 96, rx: 12, fill: "var(--m-svg-card)", stroke: "var(--m-purple)", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: dx + cardW / 2, y: 234, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--m-purple-ink)" }, d);
        ctx.shape(layer, "text", { x: dx + cardW / 2, y: 266, "text-anchor": "middle", "font-size": digits.length >= 6 ? 10.5 : 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, `${base}^${power}=${Math.pow(base, power)}`);
      });

      // Bottom slider bar
      ctx.shape(layer, "line", { x1: barX0, y1: barY, x2: barX1, y2: barY, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      const hx = barX0 + (val / 255) * (barX1 - barX0);
      moveHandle(valHandle, hx, barY);

      ctx.status(`Decimal ${val} = 0b${val.toString(2)} = 0x${val.toString(16).toUpperCase()}.`, "good");
      addReadout(ctx, [
        ["Base 2 (Bin)", "0b" + val.toString(2).padStart(8, "0"), "var(--m-blue-ink)"],
        ["Base 8 (Oct)", "0o" + val.toString(8)],
        ["Base 10 (Dec)", val, "var(--m-green-ink)"],
        ["Base 16 (Hex)", "0x" + val.toString(16).toUpperCase().padStart(2, "0"), "var(--m-purple-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["2", "Base 2"],
          ["8", "Base 8"],
          ["10", "Base 10"],
          ["16", "Base 16"],
        ],
        "2",
        (v) => {
          base = Number(v);
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1", () => {
        val = clamp(val - 1, 0, 255);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+1", () => {
        val = clamp(val + 1, 0, 255);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("42", () => {
        val = 42;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("255", () => {
        val = 255;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 11. ms: Pythagorean Triples & Euclid's Formula
  function mountPythagoreanTriples(ctx) {
    let m = 2;
    let n = 1;

    const svg = ctx.svg("Pythagorean triples generator", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const lx0 = 46;
    const ly0 = 60;
    const step = 36; // m in 2..7 (6 cols), n in 1..6 (6 rows)
    const ptOf = (mm, nn) => ({ x: lx0 + (mm - 2) * step + 18, y: ly0 + (6 - nn) * step + 18 });

    const mnHandle = ctx.handle(handleLayer, ptOf(m, n).x, ptOf(m, n).y, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "★",
      pulse: true,
      attrs: { "aria-label": "Drag (m, n) generator lattice point" },
      onDrag: {
        onMove: (px, py) => {
          const nm = clamp(Math.round((px - lx0 - 18) / step + 2), 2, 7);
          const nn = clamp(Math.round(6 - (py - ly0 - 18) / step), 1, nm - 1);
          if (nm !== m || nn !== n) {
            m = nm;
            n = nn;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      n = clamp(n, 1, m - 1);
      const a = m * m - n * n;
      const b = 2 * m * n;
      const c = m * m + n * n;
      const primitive = gcd(m, n) === 1 && (m - n) % 2 === 1;

      // Left: (m, n) lattice grid
      ctx.shape(layer, "rect", { x: 24, y: 20, width: 258, height: 356, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 153, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Euclid Lattice (m > n ≥ 1)");

      for (let mm = 2; mm <= 7; mm++) {
        ctx.shape(layer, "text", { x: ptOf(mm, 1).x, y: 314, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--m-svg-muted)" }, `m=${mm}`);
        for (let nn = 1; nn < mm; nn++) {
          const p = ptOf(mm, nn);
          const prim = gcd(mm, nn) === 1 && (mm - nn) % 2 === 1;
          const dot = ctx.shape(layer, "circle", {
            cx: p.x,
            cy: p.y,
            r: 8,
            fill: prim ? "var(--m-green)" : "var(--m-amber-ink)",
            opacity: mm === m && nn === n ? 1 : 0.65,
            class: "m-clickable",
          });
          dot.onclick = () => {
            m = mm;
            n = nn;
            ctx.sfx.pop();
            render();
          };
        }
      }
      ctx.shape(layer, "text", { x: 153, y: 350, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-green-ink)" }, "Green = Primitive triple");

      // Right: Scaled Right Triangle
      ctx.shape(layer, "rect", { x: 300, y: 20, width: 316, height: 356, rx: 16, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      const scale = Math.min(210 / Math.max(a, b), 180 / Math.max(a, b));
      const tx0 = 350;
      const ty0 = 266;
      const wPx = b * scale;
      const hPx = a * scale;

      ctx.shape(layer, "polygon", {
        points: `${tx0},${ty0} ${tx0 + wPx},${ty0} ${tx0},${ty0 - hPx}`,
        fill: "var(--m-blue-soft)",
        stroke: "var(--m-blue)",
        "stroke-width": 3,
      });
      ctx.shape(layer, "rect", { x: tx0, y: ty0 - 14, width: 14, height: 14, fill: "none", stroke: "var(--m-blue)", "stroke-width": 2 });

      ctx.shape(layer, "text", { x: tx0 + wPx / 2, y: ty0 + 22, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--m-blue-ink)" }, `b = ${b}`);
      ctx.shape(layer, "text", { x: tx0 - 10, y: ty0 - hPx / 2, "text-anchor": "end", "font-size": 14, "font-weight": 900, fill: "var(--m-orange-ink)" }, `a = ${a}`);
      ctx.shape(layer, "text", { x: tx0 + wPx / 2 + 12, y: ty0 - hPx / 2 - 6, "font-size": 14, "font-weight": 900, fill: "var(--m-green-ink)" }, `c = ${c}`);

      ctx.shape(layer, "text", { x: 458, y: 318, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${a}² + ${b}² = ${c}²`);
      ctx.shape(layer, "text", { x: 458, y: 344, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-purple-ink)" }, `${a * a} + ${b * b} = ${c * c}`);

      const hp = ptOf(m, n);
      moveHandle(mnHandle, hp.x, hp.y);
      ctx.shape(
        layer,
        "text",
        {
          x: m >= 7 ? hp.x - 18 : hp.x + 18,
          y: hp.y + 22,
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "var(--m-blue-ink)",
        },
        "m,n",
      );

      ctx.status(`(m=${m}, n=${n}) → (${a}, ${b}, ${c}) — ${primitive ? "Primitive!" : "Scaled multiple."}`, primitive ? "good" : "");
      addReadout(ctx, [
        ["(m, n)", `(${m}, ${n})`],
        ["Triple (a, b, c)", `(${a}, ${b}, ${c})`, "var(--m-blue-ink)"],
        ["Status", primitive ? "Primitive" : `×${gcd(a, b)} Multiple`, primitive ? "var(--m-green-ink)" : "var(--m-orange-ink)"],
        ["Check", `${a * a + b * b} = ${c * c}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("(3, 4, 5)", () => {
        m = 2;
        n = 1;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("(5, 12, 13)", () => {
        m = 3;
        n = 2;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("(8, 15, 17)", () => {
        m = 4;
        n = 1;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 12. ms: Odd-Sum L-Gnomon Induction
  function mountInductionDomino(ctx) {
    let n = 4;
    let knocked = 4;
    let animTimers = [];

    function clearAnim() {
      while (animTimers.length) clearTimeout(animTimers.pop());
    }
    ctx.onCleanup(clearAnim);

    const svg = ctx.svg("Odd-sum L-gnomon induction and domino chain", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 36;
    const gy0 = 32;
    const cell = 24;

    const cornerHandle = ctx.handle(handleLayer, gx0 + n * cell, gy0 + n * cell, {
      color: "#6d28d9",
      r: 12,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag corner to grow n by n induction grid" },
      onDrag: {
        onMove: (px, py) => {
          const next = clamp(Math.round(Math.max(px - gx0, py - gy0) / cell), 1, 10);
          if (next !== n) {
            clearAnim();
            n = next;
            knocked = n;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const layerColors = [
      "var(--m-blue)",
      "var(--m-orange)",
      "var(--m-green)",
      "var(--m-purple)",
      "var(--m-gold)",
      "var(--m-red)",
    ];

    function render() {
      layer.replaceChildren();
      n = clamp(n, 1, 10);

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const k = Math.max(r, c);
          ctx.shape(layer, "rect", {
            x: gx0 + c * cell + 1.5,
            y: gy0 + r * cell + 1.5,
            width: cell - 3,
            height: cell - 3,
            rx: 4,
            fill: layerColors[k % layerColors.length],
            opacity: 0.88,
          });
        }
      }

      // Domino chain on right
      ctx.shape(layer, "rect", { x: 312, y: 26, width: 304, height: 262, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 464, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Domino Proof Chain");

      const dStep = 26;
      for (let k = 1; k <= 10; k++) {
        const dx = 332 + (k - 1) * dStep;
        const dy = 136;
        const active = k <= n;
        const fallen = k <= knocked && active;
        const tilt = fallen ? 24 : 0;
        const g = ctx.shape(layer, "g", {
          transform: `rotate(${tilt} ${dx} ${dy + 42})`,
          class: "m-clickable",
        });
        ctx.shape(g, "rect", {
          x: dx - 7,
          y: dy,
          width: 14,
          height: 44,
          rx: 3,
          fill: active ? layerColors[(k - 1) % layerColors.length] : "var(--m-svg-card)",
          stroke: "var(--m-svg-axis)",
          "stroke-width": 1.3,
          opacity: active ? 1 : 0.35,
        });
        ctx.shape(layer, "text", { x: dx, y: 204, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: active ? "var(--m-svg-ink)" : "var(--m-svg-muted)" }, String(k));
        g.onclick = () => {
          clearAnim();
          n = k;
          knocked = k;
          ctx.sfx.pop();
          render();
        };
      }

      const odds = Array.from({ length: n }, (_, i) => 2 * i + 1).join(" + ");
      ctx.shape(layer, "text", { x: 464, y: 244, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-blue-ink)" }, `Base P(1): 1 = 1²`);
      ctx.shape(layer, "text", { x: 464, y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-purple-ink)" }, `Step: ${n - 1}² + ${2 * n - 1} = ${n}²`);

      ctx.shape(layer, "rect", { x: 36, y: 318, width: 580, height: 54, rx: 14, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 326, y: 351, "text-anchor": "middle", "font-size": n <= 7 ? 16 : 13.5, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${odds} = ${n}² = ${n * n}`);

      moveHandle(cornerHandle, gx0 + n * cell, gy0 + n * cell);
      ctx.status(`Adding the ${n}th odd gnomon (${2 * n - 1}) completes ${n}×${n} = ${n * n}.`, "good");
      addReadout(ctx, [
        ["Step n", n],
        ["Latest Odd", 2 * n - 1, "var(--m-orange-ink)"],
        ["Total Tiles", `${n}² = ${n * n}`, "var(--m-green-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("−1", () => {
        clearAnim();
        n = Math.max(1, n - 1);
        knocked = n;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+1 Gnomon", () => {
        clearAnim();
        n = Math.min(10, n + 1);
        knocked = n;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Topple Chain", () => {
        clearAnim();
        knocked = 0;
        ctx.sfx.whoosh();
        render();
        for (let k = 1; k <= n; k++) {
          animTimers.push(
            setTimeout(() => {
              knocked = k;
              ctx.sfx.pop();
              render();
            }, k * 90),
          );
        }
      }),
    ]);

    render();
  }

  // 13. phd: p-adic Ruler & Valuation v_p(n)
  function mountPAdicRuler(ctx) {
    let p = 2;
    let xVal = 24;
    let yVal = 8;

    const svg = ctx.svg("p-adic valuation ruler", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const rx0 = 42;
    const rx1 = 604;
    const baseY = 250;
    const xOf = (k) => rx0 + ((k - 1) / 31) * (rx1 - rx0);
    const valOf = (px) => clamp(Math.round(1 + ((px - rx0) / (rx1 - rx0)) * 31), 1, 32);

    const xHandle = ctx.handle(handleLayer, xOf(xVal), baseY + 28, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag number x along p-adic ruler" },
      onDrag: {
        onMove: (px) => {
          const nv = valOf(px);
          if (nv !== xVal) {
            xVal = nv;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const yHandle = ctx.handle(handleLayer, xOf(yVal), baseY + 70, {
      color: "#ea580c",
      r: 13,
      hitR: 24,
      label: "y",
      attrs: { "aria-label": "Drag number y along p-adic ruler" },
      onDrag: {
        onMove: (px) => {
          const nv = valOf(px);
          if (nv !== yVal) {
            yVal = nv;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function vp(n, prime) {
      if (n === 0) return Infinity;
      let k = Math.abs(Math.trunc(n));
      let count = 0;
      while (k % prime === 0) {
        count++;
        k /= prime;
      }
      return count;
    }

    function padicStr(v, prime) {
      if (!Number.isFinite(v)) return "0";
      if (v === 0) return "1";
      return `1/${Math.pow(prime, v)}`;
    }

    function render() {
      layer.replaceChildren();

      ctx.shape(layer, "rect", { x: 24, y: 18, width: 592, height: 60, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      const diff = Math.abs(xVal - yVal);
      const vd = vp(diff, p);
      const distStr = padicStr(vd, p);
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 55, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" },
        `|${xVal} − ${yVal}|_${p} = ${distStr}   (v_${p}(${diff}) = ${Number.isFinite(vd) ? vd : "∞"})`,
      );

      ctx.shape(layer, "line", { x1: rx0 - 10, y1: baseY, x2: rx1 + 10, y2: baseY, stroke: "var(--m-svg-axis)", "stroke-width": 2.5 });

      for (let k = 1; k <= 32; k++) {
        const kx = xOf(k);
        const v = vp(k, p);
        const h = 16 + v * 26;
        const isX = k === xVal;
        const isY = k === yVal;
        ctx.shape(layer, "line", {
          x1: kx,
          y1: baseY,
          x2: kx,
          y2: baseY - h,
          stroke: isX ? "var(--m-blue)" : isY ? "var(--m-orange)" : v > 0 ? "var(--m-purple)" : "var(--m-svg-line)",
          "stroke-width": isX || isY ? 5.5 : 3,
          "stroke-linecap": "round",
        });
        if (k % 4 === 0 || k === 1 || isX || isY) {
          ctx.shape(
            layer,
            "text",
            {
              x: kx,
              y: baseY - h - 7,
              "text-anchor": "middle",
              "font-size": 10.5,
              "font-weight": isX || isY ? 900 : 700,
              fill: isX ? "var(--m-blue-ink)" : isY ? "var(--m-orange-ink)" : "var(--m-svg-ink)",
            },
            String(k),
          );
        }
      }

      // Track rails and labels for x and y handles
      ctx.shape(layer, "text", { x: 20, y: baseY + 33, "font-size": 13, "font-weight": 900, fill: "var(--m-blue-ink)" }, "x:");
      ctx.shape(layer, "line", { x1: rx0, y1: baseY + 28, x2: rx1, y2: baseY + 28, stroke: "var(--m-svg-line)", "stroke-width": 5, "stroke-linecap": "round" });

      ctx.shape(layer, "text", { x: 20, y: baseY + 75, "font-size": 13, "font-weight": 900, fill: "var(--m-orange-ink)" }, "y:");
      ctx.shape(layer, "line", { x1: rx0, y1: baseY + 70, x2: rx1, y2: baseY + 70, stroke: "var(--m-svg-line)", "stroke-width": 5, "stroke-linecap": "round" });

      moveHandle(xHandle, xOf(xVal), baseY + 28);
      moveHandle(yHandle, xOf(yVal), baseY + 70);

      const vx = vp(xVal, p);
      ctx.status(`In ℚ_${p}, ${xVal} and ${yVal} sit distance ${distStr} apart!`, vd >= 2 ? "good" : "");
      addReadout(ctx, [
        ["Prime p", p, "var(--m-purple-ink)"],
        [`|${xVal}|_${p}`, padicStr(vx, p), "var(--m-blue-ink)"],
        [`|${yVal}|_${p}`, padicStr(vp(yVal, p), p), "var(--m-orange-ink)"],
        [`|x − y|_${p}`, distStr, "var(--m-green-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["2", "p = 2"],
          ["3", "p = 3"],
          ["5", "p = 5"],
        ],
        "2",
        (v) => {
          p = Number(v);
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("24 vs 8 (Close!)", () => {
        p = 2;
        xVal = 24;
        yVal = 8;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("24 vs 25 (Far!)", () => {
        p = 2;
        xVal = 24;
        yVal = 25;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 14. phd: Prime Counting π(x) vs x / ln x
  function mountPrimeCounting(ctx) {
    let xMaxVal = 30;
    let showGaps = true;

    const svg = ctx.svg("Prime counting function pi(x) vs x over ln x", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const px0 = 60;
    const px1 = 604;
    const py0 = 32;
    const py1 = 306;
    const xOf = (x) => px0 + ((x - 2) / 58) * (px1 - px0);
    const yOf = (y) => py1 - (y / 22) * (py1 - py0);

    const xHandle = ctx.handle(handleLayer, xOf(xMaxVal), py1, {
      color: "#0f7657",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag upper bound x from 2 to 60" },
      onDrag: {
        onMove: (px) => {
          const nx = clamp(Math.round(2 + ((px - px0) / (px1 - px0)) * 58), 2, 60);
          if (nx !== xMaxVal) {
            xMaxVal = nx;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function piOf(n) {
      let c = 0;
      for (let k = 2; k <= n; k++) if (isPrime(k)) c++;
      return c;
    }

    // Offset logarithmic integral ∫₂ˣ dt / ln(t) via trapezoid rule (continuous: 0 at x=2)
    function liApprox(x) {
      if (x <= 2) return 0;
      const steps = 40;
      const h = (x - 2) / steps;
      let sum = 0;
      for (let i = 0; i <= steps; i++) {
        const t = 2 + i * h;
        const w = i === 0 || i === steps ? 0.5 : 1;
        sum += w / Math.log(t);
      }
      return sum * h;
    }

    function render() {
      layer.replaceChildren();

      ctx.shape(layer, "rect", { x: px0, y: py0, width: px1 - px0, height: py1 - py0, rx: 8, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });

      // Grid lines
      for (let y = 5; y <= 20; y += 5) {
        ctx.shape(layer, "line", { x1: px0, y1: yOf(y), x2: px1, y2: yOf(y), stroke: "var(--m-svg-line)", "stroke-dasharray": "4 4" });
        ctx.shape(layer, "text", { x: px0 - 10, y: yOf(y) + 4, "text-anchor": "end", "font-size": 11.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, String(y));
      }
      for (let x = 10; x <= 60; x += 10) {
        ctx.shape(layer, "line", { x1: xOf(x), y1: py0, x2: xOf(x), y2: py1, stroke: "var(--m-svg-line)", "stroke-dasharray": "4 4" });
        ctx.shape(layer, "text", { x: xOf(x), y: py1 + 20, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, String(x));
      }

      // Exact staircase π(t) up to xMaxVal
      let stepD = `M${xOf(2)} ${yOf(0)}`;
      let curCount = 0;
      const primesUpTo = [];
      for (let k = 2; k <= xMaxVal; k++) {
        if (isPrime(k)) {
          stepD += ` L${xOf(k)} ${yOf(curCount)}`;
          curCount++;
          stepD += ` L${xOf(k)} ${yOf(curCount)}`;
          primesUpTo.push(k);
        } else if (k === xMaxVal) {
          stepD += ` L${xOf(k)} ${yOf(curCount)}`;
        }
      }
      ctx.shape(layer, "path", { d: stepD, fill: "none", stroke: "var(--m-green)", "stroke-width": 3 });

      // Smooth x / ln(x)
      let gaussD = "";
      let liD = "";
      for (let k = 2; k <= xMaxVal; k++) {
        const gVal = k / Math.log(k);
        const lVal = liApprox(k);
        gaussD += (k === 2 ? "M" : " L") + `${xOf(k).toFixed(1)} ${yOf(clamp(gVal, 0, 22)).toFixed(1)}`;
        liD += (k === 2 ? "M" : " L") + `${xOf(k).toFixed(1)} ${yOf(clamp(lVal, 0, 22)).toFixed(1)}`;
      }
      ctx.shape(layer, "path", { d: gaussD, fill: "none", stroke: "var(--m-blue)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "path", { d: liD, fill: "none", stroke: "var(--m-purple)", "stroke-width": 2.2, "stroke-dasharray": "2 4" });

      if (showGaps) {
        for (let i = 1; i < primesUpTo.length; i++) {
          const gap = primesUpTo[i] - primesUpTo[i - 1];
          const gx = xOf(primesUpTo[i]);
          ctx.shape(layer, "rect", {
            x: gx - 3,
            y: 368 - gap * 4.5,
            width: 6,
            height: gap * 4.5,
            rx: 2,
            fill: "var(--m-orange)",
          });
        }
        ctx.shape(layer, "text", { x: px0, y: 386, "font-size": 11.5, "font-weight": 800, fill: "var(--m-orange-ink)" }, "Prime gaps (p_{k+1} − p_k)");
      }

      // Legend
      ctx.shape(layer, "text", { x: 80, y: 54, "font-size": 13, "font-weight": 900, fill: "var(--m-green-ink)" }, "— π(x) exact");
      ctx.shape(layer, "text", { x: 184, y: 54, "font-size": 13, "font-weight": 900, fill: "var(--m-blue-ink)" }, "-- x / ln x");
      ctx.shape(layer, "text", { x: 280, y: 54, "font-size": 13, "font-weight": 900, fill: "var(--m-purple-ink)" }, "·· Li(x)");

      moveHandle(xHandle, xOf(xMaxVal), py1);

      const piX = piOf(xMaxVal);
      const gaussX = xMaxVal / Math.log(xMaxVal);
      const liX = liApprox(xMaxVal);
      const ratio = gaussX > 0 ? piX / gaussX : 1;

      ctx.status(`Up to ${xMaxVal}: π(${xMaxVal}) = ${piX} primes, x/ln(x) ≈ ${gaussX.toFixed(2)}.`, "good");
      addReadout(ctx, [
        ["Bound x", xMaxVal],
        ["Exact π(x)", piX, "var(--m-green-ink)"],
        ["x / ln(x)", gaussX.toFixed(2), "var(--m-blue-ink)"],
        ["Li(x)", liX.toFixed(2), "var(--m-purple-ink)"],
        ["π(x) / (x/ln x)", ratio.toFixed(3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("−5 x", () => {
        xMaxVal = clamp(xMaxVal - 5, 2, 60);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+5 x", () => {
        xMaxVal = clamp(xMaxVal + 5, 2, 60);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn(showGaps ? "Gaps: ON" : "Gaps: OFF", (e) => {
        showGaps = !showGaps;
        e.currentTarget.textContent = showGaps ? "Gaps: ON" : "Gaps: OFF";
        ctx.sfx.whoosh();
        render();
      }, { pressed: showGaps, className: "m-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "numberblocks-playground",
      tier: "3-6",
      icon: "🧱",
      title: "Numberblocks Towers",
      prompt: "Stack two colorful towers and press Play to watch them hop together or take away!",
      speech: {
        en: "Stack two colorful towers and press Play to add or subtract!",
        fr: "Empile deux tours colorées et appuie sur Jouer pour additionner ou soustraire!",
        zh: "叠起两座彩色积木塔，按下播放键，看看它们合起来或拿走多少！",
        yue: "疊起兩座彩色積木塔，撳播放掣睇下佢哋加埋或者拎走幾多！",
      },
      biggerIdea: {
        summary:
          "Putting two towers side by side joins their blocks into a bigger sum. Taking blocks away leaves a smaller tower behind, and you can watch every hop along the number line below!",
        formula: "a + b = total   |   a − b = what is left  (0 ≤ b ≤ a)",
        note: "Addition and subtraction undo each other: if 3 + 2 = 5, then 5 − 2 = 3.",
      },
      mount: mountNumberblocks,
    },
    {
      id: "ten-frame-bonds",
      tier: "3-6",
      icon: "🔟",
      title: "Ten-Frame Number Bonds",
      prompt: "Tap tokens or drag the slider to split 10 or 20 into two friendly partner numbers!",
      speech: {
        en: "Tap tokens or drag the handle to split ten or twenty into number bonds!",
        fr: "Touche les jetons ou glisse la poignée pour partager dix ou vingt!",
        zh: "点一点圆片或拖动手柄，把十或二十分成一对好朋友数字！",
        yue: "撳下圓片或者拖隻手掣，將十或者二十拆成一對好朋友數字！",
      },
      biggerIdea: {
        summary:
          "Ten-frames show at a glance how many blue tokens and amber partner tokens fit together to fill a neat ten or twenty.",
        formula: "a + b = 10   or   a + b = 20",
        note: "Knowing partners of 10 makes adding across tens effortless in your head.",
      },
      mount: (ctx) => mountTenFrameBonds(wrapCtx(ctx)),
    },
    {
      id: "number-line-jumps",
      tier: "7-12",
      icon: "🐸",
      title: "Number Line & Negative Jumps",
      prompt: "Drag frog A and jump target B across zero to explore negative hops and skip-counting!",
      speech: {
        en: "Drag frog A and jump B past zero to explore negative numbers!",
        fr: "Fais glisser la grenouille A et le saut B sous zéro pour explorer les négatifs!",
        zh: "拖动青蛙A和跳跃目标B，跨过零点，探索负数和跳数！",
        yue: "拖動青蛙A同跳躍目標B，跨過零點，探索負數同跳數！",
      },
      biggerIdea: {
        summary:
          "Positive jumps hop right toward bigger numbers, while negative jumps hop left—right past zero into negative territory!",
        formula: "a + (−b) = a − b   |   a + k·b = repeated skip-jumps",
        note: "Every opposite pair (+b and −b) brings you right back where you started.",
      },
      mount: (ctx) => mountNumberLineJumps(wrapCtx(ctx)),
    },
    {
      id: "place-value-blocks",
      tier: "7-12",
      icon: "🏗️",
      title: "Place Value & Regrouping",
      prompt: "Add ones, tens, and hundreds—then Carry 10 small blocks into 1 big block or Borrow back!",
      speech: {
        en: "Bundle ten ones into one ten, or borrow one ten back into ten ones!",
        fr: "Regroupe dix unités en une dizaine, ou emprunte une dizaine en dix unités!",
        zh: "满十进一！把十个一捆成一个十，或者借一个十拆成十个一！",
        yue: "滿十進一！將十個一紮成一個十，或者借一個十拆返做十個一！",
      },
      biggerIdea: {
        summary:
          "Our base-10 system packs ten ones into a tidy ten-rod and ten ten-rods into a hundred-flat so big numbers stay easy to read.",
        formula: "10 × 1 = 10   |   10 × 10 = 100   |   Value = 100H + 10T + O",
        note: "Carrying and borrowing never change the total number of blocks—only how they are bundled!",
      },
      mount: (ctx) => mountPlaceValueBlocks(wrapCtx(ctx)),
    },
    {
      id: "multiplication-arrays",
      tier: "7-12",
      icon: "🟦",
      title: "Multiplication Arrays & Area Split",
      prompt: "Drag the corner handle to stretch the tile rectangle, and split Tens & Ones to multiply fast!",
      speech: {
        en: "Drag the corner to resize the grid and split tens and ones!",
        fr: "Fais glisser le coin pour agrandir le rectangle et séparer dizaines et unités!",
        zh: "拖动角落手柄改变阵列大小，把十位和个位拆开相乘！",
        yue: "拖動角落手掣改變陣列大細，將十位同個位拆開嚟乘！",
      },
      biggerIdea: {
        summary:
          "Chopping a big rectangle along a clean 10-line breaks one hard multiplication into two or four friendly bite-sized rectangles.",
        formula: "r × (10 + c) = 10r + rc   |   (a + b)(c + d) = ac + ad + bc + bd",
        note: "This area picture is the distributive law—the same rule behind algebra FOIL!",
      },
      mount: (ctx) => mountMultiplicationArrays(wrapCtx(ctx)),
    },
    {
      id: "factor-rectangles",
      tier: "7-12",
      icon: "🧩",
      title: "Factor Rectangles & Primes",
      prompt: "Drag width w to pack all N squares into a clean rectangle. Which numbers only work as 1 × N?",
      speech: {
        en: "Drag the width to tile every square cleanly—spot primes with only one rectangle!",
        fr: "Fais glisser la largeur pour former des rectangles parfaits et repérer les nombres premiers!",
        zh: "拖动宽度w来拼出整整齐齐的长方形，找出只能排成一行的质数！",
        yue: "拖動闊度w嚟砌出整齊嘅長方形，搵出只可以排成一行嘅質數！",
      },
      biggerIdea: {
        summary:
          "Composite numbers like 12 build many shapes (1×12, 2×6, 3×4). Prime numbers like 7 and 11 refuse every rectangle except a skinny 1×N strip!",
        formula: "N = w × q + r   (w divides N ⟺ r = 0)",
        note: "Primes are the indivisible building bricks of every whole number.",
      },
      mount: (ctx) => mountFactorRectangles(wrapCtx(ctx)),
    },
    {
      id: "prime-sieve-eratosthenes",
      tier: "hs",
      icon: "🕸️",
      title: "Prime Sieve of Eratosthenes",
      prompt: "Tap 2, 3, 5, and 7 to sweep all their multiples off the 100-chart and uncover every prime!",
      speech: {
        en: "Sweep out multiples of 2, 3, 5, and 7 to uncover every prime up to 100!",
        fr: "Élimine les multiples de 2, 3, 5 et 7 pour révéler tous les nombres premiers!",
        zh: "划掉2、3、5、7的倍数，用埃拉托色尼筛法找出100以内的全部质数！",
        yue: "劃走2、3、5、7嘅倍數，用埃拉托斯特尼篩法搵出100以內所有質數！",
      },
      biggerIdea: {
        summary:
          "Instead of testing every number one by one, Eratosthenes sifted multiples like flour through a sieve—leaving pure primes shining behind.",
        formula: "Every composite n ≤ N has a prime factor p ≤ √N  (√100 = 10)",
        note: "Because the next prime 11 satisfies 11² = 121 > 100, sweeping up to 7 guarantees all remaining numbers are prime.",
      },
      mount: (ctx) => mountPrimeSieve(wrapCtx(ctx)),
    },
    {
      id: "sequences-figurate",
      tier: "hs",
      icon: "🐚",
      title: "Figurate Sums & Fibonacci Spiral",
      prompt: "Switch between Triangular dots, Square shells, and Fibonacci tiles—drag n to see shapes sum!",
      speech: {
        en: "Explore triangular numbers, square shells, and the Fibonacci golden ratio!",
        fr: "Explore les nombres triangulaires, carrés et la spirale de Fibonacci!",
        zh: "探索三角形数、正方形数和斐波那契黄金螺线！",
        yue: "探索三角形數、正方形數同斐波那契黃金螺線！",
      },
      biggerIdea: {
        summary:
          "Numbers have secret geometry! Stacking rows makes triangles, wrapping L-layers builds squares, and tiling previous squares spirals toward the golden ratio.",
        formula: "T_n = n(n+1)/2   |   S_n = n² = T_{n-1} + T_n   |   F_{n+1}/F_n → φ ≈ 1.618",
        note: "Visual proofs turn algebra summations into patterns you can see at once.",
      },
      mount: (ctx) => mountSequencesFigurate(wrapCtx(ctx)),
    },
    {
      id: "modular-clock-arithmetic",
      tier: "ug",
      icon: "🕰️",
      title: "Modular Clock Arithmetic",
      prompt: "Drag clock hand a and switch between +, ×, and a^b to watch star orbits wrap around mod m!",
      speech: {
        en: "Wrap sums, products, and powers around a modular clock!",
        fr: "Enroule sommes, produits et puissances sur une horloge modulaire!",
        zh: "把加法、乘法和幂运算绕在同余时钟上，观察美丽的星形轨道！",
        yue: "將加法、乘法同次方繞喺同餘時鐘上面，睇下靚靚嘅星形軌道！",
      },
      biggerIdea: {
        summary:
          "Clock arithmetic wraps integers onto a circle of m hours. When a shares no factor with m, stepping by a visits every hour and has a unique multiplicative inverse!",
        formula: "a ≡ r (mod m)   |   ∃ a⁻¹ (mod m) ⟺ gcd(a, m) = 1",
        note: "Modular arithmetic powers cryptography, calendar math, and hash tables.",
      },
      mount: (ctx) => mountModularClock(wrapCtx(ctx)),
    },
    {
      id: "base-converter-abacus",
      tier: "ug",
      icon: "🧮",
      title: "Multi-Base Abacus (2, 8, 10, 16)",
      prompt: "Flip binary bits or drag the slider to watch one number wear Base 2, 8, 10, and 16 outfits!",
      speech: {
        en: "Flip bits and switch between binary, octal, decimal, and hexadecimal!",
        fr: "Bascule les bits pour voir le même nombre en base 2, 8, 10 et 16!",
        zh: "拨动二进制开关，实时比较二进制、八进制、十进制和十六进制！",
        yue: "撥動二進制開關，即時比較二進制、八進制、十進制同十六進制！",
      },
      biggerIdea: {
        summary:
          "The number itself stays identical—only the grouping size changes! Computers speak Base 2 (bits) and group 4 bits neatly into one Hex digit (Base 16).",
        formula: "N = Σ d_k · b^k   |   1 Hex digit = 4 Binary bits (2⁴ = 16)",
        note: "Notice how toggling the left 4 bits only changes the left Hex digit!",
      },
      mount: (ctx) => mountBaseConverter(wrapCtx(ctx)),
    },
    {
      id: "pythagorean-triples-lattice",
      tier: "ms",
      icon: "📐",
      title: "Pythagorean Triples & Euclid's Formula",
      prompt: "Drag (m, n) on Euclid's integer lattice to generate exact right-triangle triples a² + b² = c²!",
      speech: {
        en: "Drag m and n on Euclid's lattice to generate whole-number right triangles!",
        fr: "Fais glisser m et n pour générer des triplets pythagoriciens exacts!",
        zh: "在欧几里得格点上拖动(m, n)，生成整数勾股数直角三角形！",
        yue: "喺歐幾里得格點上拖動(m, n)，生成整數畢氏三元數直角三角形！",
      },
      biggerIdea: {
        summary:
          "Every primitive whole-number right triangle comes from picking two integers m > n and squaring the complex number (m + ni)²!",
        formula: "a = m² − n²,  b = 2mn,  c = m² + n²   ⇒   a² + b² = c²",
        note: "Primitive triples appear when gcd(m, n) = 1 and m − n is odd.",
      },
      mount: (ctx) => mountPythagoreanTriples(wrapCtx(ctx)),
    },
    {
      id: "induction-domino-sum",
      tier: "ms",
      icon: "🔷",
      title: "Odd-Sum L-Gnomon Induction",
      prompt: "Drag the corner handle to wrap another odd L-layer and knock down the domino proof chain!",
      speech: {
        en: "Wrap odd L-layers into squares to see mathematical induction in action!",
        fr: "Ajoute des couches impaires en L pour voir la récurrence faire tomber les dominos!",
        zh: "加上一层层L形奇数块，看数学归纳法像多米诺骨牌一样成立！",
        yue: "加多一層層L形奇數塊，睇下數學歸納法點樣好似骨牌咁推落去！",
      },
      biggerIdea: {
        summary:
          "Mathematical induction proves infinitely many cases in two steps: knock over the first domino P(1), and show every domino k pushes k + 1!",
        formula: "P(1): 1 = 1²   |   P(k) ⇒ P(k+1): k² + (2k + 1) = (k + 1)²",
        note: "Each new L-shaped gnomon adds k on top, k on the side, plus 1 corner tile = 2k + 1.",
      },
      mount: (ctx) => mountInductionDomino(wrapCtx(ctx)),
    },
    {
      id: "p-adic-valuation-bars",
      tier: "phd",
      icon: "🔬",
      title: "p-adic Ruler & Valuation v_p(n)",
      prompt: "Pick prime p and drag x and y to measure how deeply p divides their difference |x − y|_p!",
      speech: {
        en: "Measure p-adic proximity—where dividing by higher powers of p makes numbers closer!",
        fr: "Mesure la distance p-adique où la divisibilité par p^k rapproche les nombres!",
        zh: "选择素数p，拖动x和y，测量p进赋值与超度量距离！",
        yue: "揀素數p，拖動x同y，量度p進賦值同超度量距離！",
      },
      biggerIdea: {
        summary:
          "In the p-adic world, two numbers are close when their difference is divisible by a huge power of p—making 8 and 24 much closer 2-adically than 24 and 25!",
        formula: "v_p(n) = max{k : p^k | n}   |   |x − y|_p = p^{−v_p(x−y)}",
        note: "The strong triangle inequality |x + y|_p ≤ max(|x|_p, |y|_p) makes every triangle isosceles!",
      },
      mount: (ctx) => mountPAdicRuler(wrapCtx(ctx)),
    },
    {
      id: "prime-counting-staircase",
      tier: "phd",
      icon: "📈",
      title: "Prime Counting π(x) vs x / ln x",
      prompt: "Drag x across 2..60 to compare the jagged prime staircase π(x) with Gauss's smooth x / ln x!",
      speech: {
        en: "Compare the jagged prime counting staircase with Gauss's smooth x over ln x!",
        fr: "Compare l'escalier des nombres premiers π(x) à la courbe lisse x / ln x!",
        zh: "拖动x从2到60，比较素数阶梯函数π(x)与x除以ln(x)的光滑逼近！",
        yue: "拖動x由2到60，比較質數階梯函數π(x)同x除以ln(x)嘅光滑逼近！",
      },
      biggerIdea: {
        summary:
          "Individual primes jump unpredictably, yet from afar their density thins out cleanly like 1 / ln(x)—the celebrated Prime Number Theorem.",
        formula: "π(x) ~ x / ln(x) ~ Li(x) = ∫₂ˣ dt / ln(t)   as x → ∞",
        note: "Hadamard and de la Vallée Poussin proved this in 1896 using zeros of the Riemann zeta function.",
      },
      mount: (ctx) => mountPrimeCounting(wrapCtx(ctx)),
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "math",
    title: "Number Playground",
    icon: "🔢",
    subtitle: "From stacking towers to prime staircases",
    help: "Tap or drag handles directly on the stage to explore arithmetic, place value, arrays, primes, modular clocks, and number theory from ages 3 to PhD.",
    chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
