/* Long Division · Sharing Factory — 68 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const E = window.StemEngines || {};
  const C = E.common;
  const clamp = (v, lo, hi) => (C ? C.clamp(v, lo, hi) : Math.max(lo, Math.min(hi, v)));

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
    const row = ctx.E("div", { class: "ld-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function panelBox(ctx, parent, x, y, w, h, opts = {}) {
    return ctx.shape(parent, "rect", {
      x,
      y,
      width: w,
      height: h,
      rx: opts.rx ?? 18,
      fill: opts.fill || "var(--surface-low)",
      stroke: opts.stroke || "var(--line)",
      "stroke-width": opts.strokeWidth ?? 1.6,
      ...(opts.attrs || {}),
    });
  }

  function gcd(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y) {
      [x, y] = [y, x % y];
    }
    return x || 1;
  }

  function extGcd(a, b) {
    let oldR = a, r = b;
    let oldS = 1, s = 0;
    let oldT = 0, t = 1;
    while (r !== 0) {
      const q = Math.trunc(oldR / r);
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
      [oldT, t] = [t, oldT - q * t];
    }
    if (oldR < 0) {
      oldR = -oldR;
      oldS = -oldS;
      oldT = -oldT;
    }
    return { g: oldR, s: oldS, t: oldT };
  }

  function modInv(a, m) {
    if (!Number.isFinite(m) || m <= 1) return null;
    const n = ((Math.trunc(a) % m) + m) % m;
    const { g, s } = extGcd(n, m);
    if (g !== 1) return null;
    return ((s % m) + m) % m;
  }

  function modPowBig(base, exp, mod) {
    const modBig = BigInt(mod);
    if (modBig <= 1n) return 0;
    let b = ((BigInt(base) % modBig) + modBig) % modBig;
    let e = BigInt(exp);
    let res = 1n;
    while (e > 0n) {
      if (e & 1n) res = (res * b) % modBig;
      b = (b * b) % modBig;
      e >>= 1n;
    }
    return Number(res);
  }

  function primeFactors(n) {
    const res = [];
    let x = Math.max(2, Math.trunc(n));
    let d = 2;
    while (d * d <= x) {
      while (x % d === 0) {
        res.push(d);
        x /= d;
      }
      d++;
    }
    if (x > 1) res.push(x);
    return res;
  }

  function fmtComplex(re, im) {
    if (im === 0) return String(re);
    const imPart = Math.abs(im) === 1 ? "i" : `${Math.abs(im)}i`;
    if (re === 0) return im < 0 ? `−${imPart}` : imPart;
    return `${re} ${im < 0 ? "−" : "+"} ${imPart}`;
  }

  function makeClickable(g, label, fn) {
    if (!g) return g;
    g.classList.add("ld-clickable");
    g.setAttribute("role", "button");
    g.setAttribute("tabindex", "0");
    if (label) g.setAttribute("aria-label", label);
    g.onclick = fn;
    g.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fn(e);
      }
    };
    return g;
  }

  // Expose shared helpers for lazy-loaded unit packs
  window.LongDivShared = {
    clamp,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    panelBox,
    makeClickable,
    gcd,
    extGcd,
    modInv,
    modPowBig,
    primeFactors,
    fmtComplex,
    C,
    E,
  };

  // =========================================================================
  // UNIT 1 (3–6): Fair Shares & Grouping (9 chapters, synchronous in initialChapters)
  // =========================================================================

  // 1. 3-6: Fair-Share Baskets (Original Ch.0 — preserved)
  function mountFairShareBaskets(ctx) {
    let total = 13;
    let baskets = 4;
    let dealt = 0;

    const svg = ctx.svg("Fair-share apple baskets", "0 0 640 400");
    ctx.stage.append(svg);

    const blanketLayer = ctx.shape(svg, "g", {});
    const trackLayer = ctx.shape(svg, "g", {});
    const applesLayer = ctx.shape(svg, "g", {});
    const basketsLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 152;
    const trackX1 = 568;
    const trackY = 54;

    const appleHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#d97706",
      r: 14,
      hitR: 24,
      label: "🍎",
      pulse: true,
      attrs: { "aria-label": "Set number of apples" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - trackX0) / (trackX1 - trackX0), 0, 1);
          const next = clamp(Math.round(1 + frac * 23), 1, 24);
          if (next !== total) {
            total = next;
            dealt = Math.min(dealt, total);
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawApple(parent, cx, cy, r = 10, glow = false, clickable = false) {
      const g = ctx.shape(parent, "g", {
        class: clickable ? "ld-clickable" : "",
      });
      if (glow) {
        ctx.shape(g, "circle", { cx, cy, r: r + 5, fill: "#fbbf24", opacity: 0.35 });
      }
      ctx.shape(g, "circle", {
        cx,
        cy,
        r,
        fill: glow ? "#f59e0b" : "#ef4444",
        stroke: glow ? "#92400e" : "#991b1b",
        "stroke-width": 2,
      });
      ctx.shape(g, "path", {
        d: `M${cx} ${cy - r + 1} Q${cx + 4} ${cy - r - 6} ${cx + 7} ${cy - r - 3}`,
        fill: "none",
        stroke: "#15803d",
        "stroke-width": 2.2,
        "stroke-linecap": "round",
      });
      return g;
    }

    function render() {
      blanketLayer.replaceChildren();
      trackLayer.replaceChildren();
      applesLayer.replaceChildren();
      basketsLayer.replaceChildren();

      const qMax = Math.floor(total / baskets);
      const fairCapacity = qMax * baskets;
      const roundsDealt = Math.floor(dealt / baskets);
      const remAfterFair = total - fairCapacity;
      const allFairDealt = dealt >= fairCapacity;

      ctx.shape(trackLayer, "rect", {
        x: 38,
        y: 34,
        width: 564,
        height: 40,
        rx: 16,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.5,
      });
      ctx.shape(
        trackLayer,
        "text",
        { x: 54, y: 59, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        `Apples: ${total}`,
      );
      ctx.shape(trackLayer, "line", {
        x1: trackX0,
        y1: trackY,
        x2: trackX1,
        y2: trackY,
        stroke: "var(--line)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      const hx = trackX0 + ((total - 1) / 23) * (trackX1 - trackX0);
      ctx.shape(trackLayer, "line", {
        x1: trackX0,
        y1: trackY,
        x2: hx,
        y2: trackY,
        stroke: "#d97706",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      moveHandle(appleHandle, hx, trackY);

      ctx.shape(blanketLayer, "rect", {
        x: 38,
        y: 84,
        width: 564,
        height: 98,
        rx: 18,
        fill: "var(--yellow-soft)",
        stroke: "#d97706",
        "stroke-width": 1.8,
        "stroke-dasharray": "6 4",
      });
      ctx.shape(
        blanketLayer,
        "text",
        { x: 54, y: 105, "font-size": 13, "font-weight": 800, fill: "var(--yellow-ink)" },
        allFairDealt
          ? remAfterFair > 0
            ? `Leftover apples (r = ${remAfterFair}) — not enough for ${baskets} baskets!`
            : "Every apple fits fairly into the baskets!"
          : `Tap an apple to deal it fairly (${total - dealt} waiting)`,
      );

      const waiting = total - dealt;
      for (let i = 0; i < waiting; i++) {
        const col = i % 12;
        const row = Math.floor(i / 12);
        const ax = 66 + col * 44;
        const ay = 130 + row * 32;
        const isLeftover = allFairDealt && remAfterFair > 0;
        const ap = drawApple(applesLayer, ax, ay, 11, isLeftover, !allFairDealt);
        if (!allFairDealt) {
          makeClickable(ap, "Deal one apple", () => {
            if (dealt < fairCapacity) {
              dealt += 1;
              ctx.sfx.pop();
              if (dealt === fairCapacity) ctx.sfx.win();
              render();
            }
          });
        }
      }

      const gap = 12;
      const availW = 564;
      const bw = Math.floor((availW - (baskets - 1) * gap) / baskets);
      for (let b = 0; b < baskets; b++) {
        const bx = 38 + b * (bw + gap);
        const by = 198;
        const bh = 160;
        const countInBasket = Math.floor(dealt / baskets) + (b < dealt % baskets ? 1 : 0);

        const g = ctx.shape(basketsLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: bw,
          height: bh,
          rx: 18,
          fill: allFairDealt ? "var(--success-soft)" : "var(--surface)",
          stroke: allFairDealt ? "var(--success)" : "#b45309",
          "stroke-width": 2.4,
        });
        ctx.shape(
          g,
          "text",
          {
            x: bx + bw / 2,
            y: by + 24,
            "text-anchor": "middle",
            "font-size": 13.5,
            "font-weight": 800,
            fill: allFairDealt ? "var(--success-ink)" : "var(--ink)",
          },
          `Basket ${b + 1}`,
        );
        ctx.shape(
          g,
          "text",
          {
            x: bx + bw / 2,
            y: by + bh - 12,
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 800,
            fill: allFairDealt ? "var(--success-ink)" : "var(--accent)",
          },
          `${countInBasket} inside`,
        );

        const cols = Math.max(2, Math.floor((bw - 18) / 28));
        for (let k = 0; k < countInBasket; k++) {
          const c = k % cols;
          const r = Math.floor(k / cols);
          const xOff = bx + (bw - (Math.min(cols, countInBasket) - 1) * 26) / 2 + c * 26;
          const yOff = by + 54 + r * 28;
          if (yOff <= by + bh - 34) {
            drawApple(g, xOff, yOff, 9.5, false, false);
          }
        }

        makeClickable(g, `Deal round into Basket ${b + 1}`, () => {
          if (dealt < fairCapacity) {
            dealt = Math.min(fairCapacity, dealt + baskets);
            ctx.sfx.pop();
            if (dealt === fairCapacity) ctx.sfx.win();
            render();
          }
        });
      }

      const eqStr = allFairDealt
        ? `${total} ÷ ${baskets} = ${qMax}${remAfterFair ? ` R ${remAfterFair}` : ""}`
        : `${dealt} of ${total} dealt → ${baskets} baskets`;
      ctx.status(
        allFairDealt
          ? `🌟 ${total} ÷ ${baskets} = ${qMax} each${remAfterFair ? `, ${remAfterFair} left!` : ", zero left!"}`
          : `Tap apple or basket to deal (Rd ${roundsDealt + 1})`,
        allFairDealt ? "good" : "",
      );
      addReadout(ctx, [
        ["Division", eqStr, "var(--ld-mint-ink)"],
        ["Quotient (q)", `${qMax} each`],
        ["Remainder (r)", `${remAfterFair} left`, remAfterFair ? "var(--ld-amber-ink)" : "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("13 ÷ 4", () => { total = 13; baskets = 4; dealt = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("17 ÷ 5", () => { total = 17; baskets = 5; dealt = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("12 ÷ 3", () => { total = 12; baskets = 3; dealt = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("19 ÷ 6", () => { total = 19; baskets = 6; dealt = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Apple", () => { total = clamp(total - 1, 1, 24); dealt = Math.min(dealt, Math.floor(total / baskets) * baskets); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Apple", () => { total = clamp(total + 1, 1, 24); ctx.sfx.pop(); render(); }),
      ctx.btn("− Basket", () => { baskets = clamp(baskets - 1, 2, 6); dealt = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("+ Basket", () => { baskets = clamp(baskets + 1, 2, 6); dealt = 0; ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Deal 1 round", () => {
        const cap = Math.floor(total / baskets) * baskets;
        if (dealt < cap) {
          dealt = Math.min(cap, dealt + baskets);
          ctx.sfx.pop();
          if (dealt === cap) ctx.sfx.win();
          render();
        }
      }, { primary: true }),
      ctx.btn("Deal All", () => {
        dealt = Math.floor(total / baskets) * baskets;
        ctx.sfx.win();
        render();
      }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Empty", () => {
        dealt = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2. 3-6: Bundle Packing (89 ÷ 9) (Original Ch.1 — preserved)
  function mountBundlePacking(ctx) {
    let n = 89;
    let d = 9;
    let step = 0;

    const labels = ["Pack tens", "Share tens", "Unpack", "Share ones", "Answer"];
    const svg = ctx.svg("Tens and ones bundle sharing", "0 0 640 400");
    ctx.stage.append(svg);

    const stepLayer = ctx.shape(svg, "g", {});
    const traysLayer = ctx.shape(svg, "g", {});

    function drawBundle(parent, x, y, w = 22, h = 22) {
      const g = ctx.shape(parent, "g", {});
      ctx.shape(g, "rect", {
        x,
        y,
        width: w,
        height: h,
        rx: 5,
        fill: "#fbbf24",
        stroke: "#92400e",
        "stroke-width": 1.8,
      });
      ctx.shape(
        g,
        "text",
        {
          x: x + w / 2,
          y: y + h / 2 + 4,
          "text-anchor": "middle",
          "font-size": 10.5,
          "font-weight": 800,
          fill: "#451a03",
        },
        "10",
      );
      return g;
    }

    function drawSingle(parent, x, y, r = 5.5) {
      ctx.shape(parent, "circle", {
        cx: x,
        cy: y,
        r,
        fill: "#38bdf8",
        stroke: "#0369a1",
        "stroke-width": 1.6,
      });
    }

    function render() {
      stepLayer.replaceChildren();
      traysLayer.replaceChildren();

      const tens = Math.floor(n / 10);
      const ones = n % 10;
      const tq = Math.floor(tens / d);
      const tr = tens % d;
      const available = tr * 10 + ones;
      const oq = Math.floor(available / d);
      const r = available % d;
      const qTotal = Math.floor(n / d);

      const sw = 108;
      labels.forEach((lbl, i) => {
        const sx = 38 + i * (sw + 6);
        const active = i === step;
        const g = ctx.shape(stepLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", {
          x: sx,
          y: 34,
          width: sw,
          height: 30,
          rx: 12,
          fill: active ? "#0f6e56" : "var(--surface-low)",
          stroke: active ? "#0f6e56" : "var(--line)",
          "stroke-width": 1.5,
        });
        ctx.shape(
          g,
          "text",
          {
            x: sx + sw / 2,
            y: 53,
            "text-anchor": "middle",
            "font-size": 11.5,
            "font-weight": 800,
            fill: active ? "#ffffff" : "var(--ink)",
          },
          lbl,
        );
        makeClickable(g, `Step ${i + 1}: ${lbl}`, () => {
          step = i;
          ctx.sfx.pop();
          if (step === 4) ctx.sfx.win();
          render();
        });
      });

      if (step === 0) {
        ctx.shape(traysLayer, "rect", {
          x: 38,
          y: 78,
          width: 274,
          height: 274,
          rx: 20,
          fill: "var(--surface-low)",
          stroke: "#d97706",
          "stroke-width": 2,
        });
        ctx.shape(
          traysLayer,
          "text",
          { x: 56, y: 106, "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
          `${tens} bundles of 10`,
        );
        for (let i = 0; i < tens; i++) {
          const col = i % 5;
          const row = Math.floor(i / 5);
          const b = drawBundle(traysLayer, 58 + col * 48, 128 + row * 48, 38, 34);
          b.classList.add("ld-clickable");
          b.onclick = () => {
            step = 1;
            ctx.sfx.pop();
            render();
          };
        }

        ctx.shape(traysLayer, "rect", {
          x: 328,
          y: 78,
          width: 274,
          height: 274,
          rx: 20,
          fill: "var(--surface-low)",
          stroke: "#0284c7",
          "stroke-width": 2,
        });
        ctx.shape(
          traysLayer,
          "text",
          { x: 346, y: 106, "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
          `${ones} single blocks`,
        );
        for (let i = 0; i < ones; i++) {
          const col = i % 5;
          const row = Math.floor(i / 5);
          drawSingle(traysLayer, 370 + col * 44, 150 + row * 48, 13);
        }
      } else {
        const cols = d <= 3 ? d : 3;
        const rows = Math.ceil(d / cols);
        const gridW = step < 3 || r > 0 ? 378 : 564;
        const cellW = Math.floor((gridW - (cols - 1) * 8) / cols);
        const cellH = Math.floor((276 - (rows - 1) * 8) / rows);

        for (let i = 0; i < d; i++) {
          const c = i % cols;
          const row = Math.floor(i / cols);
          const tx = 38 + c * (cellW + 8);
          const ty = 78 + row * (cellH + 8);
          ctx.shape(traysLayer, "rect", {
            x: tx,
            y: ty,
            width: cellW,
            height: cellH,
            rx: 14,
            fill: step === 4 ? "var(--success-soft)" : "var(--surface)",
            stroke: step === 4 ? "var(--success)" : "var(--line)",
            "stroke-width": 1.8,
          });
          ctx.shape(
            traysLayer,
            "text",
            { x: tx + 10, y: ty + 18, "font-size": 11.5, "font-weight": 800, fill: step === 4 ? "var(--success-ink)" : "var(--ink)" },
            `Friend ${i + 1}`,
          );
          ctx.shape(
            traysLayer,
            "text",
            {
              x: tx + cellW - 8,
              y: ty + 18,
              "text-anchor": "end",
              "font-size": 11.5,
              "font-weight": 800,
              fill: step === 4 ? "var(--success-ink)" : "var(--accent)",
            },
            step >= 3 ? `${qTotal}` : `${tq}×10`,
          );

          let bx = tx + 10;
          const by = ty + 26;
          for (let b = 0; b < Math.min(tq, 4); b++) {
            drawBundle(traysLayer, bx + b * 24, by, 20, 18);
          }
          if (tq > 4) {
            ctx.shape(
              traysLayer,
              "text",
              { x: tx + 10, y: by + 14, "font-size": 11, "font-weight": 800, fill: "var(--cat-words-ink)" },
              `+${tq - 4}×10`,
            );
          }
          if (step >= 3) {
            const singY = by + (tq > 0 ? 28 : 10);
            for (let s = 0; s < oq; s++) {
              const sc = s % 6;
              const sr = Math.floor(s / 6);
              const sx = tx + 14 + sc * 15;
              const sy = singY + sr * 14;
              if (sy < ty + cellH - 8) drawSingle(traysLayer, sx, sy, 5);
            }
          }
        }

        if (step < 3 || r > 0) {
          const rx = 428;
          const ry = 78;
          const rw = 174;
          const rh = 276;
          ctx.shape(traysLayer, "rect", {
            x: rx,
            y: ry,
            width: rw,
            height: rh,
            rx: 18,
            fill: step === 2 ? "var(--sky-soft)" : "var(--yellow-soft)",
            stroke: step === 2 ? "#0284c7" : "#d97706",
            "stroke-width": 2,
          });
          ctx.shape(
            traysLayer,
            "text",
            { x: rx + rw / 2, y: ry + 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" },
            step === 1
              ? `Leftover tens (${tr})`
              : step === 2
                ? `Unpacked (${available})`
                : `Remainder (${r})`,
          );

          if (step === 1) {
            for (let i = 0; i < tr; i++) {
              const b = drawBundle(traysLayer, rx + 18 + (i % 4) * 36, ry + 48 + Math.floor(i / 4) * 32, 30, 26);
              b.classList.add("ld-clickable");
              b.onclick = () => {
                step = 2;
                ctx.sfx.pop();
                render();
              };
            }
            ctx.shape(
              traysLayer,
              "text",
              { x: rx + rw / 2, y: ry + 184, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cat-numbers)" },
              `+ ${ones} singles waiting`,
            );
            for (let i = 0; i < ones; i++) {
              drawSingle(traysLayer, rx + 24 + (i % 5) * 30, ry + 206 + Math.floor(i / 5) * 24, 7);
            }
          } else if (step === 2) {
            const showCount = Math.min(available, 48);
            for (let i = 0; i < showCount; i++) {
              drawSingle(traysLayer, rx + 20 + (i % 8) * 19, ry + 50 + Math.floor(i / 8) * 24, 5.5);
            }
            if (available > 48) {
              ctx.shape(
                traysLayer,
                "text",
                { x: rx + rw / 2, y: ry + rh - 20, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cat-numbers)" },
                `Total ${available} ones!`,
              );
            }
          } else {
            for (let i = 0; i < r; i++) {
              drawSingle(traysLayer, rx + 26 + (i % 5) * 30, ry + 66 + Math.floor(i / 5) * 30, 8);
            }
          }
        }
      }

      const eqText =
        step === 4
          ? `${n} ÷ ${d} = ${qTotal}${r ? ` remainder ${r}` : ""}`
          : `${n} = ${tens}×10 + ${ones} → ${d} friends`;

      const statusMsg = [
        `Step 1: Pack ${n} as ${tens} tens + ${ones} singles.`,
        `Step 2: Give ${tq} tens each; ${tr} bundles left.`,
        `Step 3: Unpack ${tr} tens + ${ones} = ${available} singles.`,
        `Step 4: Share ${available} singles → ${oq} each, ${r} left.`,
        `🌟 ${n} ÷ ${d} = ${qTotal}${r ? ` R ${r}` : " (exact!)"}`,
      ][step];

      ctx.status(statusMsg, step === 4 ? "good" : "");
      addReadout(ctx, [
        ["Equation", eqText, "var(--ld-mint-ink)"],
        ["Tens Share", `${tens} ÷ ${d} = ${tq} R ${tr}`],
        ["Unpacked", `${tr}×10 + ${ones} = ${available}`],
        ["Check", `${d}×${qTotal} + ${r} = ${n}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("89 ÷ 9", () => { n = 89; d = 9; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("47 ÷ 3", () => { n = 47; d = 3; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("56 ÷ 4", () => { n = 56; d = 4; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("0 ÷ 3", () => { n = 0; d = 3; step = 0; ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("−10 Blocks", () => { n = clamp(n - 10, 0, 99); step = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("−1", () => { n = clamp(n - 1, 0, 99); step = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("+1", () => { n = clamp(n + 1, 0, 99); step = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("+10 Blocks", () => { n = clamp(n + 10, 0, 99); step = 0; ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Friend", () => { d = clamp(d - 1, 1, 9); step = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("+ Friend", () => { d = clamp(d + 1, 1, 9); step = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("Next step →", () => {
        step = Math.min(4, step + 1);
        if (step === 4) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset steps" }),
    ]);

    render();
  }

  // 3. 3-6: Cookie Tray Grouping (Quotative / Measurement Division)
  function mountCookieTrayGrouping(ctx) {
    let cookies = 17;
    let packSize = 4;
    let packedGroups = 0;

    const svg = ctx.svg("Cookie tray equal-size grouping", "0 0 640 400");
    ctx.stage.append(svg);
    const trayLayer = ctx.shape(svg, "g", {});
    const boxLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 176;
    const trackX1 = 568;
    const trackY = 52;

    const cookieHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#b45309",
      r: 14,
      hitR: 24,
      label: "🍪",
      pulse: true,
      attrs: { "aria-label": "Drag total cookies" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - trackX0) / (trackX1 - trackX0), 0, 1);
          const next = clamp(Math.round(4 + frac * 20), 4, 24);
          if (next !== cookies) {
            cookies = next;
            packedGroups = Math.min(packedGroups, Math.floor(cookies / packSize));
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawCookie(parent, cx, cy, r = 12, leftover = false) {
      const g = ctx.shape(parent, "g", { class: !leftover ? "ld-clickable" : "" });
      ctx.shape(g, "circle", {
        cx,
        cy,
        r,
        fill: leftover ? "#fcd34d" : "#d97706",
        stroke: leftover ? "#b45309" : "#78350f",
        "stroke-width": 2,
      });
      for (const [dx, dy] of [[-4, -3], [4, -2], [0, 4], [-3, 3]]) {
        ctx.shape(g, "circle", { cx: cx + dx * (r / 12), cy: cy + dy * (r / 12), r: 1.8, fill: "#451a03" });
      }
      return g;
    }

    function render() {
      trayLayer.replaceChildren();
      boxLayer.replaceChildren();

      const maxGroups = Math.floor(cookies / packSize);
      packedGroups = clamp(packedGroups, 0, maxGroups);
      const rem = cookies - maxGroups * packSize;
      const done = packedGroups === maxGroups;

      panelBox(ctx, trayLayer, 36, 32, 568, 40, { rx: 14 });
      ctx.shape(trayLayer, "text", { x: 52, y: 57, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `Cookies: ${cookies}`);
      ctx.shape(trayLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line)", "stroke-width": 6, "stroke-linecap": "round" });
      const hx = trackX0 + ((cookies - 4) / 20) * (trackX1 - trackX0);
      ctx.shape(trayLayer, "line", { x1: trackX0, y1: trackY, x2: hx, y2: trackY, stroke: "#b45309", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(cookieHandle, hx, trackY);

      // Baking sheet (unpacked)
      panelBox(ctx, trayLayer, 36, 84, 568, 126, {
        fill: "var(--ld-svg-panel)",
        stroke: "#b45309",
        attrs: { "stroke-dasharray": "6 4" },
      });
      const unpacked = cookies - packedGroups * packSize;
      ctx.shape(
        trayLayer,
        "text",
        { x: 54, y: 108, "font-size": 13, "font-weight": 800, fill: "var(--ld-amber-ink)" },
        done
          ? rem > 0
            ? `Crumbs left: ${rem} cookie${rem > 1 ? "s" : ""} (need ${packSize} per bag)`
            : "Every cookie is bagged!"
          : `Tap cookies to pack a bag of ${packSize} (${unpacked} on sheet)`,
      );

      for (let i = 0; i < unpacked; i++) {
        const col = i % 12;
        const row = Math.floor(i / 12);
        const ck = drawCookie(trayLayer, 68 + col * 44, 138 + row * 40, 13, done && rem > 0);
        if (!done) {
          makeClickable(ck, `Pack bag of ${packSize} cookies`, () => {
            if (packedGroups < maxGroups) {
              packedGroups++;
              if (packedGroups === maxGroups) ctx.sfx.win();
              else ctx.sfx.pop();
              render();
            }
          });
        }
      }

      // Packed bags
      const cols = Math.max(1, Math.min(6, maxGroups || 1));
      const bw = Math.floor((568 - (cols - 1) * 10) / cols);
      for (let b = 0; b < maxGroups; b++) {
        const col = b % 6;
        const row = Math.floor(b / 6);
        const bx = 36 + col * (bw + 10);
        const by = 224 + row * 72;
        const filled = b < packedGroups;
        const g = ctx.shape(boxLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: bw,
          height: 64,
          rx: 14,
          fill: filled ? "var(--ld-mint)" : "var(--surface)",
          stroke: filled ? "#0f6e56" : "var(--line)",
          "stroke-width": filled ? 2.2 : 1.5,
          "stroke-dasharray": filled ? null : "4 3",
        });
        ctx.shape(
          g,
          "text",
          { x: bx + bw / 2, y: by + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: filled ? "var(--ld-mint-ink)" : "var(--muted)" },
          filled ? `Bag ${b + 1} (${packSize})` : `Tap to pack ${packSize}`,
        );
        if (filled) {
          const gapC = Math.min(22, (bw - 18) / Math.max(1, packSize));
          const sx0 = bx + bw / 2 - ((packSize - 1) * gapC) / 2;
          for (let k = 0; k < packSize; k++) {
            drawCookie(g, sx0 + k * gapC, by + 42, 8.5, false);
          }
        }
        makeClickable(g, `Pack bag ${b + 1}`, () => {
          if (!filled) {
            packedGroups = Math.min(maxGroups, packedGroups + 1);
            if (packedGroups === maxGroups) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        });
      }

      ctx.status(
        done
          ? `🌟 ${cookies} ÷ ${packSize} = ${maxGroups} bags${rem ? ` + ${rem} left` : " (exact!)"}`
          : `Pack ${packSize} cookies per bag (${packedGroups}/${maxGroups} bags)`,
        done ? "good" : "",
      );
      addReadout(ctx, [
        ["Cookies", `${cookies}`],
        ["Bag Size", `${packSize} each`],
        ["Full Bags", `${packedGroups} / ${maxGroups}`, "var(--ld-mint-ink)"],
        ["Leftover", `${cookies - packedGroups * packSize}`, rem ? "var(--ld-amber-ink)" : "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Pack 3", () => { packSize = 3; packedGroups = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("Pack 4", () => { packSize = 4; packedGroups = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("Pack 5", () => { packSize = 5; packedGroups = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("Pack 6", () => { packSize = 6; packedGroups = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Pack 1 Bag", () => {
        const mx = Math.floor(cookies / packSize);
        if (packedGroups < mx) {
          packedGroups++;
          if (packedGroups === mx) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }
      }, { primary: true }),
      ctx.btn("Pack All", () => {
        packedGroups = Math.floor(cookies / packSize);
        ctx.sfx.win();
        render();
      }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Unpack", () => { packedGroups = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 4. 3-6: Skip-Counting Hop-Back (Number Line Repeated Subtraction)
  function mountBunnySkipJumps(ctx) {
    let startN = 17;
    let jumpSize = 4;
    let hops = 0;

    const svg = ctx.svg("Bunny hop-back number line division", "0 0 640 400");
    ctx.stage.append(svg);
    const lineLayer = ctx.shape(svg, "g", {});
    const hopLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 54;
    const x1 = 594;
    const axisY = 266;
    const maxN = 24;
    const toX = (v) => x0 + (v / maxN) * (x1 - x0);

    const startHandle = ctx.handle(handleLayer, toX(startN), axisY + 46, {
      color: "#0f6e56",
      r: 14,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag starting number N" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - x0) / (x1 - x0)) * maxN), 2, maxN);
          if (next !== startN) {
            startN = next;
            hops = Math.min(hops, Math.floor(startN / jumpSize));
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      lineLayer.replaceChildren();
      hopLayer.replaceChildren();

      const maxHops = Math.floor(startN / jumpSize);
      hops = clamp(hops, 0, maxHops);
      const pos = startN - hops * jumpSize;
      const done = hops === maxHops;

      panelBox(ctx, lineLayer, 26, 36, 588, 326, { fill: "var(--ld-svg-panel)" });
      ctx.shape(
        lineLayer,
        "text",
        { x: 320, y: 66, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        `Start at ${startN} · Jump back by ${jumpSize} each hop!`,
      );

      // Number line
      ctx.shape(lineLayer, "line", { x1: x0, y1: axisY, x2: x1, y2: axisY, stroke: "var(--ink)", "stroke-width": 3 });
      for (let i = 0; i <= maxN; i++) {
        const tx = toX(i);
        const major = i % 2 === 0;
        ctx.shape(lineLayer, "line", { x1: tx, y1: axisY - (major ? 8 : 4), x2: tx, y2: axisY + (major ? 8 : 4), stroke: "var(--ink)", "stroke-width": major ? 2 : 1.2 });
        if (i % 2 === 0 || i === startN || i === pos) {
          ctx.shape(
            lineLayer,
            "text",
            { x: tx, y: axisY + 22, "text-anchor": "middle", "font-size": 11.5, "font-weight": i === pos ? 900 : 700, fill: i === pos ? "var(--ld-mint-ink)" : "var(--muted)" },
            String(i),
          );
        }
      }

      // Draw hop arcs backward
      for (let h = 0; h < hops; h++) {
        const a = startN - h * jumpSize;
        const b = a - jumpSize;
        const ax = toX(a);
        const bx = toX(b);
        const mx = (ax + bx) / 2;
        const arcH = Math.min(110, 42 + jumpSize * 10);
        const d = `M${ax} ${axisY - 6} Q${mx} ${axisY - arcH} ${bx} ${axisY - 6}`;
        ctx.shape(hopLayer, "path", { d, fill: "none", stroke: "#0284c7", "stroke-width": 3 });
        ctx.shape(hopLayer, "text", { x: mx, y: axisY - arcH * 0.56, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ld-sky-ink)" }, `−${jumpSize}`);
      }

      // Bunny marker at current position
      const bx = toX(pos);
      const bunnyG = ctx.shape(hopLayer, "g", { class: "ld-clickable" });
      ctx.shape(bunnyG, "circle", { cx: bx, cy: axisY - 18, r: 17, fill: done ? "var(--ld-mint)" : "var(--ld-amber)", stroke: done ? "#0f6e56" : "#b45309", "stroke-width": 2.4 });
      ctx.shape(bunnyG, "text", { x: bx, y: axisY - 12, "text-anchor": "middle", "font-size": 17 }, "🐰");
      makeClickable(bunnyG, `Hop back by ${jumpSize}`, () => {
        if (hops < maxHops) {
          hops++;
          if (hops === maxHops) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }
      });

      // Handle track at bottom
      ctx.shape(lineLayer, "line", { x1: x0, y1: axisY + 46, x2: x1, y2: axisY + 46, stroke: "var(--line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(startHandle, toX(startN), axisY + 46);

      ctx.status(
        done
          ? `🌟 ${hops} hops of ${jumpSize}! Landed at r = ${pos}.`
          : `Tap 🐰 or "Hop −${jumpSize}" (${pos} left)`,
        done ? "good" : "",
      );
      addReadout(ctx, [
        ["Equation", `${startN} ÷ ${jumpSize} = ${maxHops} R ${startN % jumpSize}`, "var(--ld-mint-ink)"],
        ["Hops Taken", `${hops} / ${maxHops}`],
        ["Position", `${pos}`, pos < jumpSize ? "var(--ld-amber-ink)" : "var(--ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Jump 2", () => { jumpSize = 2; hops = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("Jump 3", () => { jumpSize = 3; hops = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("Jump 4", () => { jumpSize = 4; hops = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("Jump 5", () => { jumpSize = 5; hops = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Hop Back →", () => {
        const mx = Math.floor(startN / jumpSize);
        if (hops < mx) {
          hops++;
          if (hops === mx) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }
      }, { primary: true }),
      ctx.btn("Hop All", () => { hops = Math.floor(startN / jumpSize); ctx.sfx.win(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Start", () => { hops = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 5. 3-6: Remainder Monster Snacks
  function mountLeftoverMonsters(ctx) {
    let snacks = 14;
    let monsters = 4;
    let fed = false;

    const svg = ctx.svg("Monster snacks fair remainder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 170;
    const trackX1 = 568;
    const trackY = 52;

    const snackHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#7c3aed",
      r: 14,
      hitR: 24,
      label: "🍓",
      pulse: true,
      attrs: { "aria-label": "Drag snack count" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(3 + ((px - trackX0) / (trackX1 - trackX0)) * 22), 3, 25);
          if (next !== snacks) {
            snacks = next;
            fed = true;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const q = Math.floor(snacks / monsters);
      const r = snacks % monsters;

      panelBox(ctx, layer, 36, 32, 568, 40, { rx: 14 });
      ctx.shape(layer, "text", { x: 52, y: 57, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `Snacks: ${snacks}`);
      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(snackHandle, trackX0 + ((snacks - 3) / 22) * (trackX1 - trackX0), trackY);

      // Monsters row
      const mw = Math.floor((396 - (monsters - 1) * 10) / monsters);
      for (let m = 0; m < monsters; m++) {
        const mx = 36 + m * (mw + 10);
        const g = ctx.shape(layer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", {
          x: mx,
          y: 88,
          width: mw,
          height: 268,
          rx: 18,
          fill: fed ? "var(--ld-violet)" : "var(--surface)",
          stroke: "#6d28d9",
          "stroke-width": 2,
        });
        ctx.shape(g, "text", { x: mx + mw / 2, y: 122, "text-anchor": "middle", "font-size": 26 }, "👾");
        ctx.shape(g, "text", { x: mx + mw / 2, y: 146, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ld-violet-ink)" }, fed ? `${q} each` : "Hungry!");
        const shown = fed ? q : 0;
        const cols = Math.max(2, Math.floor((mw - 14) / 22));
        for (let k = 0; k < shown; k++) {
          const sx = mx + mw / 2 - ((Math.min(cols, shown) - 1) * 20) / 2 + (k % cols) * 20;
          const sy = 178 + Math.floor(k / cols) * 24;
          if (sy < 340) {
            ctx.shape(g, "circle", { cx: sx, cy: sy, r: 7.5, fill: "#f43f5e", stroke: "#881337", "stroke-width": 1.6 });
          }
        }
        makeClickable(g, `Feed monster ${m + 1}`, () => { fed = true; ctx.sfx.win(); render(); });
      }

      // Jar for leftover remainder
      panelBox(ctx, layer, 446, 88, 158, 268, {
        fill: r === 0 && fed ? "var(--ld-mint)" : "var(--ld-amber)",
        stroke: r === 0 && fed ? "#0f6e56" : "#d97706",
      });
      ctx.shape(layer, "text", { x: 525, y: 118, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: r === 0 && fed ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)" }, fed ? `Jar (r = ${r})` : "Snack Pile");
      const jarCount = fed ? r : snacks;
      for (let k = 0; k < Math.min(jarCount, 24); k++) {
        ctx.shape(layer, "circle", {
          cx: 472 + (k % 4) * 34,
          cy: 152 + Math.floor(k / 4) * 30,
          r: 9.5,
          fill: "#f59e0b",
          stroke: "#78350f",
          "stroke-width": 1.8,
        });
      }

      ctx.status(
        fed
          ? `🌟 ${snacks} ÷ ${monsters} = ${q} each, ${r} in the jar!`
          : `Tap a monster or "Feed Fairly" to share ${snacks} snacks!`,
        fed ? "good" : "",
      );
      addReadout(ctx, [
        ["Snacks", `${snacks}`],
        ["Monsters", `${monsters}`],
        ["Each Gets", fed ? `${q}` : "Tap Feed", "var(--ld-mint-ink)"],
        ["Jar (r)", fed ? `${r}` : `${snacks}`, r ? "var(--ld-amber-ink)" : "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2 Monsters", () => { monsters = 2; fed = true; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("3 Monsters", () => { monsters = 3; fed = true; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("4 Monsters", () => { monsters = 4; fed = true; ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
      ctx.btn("5 Monsters", () => { monsters = 5; fed = true; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Feed Fairly!", () => { fed = true; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("↺ Gather", () => { fed = false; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 6. 3-6: Pizza Slice Crew
  function mountPizzaSliceCrew(ctx) {
    let slices = 11;
    let plates = 3;
    let dealt = 0;

    const svg = ctx.svg("Equal pizza slice sharing", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 166;
    const trackX1 = 568;
    const trackY = 52;

    const sliceHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#dc2626",
      r: 14,
      hitR: 24,
      label: "🍕",
      pulse: true,
      attrs: { "aria-label": "Drag pizza slices" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(3 + ((px - trackX0) / (trackX1 - trackX0)) * 17), 3, 20);
          if (next !== slices) {
            slices = next;
            dealt = Math.min(dealt, Math.floor(slices / plates) * plates);
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawSlice(parent, cx, cy, size = 14) {
      ctx.shape(parent, "polygon", {
        points: `${cx},${cy - size} ${cx - size * 0.72},${cy + size * 0.7} ${cx + size * 0.72},${cy + size * 0.7}`,
        fill: "#fbbf24",
        stroke: "#b45309",
        "stroke-width": 1.8,
      });
      ctx.shape(parent, "circle", { cx, cy: cy + 2, r: 2.5, fill: "#dc2626" });
    }

    function render() {
      layer.replaceChildren();
      const q = Math.floor(slices / plates);
      const cap = q * plates;
      dealt = clamp(dealt, 0, cap);
      const rem = slices - cap;
      const done = dealt === cap;

      panelBox(ctx, layer, 36, 32, 568, 40, { rx: 14 });
      ctx.shape(layer, "text", { x: 52, y: 57, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `Slices: ${slices}`);
      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(sliceHandle, trackX0 + ((slices - 3) / 17) * (trackX1 - trackX0), trackY);

      panelBox(ctx, layer, 36, 84, 568, 92, { fill: "var(--ld-amber)", stroke: "#d97706", attrs: { "stroke-dasharray": "6 4" } });
      ctx.shape(layer, "text", { x: 54, y: 106, "font-size": 13, "font-weight": 800, fill: "var(--ld-amber-ink)" }, done ? (rem ? `Extra slices left: ${rem}` : "All slices shared fairly!") : `Tap box to serve 1 round (${slices - dealt} left)`);
      const boxG = ctx.shape(layer, "g", { class: !done ? "ld-clickable" : "" });
      const leftOnBox = slices - dealt;
      for (let i = 0; i < leftOnBox; i++) {
        drawSlice(boxG, 64 + (i % 14) * 38, 144 + Math.floor(i / 14) * 20, 11);
      }
      if (!done) {
        makeClickable(boxG, "Serve one round of pizza slices", () => {
          if (dealt < cap) {
            dealt = Math.min(cap, dealt + plates);
            if (dealt === cap) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        });
      }

      const pw = Math.floor((568 - (plates - 1) * 12) / plates);
      for (let p = 0; p < plates; p++) {
        const px = 36 + p * (pw + 12);
        const cx = px + pw / 2;
        const cy = 278;
        const count = Math.floor(dealt / plates);
        ctx.shape(layer, "circle", { cx, cy, r: Math.min(72, pw * 0.44), fill: done ? "var(--ld-mint)" : "var(--surface)", stroke: done ? "#0f6e56" : "var(--line-strong)", "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: cx, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Plate ${p + 1}: ${count}`);
        for (let k = 0; k < count; k++) {
          const ang = (k / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
          const rOff = count === 1 ? 0 : 28;
          drawSlice(layer, cx + rOff * Math.cos(ang), cy + rOff * Math.sin(ang), 12);
        }
      }

      ctx.status(done ? `🌟 ${slices} ÷ ${plates} = ${q} slices each, ${rem} left!` : `Serving ${plates} plates (${dealt}/${cap} served)`, done ? "good" : "");
      addReadout(ctx, [
        ["Slices", `${slices}`],
        ["Plates", `${plates}`],
        ["Per Plate", `${q}`, "var(--ld-mint-ink)"],
        ["Leftover", `${rem}`, rem ? "var(--ld-amber-ink)" : "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2 Plates", () => { plates = 2; dealt = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("3 Plates", () => { plates = 3; dealt = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("4 Plates", () => { plates = 4; dealt = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("5 Plates", () => { plates = 5; dealt = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Serve Round", () => {
        const cap = Math.floor(slices / plates) * plates;
        if (dealt < cap) {
          dealt = Math.min(cap, dealt + plates);
          if (dealt === cap) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }
      }, { primary: true }),
      ctx.btn("Serve All", () => { dealt = Math.floor(slices / plates) * plates; ctx.sfx.win(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("↺", () => { dealt = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset plates" }),
    ]);

    render();
  }

  // 7. 3-6: Sticker Sheet Arrays
  function mountStickerSheetArrays(ctx) {
    let total = 20;
    let cols = 4;

    const svg = ctx.svg("Sticker sheet array division", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 84;
    const oy = 84;
    const cell = 38;

    const colHandle = ctx.handle(handleLayer, ox + cols * cell, oy + 120, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag columns in sticker sheet" },
      onDrag: {
        onMove: (px) => {
          const nextCols = clamp(Math.round((px - ox) / cell), 2, 8);
          if (nextCols !== cols) {
            cols = nextCols;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const rows = Math.floor(total / cols);
      const rem = total % cols;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 56, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        `${total} stickers in rows of ${cols}  →  ${rows} full rows + ${rem} extra`,
      );

      // Array rectangle
      const sheetW = cols * cell;
      const sheetH = Math.max(1, rows) * cell;
      ctx.shape(layer, "rect", {
        x: ox - 8,
        y: oy - 8,
        width: sheetW + 16,
        height: sheetH + 16,
        rx: 14,
        fill: rem === 0 ? "var(--ld-mint)" : "var(--surface)",
        stroke: rem === 0 ? "#0f6e56" : "#0284c7",
        "stroke-width": 2.4,
      });

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const sx = ox + c * cell + cell / 2;
          const sy = oy + r * cell + cell / 2;
          ctx.shape(layer, "circle", { cx: sx, cy: sy, r: 13, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.8 });
          ctx.shape(layer, "text", { x: sx, y: sy + 5, "text-anchor": "middle", "font-size": 13, fill: "#713f12" }, "★");
        }
      }

      // Leftover stickers outside sheet
      if (rem > 0) {
        panelBox(ctx, layer, 424, 90, 166, 232, { fill: "var(--ld-amber)", stroke: "#d97706", attrs: { "stroke-dasharray": "5 4" } });
        ctx.shape(layer, "text", { x: 507, y: 118, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ld-amber-ink)" }, `Leftovers (${rem})`);
        for (let k = 0; k < rem; k++) {
          const sx = 468 + (k % 3) * 38;
          const sy = 158 + Math.floor(k / 3) * 42;
          ctx.shape(layer, "circle", { cx: sx, cy: sy, r: 13, fill: "#fb923c", stroke: "#9a3412", "stroke-width": 1.8 });
          ctx.shape(layer, "text", { x: sx, y: sy + 5, "text-anchor": "middle", "font-size": 13, fill: "#431407" }, "★");
        }
      }

      ctx.shape(layer, "line", { x1: ox + 2 * cell, y1: 344, x2: ox + 8 * cell, y2: 344, stroke: "#0284c7", "stroke-width": 4, "stroke-linecap": "round", opacity: 0.4 });
      moveHandle(colHandle, ox + cols * cell, 344);

      ctx.status(rem === 0 ? `🌟 Neat rectangle! ${total} ÷ ${cols} = ${rows} exact rows!` : `${total} ÷ ${cols} = ${rows} rows with ${rem} leftover!`, rem === 0 ? "good" : "");
      addReadout(ctx, [
        ["Stickers", `${total}`],
        ["Row Width", `${cols}`],
        ["Full Rows", `${rows}`, "var(--ld-mint-ink)"],
        ["Leftovers", `${rem}`, rem ? "var(--ld-amber-ink)" : "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("12 ★", () => { total = 12; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("18 ★", () => { total = 18; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("20 ★", () => { total = 20; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("23 ★", () => { total = 23; ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Row Size", () => { cols = clamp(cols - 1, 2, 8); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Row Size", () => { cols = clamp(cols + 1, 2, 8); ctx.sfx.pop(); render(); }),
      ctx.btn("−1 ★", () => { total = clamp(total - 1, 4, 24); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 ★", () => { total = clamp(total + 1, 4, 24); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 8. 3-6: Half & Double Seesaw
  function mountHalvingDoublingSeesaw(ctx) {
    let length = 16;
    let parts = 2; // 2 (halves) or 4 (quarters)
    let probe = 8;

    const svg = ctx.svg("Half and quarter ribbon cutter", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 72;
    const barW = 496;
    const barY = 178;

    const cutHandle = ctx.handle(handleLayer, barX0 + barW / 2, barY + 26, {
      color: "#d97706",
      r: 14,
      hitR: 24,
      label: "✂",
      pulse: true,
      attrs: { "aria-label": "Drag scissor cut handle" },
      onDrag: {
        onMove: (px) => {
          const val = clamp(Math.round(((px - barX0) / barW) * length), 1, length - 1);
          if (val !== probe) {
            probe = val;
            if (probe === Math.floor(length / parts)) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const target = length / parts;
      const isFair = Math.abs(probe - target) < 0.01;
      const pxCut = barX0 + (probe / length) * barW;

      panelBox(ctx, layer, 26, 30, 588, 340, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 66, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Cut ribbon ${length} into ${parts} equal pieces!`);

      // Whole ribbon segments
      const segW = barW / length;
      for (let i = 0; i < length; i++) {
        const sx = barX0 + i * segW;
        const inLeft = i < probe;
        ctx.shape(layer, "rect", {
          x: sx + 1,
          y: barY - 26,
          width: segW - 2,
          height: 52,
          rx: 6,
          fill: inLeft ? (isFair ? "#34d399" : "#38bdf8") : "#fde68a",
          stroke: "var(--ink)",
          "stroke-width": 1.4,
        });
      }

      // Target ticks
      for (let p = 1; p < parts; p++) {
        const tx = barX0 + (p / parts) * barW;
        ctx.shape(layer, "line", { x1: tx, y1: barY - 40, x2: tx, y2: barY + 42, stroke: "#0f6e56", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
      }

      // Seesaw scale comparing left piece vs target
      const tilt = clamp((probe - target) * 3, -18, 18);
      ctx.shape(layer, "polygon", { points: "320,300 302,334 338,334", fill: "var(--muted)" });
      ctx.shape(layer, "line", {
        x1: 180,
        y1: 296 - tilt,
        x2: 460,
        y2: 296 + tilt,
        stroke: isFair ? "#0f6e56" : "#d97706",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      ctx.shape(layer, "text", { x: 180, y: 280 - tilt, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-blue-ink)" }, `Yours: ${probe}`);
      ctx.shape(layer, "text", { x: 460, y: 280 + tilt, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-mint-ink)" }, `Fair: ${target}`);

      moveHandle(cutHandle, pxCut, barY + 26, isFair ? "#0f6e56" : "#d97706");

      ctx.status(isFair ? `🌟 Balanced! ${length} ÷ ${parts} = ${target}!` : `Slide ✂ to ${target} to balance the seesaw!`, isFair ? "good" : "");
      addReadout(ctx, [
        ["Ribbon", `${length} units`],
        ["Pieces", `${parts}`],
        ["Your Cut", `${probe}`, isFair ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
        ["Equal Share", `${target}`, "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Half (÷ 2)", () => { parts = 2; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("Quarter (÷ 4)", () => { parts = 4; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("Ribbon 12", () => { length = 12; probe = clamp(probe, 1, 11); ctx.sfx.pop(); render(); }),
      ctx.btn("Ribbon 20", () => { length = 20; probe = clamp(probe, 1, 19); ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Snap Fair!", () => { probe = Math.round(length / parts); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 9. 3-6: Multiply & Divide Fact-Family Bridge
  function mountFactFamilyBridge(ctx) {
    let a = 3;
    let b = 5;
    let mode = "divA"; // "mul" | "divA" | "divB"

    const svg = ctx.svg("Multiplication and division fact family triangle", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const aX0 = 86;
    const aX1 = 276;
    const bX0 = 364;
    const bX1 = 554;
    const trackY = 342;

    const hA = ctx.handle(handleLayer, aX0, trackY, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag factor a" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(2 + ((px - aX0) / (aX1 - aX0)) * 5), 2, 7);
          if (next !== a) { a = next; ctx.sfx.pop(); render(); }
        },
      },
    });
    const hB = ctx.handle(handleLayer, bX0, trackY, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "b",
      attrs: { "aria-label": "Drag factor b" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(2 + ((px - bX0) / (bX1 - bX0)) * 5), 2, 7);
          if (next !== b) { b = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const prod = a * b;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });

      // Fact triangle on left
      ctx.shape(layer, "polygon", {
        points: "178,66 76,254 280,254",
        fill: "var(--surface)",
        stroke: "#0f6e56",
        "stroke-width": 3,
      });
      ctx.shape(layer, "circle", { cx: 178, cy: 66, r: 24, fill: "var(--ld-mint)", stroke: "#0f6e56", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 178, y: 72, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--ld-mint-ink)" }, String(prod));
      ctx.shape(layer, "circle", { cx: 76, cy: 254, r: 22, fill: "var(--ld-sky)", stroke: "#0284c7", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 76, y: 260, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--ld-sky-ink)" }, String(a));
      ctx.shape(layer, "circle", { cx: 280, cy: 254, r: 22, fill: "var(--ld-amber)", stroke: "#d97706", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 280, y: 260, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--ld-amber-ink)" }, String(b));

      // Grid visual on right
      const cell = Math.min(26, Math.floor(220 / Math.max(a, b)));
      const gx0 = 336;
      const gy0 = 76;
      for (let r = 0; r < a; r++) {
        for (let c = 0; c < b; c++) {
          ctx.shape(layer, "rect", {
            x: gx0 + c * cell,
            y: gy0 + r * cell,
            width: cell - 3,
            height: cell - 3,
            rx: 5,
            fill: mode === "divA" ? (r % 2 === 0 ? "#38bdf8" : "#93c5fd") : mode === "divB" ? (c % 2 === 0 ? "#fbbf24" : "#fde68a") : "#34d399",
            stroke: "var(--ink)",
            "stroke-width": 1.2,
          });
        }
      }

      const eq =
        mode === "mul"
          ? `${a} × ${b} = ${prod}`
          : mode === "divA"
            ? `${prod} ÷ ${a} = ${b}`
            : `${prod} ÷ ${b} = ${a}`;

      ctx.shape(layer, "text", { x: 454, y: 292, "text-anchor": "middle", "font-size": 21, "font-weight": 900, fill: "var(--ld-mint-ink)" }, eq);

      ctx.shape(layer, "line", { x1: aX0, y1: trackY, x2: aX1, y2: trackY, stroke: "#0284c7", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: bX0, y1: trackY, x2: bX1, y2: trackY, stroke: "#d97706", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hA, aX0 + ((a - 2) / 5) * (aX1 - aX0), trackY);
      moveHandle(hB, bX0 + ((b - 2) / 5) * (bX1 - bX0), trackY);

      ctx.status(`Fact family: ${a} × ${b} = ${prod}  ↔  ${prod} ÷ ${a} = ${b}`, "good");
      addReadout(ctx, [
        ["Multiply", `${a} × ${b} = ${prod}`],
        ["Divide by a", `${prod} ÷ ${a} = ${b}`, "var(--ld-sky-ink)"],
        ["Divide by b", `${prod} ÷ ${b} = ${a}`, "var(--ld-amber-ink)"],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        { value: "mul", label: "a × b" },
        { value: "divA", label: "N ÷ a" },
        { value: "divB", label: "N ÷ b" },
      ],
      mode,
      (v) => { mode = v; render(); },
    );
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("3 & 5", () => { a = 3; b = 5; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("4 & 6", () => { a = 4; b = 6; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("5 & 7", () => { a = 5; b = 7; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);

    render();
  }

  // Expose Unit 1 chapters for both initialChapters & u1-fair-sharing.js
  const U1_CHAPTERS = [
    {
      id: "fair-share-baskets",
      tier: "3-6",
      icon: "🍎",
      title: "Fair-Share Baskets",
      prompt: "Deal shiny apples into baskets so every friend gets the exact same share!",
      speech: {
        en: "Let's deal the apples fairly into every basket and spot any leftovers!",
        fr: "Partageons les pommes équitablement dans chaque panier et voyons ce qui reste !",
        zh: "把苹果平均分进每个篮子里，看看最后还剩几个！",
        yue: "將蘋果平均分入每個籃入面，睇下最後仲剩幾多個！",
      },
      biggerIdea: {
        summary: "Division splits a pile of things into equal groups. When the pile doesn't split evenly, the extra apples left on the picnic blanket are the remainder r — always smaller than the number of baskets!",
        formula: "N = b × q + r   with   0 ≤ r < b",
        note: "Try 12 ÷ 3 to watch the remainder vanish to zero!",
      },
      mount: (ctx) => mountFairShareBaskets(wrapCtx(ctx)),
    },
    {
      id: "bundle-packing",
      tier: "3-6",
      icon: "📦",
      title: "Bundle Packing (89 ÷ 9)",
      prompt: "Share big tens-bundles first, unpack leftovers into singles, then share again!",
      speech: {
        en: "Share the tens bundles first, unpack any leftover bundles, then share the single blocks!",
        fr: "Partage d'abord les paquets de dix, déballe le reste, puis partage les unités !",
        zh: "先分十个一捆的积木，把剩下的拆开成单个，再继续分！",
        yue: "先分十個一捆嘅積木，將剩低嘅拆開做單個，再繼續分！",
      },
      biggerIdea: {
        summary: "Instead of counting 89 apples one by one, bundle them into tens! Share as many whole tens as you can, unpack the leftover bundles into singles, and share the ones.",
        formula: "89 = 8 tens + 9 ones → 9 friends get 9 each, remainder 8",
        note: "Try 89 ÷ 9 or 0 ÷ 3 using the quick presets.",
      },
      mount: (ctx) => mountBundlePacking(wrapCtx(ctx)),
    },
    {
      id: "cookie-tray-groups",
      tier: "3-6",
      icon: "🍪",
      title: "Cookie Tray Grouping",
      prompt: "Pack cookies into equal-sized bags and spot the leftover crumbs!",
      speech: {
        en: "Put the same number of cookies into each bag and see how many bags you fill!",
        fr: "Mets le même nombre de biscuits dans chaque sac et compte les sacs pleins !",
        zh: "把同样数量的饼干装进袋子里，看看能装满几袋，还剩几块！",
        yue: "將一樣數量嘅曲奇餅裝入袋入面，睇下裝到幾多袋，仲剩幾多塊！",
      },
      biggerIdea: {
        summary: "Grouping asks 'how many bags of size k can we make from N cookies?' Even though the story changes from sharing baskets, the math N ÷ k = q R r is identical!",
        formula: "N = q × k + r   (q bags of k, r leftover)",
        note: "Switch between bags of 3, 4, 5, and 6 cookies.",
      },
      mount: (ctx) => mountCookieTrayGrouping(wrapCtx(ctx)),
    },
    {
      id: "bunny-skip-jumps",
      tier: "3-6",
      icon: "🐰",
      title: "Skip-Counting Hop-Back",
      prompt: "Hop backward along the number line in equal leaps to count how many groups fit!",
      speech: {
        en: "Count how many backward hops of the same size fit before you run out!",
        fr: "Compte combien de sauts égaux en arrière tiennent avant d'arriver au reste !",
        zh: "沿着数轴每次往回跳同样的一步，数一数一共跳了几次！",
        yue: "沿住數軸每次向後跳一樣大步，數下總共跳咗幾多次！",
      },
      biggerIdea: {
        summary: "Division is repeated subtraction! Every backward jump of size d subtracts one group of d until the bunny lands on a remainder smaller than d.",
        formula: "N − d − d − … − d = r   (q jumps of size d)",
        note: "Drag the N handle along the line to test different starting numbers!",
      },
      mount: (ctx) => mountBunnySkipJumps(wrapCtx(ctx)),
    },
    {
      id: "leftover-monsters",
      tier: "3-6",
      icon: "👾",
      title: "Remainder Monster Snacks",
      prompt: "Feed friendly monsters equal snacks and catch the leftovers in the snack jar!",
      speech: {
        en: "Give every monster the exact same snack pile and put any extra into the jar!",
        fr: "Donne exactement la même part à chaque monstre et garde le reste dans le bocal !",
        zh: "给每只小怪兽分同样多的零食，多出来的放进玻璃罐里！",
        yue: "分一樣多零食畀每隻小怪獸，剩低嘅就放入零食樽入面！",
      },
      biggerIdea: {
        summary: "If the snack jar still held as many snacks as there are monsters, every monster could eat one more! That's why the remainder r is always strictly less than the divisor.",
        formula: "0 ≤ r < m   (remainder never reaches m)",
        note: "Drag the strawberry handle and change the number of monsters.",
      },
      mount: (ctx) => mountLeftoverMonsters(wrapCtx(ctx)),
    },
    {
      id: "pizza-slice-crew",
      tier: "3-6",
      icon: "🍕",
      title: "Equal Slices Party",
      prompt: "Serve pizza slices one round at a time so every plate stays fair!",
      speech: {
        en: "Deal one pizza slice per plate each round until no full round is left!",
        fr: "Sers une part de pizza par assiette à chaque tour jusqu'au dernier reste !",
        zh: "一轮轮往盘子里分披萨，直到剩下的不够再分一轮！",
        yue: "一輪輪分薄餅落碟入面，直到剩低唔夠再分一輪為止！",
      },
      biggerIdea: {
        summary: "Dealing one slice to every plate is one round of subtraction. Counting the rounds gives the quotient, and whatever stays in the pizza box is the remainder.",
        formula: "slices = plates × rounds + box_leftovers",
        note: "Tap the pizza box directly to deal a round!",
      },
      mount: (ctx) => mountPizzaSliceCrew(wrapCtx(ctx)),
    },
    {
      id: "sticker-sheet-rows",
      tier: "3-6",
      icon: "⭐",
      title: "Sticker Sheet Arrays",
      prompt: "Drag the ↔ handle to reshape stars into neat rows and spot extra stickers!",
      speech: {
        en: "Stretch the sticker sheet into rows — when the extra column empties, it divides evenly!",
        fr: "Étire la feuille d'autocollants en rangées égales et repère les autocollants en trop !",
        zh: "拖动宽度滑块把贴纸排成整齐的矩形，看看什么时候没有多余贴纸！",
        yue: "拖動闊度手柄將貼紙排成整齊長方形，睇下幾時完全無剩！",
      },
      biggerIdea: {
        summary: "A clean rectangle of rows × columns has zero remainder. Any stickers that don't fill a whole new row sit outside as the remainder.",
        formula: "stickers = rows × cols + leftovers",
        note: "20 stars make neat sheets of 2, 4, or 5 columns!",
      },
      mount: (ctx) => mountStickerSheetArrays(wrapCtx(ctx)),
    },
    {
      id: "halving-doubling-seesaw",
      tier: "3-6",
      icon: "⚖️",
      title: "Half & Quarter Seesaw",
      prompt: "Slide the ✂ scissor handle to cut the ribbon into two or four equal pieces!",
      speech: {
        en: "Slide the scissors until both sides of the seesaw balance perfectly!",
        fr: "Fais glisser les ciseaux jusqu'à ce que la balançoire soit parfaitement équilibrée !",
        zh: "滑动剪刀把彩带剪成完全相等的两半或四份，让跷跷板保持平衡！",
        yue: "滑動鉸剪將絲帶剪成完全一樣嘅一半或者四份，令搖搖板平衡！",
      },
      biggerIdea: {
        summary: "Dividing by 2 cuts a ribbon right down the middle into two equal halves. Dividing by 4 cuts each half in half again into quarters!",
        formula: "N ÷ 2 = ½ N   ·   N ÷ 4 = (N ÷ 2) ÷ 2",
        note: "Notice how halving twice always equals dividing by 4!",
      },
      mount: (ctx) => mountHalvingDoublingSeesaw(wrapCtx(ctx)),
    },
    {
      id: "fact-family-bridge",
      tier: "3-6",
      icon: "🌉",
      title: "Multiply & Divide Bridge",
      prompt: "Drag factors a and b to see how one grid builds both multiplication and division!",
      speech: {
        en: "One rectangle of stars tells both a multiplication story and two division stories!",
        fr: "Un même rectangle raconte à la fois une multiplication et deux divisions !",
        zh: "同一个方阵既能讲出乘法故事，也能讲出两个除法故事！",
        yue: "同一個方陣既可以講出乘法故事，又可以講出兩個除法故事！",
      },
      biggerIdea: {
        summary: "Multiplication and division are opposite sides of the same bridge: knowing a × b = N instantly tells you N ÷ a = b and N ÷ b = a.",
        formula: "a × b = N  ⇔  N ÷ a = b  ⇔  N ÷ b = a",
        note: "Switch between N ÷ a and N ÷ b to color rows vs columns!",
      },
      mount: (ctx) => mountFactFamilyBridge(wrapCtx(ctx)),
    },
  ];

  window.LongDivU1Chapters = U1_CHAPTERS;

  // =========================================================================
  // 8-UNIT CURRICULUM MANIFEST (68 distinct chapters across 6 tiers + Extra)
  // =========================================================================
  const UNITS = [
    {
      id: "u1-fair-sharing",
      level: "3-6",
      course: "Early Sharing",
      title: "Unit 1 · Fair Shares & Grouping",
      shortTitle: "Unit 1 · Sharing",
      icon: "🍎",
      isExtra: false,
      script: "units/u1-fair-sharing.js",
      chapters: U1_CHAPTERS.map((ch) => ({
        id: ch.id,
        tier: ch.tier,
        title: ch.title,
        icon: ch.icon,
        prompt: ch.prompt,
        formula: ch.biggerIdea?.formula || "",
        keywords: `${ch.title} ${ch.biggerIdea?.summary || ""}`,
      })),
    },
    {
      id: "u2-place-value-division",
      level: "7-12",
      course: "Whole-Number Division",
      title: "Unit 2 · Area Models & Long Division",
      shortTitle: "Unit 2 · Long Div",
      icon: "✏️",
      isExtra: false,
      script: "units/u2-place-value-division.js",
      chapters: [
        { id: "area-model-box", tier: "7-12", icon: "🟦", title: "Area-Model Box Division", prompt: "Split a big dividend into friendly tens and ones rectangles!", formula: "a·b + a·c = a·(b + c)", keywords: "area model box partial product distributive" },
        { id: "partial-quotients-tower", tier: "7-12", icon: "🏗️", title: "Partial Quotients Tower", prompt: "Chip away easy ×100, ×10, and ×5 chunks until only the remainder stays!", formula: "Q = q₁ + q₂ + … + qₖ", keywords: "partial quotients hangman chunking" },
        { id: "long-division-tableau", tier: "7-12", icon: "✏️", title: "Long-Division Tableau", prompt: "Step digit-by-digit through Divide, Multiply, Subtract, and Bring Down!", formula: "Divide → Multiply → Subtract → Bring Down", keywords: "DMSB bracket long division standard algorithm" },
        { id: "zero-in-quotient-guard", tier: "7-12", icon: "0️⃣", title: "Zero-in-the-Quotient Guard", prompt: "Keep place-value columns aligned when a divisor doesn't fit into a middle digit!", formula: "816 ÷ 4 = 200 + 0 + 4 = 204", keywords: "placeholder zero quotient alignment 204 603" },
        { id: "two-digit-divisor-estimator", tier: "7-12", icon: "🎯", title: "Two-Digit Divisor Estimator", prompt: "Round a two-digit divisor to estimate the quotient, then adjust up or down!", formula: "q_est = ⌊N / round(d)⌋", keywords: "two digit divisor rounding estimate trial quotient" },
        { id: "divisibility-rules-sieve", tier: "7-12", icon: "🔍", title: "Divisibility Rules Lab", prompt: "Tap digits to test divisibility by 2, 3, 4, 5, 6, 8, 9, and 11 on the fly!", formula: "N ≡ Σ dᵢ (mod 9)  ·  N ≡ Σ (-1)ⁱ dᵢ (mod 11)", keywords: "divisibility test digit sum mod 9 mod 4 mod 11" },
        { id: "remainder-interpretations", tier: "7-12", icon: "🚌", title: "Interpreting Remainders", prompt: "Decide when to round up, drop the remainder, or split leftovers into fractions!", formula: "⌈N/d⌉ vs ⌊N/d⌋ vs N/d", keywords: "bus seats ribbon brownie fraction round up drop" },
        { id: "estimating-compatible-chunks", tier: "7-12", icon: "🧭", title: "Compatible Numbers Compass", prompt: "Drag N to bracket your quotient between clean multiples of ten!", formula: "10k·d ≤ N < 10(k+1)·d", keywords: "compatible numbers estimation benchmark" },
        { id: "inverse-multiplication-check", tier: "7-12", icon: "🔄", title: "Quotient × Divisor Check", prompt: "Drag q to rebuild N = q × d + r as a rectangle plus remainder tail!", formula: "N = q × d + r", keywords: "inverse check multiplication rectangle remainder" },
      ],
    },
    {
      id: "u3-decimals-factors",
      level: "7-12",
      course: "Decimals & Number Theory",
      title: "Unit 3 · Decimals, Factors & Primes",
      shortTitle: "Unit 3 · Decimals",
      icon: "🔁",
      isExtra: false,
      script: "units/u3-decimals-factors.js",
      chapters: [
        { id: "decimal-repeating-lab", tier: "7-12", icon: "🔁", title: "Decimal & Repeating Lab", prompt: "Keep pulling down zeros past the decimal point and catch the repeating remainder loop!", formula: "1/7 = 0.(142857)̅ · period ≤ d − 1", keywords: "decimal repeating remainder ring pigeonhole" },
        { id: "prime-factor-tree", tier: "7-12", icon: "🌲", title: "Prime Factor Tree, GCD & LCM", prompt: "Tap dashed composite branches to crack them into prime leaves, then overlap Venn rings for GCD & LCM!", formula: "A×B = GCD(A,B) × LCM(A,B)", keywords: "prime factor tree venn gcd lcm" },
        { id: "decimal-dividend-shift", tier: "7-12", icon: "💠", title: "Dividing by Decimals (×10^k)", prompt: "Drag the decimal shifter to clear decimal points from the divisor without changing the ratio!", formula: "a / b = (a·10^k) / (b·10^k)", keywords: "decimal divisor shift multiply 10 ratio" },
        { id: "powers-of-ten-shifter", tier: "7-12", icon: "⚡", title: "Divide by 10, 100 & 1000", prompt: "Slide place-value digits rightward past the decimal wall when dividing by powers of 10!", formula: "N ÷ 10^k shifts digits k places right", keywords: "powers of 10 place value decimal wall" },
        { id: "terminating-vs-repeating", tier: "7-12", icon: "🔬", title: "Terminating Denominators", prompt: "Build denominators from 2s, 5s, and 3s to discover which fractions terminate!", formula: "p/q terminates iff rad(q) | 10", keywords: "terminating repeating 2^a 5^b prime factors" },
        { id: "fraction-to-decimal-bridge", tier: "7-12", icon: "🍰", title: "Fraction Bar to Decimal", prompt: "Drag the numerator and split the bar to watch a/b turn into a decimal on the number line!", formula: "a / b = a ÷ b", keywords: "fraction decimal number line" },
        { id: "multiples-clock-skip", tier: "7-12", icon: "🎡", title: "Meshing Gears & LCM", prompt: "Spin two meshing gears of sizes a and b until their gold teeth meet at LCM(a, b)!", formula: "LCM(a,b) = a·b / gcd(a,b)", keywords: "gears common multiple lcm alignment" },
        { id: "sieve-of-eratosthenes", tier: "7-12", icon: "🧮", title: "Sieve of Eratosthenes", prompt: "Tap primes 2, 3, 5, 7 to sweep away composite multiples on the 1–100 board!", formula: "Cross out multiples kp for p ≤ √N", keywords: "sieve eratosthenes primes multiples 100" },
      ],
    },
    {
      id: "u4-polynomial-division",
      level: "hs",
      course: "Polynomials & Rational Functions",
      title: "Unit 4 · Polynomial & Synthetic Division",
      shortTitle: "Unit 4 · Polys",
      icon: "📈",
      isExtra: false,
      script: "units/u4-polynomial-division.js",
      chapters: [
        { id: "polynomial-long-division", tier: "hs", icon: "📈", title: "Polynomial Long Division", prompt: "Line up powers of x and peel off one term at a time just like base-10 division!", formula: "P(x) = (x − c)Q(x) + P(c)", keywords: "polynomial long division remainder theorem" },
        { id: "synthetic-factor-theorem", tier: "hs", icon: "🎯", title: "Synthetic Division & Roots", prompt: "Drag the orange r handle along the x-axis and watch the remainder drop to zero at a root!", formula: "P(r) = 0 ⇔ (x − r) | P(x)", keywords: "synthetic ruffini factor theorem roots" },
        { id: "missing-term-placeholders", tier: "hs", icon: "🧩", title: "Missing-Term Placeholders", prompt: "Insert 0x³ + 0x² + 0x columns so (x⁴ − 16) ÷ (x − 2) lines up cleanly!", formula: "x⁴ − a⁴ = (x − a)(x³ + ax² + a²x + a³)", keywords: "zero placeholder missing degree polynomial" },
        { id: "quadratic-divisor-poly", tier: "hs", icon: "📐", title: "Dividing by Quadratics", prompt: "Divide by (x² + px + q) and watch a linear remainder Rx + S emerge!", formula: "P(x) = D(x)Q(x) + (Rx + S), deg R < 2", keywords: "quadratic divisor linear remainder polynomial" },
        { id: "slant-asymptote-finder", tier: "hs", icon: "🎢", title: "Slant & Oblique Asymptotes", prompt: "Drag x outward to watch P(x)/D(x) hug its quotient line Q(x)!", formula: "P(x)/D(x) = Q(x) + R(x)/D(x) → Q(x)", keywords: "slant oblique asymptote rational function" },
        { id: "rational-root-tester", tier: "hs", icon: "🔎", title: "Rational Root Sieve p/q", prompt: "Test candidate roots p/q dividing the constant & leading terms via synthetic division!", formula: "r = p/q ⇒ p | a₀ and q | aₙ", keywords: "rational root theorem p/q synthetic" },
        { id: "repeating-period-order", tier: "hs", icon: "🔄", title: "Decimal Cycle Order ord_d(10)", prompt: "Jump powers of 10 mod d around the circle to measure exact repeating decimal periods!", formula: "period(1/d) = ord_d(10) | φ(d)", keywords: "multiplicative order period repeating decimal totient" },
        { id: "horner-evaluation-race", tier: "hs", icon: "⚡", title: "Horner's Nested Evaluation", prompt: "Drag x to compare nested synthetic steps against naive power evaluation!", formula: "a₃x³+a₂x²+a₁x+a₀ = ((a₃x+a₂)x+a₁)x+a₀", keywords: "horner scheme nested multiplication synthetic" },
        { id: "partial-fractions-split", tier: "hs", icon: "🧪", title: "Partial Fractions Cover-Up", prompt: "Drag poles r₁ and r₂ to watch residue weights split a rational curve into simple pieces!", formula: "(Ax+B)/((x−r₁)(x−r₂)) = C₁/(x−r₁) + C₂/(x−r₂)", keywords: "partial fractions heaviside cover up poles" },
      ],
    },
    {
      id: "u5-euclidean-modular",
      level: "ug",
      course: "Number Theory & Ring Division",
      title: "Unit 5 · Euclid, Modular Arithmetic & Rings",
      shortTitle: "Unit 5 · Rings",
      icon: "🧱",
      isExtra: false,
      script: "units/u5-euclidean-modular.js",
      chapters: [
        { id: "euclidean-gcd-tiler", tier: "ug", icon: "🧱", title: "Euclidean GCD Tiler", prompt: "Tap the leftover strip to chop off big squares until the final square tiles the whole rectangle!", formula: "gcd(a,b) = gcd(b, a mod b) = sa + tb", keywords: "euclid gcd square tiler fibonacci" },
        { id: "extended-euclid-bezout", tier: "ug", icon: "🪢", title: "Extended Euclid & Bézout", prompt: "Unwind Euclidean quotients backward to build integers s·a + t·b = gcd(a, b)!", formula: "∃ s,t ∈ ℤ : s·a + t·b = gcd(a,b)", keywords: "extended euclid bezout back substitution" },
        { id: "linear-diophantine-lattice", tier: "ug", icon: "🗺️", title: "Linear Diophantine Lattice", prompt: "Drag the integer point along ax + by = c to step through all lattice solutions!", formula: "(xₖ, yₖ) = (x₀ + k·b/g, y₀ − k·a/g)", keywords: "diophantine lattice integer solutions" },
        { id: "modular-inverse-wheel", tier: "ug", icon: "🕒", title: "Modular Inverse Wheel", prompt: "Step around the clock by a until you land on 1 — that step count is 1/a mod n!", formula: "a·a⁻¹ ≡ 1 (mod n) ⇔ gcd(a,n) = 1", keywords: "modular inverse clock coprime" },
        { id: "chinese-remainder-grid", tier: "ug", icon: "🔲", title: "Chinese Remainder Grid", prompt: "Drag r₁ and r₂ handles to see how two modular clocks pinpoint a single number!", formula: "ℤ/(m₁m₂)ℤ ≅ ℤ/m₁ℤ × ℤ/m₂ℤ", keywords: "chinese remainder theorem crt bijection" },
        { id: "finite-field-poly", tier: "ug", icon: "𝔽", title: "Ring Division in 𝔽_p[x]", prompt: "Tap coefficients to edit polynomials over a finite field, then divide modulo prime p!", formula: "A(x) = Q(x)B(x) + R(x) in 𝔽_p[x]", keywords: "finite field polynomial ring F_p[x]" },
        { id: "polynomial-gcd-fx", tier: "ug", icon: "🧬", title: "Polynomial GCD in ℝ[x]", prompt: "Run Euclid's remainder chain on two polynomials to extract their common factor!", formula: "gcd(A,B) = gcd(B, A mod B) in F[x]", keywords: "polynomial gcd common factor euclidean ring" },
        { id: "gaussian-norm-domain", tier: "ug", icon: "💠", title: "Gaussian Norm ℤ[i]", prompt: "Drag α across the complex lattice to watch nearest-lattice rounding force N(r) < N(β)!", formula: "N(r) ≤ ½ N(β) < N(β) in ℤ[i]", keywords: "gaussian integers Z[i] euclidean norm voronoi" },
        { id: "gaussian-gcd-euclid", tier: "ug", icon: "✨", title: "Gaussian Euclidean GCD", prompt: "Step through complex division in ℤ[i] and watch N(rₖ) shrink to gcd(α, β)!", formula: "N(rₖ₊₁) < N(rₖ) → gcd(α,β) in ℤ[i]", keywords: "gaussian integer gcd complex euclid" },
      ],
    },
    {
      id: "u6-multivariate-hardware-division",
      level: "ms",
      course: "Symbolic & Hardware Division",
      title: "Unit 6 · Gröbner Bases & Fast Division",
      shortTitle: "Unit 6 · Gröbner/HW",
      icon: "⚙️",
      isExtra: false,
      script: "units/u6-multivariate-hardware-division.js",
      chapters: [
        { id: "multivariate-monomial-orders", tier: "ms", icon: "📊", title: "Monomial Orders (Lex/GrLex)", prompt: "Switch Lex, GrLex, and GRevLex and drag the exponent probe (a, b) to re-order terms!", formula: "LT(f) depends on monomial order ≻", keywords: "lex grlex grevlex monomial order grobner" },
        { id: "multivariate-poly-division", tier: "ms", icon: "🧩", title: "Multivariate Division (g₁,g₂)", prompt: "Divide f(x, y) by (g₁, g₂) and swap divisor order to watch the remainder CHANGE!", formula: "f = q₁g₁ + q₂g₂ + r (order-dependent!)", keywords: "multivariate division remainder ambiguity" },
        { id: "buchberger-s-polynomials", tier: "ms", icon: "⚡", title: "S-Polys & Buchberger", prompt: "Cancel leading terms with S(g₁, g₂) and complete a Gröbner basis!", formula: "S(f,g) = (L/LT(f))f − (L/LT(g))g", keywords: "buchberger s-polynomial grobner basis" },
        { id: "barrett-reduction-lab", tier: "ms", icon: "💻", title: "Barrett Modular Reduction", prompt: "Drag x to replace slow hardware division with precomputed μ multiplication + bit shift!", formula: "q ≈ ⌊(x · ⌊2^{2k}/n⌋) / 2^{2k}⌋", keywords: "barrett reduction division free modular" },
        { id: "montgomery-multiplication", tier: "ms", icon: "🔐", title: "Montgomery REDC Domain", prompt: "Step through low-bit cancellation + bit shift to divide by R = 2^k modulo N!", formula: "REDC(T) = (T + ((T·N') mod R)·N) / R", keywords: "montgomery reduction REDC cryptography" },
        { id: "newton-raphson-reciprocal", tier: "ms", icon: "🎯", title: "Newton-Raphson Reciprocal", prompt: "Drag initial guess x₀ and watch xₙ₊₁ = xₙ(2 − d·xₙ) double its digits each step!", formula: "xₙ₊₁ = xₙ(2 − d·xₙ)  (quadratic error eₙ²)", keywords: "newton raphson division reciprocal quadratic" },
        { id: "goldschmidt-parallel-div", tier: "ms", icon: "🚀", title: "Goldschmidt Pipeline Div", prompt: "Drive denominator Dₖ → 1 and numerator Nₖ → N/D in parallel FPU multipliers!", formula: "Nₖ₊₁ = Nₖ(2−Dₖ),  Dₖ₊₁ = Dₖ(2−Dₖ)", keywords: "goldschmidt cpu pipeline parallel division" },
        { id: "karatsuba-newton-bigdiv", tier: "ms", icon: "🧮", title: "Fast Big-Int Division Scaling", prompt: "Drag bit-length n to compare O(n²) schoolbook vs O(M(n)) Newton big-int division!", formula: "T_div(n) = O(M(n)) via Newton + Karatsuba", keywords: "burnikel ziegler karatsuba newton big integer complexity" },
      ],
    },
    {
      id: "u7-algebraic-coding-phd",
      level: "phd",
      course: "Algebraic Domains & Fast Algorithms",
      title: "Unit 7 · Domains, Hensel, FFT & RS Codes",
      shortTitle: "Unit 7 · PhD Rings",
      icon: "🔬",
      isExtra: false,
      script: "units/u7-algebraic-coding-phd.js",
      chapters: [
        { id: "continued-fractions", tier: "phd", icon: "🌀", title: "Continued Fractions", prompt: "Unfold nested squares to generate the sharpest possible rational approximations!", formula: "|α − pₙ/qₙ| < 1/(qₙ·qₙ₊₁)", keywords: "continued fractions convergents diophantine" },
        { id: "fermat-totient-rsa", tier: "phd", icon: "🔐", title: "Fermat, Totient & Toy RSA", prompt: "Drag m around the modular power wheel to watch orbits snap to 1 at p−1, then lock and unlock Toy RSA!", formula: "m^{p−1} ≡ 1 (mod p) · (m^e)^d ≡ m (mod pq)", keywords: "fermat euler totient rsa modular power" },
        { id: "euclidean-vs-pid-non-ed", tier: "phd", icon: "🏛️", title: "ED vs PID vs Non-UFD Rings", prompt: "Compare ℤ[i], ℤ[(1+√−19)/2] (PID not ED!), and ℤ[√−5] (non-unique factorization)!", formula: "Fields ⊂ ED ⊂ PID ⊂ UFD ⊂ Domains", keywords: "euclidean domain pid ufd Z[sqrt(-19)] Z[sqrt(-5)]" },
        { id: "hensel-lifting-padic", tier: "phd", icon: "⬆️", title: "Hensel Lifting mod p^k", prompt: "Lift a root mod p upward to mod p², p³, p⁴ using modular derivative division!", formula: "rₖ₊₁ ≡ rₖ − f(rₖ)·(f'(rₖ))⁻¹ (mod p^{k+1})", keywords: "hensel lemma p-adic root lifting derivative" },
        { id: "fft-poly-division", tier: "phd", icon: "🌊", title: "FFT Polynomial Division", prompt: "Reverse polynomials and invert B_rev(x) mod x^k in O(n log n) via Newton + NTT!", formula: "A_rev ≡ B_rev · Q_rev (mod x^{n−m+1})", keywords: "fft ntt polynomial division reversal newton" },
        { id: "reed-solomon-syndrome", tier: "phd", icon: "📡", title: "Reed-Solomon Decoding", prompt: "Corrupt a codeword over 𝔽₇, compute remainder syndromes, and repair the message!", formula: "Sⱼ = R(αʲ) = E(αʲ) · key eq Λ·S ≡ Ω (mod x^{2t})", keywords: "reed solomon syndrome decoding error correction" },
        { id: "p-adic-valuation-metric", tier: "phd", icon: "🌌", title: "p-adic Valuation & Balls", prompt: "Drag rational x and inspect ultrametric p-adic balls |x|_p = p^{−v_p(x)}!", formula: "|x + y|_p ≤ max(|x|_p, |y|_p)", keywords: "p-adic valuation ultrametric ostrowski" },
        { id: "bch-minimal-polynomials", tier: "phd", icon: "🛡️", title: "Cyclotomic Minimal Polys", prompt: "Group powers mod 15 into cyclotomic cosets to factor x¹⁵ − 1 over 𝔽₂!", formula: "x^{2^m−1} − 1 = ∏ Mᵢ(x) in 𝔽₂[x]", keywords: "cyclotomic cosets minimal polynomial bch galois" },
      ],
    },
    {
      id: "u8-extra-frontiers",
      level: "phd",
      course: "Extra Material",
      title: "Unit 8 · Frontier Case Studies & Labs",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-frontiers.js",
      chapters: [
        { id: "srt-radix4-divider", tier: "ms", isExtra: true, icon: "🖥️", title: "CPU SRT Radix-4 PD-Plot", prompt: "Drag (D, P) in the SRT quotient-digit bands and toggle the 1994 Pentium FDIV bug cell!", formula: "Pₖ₊₁ = 4·Pₖ − qₖ₊₁·D,   q ∈ {−2,−1,0,1,2}", keywords: "srt radix 4 pentium fdiv bug pd plot", },
        { id: "crc-polynomial-hardware", tier: "hs", isExtra: true, icon: "📶", title: "CRC Polynomial LFSR Check", prompt: "Shift bits through an XOR remainder circuit and flip a channel bit to trigger an alert!", formula: "CRC(M) = (M(x)·x^r) mod G(x) in 𝔽₂[x]", keywords: "crc cyclic redundancy check lfsr polynomial" },
        { id: "midy-theorem-symmetry", tier: "hs", isExtra: true, icon: "🦋", title: "Midy's Theorem Symmetry", prompt: "Split period-2k decimals in half and watch left + right halves snap to all 9s!", formula: "1/p = 0.(A B)̅ ⇒ A + B = 10^k − 1", keywords: "midy theorem repeating decimal 142857 symmetry" },
        { id: "eisenstein-hex-division", tier: "ug", isExtra: true, icon: "🐝", title: "Eisenstein Hex Lattice ℤ[ω]", prompt: "Drag α on the hexagonal honeycomb ℤ[ω] and see N(r) ≤ ⅓ N(β) beat square grids!", formula: "N(a + bω) = a² − ab + b²,   N(r) ≤ ⅓ N(β)", keywords: "eisenstein integers Z[omega] hexagonal lattice" },
        { id: "challenge-break-non-ed", tier: "phd", isExtra: true, icon: "💥", title: "Challenge: Break ℤ[√−5]!", prompt: "Drag α inside the Voronoi hole of ℤ[√−5] to prove NO quotient q gives N(r) < N(β)!", formula: "α = 1 + √−5, β = 2 ⇒ min N(α − qβ) ≥ N(β)", keywords: "non euclidean ring Z[sqrt(-5)] counterexample hole" },
        { id: "luhn-iban-mod97-check", tier: "7-12", isExtra: true, icon: "💳", title: "IBAN Mod-97 Check Digits", prompt: "Tap account digits and inject a swap typo to watch mod-97 division catch it instantly!", formula: "check = 98 − (N mod 97)", keywords: "iban mod 97 checksum transposition error" },
        { id: "galley-method-ancient-div", tier: "7-12", isExtra: true, icon: "📜", title: "Renaissance Galley Division", prompt: "Step through the 15th-century scratch-out galley method that preceded modern brackets!", formula: "Scratch top-down remainders in place", keywords: "galley method history long division scratch" },
        { id: "challenge-fast-gcd-lehmer", tier: "phd", isExtra: true, icon: "⚡", title: "Euclid vs Binary Stein GCD", prompt: "Race Euclid's division steps against Binary Stein shift-halving on Fibonacci pairs!", formula: "gcd(2u, 2v) = 2·gcd(u, v) · bit shifts", keywords: "binary gcd stein lehmer fibonacci race" },
      ],
    },
  ];

  S.create({
    id: "long_division",
    title: "Sharing Factory",
    icon: "🏭",
    subtitle: "Fair shares, long division, polynomials, GCD, Gröbner & coding theory.",
    help: "Share apples into baskets (Ages 3–6), master long division and decimals (7–12), divide polynomials (HS), explore Euclid & rings (UG), Gröbner & CPU division (MS), Hensel & Reed-Solomon (PhD), plus Extra frontier labs!",
    units: UNITS,
    initialChapters: U1_CHAPTERS,
  });

  document.title = "Long Division · Sharing Factory · Baby Apps";
})();
