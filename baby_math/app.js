/* Number Playground — 68 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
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
    if (window.StemEngines?.common?.readout) {
      window.StemEngines.common.readout(ctx, rows);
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

  function extGcd(a, b) {
    let oldR = Math.trunc(a), r = Math.trunc(b);
    let oldS = 1, s = 0;
    let oldT = 0, t = 1;
    while (r !== 0) {
      const q = Math.trunc(oldR / r);
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
      [oldT, t] = [t, oldT - q * t];
    }
    if (oldR < 0) return { g: -oldR, x: -oldS, y: -oldT };
    return { g: oldR, x: oldS, y: oldT };
  }

  function isPrime(n) {
    const k = Math.trunc(n);
    if (k < 2) return false;
    for (let d = 2; d * d <= k; d++) if (k % d === 0) return false;
    return true;
  }

  function modPow(base, exp, m) {
    if (m <= 1) return 0;
    let res = 1;
    let cur = ((Math.trunc(base) % m) + m) % m;
    let e = Math.max(0, Math.trunc(exp));
    while (e > 0) {
      if (e & 1) res = (res * cur) % m;
      cur = (cur * cur) % m;
      e >>= 1;
    }
    return res;
  }

  function eulerPhi(n) {
    let k = Math.max(1, Math.trunc(n));
    let result = k;
    let p = 2;
    let temp = k;
    while (p * p <= temp) {
      if (temp % p === 0) {
        while (temp % p === 0) temp /= p;
        result -= Math.trunc(result / p);
      }
      p++;
    }
    if (temp > 1) result -= Math.trunc(result / temp);
    return result;
  }

  function mobius(n) {
    let k = Math.trunc(n);
    if (k <= 0) return 0;
    if (k === 1) return 1;
    let primeCount = 0;
    for (let p = 2; p * p <= k; p++) {
      if (k % p === 0) {
        k /= p;
        if (k % p === 0) return 0;
        primeCount++;
      }
    }
    if (k > 1) primeCount++;
    return primeCount % 2 === 0 ? 1 : -1;
  }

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

  let audioCtx = null;
  function playTone(freq, duration = 0.28, delay = 0) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(clamp(freq, 80, 2000), now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {}
  }

  window.BabyMathKit = {
    clamp,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    gcd,
    extGcd,
    isPrime,
    modPow,
    eulerPhi,
    mobius,
    vp,
    playTone,
  };

  // =========================================================================
  // UNIT 1 (3-6 · Ages 3–6): Counting, Towers & Number Bonds (Synchronous)
  // =========================================================================

  // 1.1: Numberblocks Towers (Preserves browser.cjs contract + synced 0-20 SVG line)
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

  // 1.2: Ten-Frame Number Bonds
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

  // 1.3: Rainbow Number Rods (Cuisenaire lengths)
  function mountCuisenaireRods(ctx) {
    let rodA = 4;
    let rodB = 3;
    const rodColors = [
      { bg: "#e2e8f0", ink: "#0f172a" },
      { bg: "#b91c1c", ink: "#ffffff" },
      { bg: "#c2410c", ink: "#ffffff" },
      { bg: "#facc15", ink: "#0f172a" },
      { bg: "#4ade80", ink: "#0f172a" },
      { bg: "#38bdf8", ink: "#0f172a" },
      { bg: "#4f46e5", ink: "#ffffff" },
      { bg: "#7e22ce", ink: "#ffffff" },
      { bg: "#f472b6", ink: "#0f172a" },
      { bg: "#475569", ink: "#ffffff" },
      { bg: "#0f766e", ink: "#ffffff" },
    ];

    const svg = ctx.svg("Rainbow Cuisenaire number rods", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 56;
    const unit = 42;
    const yA = 128;
    const yB = 184;

    const hA = ctx.handle(handleLayer, gx0 + rodA * unit, 108, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag first rod length" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - gx0) / unit), 1, 10 - rodB + 2);
          const capped = clamp(next, 1, Math.min(10, 12 - rodB));
          if (capped !== rodA) {
            rodA = capped;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const hB = ctx.handle(handleLayer, gx0 + (rodA + rodB) * unit, 246, {
      color: "#ea580c",
      r: 12,
      hitR: 24,
      label: "B",
      attrs: { "aria-label": "Drag second rod length" },
      onDrag: {
        onMove: (px) => {
          const total = clamp(Math.round((px - gx0) / unit), rodA + 1, 12);
          const nextB = clamp(total - rodA, 1, 10);
          if (nextB !== rodB) {
            rodB = nextB;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawSegmentedRod(x, y, len, styleObj, label) {
      ctx.shape(layer, "rect", {
        x,
        y,
        width: len * unit,
        height: 44,
        rx: 10,
        fill: styleObj.bg,
        stroke: "var(--m-svg-card)",
        "stroke-width": 2,
      });
      for (let i = 1; i < len; i++) {
        ctx.shape(layer, "line", {
          x1: x + i * unit,
          y1: y + 4,
          x2: x + i * unit,
          y2: y + 40,
          stroke: styleObj.ink === "#0f172a" ? "rgba(15,23,42,0.28)" : "rgba(255,255,255,0.45)",
          "stroke-width": 1.6,
        });
      }
      ctx.shape(
        layer,
        "text",
        {
          x: x + (len * unit) / 2,
          y: y + 29,
          "text-anchor": "middle",
          "font-size": 20,
          "font-weight": 900,
          fill: styleObj.ink,
        },
        label,
      );
    }

    function render() {
      layer.replaceChildren();
      const total = rodA + rodB;

      // Ruler ticks 0..12
      ctx.shape(layer, "rect", { x: 20, y: 26, width: 600, height: 262, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      for (let k = 0; k <= 12; k++) {
        const tx = gx0 + k * unit;
        ctx.shape(layer, "line", { x1: tx, y1: 42, x2: tx, y2: 264, stroke: "var(--m-svg-line)", "stroke-dasharray": k % 5 === 0 ? "none" : "3 3" });
        ctx.shape(layer, "text", { x: tx, y: 279, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--m-svg-muted)" }, String(k));
      }

      // Combined top bar
      drawSegmentedRod(gx0, 46, total, { bg: "#0f7657", ink: "#ffffff" }, `${total}`);
      // Rod A & Rod B end-to-end below
      drawSegmentedRod(gx0, yA, rodA, rodColors[rodA], `${rodA}`);
      drawSegmentedRod(gx0 + rodA * unit, yB, rodB, rodColors[rodB], `${rodB}`);

      // Guide stems to handles A and B
      ctx.shape(layer, "line", { x1: gx0 + rodA * unit, y1: 108, x2: gx0 + rodA * unit, y2: yA, stroke: "var(--m-blue)", "stroke-width": 2, "stroke-dasharray": "3 3" });
      ctx.shape(layer, "line", { x1: gx0 + total * unit, y1: yB + 44, x2: gx0 + total * unit, y2: 246, stroke: "var(--m-orange)", "stroke-width": 2, "stroke-dasharray": "3 3" });

      // Clickable 1..6 rod palette at bottom
      for (let k = 1; k <= 6; k++) {
        const bx = 56 + (k - 1) * 90;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Set rod A to ${k}` });
        ctx.shape(g, "rect", { x: bx, y: 312, width: 76, height: 52, rx: 12, fill: rodColors[k].bg, stroke: k === rodA ? "var(--ink)" : "var(--m-svg-card)", "stroke-width": k === rodA ? 3 : 1.5 });
        ctx.shape(g, "text", { x: bx + 38, y: 345, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: rodColors[k].ink }, String(k));
        g.onclick = () => {
          rodA = k;
          rodB = clamp(rodB, 1, 12 - rodA);
          ctx.sfx.pop();
          render();
        };
      }

      moveHandle(hA, gx0 + rodA * unit, 108);
      moveHandle(hB, gx0 + total * unit, 246);

      ctx.status(`Rod ${rodA} + Rod ${rodB} fits right under Rod ${total}!`, total === 10 ? "good" : "");
      addReadout(ctx, [
        ["First Rod", rodA],
        ["Second Rod", rodB],
        ["Total Length", `${rodA} + ${rodB} = ${total}`, "var(--m-green-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Make 10 (6+4)", () => { rodA = 6; rodB = 4; ctx.sfx.win(); render(); }),
      ctx.btn("Doubles (5+5)", () => { rodA = 5; rodB = 5; ctx.sfx.win(); render(); }),
      ctx.btn("Swap Rods", () => { [rodA, rodB] = [rodB, rodA]; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 1.4: Quick-Look Domino Dots (Subitizing 1..12)
  function mountSubitizingDots(ctx) {
    let leftDots = 4;
    let rightDots = 3;

    const svg = ctx.svg("Domino dot subitizing clusters", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const pipPos = {
      0: [],
      1: [[0.5, 0.5]],
      2: [[0.28, 0.28], [0.72, 0.72]],
      3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
      4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
      5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
      6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
    };

    const bx0 = 110;
    const bx1 = 530;
    const hSplit = ctx.handle(handleLayer, 320, 342, {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag to change right domino pips" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - bx0) / (bx1 - bx0)) * 6), 0, 6);
          if (next !== rightDots) {
            rightDots = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawDominoHalf(x, y, size, count, color, inkColor, onTap) {
      const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Domino half ${count}, tap to change` });
      ctx.shape(g, "rect", { x, y, width: size, height: size, rx: 22, fill: "var(--m-svg-card)", stroke: color, "stroke-width": 3.5 });
      for (const [px, py] of pipPos[count] || []) {
        ctx.shape(g, "circle", { cx: x + px * size, cy: y + py * size, r: 17, fill: color });
      }
      ctx.shape(g, "text", { x: x + size / 2, y: y + size + 30, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: inkColor }, String(count));
      g.onclick = onTap;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 48, y: 34, width: 544, height: 266, rx: 26, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: 320, y1: 52, x2: 320, y2: 282, stroke: "var(--m-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });

      drawDominoHalf(90, 60, 180, leftDots, "var(--m-blue)", "var(--m-blue-ink)", () => {
        leftDots = (leftDots + 1) % 7;
        ctx.sfx.pop();
        render();
      });
      drawDominoHalf(370, 60, 180, rightDots, "var(--m-orange)", "var(--m-orange-ink)", () => {
        rightDots = (rightDots + 1) % 7;
        ctx.sfx.pop();
        render();
      });

      ctx.shape(layer, "circle", { cx: 320, cy: 150, r: 30, fill: "var(--m-green-soft)", stroke: "var(--m-green)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 320, y: 159, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "var(--m-green-ink)" }, String(leftDots + rightDots));

      ctx.shape(layer, "line", { x1: bx0, y1: 342, x2: bx1, y2: 342, stroke: "var(--m-svg-line)", "stroke-width": 8, "stroke-linecap": "round" });
      moveHandle(hSplit, bx0 + (rightDots / 6) * (bx1 - bx0), 342);

      const sum = leftDots + rightDots;
      ctx.status(leftDots === rightDots ? `Double ${leftDots}! ${leftDots} + ${rightDots} = ${sum}.` : `${leftDots} dots and ${rightDots} dots make ${sum}!`, "good");
      addReadout(ctx, [
        ["Left Side", leftDots, "var(--m-blue-ink)"],
        ["Right Side", rightDots, "var(--m-orange-ink)"],
        ["All Dots", sum, "var(--m-green-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Double 3", () => { leftDots = 3; rightDots = 3; ctx.sfx.win(); render(); }),
      ctx.btn("Double 5", () => { leftDots = 5; rightDots = 5; ctx.sfx.win(); render(); }),
      ctx.btn("Roll Dice", () => {
        leftDots = 1 + Math.floor(Math.random() * 6);
        rightDots = 1 + Math.floor(Math.random() * 6);
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 1.5: Pond Lily-Pad Skip Hops (0..20)
  function mountSkipHopStones(ctx) {
    let stepSize = 2;
    let hops = 4;

    const svg = ctx.svg("Pond lily-pad skip hops", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 40;
    const x1 = 600;
    const padY = 258;
    const xOf = (n) => x0 + (n / 20) * (x1 - x0);

    const frogHandle = ctx.handle(handleLayer, xOf(hops * stepSize), padY - 34, {
      color: "#15803d",
      r: 15,
      hitR: 25,
      label: "🐸",
      pulse: true,
      attrs: { "aria-label": "Drag frog to choose number of hops" },
      onDrag: {
        onMove: (px) => {
          const val = clamp(Math.round(((px - x0) / (x1 - x0)) * 20), 0, 20);
          const maxHops = Math.floor(20 / stepSize);
          const nh = clamp(Math.round(val / stepSize), 1, maxHops);
          if (nh !== hops) {
            hops = nh;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const maxHops = Math.floor(20 / stepSize);
      hops = clamp(hops, 1, maxHops);
      const land = hops * stepSize;

      ctx.shape(layer, "rect", { x: 16, y: 20, width: 608, height: 356, rx: 22, fill: "var(--m-sky)", opacity: 0.45 });

      // Lily pads 0..20
      for (let i = 0; i <= 20; i++) {
        const px = xOf(i);
        const isHit = i > 0 && i <= land && i % stepSize === 0;
        const pad = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Pad ${i}` });
        ctx.shape(pad, "circle", {
          cx: px,
          cy: padY,
          r: isHit ? 14 : 11,
          fill: isHit ? "var(--m-green)" : i === 0 ? "var(--m-blue)" : "var(--m-svg-card)",
          stroke: "var(--m-green-ink)",
          "stroke-width": 1.6,
        });
        if (i % 2 === 0 || isHit || i === land) {
          ctx.shape(pad, "text", {
            x: px,
            y: padY + 32,
            "text-anchor": "middle",
            "font-size": 12,
            "font-weight": isHit ? 900 : 700,
            fill: isHit ? "var(--m-green-ink)" : "var(--m-svg-ink)",
          }, String(i));
        }
        pad.onclick = () => {
          if (i >= stepSize) {
            hops = clamp(Math.round(i / stepSize), 1, maxHops);
            ctx.sfx.pop();
            render();
          }
        };
      }

      // Rainbow hop arcs
      const arcColors = ["var(--m-orange)", "var(--m-blue)", "var(--m-purple)", "var(--m-green)", "var(--m-gold)"];
      for (let h = 0; h < hops; h++) {
        const a = xOf(h * stepSize);
        const b = xOf((h + 1) * stepSize);
        const peak = padY - Math.min(148, 42 + stepSize * 11);
        ctx.shape(layer, "path", {
          d: `M${a} ${padY - 8} Q${(a + b) / 2} ${peak} ${b} ${padY - 8}`,
          fill: "none",
          stroke: arcColors[h % arcColors.length],
          "stroke-width": 4.2,
          "stroke-linecap": "round",
        });
        ctx.shape(layer, "text", {
          x: (a + b) / 2,
          y: (padY + peak) / 2 - 4,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 900,
          fill: "var(--m-svg-ink)",
        }, `+${stepSize}`);
      }

      ctx.shape(layer, "rect", { x: 140, y: 42, width: 360, height: 52, rx: 16, fill: "var(--m-svg-card)", stroke: "var(--m-green)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 76, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--m-green-ink)" }, `${hops} × ${stepSize} = ${land}`);

      moveHandle(frogHandle, xOf(land), padY - 34);

      ctx.status(`${hops} big hops of ${stepSize} reach lily pad ${land}!`, "good");
      addReadout(ctx, [
        ["Hop Size", `+${stepSize}`, "var(--m-blue-ink)"],
        ["Hops", hops, "var(--m-orange-ink)"],
        ["Landing Pad", land, "var(--m-green-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["2", "Count by 2s"],
          ["5", "Count by 5s"],
          ["10", "Count by 10s"],
        ],
        "2",
        (v) => {
          stepSize = Number(v);
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 Hop", () => { hops = Math.max(1, hops - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Hop", () => { hops = Math.min(Math.floor(20 / stepSize), hops + 1); ctx.sfx.win(); render(); }),
    ]);

    render();
  }

  // 1.6: Pair-Up Buddy Blocks (Even & Odd)
  function mountEvenOddBuddies(ctx) {
    let count = 7;
    const svg = ctx.svg("Even and odd pair-up buddy blocks", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 96;
    const bx1 = 544;
    const hCount = ctx.handle(handleLayer, bx0, 352, {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag block count from 1 to 12" },
      onDrag: {
        onMove: (px) => {
          const nv = clamp(Math.round(1 + ((px - bx0) / (bx1 - bx0)) * 11), 1, 12);
          if (nv !== count) {
            count = nv;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const isEven = count % 2 === 0;
      const pairs = Math.floor(count / 2);

      ctx.shape(layer, "rect", { x: 42, y: 24, width: 556, height: 296, rx: 20, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });

      // Draw pairs side by side as twin buddies
      const colW = 80;
      const cols = Math.ceil(count / 2);
      const startX = 320 - (cols * colW) / 2 + 12;
      for (let c = 0; c < cols; c++) {
        const x = startX + c * colW;
        const hasTop = c * 2 + 1 < count;
        if (hasTop) {
          ctx.shape(layer, "rect", { x, y: 206, width: 46, height: 46, rx: 10, fill: "var(--m-blue-fill)", stroke: "var(--m-svg-card)", "stroke-width": 2 });
          ctx.shape(layer, "text", { x: x + 23, y: 235, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-tile-ink)" }, String(c * 2 + 1));
          ctx.shape(layer, "rect", { x, y: 152, width: 46, height: 46, rx: 10, fill: "var(--m-green-fill)", stroke: "var(--m-svg-card)", "stroke-width": 2 });
          ctx.shape(layer, "text", { x: x + 23, y: 181, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-tile-ink)" }, String(c * 2 + 2));
          ctx.shape(layer, "rect", { x: x - 4, y: 146, width: 54, height: 112, rx: 13, fill: "none", stroke: "var(--m-green)", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
        } else {
          // Solo odd block!
          ctx.shape(layer, "rect", { x, y: 206, width: 46, height: 46, rx: 10, fill: "var(--m-orange-fill)", stroke: "var(--m-svg-card)", "stroke-width": 2.5 });
          ctx.shape(layer, "text", { x: x + 23, y: 235, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-tile-ink)" }, String(count));
          ctx.shape(layer, "text", { x: x + 23, y: 192, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--m-orange-ink)" }, "Solo!");
        }
      }

      ctx.shape(layer, "rect", { x: 160, y: 42, width: 320, height: 54, rx: 16, fill: isEven ? "var(--m-green-soft)" : "var(--m-orange-soft)", stroke: isEven ? "var(--m-green)" : "var(--m-orange)", "stroke-width": 2 });
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 76, "text-anchor": "middle", "font-size": 21, "font-weight": 900, fill: isEven ? "var(--m-green-ink)" : "var(--m-orange-ink)" },
        isEven ? `${count} is EVEN (${pairs} pairs)` : `${count} is ODD (${pairs} pairs + 1)`,
      );

      ctx.shape(layer, "line", { x1: bx0, y1: 352, x2: bx1, y2: 352, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hCount, bx0 + ((count - 1) / 11) * (bx1 - bx0), 352);

      ctx.status(isEven ? `Every block in ${count} has a buddy!` : `${count} leaves 1 solo block without a pair.`, isEven ? "good" : "");
      addReadout(ctx, [
        ["Blocks", count],
        ["Buddy Pairs", pairs, "var(--m-green-ink)"],
        ["Leftover", isEven ? "0 (Even)" : "1 (Odd)", isEven ? "var(--m-green-ink)" : "var(--m-orange-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("−1 Block", () => { count = Math.max(1, count - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Block", () => { count = Math.min(12, count + 1); ctx.sfx.pop(); render(); }),
      ctx.btn("Try 8", () => { count = 8; ctx.sfx.win(); render(); }),
      ctx.btn("Try 9", () => { count = 9; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 1.7: Heavy-Light Balance Scale (<, =, >)
  function mountCompareBalanceScale(ctx) {
    let leftW = 5;
    let rightW = 3;

    const svg = ctx.svg("Animal balance scale comparing weights", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const hL = ctx.handle(handleLayer, 150, 344, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag left pan weight 1 to 10" },
      onDrag: {
        onMove: (px) => {
          const nw = clamp(Math.round(1 + ((px - 70) / 180) * 9), 1, 10);
          if (nw !== leftW) {
            leftW = nw;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const hR = ctx.handle(handleLayer, 490, 344, {
      color: "#ea580c",
      r: 13,
      hitR: 24,
      label: "R",
      attrs: { "aria-label": "Drag right pan weight 1 to 10" },
      onDrag: {
        onMove: (px) => {
          const nw = clamp(Math.round(1 + ((px - 390) / 180) * 9), 1, 10);
          if (nw !== rightW) {
            rightW = nw;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const diff = rightW - leftW; // positive => right heavier => tilt right down
      const tiltDeg = clamp(diff * 2.6, -18, 18);
      const rad = (tiltDeg * Math.PI) / 180;
      const pivotX = 320;
      const pivotY = 174;
      const arm = 175;
      const lx = pivotX - arm * Math.cos(rad);
      const ly = pivotY - arm * Math.sin(rad);
      const rx = pivotX + arm * Math.cos(rad);
      const ry = pivotY + arm * Math.sin(rad);

      // Stand
      ctx.shape(layer, "polygon", { points: "294,284 346,284 320,174", fill: "var(--m-svg-axis)" });
      ctx.shape(layer, "rect", { x: 250, y: 284, width: 140, height: 18, rx: 9, fill: "var(--m-svg-axis)" });

      // Tilted beam
      ctx.shape(layer, "line", { x1: lx, y1: ly, x2: rx, y2: ry, stroke: "var(--m-gold)", "stroke-width": 10, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: pivotX, cy: pivotY, r: 12, fill: "var(--m-svg-card)", stroke: "var(--m-gold)", "stroke-width": 3 });

      // Left pan & blocks
      ctx.shape(layer, "line", { x1: lx, y1: ly, x2: lx, y2: ly + 42, stroke: "var(--m-svg-muted)", "stroke-width": 2.5 });
      ctx.shape(layer, "rect", { x: lx - 56, y: ly + 42, width: 112, height: 12, rx: 6, fill: "var(--m-blue)" });
      for (let i = 0; i < leftW; i++) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        ctx.shape(layer, "rect", { x: lx - 48 + col * 20, y: ly + 22 - row * 20, width: 16, height: 16, rx: 4, fill: "var(--m-blue)" });
      }

      // Right pan & blocks
      ctx.shape(layer, "line", { x1: rx, y1: ry, x2: rx, y2: ry + 42, stroke: "var(--m-svg-muted)", "stroke-width": 2.5 });
      ctx.shape(layer, "rect", { x: rx - 56, y: ry + 42, width: 112, height: 12, rx: 6, fill: "var(--m-orange)" });
      for (let i = 0; i < rightW; i++) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        ctx.shape(layer, "rect", { x: rx - 48 + col * 20, y: ry + 22 - row * 20, width: 16, height: 16, rx: 4, fill: "var(--m-orange)" });
      }

      // Comparison badge at top
      const sym = leftW === rightW ? "=" : leftW > rightW ? ">" : "<";
      ctx.shape(layer, "rect", { x: 224, y: 24, width: 192, height: 54, rx: 16, fill: leftW === rightW ? "var(--m-green-soft)" : "var(--m-svg-panel)", stroke: leftW === rightW ? "var(--m-green)" : "var(--m-svg-line)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${leftW}  ${sym}  ${rightW}`);

      // Slider tracks
      ctx.shape(layer, "line", { x1: 70, y1: 344, x2: 250, y2: 344, stroke: "var(--m-svg-line)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 390, y1: 344, x2: 570, y2: 344, stroke: "var(--m-svg-line)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hL, 70 + ((leftW - 1) / 9) * 180, 344);
      moveHandle(hR, 390 + ((rightW - 1) / 9) * 180, 344);

      ctx.status(leftW === rightW ? `Balanced! ${leftW} equals ${rightW}!` : `${Math.max(leftW, rightW)} is heavier than ${Math.min(leftW, rightW)}!`, leftW === rightW ? "good" : "");
      addReadout(ctx, [
        ["Left Pan", leftW, "var(--m-blue-ink)"],
        ["Symbol", sym],
        ["Right Pan", rightW, "var(--m-orange-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Left +1", () => { leftW = clamp(leftW + 1, 1, 10); ctx.sfx.pop(); render(); }),
      ctx.btn("Left −1", () => { leftW = clamp(leftW - 1, 1, 10); ctx.sfx.pop(); render(); }),
      ctx.btn("Right +1", () => { rightW = clamp(rightW + 1, 1, 10); ctx.sfx.pop(); render(); }),
      ctx.btn("Match =", () => { rightW = leftW; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 1.8: AB / AAB / ABC Pattern Train
  function mountPatternTrain(ctx) {
    let mode = "AB";
    const tokens = [
      { id: 0, icon: "🔴", color: "var(--m-red)", name: "Red" },
      { id: 1, icon: "🟦", color: "var(--m-blue)", name: "Blue" },
      { id: 2, icon: "⭐", color: "var(--m-gold)", name: "Star" },
    ];
    let guess1 = 0;
    let guess2 = 1;

    const svg = ctx.svg("Pattern train rhythm tiles", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function expectedPattern() {
      if (mode === "AB") return [0, 1, 0, 1, 0, 1];
      if (mode === "AAB") return [0, 0, 1, 0, 0, 1];
      return [0, 1, 2, 0, 1, 2];
    }

    function render() {
      layer.replaceChildren();
      const seq = expectedPattern();
      const solved = guess1 === seq[4] && guess2 === seq[5];

      // Train track
      ctx.shape(layer, "line", { x1: 24, y1: 204, x2: 616, y2: 204, stroke: "var(--m-svg-axis)", "stroke-width": 5 });
      for (let i = 0; i < 6; i++) {
        const cx = 42 + i * 94;
        const val = i < 4 ? seq[i] : i === 4 ? guess1 : guess2;
        const tok = tokens[val];
        const isEditable = i >= 4;
        const car = ctx.shape(layer, "g", {
          class: isEditable ? "m-clickable" : "",
          role: isEditable ? "button" : undefined,
          "aria-label": isEditable ? `Mystery car ${i - 3}, tap to change` : `Car ${i + 1}`,
        });
        ctx.shape(car, "rect", {
          x: cx,
          y: 112,
          width: 80,
          height: 76,
          rx: 14,
          fill: isEditable ? "var(--m-svg-card)" : "var(--m-svg-panel)",
          stroke: isEditable ? (val === seq[i] ? "var(--m-green)" : "var(--m-orange)") : "var(--m-svg-line)",
          "stroke-width": isEditable ? 3.5 : 2,
        });
        ctx.shape(car, "text", { x: cx + 40, y: 162, "text-anchor": "middle", "font-size": 34 }, tok.icon);
        ctx.shape(car, "circle", { cx: cx + 22, cy: 196, r: 9, fill: "var(--m-svg-axis)" });
        ctx.shape(car, "circle", { cx: cx + 58, cy: 196, r: 9, fill: "var(--m-svg-axis)" });
        if (isEditable) {
          car.onclick = () => {
            if (i === 4) guess1 = (guess1 + 1) % 3;
            else guess2 = (guess2 + 1) % 3;
            ctx.sfx.pop();
            render();
          };
        }
      }

      // Bottom tile chooser
      ctx.shape(layer, "text", { x: 320, y: 262, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-svg-muted)" }, "Tap the last two glowing cars to finish the pattern!");
      for (let t = 0; t < 3; t++) {
        const bx = 170 + t * 110;
        const btnG = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Set next car to ${tokens[t].name}` });
        ctx.shape(btnG, "rect", { x: bx, y: 288, width: 84, height: 68, rx: 16, fill: "var(--m-svg-card)", stroke: tokens[t].color, "stroke-width": 2.5 });
        ctx.shape(btnG, "text", { x: bx + 42, y: 334, "text-anchor": "middle", "font-size": 34 }, tokens[t].icon);
        btnG.onclick = () => {
          guess1 = guess2;
          guess2 = t;
          ctx.sfx.pop();
          render();
        };
      }

      ctx.status(solved ? `Choo-choo! ${mode} pattern complete!` : `Match the ${mode} rhythm on the last two cars.`, solved ? "good" : "");
      addReadout(ctx, [
        ["Rhythm", mode],
        ["Car 5", tokens[guess1].icon + " " + tokens[guess1].name],
        ["Car 6", tokens[guess2].icon + " " + tokens[guess2].name],
        ["Match", solved ? "All set!" : "Keep tapping", solved ? "var(--m-green-ink)" : "var(--m-orange-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["AB", "ABAB"],
          ["AAB", "AABAAB"],
          ["ABC", "ABCABC"],
        ],
        "AB",
        (v) => {
          mode = v;
          guess1 = 1;
          guess2 = 0;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Auto-Finish", () => {
        const s = expectedPattern();
        guess1 = s[4];
        guess2 = s[5];
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 1.9: Fair-Share Picnic Plates
  function mountShareCookies(ctx) {
    let cookies = 8;
    let friends = 2;

    const svg = ctx.svg("Fair-share picnic cookie plates", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 96;
    const bx1 = 544;
    const hCookies = ctx.handle(handleLayer, bx0, 352, {
      color: "#b45309",
      r: 13,
      hitR: 24,
      label: "🍪",
      pulse: true,
      attrs: { "aria-label": "Drag cookie count 2 to 16" },
      onDrag: {
        onMove: (px) => {
          const nc = clamp(Math.round(2 + ((px - bx0) / (bx1 - bx0)) * 14), 2, 16);
          if (nc !== cookies) {
            cookies = nc;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const each = Math.floor(cookies / friends);
      const rem = cookies % friends;
      const plateColors = ["var(--m-blue)", "var(--m-green)", "var(--m-purple)", "var(--m-orange)"];
      const plateW = 128;
      const gap = 18;
      const startX = 320 - (friends * plateW + (friends - 1) * gap) / 2;

      for (let f = 0; f < friends; f++) {
        const px = startX + f * (plateW + gap) + plateW / 2;
        const py = 148;
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 62, fill: "var(--m-svg-card)", stroke: plateColors[f], "stroke-width": 4 });
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 48, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 1.2 });

        for (let k = 0; k < each; k++) {
          const ang = (k / Math.max(1, each)) * Math.PI * 2 - Math.PI / 2;
          const rad = each === 1 ? 0 : 23;
          ctx.shape(layer, "circle", { cx: px + rad * Math.cos(ang), cy: py + rad * Math.sin(ang), r: 11, fill: "#d97706", stroke: "#78350f", "stroke-width": 1.5 });
        }
        ctx.shape(layer, "text", { x: px, y: py + 84, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${each} each`);
      }

      if (rem > 0) {
        ctx.shape(layer, "rect", { x: 180, y: 266, width: 280, height: 46, rx: 14, fill: "var(--m-amber)", stroke: "var(--m-gold)", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: 320, y: 295, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-amber-ink)" }, `${rem} extra cookie${rem > 1 ? "s" : ""} left in basket`);
      } else {
        ctx.shape(layer, "rect", { x: 180, y: 266, width: 280, height: 46, rx: 14, fill: "var(--m-green-soft)", stroke: "var(--m-green)", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: 320, y: 295, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-green-ink)" }, `Fair share! ${cookies} ÷ ${friends} = ${each}`);
      }

      ctx.shape(layer, "line", { x1: bx0, y1: 352, x2: bx1, y2: 352, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hCookies, bx0 + ((cookies - 2) / 14) * (bx1 - bx0), 352);

      ctx.status(rem === 0 ? `Fair! ${cookies} shared among ${friends} gives ${each} each.` : `${each} each with ${rem} leftover.`, rem === 0 ? "good" : "");
      addReadout(ctx, [
        ["Cookies", cookies],
        ["Friends", friends],
        ["Each Gets", each, "var(--m-green-ink)"],
        ["Leftover", rem, rem ? "var(--m-orange-ink)" : "var(--m-green-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["2", "2 Friends"],
          ["3", "3 Friends"],
          ["4", "4 Friends"],
        ],
        "2",
        (v) => {
          friends = Number(v);
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 Cookie", () => { cookies = Math.max(2, cookies - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Cookie", () => { cookies = Math.min(16, cookies + 1); ctx.sfx.pop(); render(); }),
      ctx.btn("12 Cookies", () => { cookies = 12; ctx.sfx.win(); render(); }),
    ]);

    render();
  }

  const unit1Chapters = [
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
        summary: "Putting two towers side by side joins their blocks into a bigger sum. Taking blocks away leaves a smaller tower behind, and you can watch every hop along the number line below!",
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
        summary: "Ten-frames show at a glance how many blue tokens and amber partner tokens fit together to fill a neat ten or twenty.",
        formula: "a + b = 10   or   a + b = 20",
        note: "Knowing partners of 10 makes adding across tens effortless in your head.",
      },
      mount: (ctx) => mountTenFrameBonds(wrapCtx(ctx)),
    },
    {
      id: "cuisenaire-number-rods",
      tier: "3-6",
      icon: "📏",
      title: "Rainbow Number Rods",
      prompt: "Drag the rod handles to snap two colorful rods side-by-side under the matching total bar!",
      speech: {
        en: "Snap two rainbow rods end-to-end and see how long they grow together!",
        fr: "Colle deux baguettes colorées bout à bout pour voir leur longueur totale!",
        zh: "把两根彩色数棒拼在一起，看看它们加起来有多长！",
        yue: "將兩條彩色數棒拍埋一齊，睇下佢哋加埋有幾長！",
      },
      biggerIdea: {
        summary: "Length lets you feel addition with your eyes! Joining a 4-rod and a 3-rod reaches the exact same mark as a 7-rod.",
        formula: "len(A) + len(B) = len(A ∥ B)",
        note: "Swapping the rods changes the order without changing the total length (commutativity).",
      },
      mount: (ctx) => mountCuisenaireRods(wrapCtx(ctx)),
    },
    {
      id: "subitizing-dot-plates",
      tier: "3-6",
      icon: "🎲",
      title: "Domino Dot Clusters",
      prompt: "Tap each domino side or drag the handle to spot how many dots appear without counting one-by-one!",
      speech: {
        en: "Tap the domino dots to recognize pairs and totals at a single glance!",
        fr: "Touche les points du domino pour reconnaître les sommes d'un seul coup d'œil!",
        zh: "点一点多米诺骨牌圆点，一眼认出左右各有多少！",
        yue: "撳下骨牌圓點，一眼睇出左右加埋有幾多粒！",
      },
      biggerIdea: {
        summary: "Your brain can spot 3, 4, or 5 dots instantly in a neat pattern—this visual superpower is called subitizing!",
        formula: "left + right = total pips  (0 ≤ pips ≤ 6)",
        note: "Doubles like 3 + 3 = 6 and 5 + 5 = 10 are quick anchors for mental math.",
      },
      mount: (ctx) => mountSubitizingDots(wrapCtx(ctx)),
    },
    {
      id: "skip-hop-stones",
      tier: "3-6",
      icon: "🐸",
      title: "Pond Lily-Pad Hops",
      prompt: "Drag the frog or tap lily pads to jump by 2s, 5s, and 10s across the pond!",
      speech: {
        en: "Hop the frog by twos, fives, and tens across the pond!",
        fr: "Fais sauter la grenouille par bonds de 2, 5 et 10 sur les nénuphars!",
        zh: "让青蛙按2、5、10的步子在荷叶上跳一跳！",
        yue: "俾青蛙每步跳2、5或者10格，跳過荷葉池塘！",
      },
      biggerIdea: {
        summary: "Every equal hop repeats the same number—counting by 2s, 5s, or 10s builds the bridge from counting to multiplication.",
        formula: "hops × step = landing pad",
        note: "Counting by 5s always lands on 0 or 5; counting by 10s always lands on 0.",
      },
      mount: (ctx) => mountSkipHopStones(wrapCtx(ctx)),
    },
    {
      id: "even-odd-buddies",
      tier: "3-6",
      icon: "👯",
      title: "Pair-Up Buddy Blocks",
      prompt: "Drag the handle to stack blocks into pairs—spot which numbers leave 1 solo buddy!",
      speech: {
        en: "Pair up blocks two by two and spot which numbers are even or odd!",
        fr: "Regroupe les blocs deux par deux pour voir les nombres pairs et impairs!",
        zh: "把积木两两配对，看看哪些数刚好配完，哪些会多出一个！",
        yue: "將積木兩個兩個配對，睇下邊啲數係雙數定單數！",
      },
      biggerIdea: {
        summary: "Even numbers give every block a partner with none left over. Odd numbers always leave one cheerful solo block standing alone!",
        formula: "Even = 2k   |   Odd = 2k + 1",
        note: "Adding 1 to an even number always turns it odd, and adding 1 to an odd number makes it even!",
      },
      mount: (ctx) => mountEvenOddBuddies(wrapCtx(ctx)),
    },
    {
      id: "compare-balance-pan",
      tier: "3-6",
      icon: "⚖️",
      title: "Heavy-Light Scale",
      prompt: "Drag the left and right pan weights to tip the scale and make <, =, or > appear!",
      speech: {
        en: "Load the balance pans to compare which side is heavier or equal!",
        fr: "Charge les plateaux de la balance pour comparer plus petit, égal ou plus grand!",
        zh: "拖动天平左右两边的积木块，看看哪边更重或者刚好一样重！",
        yue: "拖動天平左右兩邊嘅積木，睇下邊邊重啲定係一樣重！",
      },
      biggerIdea: {
        summary: "A heavier number pulls its side of the beam down, while equal weights make the beam sit flat and level!",
        formula: "L < R   |   L = R   |   L > R",
        note: "The open mouth of < or > always faces the bigger number.",
      },
      mount: (ctx) => mountCompareBalanceScale(wrapCtx(ctx)),
    },
    {
      id: "pattern-train-tiles",
      tier: "3-6",
      icon: "🚂",
      title: "Pattern Train Cars",
      prompt: "Tap the last two glowing train cars to continue the repeating AB, AAB, or ABC rhythm!",
      speech: {
        en: "Tap the glowing train cars to finish the repeating color and shape pattern!",
        fr: "Touche les derniers wagons pour compléter le motif qui se répète!",
        zh: "点一点最后两节车厢，把重复的规律接下去！",
        yue: "撳下最後兩卡車廂，將重複嘅規律接落去！",
      },
      biggerIdea: {
        summary: "Patterns repeat like music! Once you hear the short beat—like red-blue or red-red-blue—you can predict what comes next forever.",
        formula: "Period p: car(n + p) = car(n)",
        note: "Spotting repeating rhythms is the seed of sequences and algebra!",
      },
      mount: (ctx) => mountPatternTrain(wrapCtx(ctx)),
    },
    {
      id: "share-cookies-equal",
      tier: "3-6",
      icon: "🍪",
      title: "Fair-Share Picnic Plates",
      prompt: "Drag the cookie handle and pick 2, 3, or 4 friends to share cookies equally!",
      speech: {
        en: "Share cookies fairly onto every friend's plate and spot any leftovers!",
        fr: "Partage les biscuits équitablement entre tes amis et repère les restes!",
        zh: "把饼干公平分给每位好朋友，看看还剩几块！",
        yue: "將餅乾公平分俾每位好朋友，睇下仲有冇剩！",
      },
      biggerIdea: {
        summary: "Fair sharing splits a pile into equal groups. Sometimes every cookie fits neatly; other times a few leftovers wait in the basket!",
        formula: "cookies = friends × each + leftover  (0 ≤ leftover < friends)",
        note: "12 cookies share evenly among 2, 3, and 4 friends—that is why 12 is a favorite dozen!",
      },
      mount: (ctx) => mountShareCookies(wrapCtx(ctx)),
    },
  ];

  window.BabyMathUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-number-sense",
      level: "3-6",
      course: "Early Number Sense",
      title: "Unit 1 · Counting, Towers & Bonds",
      shortTitle: "Unit 1 · Bonds",
      icon: "🧱",
      script: "units/u1-number-sense.js",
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
      id: "u2-arithmetic-operations",
      level: "7-12",
      course: "Whole-Number Arithmetic",
      title: "Unit 2 · Place Value, Negatives & Arrays",
      shortTitle: "Unit 2 · Arithmetic",
      icon: "🏗️",
      script: "units/u2-arithmetic-operations.js",
      chapters: [
        { id: "number-line-jumps", tier: "7-12", title: "Number Line & Negative Jumps", icon: "🐸", prompt: "Drag frog A and jump target B across zero to explore negative hops and skip-counting!", formula: "a + (−b) = a − b" },
        { id: "place-value-blocks", tier: "7-12", title: "Place Value & Regrouping", icon: "🏗️", prompt: "Add ones, tens, and hundreds—then Carry 10 small blocks into 1 big block or Borrow back!", formula: "Value = 100H + 10T + O" },
        { id: "multiplication-arrays", tier: "7-12", title: "Multiplication Arrays & Area Split", icon: "🟦", prompt: "Drag the corner handle to stretch the tile rectangle, and split Tens & Ones to multiply fast!", formula: "r × (10 + c) = 10r + rc" },
        { id: "factor-rectangles", tier: "7-12", title: "Factor Rectangles & Primes", icon: "🧩", prompt: "Drag width w to pack all N squares into a clean rectangle. Which numbers only work as 1 × N?", formula: "N = w × q + r" },
        { id: "negative-elevator", tier: "7-12", title: "Zero-Crossing Elevator", icon: "🛗", prompt: "Drag the elevator car past basement zero to feel signed floors and absolute distance!", formula: "|a − b| = floors between a and b" },
        { id: "ratio-paint-mixer", tier: "7-12", title: "Ratio Paint Mixer", icon: "🎨", prompt: "Drag blue and yellow drop handles to mix identical green shades across equivalent ratios!", formula: "a : b = ka : kb" },
        { id: "order-ops-brackets", tier: "7-12", title: "Operation Tree & Brackets", icon: "🌳", prompt: "Switch parentheses between (a + b) × c and a + (b × c) to watch the evaluation tree shift!", formula: "(a + b) × c ≠ a + b × c" },
        { id: "division-remainder-wheels", tier: "7-12", title: "Gear & Remainder Box", icon: "⚙️", prompt: "Drag ball count N and box width d to pack equal groups and see the remainder gear!", formula: "N = q·d + r  (0 ≤ r < d)" },
        { id: "lcm-gcd-step-races", tier: "7-12", title: "Bunny & Kangaroo Step Race", icon: "🐇", prompt: "Set bunny step a and kangaroo step b to spot their first shared landing flag (LCM)!", formula: "lcm(a, b) · gcd(a, b) = a · b" },
      ],
    },
    {
      id: "u3-primes-sequences",
      level: "hs",
      course: "Sequences, Series & Primes",
      title: "Unit 3 · Sieves, Pascal & Roots",
      shortTitle: "Unit 3 · Series",
      icon: "🕸️",
      script: "units/u3-primes-sequences.js",
      chapters: [
        { id: "prime-sieve-eratosthenes", tier: "hs", title: "Prime Sieve of Eratosthenes", icon: "🕸️", prompt: "Tap 2, 3, 5, and 7 to sweep all their multiples off the 100-chart and uncover every prime!", formula: "Composite n ≤ N has prime p ≤ √N" },
        { id: "sequences-figurate", tier: "hs", title: "Figurate Sums & Fibonacci Spiral", icon: "🐚", prompt: "Switch between Triangular dots, Square shells, and Fibonacci tiles—drag n to see shapes sum!", formula: "T_n = n(n+1)/2" },
        { id: "geometric-series-tiles", tier: "hs", title: "Infinite Square Cut (Geometric Series)", icon: "📐", prompt: "Pick ratio r and step n to watch nested colored tiles fill up to a / (1 − r)!", formula: "Σ_{k=0}^{∞} r^k = 1 / (1 − r)" },
        { id: "pascal-binomial-quilt", tier: "hs", title: "Pascal's Triangle & Binomial Quilt", icon: "🔺", prompt: "Switch mod k coloring on Pascal's triangle to uncover Sierpinski fractals and 2^n row sums!", formula: "(a + b)^n = Σ C(n,k) a^{n-k} b^k" },
        { id: "arithmetic-gauss-bridge", tier: "hs", title: "Gauss Rainbow Pairing", icon: "🌈", prompt: "Drag length n and step d to pair opposite ends of an arithmetic series into equal sums!", formula: "S_n = n(a_1 + a_n) / 2" },
        { id: "complex-roots-unity", tier: "hs", title: "Roots of Unity Carousel", icon: "🎡", prompt: "Step degree n and spin the wheel handle to watch z^n = 1 form regular polygons on the unit circle!", formula: "ω_k = e^{2πik/n},  Σ ω_k = 0" },
        { id: "quadratic-residues-parabola", tier: "hs", title: "Modular Squares & Residues", icon: "🎯", prompt: "Pick prime p and drag x to fold x² around the modular circle and spot quadratic residues!", formula: "y ≡ x² (mod p)" },
        { id: "telescoping-difference-ladder", tier: "hs", title: "Telescoping Sum Canceler", icon: "🔭", prompt: "Drag N to watch inner +1/k and −1/k bars cancel cleanly, leaving only the two ends!", formula: "Σ_{k=1}^N (1/k − 1/(k+1)) = 1 − 1/(N+1)" },
      ],
    },
    {
      id: "u4-number-theory-foundations",
      level: "ug",
      course: "Undergraduate Number Theory",
      title: "Unit 4 · Euclid, Euler & Lattices",
      shortTitle: "Unit 4 · Theory",
      icon: "🕰️",
      script: "units/u4-number-theory-foundations.js",
      chapters: [
        { id: "modular-clock-arithmetic", tier: "ug", title: "Modular Clock Arithmetic", icon: "🕰️", prompt: "Drag clock hand a and switch between +, ×, and a^b to watch star orbits wrap around mod m!", formula: "a ≡ r (mod m)" },
        { id: "base-converter-abacus", tier: "ug", title: "Multi-Base Abacus (2, 8, 10, 16)", icon: "🧮", prompt: "Flip binary bits or drag the slider to watch one number wear Base 2, 8, 10, and 16 outfits!", formula: "N = Σ d_k · b^k" },
        { id: "euclid-gcd-rectangles", tier: "ug", title: "Euclidean Rectangle Slicer", icon: "✂️", prompt: "Drag rectangle sides a and b to slice off largest squares until the last square reveals gcd(a, b)!", formula: "gcd(a, b) = gcd(b, a mod b)" },
        { id: "euler-totient-coprime-wheel", tier: "ug", title: "Euler's Totient φ(n) Wheel", icon: "🎡", prompt: "Drag n to light up every coprime spoke around the wheel and test Euler's theorem a^{φ(n)} ≡ 1!", formula: "a^{φ(n)} ≡ 1 (mod n)  if gcd(a,n)=1" },
        { id: "linear-diophantine-lattice", tier: "ug", title: "Diophantine Lattice ax + by = c", icon: "🕸️", prompt: "Slide c to sweep the line across the integer grid—spot when ax + by = c strikes exact lattice dots!", formula: "ax + by = c solvable ⟺ gcd(a,b) | c" },
        { id: "chinese-remainder-grid", tier: "ug", title: "Chinese Remainder Torus", icon: "🗺️", prompt: "Tap any cell (r₁, r₂) in the m × n grid to trace the unique number matching both clock remainders!", formula: "ℤ/mnℤ ≅ ℤ/mℤ × ℤ/nℤ  (gcd(m,n)=1)" },
        { id: "continued-fraction-spiral", tier: "ug", title: "Continued Fraction Tiler", icon: "🌀", prompt: "Pick √2, φ, π, or drag p/q to slice rectangles into continued fraction convergents [a₀; a₁, …]!", formula: "α = a₀ + 1/(a₁ + 1/(a₂ + …))" },
        { id: "cantor-diagonal-matrix", tier: "ug", title: "Cantor's Diagonal Matrix", icon: "🧬", prompt: "Tap binary digits in the grid and watch the flipped diagonal build a number missing from every row!", formula: "d_k = 1 − a_{k,k} ⇒ d ∉ list" },
      ],
    },
    {
      id: "u5-algebraic-induction-structures",
      level: "ms",
      course: "Discrete & Algebraic Structures",
      title: "Unit 5 · Triples, Gaussian & RSA",
      shortTitle: "Unit 5 · Algebra",
      icon: "📐",
      script: "units/u5-algebraic-induction-structures.js",
      chapters: [
        { id: "pythagorean-triples-lattice", tier: "ms", title: "Pythagorean Triples & Euclid's Formula", icon: "📐", prompt: "Drag (m, n) on Euclid's integer lattice to generate exact right-triangle triples a² + b² = c²!", formula: "a=m²−n², b=2mn, c=m²+n²" },
        { id: "induction-domino-sum", tier: "ms", title: "Odd-Sum L-Gnomon Induction", icon: "🔷", prompt: "Drag the corner handle to wrap another odd L-layer and knock down the domino proof chain!", formula: "k² + (2k+1) = (k+1)²" },
        { id: "gaussian-integers-plane", tier: "ms", title: "Gaussian Integers ℤ[i] Norm Rings", icon: "🧭", prompt: "Drag z = a + bi on the complex grid to see its norm circle a² + b² and spot Gaussian primes!", formula: "N(a + bi) = a² + b²" },
        { id: "fermat-two-squares", tier: "ms", title: "Fermat's p = a² + b² Windmill", icon: "🌬️", prompt: "Switch primes p ≡ 1 vs 3 (mod 4) and drag square side a to test when p splits into two squares!", formula: "p = a² + b² ⟺ p = 2 or p ≡ 1 (mod 4)" },
        { id: "rsa-modular-exponentiation", tier: "ms", title: "RSA Lockbox (m^e mod N)", icon: "🔐", prompt: "Drag message m and watch public key e scramble it—then private key d unlocks the exact message!", formula: "(m^e)^d ≡ m (mod pq),  ed ≡ 1 (mod φ(N))" },
        { id: "elliptic-curve-mod-p", tier: "ms", title: "Elliptic Curve Group mod p", icon: "🪩", prompt: "Tap two curve points P and Q on the finite field grid to compute their group sum P + Q!", formula: "y² ≡ x³ + ax + b (mod p)" },
        { id: "pigeonhole-ramsey-party", tier: "ms", title: "Ramsey K₆ Friend-Stranger Party", icon: "🤝", prompt: "Tap edges between 6 party guests to try avoiding a same-color triangle—can you beat R(3,3)=6?", formula: "R(3, 3) = 6" },
        { id: "generating-function-partitions", tier: "ms", title: "Partitions & Ferrers Conjugate", icon: "📊", prompt: "Add or flip Ferrers rows ↔ columns to prove why partition counts stay symmetric!", formula: "Σ p(n) q^n = Π (1 − q^k)⁻¹" },
        { id: "catalan-dyck-paths", tier: "ms", title: "Catalan Dyck Mountain Paths", icon: "⛰️", prompt: "Tap steps to cycle valid mountain paths that never dip below sea level and count C_n!", formula: "C_n = C(2n, n) / (n + 1)" },
      ],
    },
    {
      id: "u6-analytic-p-adic-theory",
      level: "phd",
      course: "Analytic & p-adic Number Theory",
      title: "Unit 6 · p-adics, Zeta & Prime Gaps",
      shortTitle: "Unit 6 · Analytic",
      icon: "🔬",
      script: "units/u6-analytic-p-adic-theory.js",
      chapters: [
        { id: "p-adic-valuation-bars", tier: "phd", title: "p-adic Ruler & Valuation v_p(n)", icon: "🔬", prompt: "Pick prime p and drag x and y to measure how deeply p divides their difference |x − y|_p!", formula: "|x − y|_p = p^{−v_p(x−y)}" },
        { id: "prime-counting-staircase", tier: "phd", title: "Prime Counting π(x) vs x / ln x", icon: "📈", prompt: "Drag x across 2..60 to compare the jagged prime staircase π(x) with Gauss's smooth x / ln x!", formula: "π(x) ~ x / ln(x) ~ Li(x)" },
        { id: "p-adic-ultrametric-balls", tier: "phd", title: "p-adic Nested Balls & Hensel Lift", icon: "🎯", prompt: "Pick p and click balls inside ℤ_p to watch every ultrametric triangle become isosceles!", formula: "|x + y|_p ≤ max(|x|_p, |y|_p)" },
        { id: "riemann-zeta-critical-strip", tier: "phd", title: "Riemann Zeta ζ(σ + it) Zero Spiral", icon: "🌀", prompt: "Drag height t along the critical line σ = 1/2 to watch ζ(s) spiral right through the origin!", formula: "ζ(1/2 + it) = 0 at t ≈ 14.135, 21.022…" },
        { id: "chebyshev-psi-oscillations", tier: "phd", title: "Explicit Formula: Zeta Harmonics", icon: "🌊", prompt: "Add Riemann zero waves one by one to watch smooth cosine harmonics carve out prime steps ψ(x)!", formula: "ψ(x) = x − Σ_ρ x^ρ/ρ − ln(2π)" },
        { id: "dirichlet-primes-progressions", tier: "phd", title: "Dirichlet Primes in a mod q", icon: "🏁", prompt: "Drag bound x across primes up to 120 to watch 1 mod 4 and 3 mod 4 race in Chebyshev's bias!", formula: "π(x; q, a) ~ Li(x) / φ(q)" },
        { id: "euler-product-sieve", tier: "phd", title: "Euler Product Σ n^{−s} = Π (1−p^{−s})⁻¹", icon: "🧬", prompt: "Toggle primes p = 2, 3, 5, 7, 11 and drag s to watch the prime product converge to ζ(s)!", formula: "Σ_{n≥1} n^{−s} = Π_p (1 − p^{−s})⁻¹" },
        { id: "mertens-mobius-walk", tier: "phd", title: "Möbius μ(n) & Mertens Walk", icon: "🚶", prompt: "Drag x to watch μ(n) = ±1 step up and down inside the ±√x envelope!", formula: "M(x) = Σ_{n ≤ x} μ(n)" },
      ],
    },
    {
      id: "u7-algebraic-modular-frontiers",
      level: "phd",
      course: "Algebraic & Combinatorial Depth",
      title: "Unit 7 · Modular Forms, Rings & Reciprocity",
      shortTitle: "Unit 7 · Modular",
      icon: "🕸️",
      script: "units/u7-algebraic-modular-frontiers.js",
      chapters: [
        { id: "modular-fundamental-domain", tier: "phd", title: "SL₂(ℤ) Fundamental Domain", icon: "🛸", prompt: "Drag τ in the upper half-plane and apply T (τ+1) or S (−1/τ) to fold τ into the keyhole!", formula: "ℱ = {τ ∈ ℍ : |Re τ| ≤ 1/2, |τ| ≥ 1}" },
        { id: "q-series-ramanujan-tau", tier: "phd", title: "q-Series & Ramanujan τ(n)", icon: "🎼", prompt: "Step n to expand Δ(q) = q Π(1−q^k)²⁴ and verify τ(mn) = τ(m)τ(n) for coprime indices!", formula: "Δ(τ) = Σ_{n≥1} τ(n) q^n" },
        { id: "quadratic-number-rings", tier: "phd", title: "Rings ℤ[√d] & Non-Unique Factoring", icon: "💎", prompt: "Switch between ℤ[i], ℤ[√−5], and ℤ[√2] to see 6 split into irreducible norms without unique factoring!", formula: "6 = 2·3 = (1 + √−5)(1 − √−5) in ℤ[√−5]" },
        { id: "eisenstein-integers-hex", tier: "phd", title: "Eisenstein Lattice ℤ[ω]", icon: "🐝", prompt: "Drag (a, b) on the 60° triangular lattice to compute Eisenstein norms N(a+bω) = a² − ab + b²!", formula: "N(a + bω) = a² − ab + b²,  ω³ = 1" },
        { id: "fourier-on-zn-characters", tier: "phd", title: "Dirichlet Characters χ(n)", icon: "🎡", prompt: "Pick character index k mod m to spin roots of unity and check character orthogonality Σ χ = 0!", formula: "Σ_{a ∈ (ℤ/mℤ)^×} χ(a) = φ(m) or 0" },
        { id: "szemeredi-3ap-checker", tier: "phd", title: "Roth / 3-AP Free Set Builder", icon: "🎨", prompt: "Tap numbers 1..16 to pack the largest set with ZERO 3-term arithmetic progressions!", formula: "a + c = 2b  (forbidden 3-AP)" },
        { id: "legendre-quadratic-reciprocity", tier: "phd", title: "Quadratic Reciprocity Matrix", icon: "♟️", prompt: "Tap any odd prime pair (p, q) to compare (p/q) vs (q/p) and spot Gauss's symmetry flip!", formula: "(p/q)(q/p) = (−1)^{(p−1)(q−1)/4}" },
        { id: "p-adic-mahler-interpolation", tier: "phd", title: "Mahler Basis C(x, k) on ℤ_p", icon: "📡", prompt: "Drag x and toggle degree k to watch binomial polynomials stay 1-Lipschitz on p-adic integers!", formula: "f(x) = Σ a_k C(x, k) on ℤ_p" },
      ],
    },
    {
      id: "u8-math-frontiers",
      level: "phd",
      course: "Extra Material · Frontiers & Case Studies",
      title: "Unit 8 · Extra Material: Frontiers & Case Studies",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-math-frontiers.js",
      chapters: [
        { id: "magic-square-lo-shu", tier: "3-6", isExtra: true, title: "Magic 3×3 Square Swap Lab", icon: "✨", prompt: "Tap any two tiles to swap them until every row, column, and diagonal adds up to 15!", formula: "Every line = 15 (Lo Shu)" },
        { id: "collatz-hailstone-tree", tier: "7-12", isExtra: true, title: "Frontier: Collatz 3n + 1 Hailstones", icon: "⛈️", prompt: "Drag starting seed n to watch hailstone numbers soar up and tumble down to 4 → 2 → 1!", formula: "n/2 (even)  |  3n + 1 (odd)" },
        { id: "musical-farey-mediants", tier: "hs", isExtra: true, title: "Case Study: Music & Farey Mediants", icon: "🎵", prompt: "Click Farey interval fractions or drag the slider to hear harmonies and build mediants!", formula: "(a/b) ⊕ (c/d) = (a + c)/(b + d)" },
        { id: "gregorian-leap-year-cf", tier: "ug", isExtra: true, title: "Case Study: Leap-Year Fractions", icon: "📅", prompt: "Compare Julian (1/4), Gregorian (97/400), and continued-fraction calendars against Earth's orbit!", formula: "0.24219 ≈ [0; 4, 7, 1, 3, …]" },
        { id: "reed-solomon-erasure", tier: "ms", isExtra: true, title: "Case Study: Reed-Solomon Codes", icon: "📡", prompt: "Click up to 2 packets to erase them—then watch Lagrange interpolation recover the exact message!", formula: "P(x) mod 11 recovered from any 3 points" },
        { id: "twin-prime-gaps-hunter", tier: "ms", isExtra: true, title: "Frontier: Twin Prime Gap Hunter", icon: "👯", prompt: "Drag window N across the integers to spotlight twin primes (p, p + 2) and prime gap waves!", formula: "p and p + 2 both prime" },
        { id: "zk-parity-graph-proof", tier: "phd", isExtra: true, title: "Challenge: Zero-Knowledge 3-Color", icon: "🕵️", prompt: "Shuffle hidden colors, then tap one edge at a time to convince the verifier without leaking the map!", formula: "Soundness: 1 − (1 − 1/E)^k → 1" },
        { id: "gauss-circle-lattice-problem", tier: "phd", isExtra: true, title: "Challenge: Gauss Circle Lattice", icon: "⭕", prompt: "Drag radius R on the integer grid to count lattice dots inside x² + y² ≤ R² and track N(R) − πR²!", formula: "N(R) = πR² + O(R^{1/2 + ε})" },
        { id: "langlands-galois-modular-bridge", tier: "phd", isExtra: true, title: "Frontier: Langlands a_p Bridge", icon: "🌉", prompt: "Pick prime p to compare elliptic curve point counts #E(𝔽_p) with modular coefficients a_p!", formula: "a_p = p + 1 − #E(𝔽_p)" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "math",
    title: "Number Playground",
    icon: "🔢",
    subtitle: "68 interactive labs from stacking towers to Langlands frontiers",
    help: "Tap or drag handles directly on the stage to explore 8 units of arithmetic, number theory, algebraic rings, analytic primes, and frontier math from ages 3 to PhD.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
