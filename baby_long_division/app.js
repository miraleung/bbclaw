/* Long Division · Sharing Factory — 14 interactive chapters from Ages 3–6 to PhD. */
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
      const q = Math.floor(oldR / r);
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
      [oldT, t] = [t, oldT - q * t];
    }
    return { g: oldR, s: oldS, t: oldT };
  }

  function modInv(a, m) {
    const n = ((a % m) + m) % m;
    const { g, s } = extGcd(n, m);
    if (g !== 1) return null;
    return ((s % m) + m) % m;
  }

  // 1. 3-6: Fair-Share Baskets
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

      // Top slider bar inside SVG (no <input type="range">)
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

      // Picnic blanket showing undealt / leftover apples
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
            ? `Leftover apples (remainder r = ${remAfterFair}) — not enough for ${baskets} baskets!`
            : "Every apple fits fairly into the baskets!"
          : `Tap an apple on the blanket to deal it fairly (${total - dealt} waiting)`,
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
          ap.onclick = () => {
            if (dealt < fairCapacity) {
              dealt += 1;
              ctx.sfx.pop();
              if (dealt === fairCapacity) ctx.sfx.win();
              render();
            }
          };
        }
      }

      // Baskets row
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

        g.onclick = () => {
          if (dealt < fairCapacity) {
            dealt = Math.min(fairCapacity, dealt + baskets);
            ctx.sfx.pop();
            if (dealt === fairCapacity) ctx.sfx.win();
            render();
          }
        };
      }

      const eqStr = allFairDealt
        ? `${total} ÷ ${baskets} = ${qMax}${remAfterFair ? ` R ${remAfterFair}` : ""}`
        : `${dealt} of ${total} dealt → ${baskets} baskets`;
      ctx.status(
        allFairDealt
          ? `🌟 ${total} ÷ ${baskets} = ${qMax} each${remAfterFair ? `, ${remAfterFair} left!` : ", zero left!"}`
          : `Tap apple or basket to deal into ${baskets} baskets (Rd ${roundsDealt + 1})`,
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

  // 2. 3-6: Bundle Packing (89 ÷ 9 tens & ones)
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

      // Step pill bar inside SVG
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
        g.onclick = () => {
          step = i;
          ctx.sfx.pop();
          if (step === 4) ctx.sfx.win();
          render();
        };
      });

      if (step === 0) {
        // Two big packing boxes: tens bundles + single blocks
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
        // Left side: Friend trays grid (1..9 trays)
        const cols = d <= 3 ? d : d <= 6 ? 3 : 3;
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

          // Draw bundles & singles compactly inside tray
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

        // Right waiting/remainder box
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
        `Step 2: Give ${tq} tens each; ${tr} bundles left to unpack.`,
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

  // 3. 7-12: Interactive Long-Division Tableau (DMSB)
  function mountLongDivisionTableau(ctx) {
    const presets = [
      { n: 756, d: 6 },
      { n: 438, d: 4 },
      { n: 925, d: 7 },
      { n: 845, d: 5 },
      { n: 612, d: 9 },
    ];
    let n = 756;
    let d = 6;
    let steps = [];
    let cursor = 0; // index into steps
    let subPhase = 0; // 0: Divide (pick digit), 1: Multiply, 2: Subtract, 3: Bring down
    let hintText = "";

    function computeSteps(dividend, divisor) {
      const digits = String(dividend).split("").map(Number);
      const out = [];
      let cur = 0;
      let started = false;
      for (let i = 0; i < digits.length; i++) {
        cur = cur * 10 + digits[i];
        const q = Math.floor(cur / divisor);
        if (q > 0 || started || i === digits.length - 1) {
          started = true;
          const prod = q * divisor;
          const rem = cur - prod;
          out.push({
            col: i,
            working: cur,
            q,
            prod,
            rem,
            nextDigit: i + 1 < digits.length ? digits[i + 1] : null,
          });
          cur = rem;
        }
      }
      return out;
    }

    function resetProblem(newN, newD) {
      n = clamp(newN, 12, 999);
      d = clamp(newD, 2, 12);
      steps = computeSteps(n, d);
      cursor = 0;
      subPhase = 0;
      hintText = "";
      render();
    }

    const svg = ctx.svg("Long division bracket tableau", "0 0 640 400");
    ctx.stage.append(svg);
    const tableauLayer = ctx.shape(svg, "g", {});
    const cycleLayer = ctx.shape(svg, "g", {});

    function tryDigit(guess) {
      if (cursor >= steps.length) return;
      if (subPhase !== 0) {
        advanceStep();
        return;
      }
      const st = steps[cursor];
      if (guess === st.q) {
        ctx.sfx.chime();
        hintText = `Spot on! ${st.working} ÷ ${d} gives ${guess}.`;
        subPhase = 1;
        render();
      } else {
        ctx.sfx.boing();
        if (guess * d > st.working) {
          hintText = `Too big: ${d} × ${guess} = ${d * guess} > ${st.working}. Try smaller!`;
        } else {
          hintText = `Too small: ${st.working - guess * d} left is still ≥ ${d}. Try bigger!`;
        }
        render();
      }
    }

    function advanceStep() {
      if (cursor >= steps.length) return;
      const st = steps[cursor];
      if (subPhase < 2) {
        subPhase += 1;
        ctx.sfx.pop();
      } else if (subPhase === 2) {
        if (st.nextDigit !== null) {
          subPhase = 3;
          ctx.sfx.pop();
        } else {
          cursor += 1;
          subPhase = 0;
          ctx.sfx.win();
        }
      } else {
        cursor += 1;
        subPhase = 0;
        ctx.sfx.pop();
      }
      hintText = "";
      render();
    }

    function render() {
      tableauLayer.replaceChildren();
      cycleLayer.replaceChildren();

      const digits = String(n).split("");
      const done = cursor >= steps.length;
      const colW = 46;
      const baseX = 166;
      const topY = 82;

      // Bracket
      ctx.shape(tableauLayer, "rect", {
        x: 38,
        y: 34,
        width: 346,
        height: 326,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        tableauLayer,
        "text",
        {
          x: baseX - 24,
          y: topY + 28,
          "text-anchor": "end",
          "font-size": 28,
          "font-weight": 800,
          fill: "var(--ld-blue-ink)",
        },
        String(d),
      );
      ctx.shape(tableauLayer, "path", {
        d: `M${baseX - 10} ${topY + 34} Q${baseX} ${topY + 18} ${baseX - 8} ${topY + 2} H${baseX + digits.length * colW + 10}`,
        fill: "none",
        stroke: "var(--ink)",
        "stroke-width": 3,
        "stroke-linecap": "round",
      });

      // Dividend digits
      digits.forEach((ch, idx) => {
        ctx.shape(
          tableauLayer,
          "text",
          {
            x: baseX + idx * colW + 20,
            y: topY + 28,
            "text-anchor": "middle",
            "font-size": 28,
            "font-weight": 800,
            fill: "var(--ink)",
          },
          ch,
        );
      });

      // Completed & current quotient digits
      steps.forEach((st, idx) => {
        const showQ = idx < cursor || (idx === cursor && subPhase >= 1);
        const isCurrentQ = idx === cursor && subPhase === 0;
        if (isCurrentQ) {
          ctx.shape(tableauLayer, "rect", {
            x: baseX + st.col * colW + 4,
            y: topY - 36,
            width: 32,
            height: 32,
            rx: 8,
            fill: "var(--ld-amber)",
            stroke: "#d97706",
            "stroke-width": 2,
          });
        }
        ctx.shape(
          tableauLayer,
          "text",
          {
            x: baseX + st.col * colW + 20,
            y: topY - 11,
            "text-anchor": "middle",
            "font-size": 26,
            "font-weight": 800,
            fill: showQ ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)",
          },
          showQ ? String(st.q) : isCurrentQ ? "?" : "",
        );
      });

      // Intermediate rows
      let rowY = topY + 62;
      steps.forEach((st, idx) => {
        if (idx > cursor) return;
        const active = idx === cursor;
        const rightEdge = baseX + st.col * colW + 30;

        if (!active || subPhase >= 1) {
          ctx.shape(
            tableauLayer,
            "text",
            {
              x: rightEdge,
              y: rowY,
              "text-anchor": "end",
              "font-size": 22,
              "font-weight": 700,
              fill: "var(--ld-violet-ink)",
            },
            `− ${st.prod}`,
          );
          ctx.shape(tableauLayer, "line", {
            x1: rightEdge - 72,
            y1: rowY + 8,
            x2: rightEdge + 6,
            y2: rowY + 8,
            stroke: "var(--ink)",
            "stroke-width": 2,
          });
        }
        rowY += 32;
        if (!active || subPhase >= 2) {
          const brought = !active || subPhase >= 3;
          const label =
            st.nextDigit !== null && brought
              ? `${st.rem}${st.nextDigit}`
              : String(st.rem);
          const xPos =
            st.nextDigit !== null && brought ? rightEdge + colW : rightEdge;
          ctx.shape(
            tableauLayer,
            "text",
            {
              x: xPos,
              y: rowY,
              "text-anchor": "end",
              "font-size": 22,
              "font-weight": 800,
              fill: active ? "var(--ld-amber-ink)" : "var(--ink)",
            },
            label,
          );
          if (st.nextDigit !== null && brought) {
            ctx.shape(tableauLayer, "line", {
              x1: baseX + (st.col + 1) * colW + 20,
              y1: topY + 36,
              x2: baseX + (st.col + 1) * colW + 20,
              y2: rowY - 22,
              stroke: "#0284c7",
              "stroke-width": 2,
              "stroke-dasharray": "4 3",
            });
          }
        }
        rowY += 32;
      });

      // Right DMSB cycle panel
      const dmsb = [
        { k: 0, title: "1. Divide", sub: "How many times?" },
        { k: 1, title: "2. Multiply", sub: "Quotient × divisor" },
        { k: 2, title: "3. Subtract", sub: "Find remainder" },
        { k: 3, title: "4. Bring Down", sub: "Pull next digit" },
      ];
      ctx.shape(cycleLayer, "rect", {
        x: 400,
        y: 34,
        width: 202,
        height: 326,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        cycleLayer,
        "text",
        { x: 501, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        "DMSB Cycle",
      );
      dmsb.forEach((item, idx) => {
        const isOn = !done && subPhase === item.k;
        const py = 78 + idx * 64;
        ctx.shape(cycleLayer, "rect", {
          x: 414,
          y: py,
          width: 174,
          height: 52,
          rx: 14,
          fill: isOn ? "#0f6e56" : "var(--surface)",
          stroke: isOn ? "#0f6e56" : "var(--line)",
          "stroke-width": 1.8,
        });
        ctx.shape(
          cycleLayer,
          "text",
          {
            x: 428,
            y: py + 22,
            "font-size": 13.5,
            "font-weight": 800,
            fill: isOn ? "#ffffff" : "var(--ink)",
          },
          item.title,
        );
        ctx.shape(
          cycleLayer,
          "text",
          {
            x: 428,
            y: py + 40,
            "font-size": 11.5,
            "font-weight": 600,
            fill: isOn ? "#d1fae5" : "var(--muted)",
          },
          item.sub,
        );
      });

      const qWhole = Math.floor(n / d);
      const rFinal = n % d;
      const curSt = steps[cursor];
      ctx.status(
        done
          ? `🌟 Solved! ${n} ÷ ${d} = ${qWhole}${rFinal ? ` R ${rFinal}` : ""}`
          : hintText ||
            (subPhase === 0
              ? `Divide: How many ${d}s fit inside ${curSt.working}? Tap a digit (0–9)!`
              : `Tap "Next DMSB Step →" to ${dmsb[subPhase].title.slice(3).toLowerCase()}.`),
        done ? "good" : hintText.startsWith("Too") ? "warn" : "",
      );
      addReadout(ctx, [
        ["Problem", `${n} ÷ ${d}`],
        ["Working", done ? "Complete" : `${curSt.working} ÷ ${d}`, "var(--ld-blue-ink)"],
        ["Answer", done ? `${qWhole}${rFinal ? ` R ${rFinal}` : ""}` : "In progress…", "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(
      ctx,
      presets.map((p) =>
        ctx.btn(`${p.n} ÷ ${p.d}`, () => {
          ctx.sfx.pop();
          resetProblem(p.n, p.d);
        }, { className: "ld-btn-sky" }),
      ),
    );
    const pad = ctx.E("div", { class: "ld-keypad" });
    for (let dig = 0; dig <= 9; dig++) {
      pad.append(
        ctx.btn(String(dig), () => tryDigit(dig), { className: "ld-btn-amber" }),
      );
    }
    ctx.controls.append(pad);
    ctrlRow(ctx, [
      ctx.btn("Next DMSB Step →", () => {
        if (cursor < steps.length && subPhase === 0) {
          tryDigit(steps[cursor].q);
        } else {
          advanceStep();
        }
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        ctx.sfx.whoosh();
        resetProblem(n, d);
      }),
    ]);

    resetProblem(756, 6);
  }

  // 4. 7-12: Decimal & Repeating Remainder Lab
  function mountDecimalRepeatingLab(ctx) {
    let num = 1;
    let den = 7;
    let digits = [];
    let remainders = [];
    let repeatStart = -1;
    let terminated = false;

    const svg = ctx.svg("Decimal division and repeating remainder loop", "0 0 640 400");
    ctx.stage.append(svg);
    const leftLayer = ctx.shape(svg, "g", {});
    const loopLayer = ctx.shape(svg, "g", {});

    function init() {
      const whole = Math.floor(num / den);
      const r0 = num % den;
      digits = [whole];
      remainders = [r0];
      repeatStart = -1;
      terminated = r0 === 0;
      render();
    }

    function stepDecimal() {
      if (terminated || repeatStart >= 0 || digits.length >= 14) return;
      const prevR = remainders[remainders.length - 1];
      const nextVal = prevR * 10;
      const q = Math.floor(nextVal / den);
      const r = nextVal % den;
      digits.push(q);
      if (r === 0) {
        remainders.push(0);
        terminated = true;
        ctx.sfx.win();
      } else {
        const seen = remainders.indexOf(r);
        remainders.push(r);
        if (seen >= 0) {
          repeatStart = seen;
          ctx.sfx.win();
        } else {
          ctx.sfx.pop();
        }
      }
      render();
    }

    function solveAll() {
      while (!terminated && repeatStart < 0 && digits.length < 14) {
        const prevR = remainders[remainders.length - 1];
        const nextVal = prevR * 10;
        const q = Math.floor(nextVal / den);
        const r = nextVal % den;
        digits.push(q);
        if (r === 0) {
          remainders.push(0);
          terminated = true;
        } else {
          const seen = remainders.indexOf(r);
          remainders.push(r);
          if (seen >= 0) repeatStart = seen;
        }
      }
      ctx.sfx.win();
      render();
    }

    function formatDecimal() {
      const whole = digits[0];
      const frac = digits.slice(1);
      if (!frac.length) return String(whole);
      if (repeatStart >= 0) {
        const nonRep = frac.slice(0, repeatStart).join("");
        const rep = frac.slice(repeatStart).join("");
        return `${whole}.${nonRep}(${rep})̅`;
      }
      return `${whole}.${frac.join("")}${terminated ? "" : "…"}`;
    }

    function render() {
      leftLayer.replaceChildren();
      loopLayer.replaceChildren();

      // Left panel: decimal expansion ladder
      ctx.shape(leftLayer, "rect", {
        x: 36,
        y: 34,
        width: 280,
        height: 328,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        leftLayer,
        "text",
        { x: 54, y: 64, "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        `${num} ÷ ${den} = ${formatDecimal()}`,
      );
      ctx.shape(
        leftLayer,
        "text",
        { x: 54, y: 86, "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" },
        "Pull down .0 at every step:",
      );

      const maxRows = Math.min(remainders.length - 1, 8);
      for (let i = 0; i < maxRows; i++) {
        const prevR = remainders[i];
        const qDig = digits[i + 1];
        const nextR = remainders[i + 1];
        const ry = 114 + i * 29;
        const isCycleHit = repeatStart >= 0 && i === remainders.length - 2;
        ctx.shape(leftLayer, "rect", {
          x: 50,
          y: ry - 17,
          width: 252,
          height: 24,
          rx: 8,
          fill: isCycleHit ? "#fef3c7" : "var(--surface)",
          stroke: isCycleHit ? "#d97706" : "var(--line)",
          "stroke-width": 1.2,
        });
        ctx.shape(
          leftLayer,
          "text",
          {
            x: 60,
            y: ry,
            "font-size": 13,
            "font-weight": 700,
            fill: isCycleHit ? "#92400e" : "var(--ink)",
          },
          `${prevR}×10 = ${prevR * 10}  →  q=${qDig},  r=${nextR}`,
        );
      }

      // Right panel: Remainder State Loop
      ctx.shape(loopLayer, "rect", {
        x: 332,
        y: 34,
        width: 270,
        height: 328,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        loopLayer,
        "text",
        { x: 467, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        `Remainder Ring (mod ${den})`,
      );

      const cx = 467;
      const cy = 204;
      const rad = 104;
      const coords = Array.from({ length: den }, (_, r) => {
        const ang = (r / den) * 2 * Math.PI - Math.PI / 2;
        return [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
      });

      // Arrows between visited remainders
      for (let i = 0; i < remainders.length - 1; i++) {
        const a = coords[remainders[i]];
        const b = coords[remainders[i + 1]];
        const inCycle = repeatStart >= 0 && i >= repeatStart;
        ctx.shape(loopLayer, "line", {
          x1: a[0],
          y1: a[1],
          x2: b[0],
          y2: b[1],
          stroke: inCycle ? "#d97706" : "#0284c7",
          "stroke-width": inCycle ? 3.5 : 2.2,
          opacity: inCycle ? 0.95 : 0.7,
        });
      }

      // Nodes 0..den-1
      coords.forEach(([nx, ny], r) => {
        const visited = remainders.includes(r);
        const inCycle = repeatStart >= 0 && remainders.slice(repeatStart).includes(r);
        const isCurrent = remainders[remainders.length - 1] === r;
        ctx.shape(loopLayer, "circle", {
          cx: nx,
          cy: ny,
          r: isCurrent ? 18 : 15,
          fill: r === 0 && terminated ? "#10b981" : inCycle ? "#fbbf24" : visited ? "#38bdf8" : "var(--surface)",
          stroke: isCurrent ? "#92400e" : "var(--ink)",
          "stroke-width": isCurrent ? 3 : 1.5,
        });
        ctx.shape(
          loopLayer,
          "text",
          {
            x: nx,
            y: ny + 5,
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 800,
            fill: visited || (r === 0 && terminated) ? "#0f172a" : "var(--ink)",
          },
          String(r),
        );
      });

      const cycleLen = repeatStart >= 0 ? remainders.length - 1 - repeatStart : 0;
      ctx.status(
        terminated
          ? `🌟 Terminates! ${num}/${den} = ${formatDecimal()}`
          : repeatStart >= 0
            ? `🔁 Rem ${remainders[remainders.length - 1]} repeated! Period = ${cycleLen}.`
            : `Tap "Next Digit →" to pull .0 & watch the ring!`,
        terminated || repeatStart >= 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Decimal", formatDecimal(), "var(--ld-mint-ink)"],
        ["Last Rem", `${remainders[remainders.length - 1]} (0..${den - 1})`],
        ["Type", terminated ? "Terminating" : repeatStart >= 0 ? `Repeating (${cycleLen})` : "Exploring…"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1 ÷ 7", () => { num = 1; den = 7; ctx.sfx.pop(); init(); }, { className: "ld-btn-amber" }),
      ctx.btn("1 ÷ 3", () => { num = 1; den = 3; ctx.sfx.pop(); init(); }, { className: "ld-btn-amber" }),
      ctx.btn("5 ÷ 6", () => { num = 5; den = 6; ctx.sfx.pop(); init(); }, { className: "ld-btn-sky" }),
      ctx.btn("3 ÷ 8", () => { num = 3; den = 8; ctx.sfx.pop(); init(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Num", () => { num = clamp(num - 1, 1, 19); ctx.sfx.pop(); init(); }),
      ctx.btn("+ Num", () => { num = clamp(num + 1, 1, 19); ctx.sfx.pop(); init(); }),
      ctx.btn("− Den", () => { den = clamp(den - 1, 2, 12); ctx.sfx.pop(); init(); }),
      ctx.btn("+ Den", () => { den = clamp(den + 1, 2, 12); ctx.sfx.pop(); init(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Next Digit →", stepDecimal, { primary: true }),
      ctx.btn("Find Cycle", solveAll, { className: "ld-btn-violet" }),
      ctx.btn("↺", () => { ctx.sfx.whoosh(); init(); }, { ariaLabel: "Reset decimal" }),
    ]);

    init();
  }

  // 4b. 7-12: Prime Factor Tree, GCD & LCM
  function mountPrimeFactorTree(ctx) {
    const pairs = [
      { a: 12, b: 18 },
      { a: 24, b: 36 },
      { a: 30, b: 42 },
      { a: 48, b: 60 },
    ];
    let pIdx = 0;
    let view = "tree"; // "tree" | "venn"
    let overlap = 1; // 0 (separated) .. 1 (overlapped Venn)
    let treeA = null;
    let treeB = null;
    let idSeq = 1;

    const svg = ctx.svg("Prime factor tree and Venn GCD LCM explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const vennTrackX0 = 368;
    const vennTrackX1 = 468;
    const vennHandle = ctx.handle(handleLayer, vennTrackX0, 326, {
      color: "#0369a1",
      r: 13,
      hitR: 24,
      label: "⭕",
      pulse: true,
      attrs: { "aria-label": "Drag Venn circle B to overlap or separate" },
      onDrag: {
        onMove: (px) => {
          if (view !== "venn") return;
          const next = clamp((vennTrackX1 - px) / (vennTrackX1 - vennTrackX0), 0, 1);
          const snapped = next > 0.72 ? 1 : next < 0.2 ? 0 : Math.round(next * 20) / 20;
          if (snapped !== overlap) {
            const wasMerged = overlap >= 0.65;
            overlap = snapped;
            if (!wasMerged && overlap >= 0.65) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function bestFactorPair(n) {
      if (n < 4) return null;
      const root = Math.floor(Math.sqrt(n));
      for (let d = root; d >= 2; d--) {
        if (n % d === 0) return [d, n / d];
      }
      return null;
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

    function makeNode(val) {
      return { id: idSeq++, val, left: null, right: null };
    }

    function resetTrees() {
      const pair = pairs[pIdx];
      treeA = makeNode(pair.a);
      treeB = makeNode(pair.b);
      render();
    }

    function splitNode(node) {
      if (!node || node.left) return false;
      const fp = bestFactorPair(node.val);
      if (!fp) return false;
      node.left = makeNode(fp[0]);
      node.right = makeNode(fp[1]);
      return true;
    }

    function findFirstComposite(node) {
      if (!node) return null;
      if (!node.left) return bestFactorPair(node.val) ? node : null;
      return findFirstComposite(node.left) || findFirstComposite(node.right);
    }

    function splitAll(node) {
      if (!node) return;
      if (!node.left && bestFactorPair(node.val)) splitNode(node);
      if (node.left) {
        splitAll(node.left);
        splitAll(node.right);
      }
    }

    function collectLeaves(node, out = []) {
      if (!node) return out;
      if (!node.left) out.push(node.val);
      else {
        collectLeaves(node.left, out);
        collectLeaves(node.right, out);
      }
      return out;
    }

    function leafCount(node) {
      if (!node) return 0;
      if (!node.left) return 1;
      return leafCount(node.left) + leafCount(node.right);
    }

    function computeTreeLayout(node, x0, x1, depth, outNodes, outEdges) {
      const cx = (x0 + x1) / 2;
      const cy = 84 + depth * 68;
      const isComposite = !node.left && bestFactorPair(node.val) !== null;
      const isPrimeLeaf = !node.left && bestFactorPair(node.val) === null;
      outNodes.push({ node, cx, cy, isComposite, isPrimeLeaf });
      if (node.left && node.right) {
        const lCount = leafCount(node.left);
        const rCount = leafCount(node.right);
        const splitX = x0 + ((x1 - x0) * lCount) / (lCount + rCount);
        const childY = 84 + (depth + 1) * 68;
        outEdges.push({ x1: cx, y1: cy, x2: (x0 + splitX) / 2, y2: childY });
        outEdges.push({ x1: cx, y1: cy, x2: (splitX + x1) / 2, y2: childY });
        computeTreeLayout(node.left, x0, splitX, depth + 1, outNodes, outEdges);
        computeTreeLayout(node.right, splitX, x1, depth + 1, outNodes, outEdges);
      }
    }

    function computeVennParts(a, b) {
      const fa = primeFactors(a);
      const fb = primeFactors(b);
      const shared = [];
      const onlyA = [];
      const usedB = new Set();
      for (const p of fa) {
        const idx = fb.findIndex((q, j) => q === p && !usedB.has(j));
        if (idx >= 0) {
          usedB.add(idx);
          shared.push(p);
        } else {
          onlyA.push(p);
        }
      }
      const onlyB = fb.filter((_, j) => !usedB.has(j));
      const g = shared.reduce((acc, v) => acc * v, 1);
      const l = (a * b) / g;
      return { fa, fb, shared, onlyA, onlyB, g, l };
    }

    function drawPrimeBadge(x, y, val, tone = "prime") {
      const bg = tone === "shared" ? "var(--ld-svg-prime-bg)" : tone === "a" ? "var(--ld-sky)" : "var(--ld-amber)";
      const stroke = tone === "shared" ? "var(--ld-svg-prime-stroke)" : tone === "a" ? "var(--ld-svg-venn-a-stroke)" : "var(--ld-svg-venn-b-stroke)";
      const ink = tone === "shared" ? "var(--ld-svg-prime-ink)" : tone === "a" ? "var(--ld-svg-venn-a-ink)" : "var(--ld-svg-venn-b-ink)";
      ctx.shape(drawLayer, "circle", { cx: x, cy: y, r: 16, fill: bg, stroke, "stroke-width": 2.2 });
      ctx.shape(drawLayer, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: ink }, String(val));
    }

    function render() {
      drawLayer.replaceChildren();
      const pair = pairs[pIdx];
      const { fa, fb, shared, onlyA, onlyB, g, l } = computeVennParts(pair.a, pair.b);

      if (view === "tree") {
        handleLayer.style.display = "none";

        ctx.shape(drawLayer, "rect", {
          x: 26,
          y: 26,
          width: 286,
          height: 300,
          rx: 20,
          fill: "var(--ld-svg-panel)",
          stroke: "var(--line)",
          "stroke-width": 1.6,
        });
        ctx.shape(drawLayer, "rect", {
          x: 328,
          y: 26,
          width: 286,
          height: 300,
          rx: 20,
          fill: "var(--ld-svg-panel)",
          stroke: "var(--line)",
          "stroke-width": 1.6,
        });

        ctx.shape(drawLayer, "text", { x: 169, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-svg-sky-ink)" }, `Tree A = ${pair.a}`);
        ctx.shape(drawLayer, "text", { x: 471, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-svg-warn-ink)" }, `Tree B = ${pair.b}`);

        const renderTree = (root, x0, x1) => {
          const nodes = [];
          const edges = [];
          computeTreeLayout(root, x0, x1, 0, nodes, edges);

          for (const e of edges) {
            ctx.shape(drawLayer, "line", { x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, stroke: "var(--muted)", "stroke-width": 2.4 });
          }

          for (const item of nodes) {
            const { node, cx, cy, isComposite, isPrimeLeaf } = item;
            if (isPrimeLeaf) {
              ctx.shape(drawLayer, "circle", { cx, cy, r: 23, fill: "var(--ld-svg-prime-stroke)", opacity: 0.2 });
            }
            const gNode = ctx.shape(drawLayer, "g", {
              class: isComposite ? "ld-clickable" : "",
              ...(isComposite ? { role: "button", tabindex: "0", "aria-label": `Split factor ${node.val}` } : {}),
            });
            if (isComposite) {
              ctx.shape(gNode, "circle", { cx, cy, r: 24, fill: "transparent" });
            }
            ctx.shape(gNode, "circle", {
              cx,
              cy,
              r: 18,
              fill: isPrimeLeaf ? "var(--ld-svg-prime-bg)" : isComposite ? "var(--ld-svg-comp-bg)" : "var(--ld-svg-card)",
              stroke: isPrimeLeaf ? "var(--ld-svg-prime-stroke)" : isComposite ? "var(--ld-svg-comp-stroke)" : "var(--line-strong)",
              "stroke-width": isComposite ? 2.6 : 2,
              "stroke-dasharray": isComposite ? "4 2" : null,
            });
            ctx.shape(
              gNode,
              "text",
              {
                x: cx,
                y: cy + 5,
                "text-anchor": "middle",
                "font-size": 14,
                "font-weight": 800,
                fill: isPrimeLeaf ? "var(--ld-svg-prime-ink)" : isComposite ? "var(--ld-svg-comp-ink)" : "var(--ink)",
                "pointer-events": "none",
              },
              String(node.val),
            );
            if (isComposite) {
              const doSplit = () => {
                splitNode(node);
                const doneNow = !findFirstComposite(treeA) && !findFirstComposite(treeB);
                if (doneNow) ctx.sfx.win();
                else ctx.sfx.pop();
                render();
              };
              gNode.onclick = doSplit;
              gNode.onkeydown = (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  doSplit();
                }
              };
            }
          }
        };

        renderTree(treeA, 40, 298);
        renderTree(treeB, 342, 600);

        const leavesA = collectLeaves(treeA).sort((x, y) => x - y);
        const leavesB = collectLeaves(treeB).sort((x, y) => x - y);
        const allSplit = !findFirstComposite(treeA) && !findFirstComposite(treeB);

        ctx.shape(drawLayer, "rect", {
          x: 26,
          y: 334,
          width: 588,
          height: 44,
          rx: 14,
          fill: allSplit ? "var(--ld-svg-prime-bg)" : "var(--ld-svg-panel)",
          stroke: allSplit ? "var(--ld-svg-prime-stroke)" : "var(--line)",
          "stroke-width": 1.6,
        });
        ctx.shape(
          drawLayer,
          "text",
          {
            x: 320,
            y: 361,
            "text-anchor": "middle",
            "font-size": 13.5,
            "font-weight": 800,
            fill: allSplit ? "var(--ld-svg-prime-ink)" : "var(--ink)",
          },
          allSplit
            ? `${pair.a} = ${leavesA.join("×")}   ·   ${pair.b} = ${leavesB.join("×")}   ·   GCD = ${g},  LCM = ${l}`
            : `Tap dashed amber nodes on the trees to crack them into prime leaves!`,
        );

        ctx.status(
          allSplit
            ? `🌟 Prime leaves ready! Switch to Venn GCD & LCM.`
            : `Tap amber composite nodes to split into primes!`,
          allSplit ? "good" : "",
        );
        addReadout(ctx, [
          [`${pair.a} factors`, leavesA.join(" × ")],
          [`${pair.b} factors`, leavesB.join(" × ")],
          ["GCD", allSplit ? `${shared.join(" × ") || "1"} = ${g}` : "Split trees…", "var(--accent)"],
          ["LCM", allSplit ? String(l) : "…"],
        ]);
      } else {
        handleLayer.style.display = "";

        ctx.shape(drawLayer, "rect", {
          x: 26,
          y: 26,
          width: 588,
          height: 352,
          rx: 22,
          fill: "var(--ld-svg-panel)",
          stroke: "var(--line)",
          "stroke-width": 1.6,
        });

        const cxA = 228;
        const cxB = vennTrackX1 - overlap * (vennTrackX1 - vennTrackX0); // 468 -> 368
        const cy = 180;
        const r = 114;
        const merged = overlap >= 0.65;

        ctx.shape(
          drawLayer,
          "text",
          { x: 320, y: 52, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
          merged
            ? `Venn Overlap: Intersection = GCD (${g})  ·  Union = LCM (${l})`
            : `Drag ⭕ left to merge Circle B (${pair.b}) with Circle A (${pair.a})!`,
        );

        ctx.shape(drawLayer, "circle", { cx: cxA, cy, r, fill: "var(--ld-svg-venn-a)", stroke: "var(--ld-svg-venn-a-stroke)", "stroke-width": 2.4 });
        ctx.shape(drawLayer, "circle", { cx: cxB, cy, r, fill: "var(--ld-svg-venn-b)", stroke: "var(--ld-svg-venn-b-stroke)", "stroke-width": 2.4 });

        ctx.shape(drawLayer, "text", { x: cxA - 52, y: 90, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ld-svg-venn-a-ink)" }, `A = ${pair.a}`);
        ctx.shape(drawLayer, "text", { x: cxB + 52, y: 90, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ld-svg-venn-b-ink)" }, `B = ${pair.b}`);

        if (merged) {
          const midX = (cxA + cxB) / 2;
          ctx.shape(drawLayer, "text", { x: midX, y: 112, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ld-svg-prime-ink)" }, "GCD");
          shared.forEach((p, idx) => {
            drawPrimeBadge(midX, 144 + idx * 38, p, "shared");
          });
          onlyA.forEach((p, idx) => {
            drawPrimeBadge(cxA - 52, 134 + idx * 40, p, "a");
          });
          onlyB.forEach((p, idx) => {
            drawPrimeBadge(cxB + 52, 134 + idx * 40, p, "b");
          });
        } else {
          fa.forEach((p, idx) => {
            drawPrimeBadge(cxA - 24 + (idx % 2) * 44, 132 + Math.floor(idx / 2) * 42, p, "a");
          });
          fb.forEach((p, idx) => {
            drawPrimeBadge(cxB - 24 + (idx % 2) * 44, 132 + Math.floor(idx / 2) * 42, p, "b");
          });
        }

        // Track for Venn handle
        ctx.shape(drawLayer, "line", { x1: vennTrackX0, y1: 326, x2: vennTrackX1, y2: 326, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
        moveHandle(vennHandle, cxB, 326);

        ctx.shape(
          drawLayer,
          "text",
          { x: 196, y: 332, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ld-svg-accent-ink)" },
          `GCD = ${shared.join("×") || 1} = ${g}   ·   LCM = ${l}`,
        );
        ctx.shape(
          drawLayer,
          "text",
          { x: 320, y: 364, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" },
          `Check: A × B = ${pair.a} × ${pair.b} = ${pair.a * pair.b}  =  GCD × LCM = ${g} × ${l}`,
        );

        ctx.status(
          merged
            ? `🌟 GCD = ${g} (overlap); LCM = ${l} (all primes).`
            : `Drag ⭕ left to overlap circles for GCD & LCM!`,
          merged ? "good" : "",
        );
        addReadout(ctx, [
          ["Shared (GCD)", `${shared.join(" × ") || "1"} = ${g}`, "var(--accent)"],
          ["Union (LCM)", `${[...onlyA, ...shared, ...onlyB].join(" × ")} = ${l}`],
          ["A × B = GCD × LCM", `${pair.a * pair.b} = ${g * l}`],
        ]);
      }
    }

    const modeChips = ctx.chipGroup(
      [
        { value: "tree", label: "🌲 Factor Trees" },
        { value: "venn", label: "⭕ Venn GCD & LCM" },
      ],
      view,
      (val) => {
        view = val;
        if (view === "venn") {
          splitAll(treeA);
          splitAll(treeB);
          overlap = 1;
        }
        render();
      },
    );
    ctx.controls.append(modeChips);

    ctrlRow(
      ctx,
      pairs.map((p, idx) =>
        ctx.btn(`${p.a} & ${p.b}`, () => {
          pIdx = idx;
          ctx.sfx.pop();
          resetTrees();
        }, { className: idx % 2 === 0 ? "ld-btn-sky" : "ld-btn-amber" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Split Next", () => {
        view = "tree";
        modeChips.setValue("tree");
        const target = findFirstComposite(treeA) || findFirstComposite(treeB);
        if (target) {
          splitNode(target);
          const doneNow = !findFirstComposite(treeA) && !findFirstComposite(treeB);
          if (doneNow) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }
      }, { primary: true }),
      ctx.btn("Split All", () => {
        splitAll(treeA);
        splitAll(treeB);
        ctx.sfx.win();
        render();
      }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        ctx.sfx.whoosh();
        resetTrees();
      }),
    ]);

    resetTrees();
  }

  // 5. HS: Polynomial Long Division Stepper
  function mountPolynomialLongDivision(ctx) {
    const cases = [
      { label: "(x³−2x²−5x+6)÷(x−3)", a: [1, -2, -5, 6], c: 3 },
      { label: "(2x³+3x²−8x+3)÷(x−1)", a: [2, 3, -8, 3], c: 1 },
      { label: "(x³−1)÷(x−1)", a: [1, 0, 0, -1], c: 1 },
      { label: "(x³+2x²−x+5)÷(x+2)", a: [1, 2, -1, 5], c: -2 },
    ];
    let caseIdx = 0;
    let step = 0; // 0..3

    const svg = ctx.svg("Polynomial long division tableau and curve check", "0 0 640 400");
    ctx.stage.append(svg);
    const leftLayer = ctx.shape(svg, "g", {});
    const plotLayer = ctx.shape(svg, "g", {});

    function fmtTerm(coef, pow, first = false) {
      if (coef === 0) return "";
      const abs = Math.abs(coef);
      const sign = coef < 0 ? (first ? "−" : " − ") : first ? "" : " + ";
      const mag = pow === 0 ? String(abs) : abs === 1 ? "" : String(abs);
      const xPart = pow === 0 ? "" : pow === 1 ? "x" : `x^${pow}`;
      return `${sign}${mag}${xPart}`;
    }

    function fmtPoly(coefs) {
      let s = "";
      for (let i = 0; i < coefs.length; i++) {
        const pow = coefs.length - 1 - i;
        const part = fmtTerm(coefs[i], pow, s === "");
        s += part;
      }
      return s || "0";
    }

    function solveCase(item) {
      const [a3, a2, a1, a0] = item.a;
      const c = item.c;
      const q2 = a3;
      const r2 = a2 + q2 * c;
      const q1 = r2;
      const r1 = a1 + q1 * c;
      const q0 = r1;
      const rem = a0 + q0 * c;
      return { q: [q2, q1, q0], rem, steps: [
        { term: fmtTerm(q2, 2, true), prod: [q2, -q2 * c, 0, 0], rem: [0, r2, a1, a0] },
        { term: fmtTerm(q1, 1, false), prod: [0, q1, -q1 * c, 0], rem: [0, 0, r1, a0] },
        { term: fmtTerm(q0, 0, false), prod: [0, 0, q0, -q0 * c], rem: [0, 0, 0, rem] },
      ]};
    }

    function render() {
      leftLayer.replaceChildren();
      plotLayer.replaceChildren();

      const item = cases[caseIdx];
      const sol = solveCase(item);
      const divStr = item.c >= 0 ? `x − ${item.c}` : `x + ${-item.c}`;

      ctx.shape(leftLayer, "rect", {
        x: 34,
        y: 34,
        width: 356,
        height: 328,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const cols = [152, 212, 272, 332];
      // Quotient row
      for (let i = 0; i < Math.min(step, 3); i++) {
        const pow = 2 - i;
        ctx.shape(
          leftLayer,
          "text",
          {
            x: cols[i + 1],
            y: 66,
            "text-anchor": "middle",
            "font-size": 17,
            "font-weight": 800,
            fill: "var(--accent)",
          },
          fmtTerm(sol.q[i], pow, i === 0),
        );
      }

      // Divisor & bracket
      ctx.shape(
        leftLayer,
        "text",
        { x: 108, y: 104, "text-anchor": "end", "font-size": 16, "font-weight": 800, fill: "var(--cat-numbers)" },
        divStr,
      );
      ctx.shape(leftLayer, "path", {
        d: "M116 112 Q122 94 118 76 H372",
        fill: "none",
        stroke: "var(--ink)",
        "stroke-width": 2.4,
      });

      // Dividend terms aligned in x^3, x^2, x, 1 columns
      item.a.forEach((coef, idx) => {
        const pow = 3 - idx;
        ctx.shape(
          leftLayer,
          "text",
          {
            x: cols[idx],
            y: 104,
            "text-anchor": "middle",
            "font-size": 16,
            "font-weight": 800,
            fill: "var(--ink)",
          },
          fmtTerm(coef, pow, idx === 0) || "+ 0",
        );
      });

      // Reduction rows
      let ry = 136;
      for (let k = 0; k < Math.min(step, 3); k++) {
        const st = sol.steps[k];
        // Subtracted product
        for (let c = k; c <= k + 1; c++) {
          const pow = 3 - c;
          ctx.shape(
            leftLayer,
            "text",
            { x: cols[c], y: ry, "text-anchor": "middle", "font-size": 14.5, "font-weight": 700, fill: "var(--violet)" },
            (c === k ? "−(" : "") + (fmtTerm(st.prod[c], pow, c === k) || "0") + (c === k + 1 ? ")" : ""),
          );
        }
        ctx.shape(leftLayer, "line", {
          x1: cols[k] - 26,
          y1: ry + 8,
          x2: cols[Math.min(3, k + 2)] + 24,
          y2: ry + 8,
          stroke: "var(--ink)",
          "stroke-width": 1.6,
        });
        ry += 30;
        const startC = k + 1;
        const endC = Math.min(3, k + 2);
        for (let c = startC; c <= endC; c++) {
          const pow = 3 - c;
          ctx.shape(
            leftLayer,
            "text",
            { x: cols[c], y: ry, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cat-words-ink)" },
            fmtTerm(st.rem[c], pow, c === startC) || "0",
          );
        }
        ry += 34;
      }

      // Right mini graph comparing P(x)
      const px0 = 404, py0 = 34, pw = 200, ph = 328;
      ctx.shape(plotLayer, "rect", {
        x: px0,
        y: py0,
        width: pw,
        height: ph,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      const gx = px0 + pw / 2;
      const gy = py0 + ph / 2 + 12;
      ctx.shape(plotLayer, "line", { x1: px0 + 18, y1: gy, x2: px0 + pw - 18, y2: gy, stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: gx, y1: py0 + 46, x2: gx, y2: py0 + ph - 24, stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(
        plotLayer,
        "text",
        { x: gx, y: py0 + 28, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        `P(${item.c}) = ${sol.rem}`,
      );

      const evalP = (x) => ((item.a[0] * x + item.a[1]) * x + item.a[2]) * x + item.a[3];
      let dPath = "";
      for (let i = 0; i <= 40; i++) {
        const x = -3.6 + (i / 40) * 7.2;
        const y = evalP(x);
        const sx = gx + x * 22;
        const sy = clamp(gy - y * 6, py0 + 48, py0 + ph - 26);
        dPath += (i === 0 ? "M" : "L") + `${sx.toFixed(1)} ${sy.toFixed(1)} `;
      }
      ctx.shape(plotLayer, "path", { d: dPath, fill: "none", stroke: "#0284c7", "stroke-width": 2.6 });

      const rxDot = gx + item.c * 22;
      const ryDot = clamp(gy - sol.rem * 6, py0 + 48, py0 + ph - 26);
      ctx.shape(plotLayer, "circle", {
        cx: rxDot,
        cy: ryDot,
        r: 7,
        fill: sol.rem === 0 ? "#10b981" : "#d97706",
        stroke: "#ffffff",
        "stroke-width": 2,
      });

      const done = step >= 3;
      ctx.status(
        done
          ? `🌟 Q(x) = ${fmtPoly(sol.q)} · R = ${sol.rem}${sol.rem === 0 ? " (factor!)" : ""}`
          : `Step ${step + 1}/3: Match top power, × (${divStr}), subtract!`,
        done ? "good" : "",
      );
      addReadout(ctx, [
        ["Divisor", divStr],
        ["Quotient Q(x)", step >= 3 ? fmtPoly(sol.q) : "Stepping…", "var(--ld-mint-ink)"],
        ["Remainder R", step >= 3 ? String(sol.rem) : `P(${item.c}) = ${sol.rem}`, sol.rem === 0 ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(
      ctx,
      cases.map((c, idx) =>
        ctx.btn(`Case ${idx + 1}`, () => {
          caseIdx = idx;
          step = 0;
          ctx.sfx.pop();
          render();
        }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Next Power Step →", () => {
        step = Math.min(3, step + 1);
        if (step === 3) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Solve All", () => {
        step = 3;
        ctx.sfx.win();
        render();
      }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        step = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 6. HS: Synthetic Division & Factor Theorem (dragChapter!)
  function mountSyntheticFactorTheorem(ctx) {
    const polys = [
      { label: "(x+2)(x−1)(x−3)", a: [1, -2, -5, 6], roots: [-2, 1, 3] },
      { label: "x³ − 4x", a: [1, 0, -4, 0], roots: [-2, 0, 2] },
      { label: "(x−1)(x−2)(x−3)", a: [1, -6, 11, -6], roots: [1, 2, 3] },
      { label: "x³ + x² − 6x", a: [1, 1, -6, 0], roots: [-3, 0, 2] },
    ];
    let pIdx = 0;
    let r = 1.6;
    let celebratedRoot = null;

    const svg = ctx.svg("Synthetic division root probe", "0 0 640 400");
    ctx.stage.append(svg);

    const graphLayer = ctx.shape(svg, "g", {});
    const synthLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 56, gx1 = 376, gy0 = 42, gy1 = 358;
    const ox = (gx0 + gx1) / 2;
    const oy = 216;
    const sxScale = 36; // [-4, 4] -> 288px

    const rHandle = ctx.handle(handleLayer, ox + r * sxScale, oy, {
      color: "#d97706",
      r: 14,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag root probe r along x axis" },
      onDrag: {
        onMove: (px) => {
          let nextR = clamp((px - ox) / sxScale, -4, 4);
          // Gentle snap near integer/half roots
          const roots = polys[pIdx].roots;
          for (const rt of roots) {
            if (Math.abs(nextR - rt) < 0.14) {
              nextR = rt;
              break;
            }
          }
          r = Math.round(nextR * 20) / 20;
          render();
        },
      },
    });

    function evalPoly(a, x) {
      return ((a[0] * x + a[1]) * x + a[2]) * x + a[3];
    }

    function synthetic(a, rv) {
      const b0 = a[0];
      const m1 = b0 * rv;
      const b1 = a[1] + m1;
      const m2 = b1 * rv;
      const b2 = a[2] + m2;
      const m3 = b2 * rv;
      const rem = a[3] + m3;
      return { b: [b0, b1, b2], m: [0, m1, m2, m3], rem };
    }

    function render() {
      graphLayer.replaceChildren();
      synthLayer.replaceChildren();

      const poly = polys[pIdx];
      const syn = synthetic(poly.a, r);
      const isRoot = Math.abs(syn.rem) < 0.08;

      if (isRoot) {
        const near = poly.roots.find((rt) => Math.abs(rt - r) < 0.1);
        if (celebratedRoot !== near) {
          celebratedRoot = near ?? r;
          ctx.sfx.win();
        }
      } else {
        celebratedRoot = null;
      }

      // Graph card
      ctx.shape(graphLayer, "rect", {
        x: 34,
        y: 34,
        width: 358,
        height: 332,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(graphLayer, "line", { x1: gx0, y1: oy, x2: gx1, y2: oy, stroke: "var(--muted)", "stroke-width": 1.8 });
      ctx.shape(graphLayer, "line", { x1: ox, y1: gy0 + 16, x2: ox, y2: gy1 - 12, stroke: "var(--muted)", "stroke-width": 1.4 });

      for (let t = -4; t <= 4; t++) {
        const tx = ox + t * sxScale;
        ctx.shape(graphLayer, "line", { x1: tx, y1: oy - 4, x2: tx, y2: oy + 4, stroke: "var(--muted)", "stroke-width": 1.4 });
        if (t !== 0) {
          ctx.shape(
            graphLayer,
            "text",
            { x: tx, y: oy + 18, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)" },
            String(t),
          );
        }
      }

      // Curve
      let pathD = "";
      for (let i = 0; i <= 80; i++) {
        const x = -4 + (i / 80) * 8;
        const y = evalPoly(poly.a, x);
        const px = ox + x * sxScale;
        const py = clamp(oy - y * 10, gy0 + 14, gy1 - 14);
        pathD += (i === 0 ? "M" : "L") + `${px.toFixed(1)} ${py.toFixed(1)} `;
      }
      ctx.shape(graphLayer, "path", { d: pathD, fill: "none", stroke: "#0284c7", "stroke-width": 3 });

      // True roots markers
      poly.roots.forEach((rt) => {
        ctx.shape(graphLayer, "circle", {
          cx: ox + rt * sxScale,
          cy: oy,
          r: 5,
          fill: "#10b981",
          opacity: 0.75,
        });
      });

      // Vertical drop line from r to P(r)
      const hx = ox + r * sxScale;
      const pyVal = clamp(oy - syn.rem * 10, gy0 + 14, gy1 - 14);
      ctx.shape(graphLayer, "line", {
        x1: hx,
        y1: oy,
        x2: hx,
        y2: pyVal,
        stroke: isRoot ? "#10b981" : "#d97706",
        "stroke-width": 3,
        "stroke-dasharray": "4 3",
      });
      ctx.shape(graphLayer, "circle", {
        cx: hx,
        cy: pyVal,
        r: 7,
        fill: isRoot ? "#10b981" : "#ef4444",
        stroke: "#ffffff",
        "stroke-width": 2,
      });
      moveHandle(rHandle, hx, oy, isRoot ? "#10b981" : "#d97706");

      // Right Synthetic Division Tableau + Remainder Bar
      ctx.shape(synthLayer, "rect", {
        x: 404,
        y: 34,
        width: 202,
        height: 332,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: isRoot ? "#10b981" : "var(--line)",
        "stroke-width": isRoot ? 2.4 : 1.6,
      });
      ctx.shape(
        synthLayer,
        "text",
        { x: 505, y: 58, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        "Synthetic Division",
      );

      // Synthetic table
      ctx.shape(
        synthLayer,
        "text",
        { x: 432, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cat-words-ink)" },
        r.toFixed(2),
      );
      ctx.shape(synthLayer, "path", {
        d: "M452 72 V136 H592",
        fill: "none",
        stroke: "var(--ink)",
        "stroke-width": 2,
      });
      const sxCols = [472, 510, 548, 586];
      poly.a.forEach((coef, i) => {
        ctx.shape(
          synthLayer,
          "text",
          { x: sxCols[i], y: 92, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--ink)" },
          String(coef),
        );
        if (i > 0) {
          ctx.shape(
            synthLayer,
            "text",
            { x: sxCols[i], y: 124, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--violet)" },
            syn.m[i].toFixed(1),
          );
        }
        const botVal = i < 3 ? syn.b[i] : syn.rem;
        ctx.shape(
          synthLayer,
          "text",
          {
            x: sxCols[i],
            y: 158,
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 800,
            fill: i === 3 ? (isRoot ? "var(--ld-mint-ink)" : "var(--ld-red-ink)") : "var(--ld-blue-ink)",
          },
          botVal.toFixed(1),
        );
      });

      // Remainder meter |P(r)|
      const barMaxH = 128;
      const barH = clamp((Math.abs(syn.rem) / 18) * barMaxH, 2, barMaxH);
      ctx.shape(
        synthLayer,
        "text",
        { x: 505, y: 194, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" },
        `Remainder |P(r)| = ${Math.abs(syn.rem).toFixed(2)}`,
      );
      ctx.shape(synthLayer, "rect", {
        x: 472,
        y: 206,
        width: 66,
        height: barMaxH,
        rx: 12,
        fill: "var(--surface)",
        stroke: "var(--line)",
        "stroke-width": 1.5,
      });
      ctx.shape(synthLayer, "rect", {
        x: 478,
        y: 206 + (barMaxH - barH),
        width: 54,
        height: barH,
        rx: 9,
        fill: isRoot ? "#10b981" : "#f59e0b",
      });
      ctx.shape(
        synthLayer,
        "text",
        {
          x: 505,
          y: 354,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: isRoot ? "var(--ld-mint-ink)" : "var(--muted)",
        },
        isRoot ? `✓ (x − ${r.toFixed(1)}) is a factor!` : "Drag r until |P(r)| = 0",
      );

      ctx.status(
        isRoot
          ? `🌟 Factor found! P(${r.toFixed(1)}) = 0 so (x − ${r.toFixed(1)}) divides cleanly!`
          : `At r = ${r.toFixed(2)}, Remainder P(r) = ${syn.rem.toFixed(2)}. Slide r onto a green dot!`,
        isRoot ? "good" : "",
      );
      addReadout(ctx, [
        ["Polynomial", poly.label],
        ["Probe r", r.toFixed(2), "var(--ld-amber-ink)"],
        ["Remainder P(r)", syn.rem.toFixed(2), isRoot ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
      ]);
    }

    ctrlRow(
      ctx,
      polys.map((p, idx) =>
        ctx.btn(`P${idx + 1}`, () => {
          pIdx = idx;
          r = 0.6;
          celebratedRoot = null;
          ctx.sfx.pop();
          render();
        }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("r − 0.5", () => { r = clamp(Math.round((r - 0.5) * 20) / 20, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("r + 0.5", () => { r = clamp(Math.round((r + 0.5) * 20) / 20, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("Snap Root", () => {
        const roots = polys[pIdx].roots;
        let best = roots[0];
        for (const rt of roots) {
          if (Math.abs(rt - r) < Math.abs(best - r)) best = rt;
        }
        r = best;
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 7. UG: Euclidean Algorithm Rectangle Tiler
  function mountEuclideanTiler(ctx) {
    let a = 42;
    let b = 18;
    let tiles = []; // { x, y, size, color }
    let remX = 0, remY = 0, remW = 42, remH = 18;

    const palette = ["#93c5fd", "#fde68a", "#a7f3d0", "#ddd6fe", "#fbcfe8", "#fed7aa"];
    const svg = ctx.svg("Euclidean algorithm rectangle tiler", "0 0 640 400");
    ctx.stage.append(svg);
    const rectLayer = ctx.shape(svg, "g", {});

    function init(na = a, nb = b) {
      a = clamp(na, 6, 72);
      b = clamp(nb, 4, 72);
      if (a < b) [a, b] = [b, a];
      tiles = [];
      remX = 0;
      remY = 0;
      remW = a;
      remH = b;
      render();
    }

    function chopSquare() {
      if (remW <= 0 || remH <= 0) return;
      const side = Math.min(remW, remH);
      const color = palette[tiles.length % palette.length];
      tiles.push({ x: remX, y: remY, size: side, color });
      if (remW >= remH) {
        remX += side;
        remW -= side;
      } else {
        remY += side;
        remH -= side;
      }
      if (remW === 0 || remH === 0) {
        remW = 0;
        remH = 0;
        ctx.sfx.win();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function autoTile() {
      while (remW > 0 && remH > 0) {
        const side = Math.min(remW, remH);
        const color = palette[tiles.length % palette.length];
        tiles.push({ x: remX, y: remY, size: side, color });
        if (remW >= remH) {
          remX += side;
          remW -= side;
        } else {
          remY += side;
          remH -= side;
        }
        if (remW === 0 || remH === 0) {
          remW = 0;
          remH = 0;
        }
      }
      ctx.sfx.win();
      render();
    }

    function render() {
      rectLayer.replaceChildren();
      const maxBoxW = 544;
      const maxBoxH = 304;
      const scale = Math.min(maxBoxW / a, maxBoxH / b);
      const drawW = a * scale;
      const drawH = b * scale;
      const ox = (640 - drawW) / 2;
      const oy = (400 - drawH) / 2;

      ctx.shape(rectLayer, "rect", {
        x: ox,
        y: oy,
        width: drawW,
        height: drawH,
        fill: "var(--surface-low)",
        stroke: "var(--ink)",
        "stroke-width": 2.4,
      });

      tiles.forEach((t) => {
        ctx.shape(rectLayer, "rect", {
          x: ox + t.x * scale,
          y: oy + t.y * scale,
          width: t.size * scale,
          height: t.size * scale,
          fill: t.color,
          stroke: "#0f172a",
          "stroke-width": 1.6,
        });
        if (t.size * scale >= 28) {
          ctx.shape(
            rectLayer,
            "text",
            {
              x: ox + (t.x + t.size / 2) * scale,
              y: oy + (t.y + t.size / 2) * scale + 5,
              "text-anchor": "middle",
              "font-size": 13,
              "font-weight": 800,
              fill: "#0f172a",
            },
            `${t.size}×${t.size}`,
          );
        }
      });

      const done = remW === 0 || remH === 0;
      if (!done) {
        const remRect = ctx.shape(rectLayer, "rect", {
          x: ox + remX * scale,
          y: oy + remY * scale,
          width: remW * scale,
          height: remH * scale,
          fill: "var(--ld-amber)",
          "fill-opacity": 0.92,
          stroke: "#d97706",
          "stroke-width": 2.4,
          "stroke-dasharray": "6 4",
          class: "ld-clickable",
        });
        remRect.onclick = chopSquare;
        ctx.shape(
          rectLayer,
          "text",
          {
            x: ox + (remX + remW / 2) * scale,
            y: oy + (remY + remH / 2) * scale + 5,
            "text-anchor": "middle",
            "font-size": 13.5,
            "font-weight": 800,
            fill: "var(--ld-amber-ink)",
            "pointer-events": "none",
          },
          `${remW}×${remH} (tap!)`,
        );
      }

      const { g, s, t } = extGcd(a, b);
      ctx.status(
        done
          ? `🌟 Tiled completely! Smallest square = ${g}×${g}, so gcd(${a}, ${b}) = ${g}.`
          : `Tap the dashed ${remW}×${remH} strip to chop a ${Math.min(remW, remH)}×${Math.min(remW, remH)} square!`,
        done ? "good" : "",
      );
      addReadout(ctx, [
        ["Rectangle", `${a} × ${b}`],
        ["Remaining", done ? "Tiled!" : `${remW} × ${remH}`, done ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
        ["gcd(a, b)", `${g}`, "var(--ld-mint-ink)"],
        ["Bézout", `${s}·${a} + (${t})·${b} = ${g}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("42 × 18", () => { ctx.sfx.pop(); init(42, 18); }, { className: "ld-btn-amber" }),
      ctx.btn("34 × 21", () => { ctx.sfx.pop(); init(34, 21); }, { className: "ld-btn-sky" }),
      ctx.btn("56 × 24", () => { ctx.sfx.pop(); init(56, 24); }, { className: "ld-btn-mint" }),
      ctx.btn("48 × 30", () => { ctx.sfx.pop(); init(48, 30); }, { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− a", () => { ctx.sfx.pop(); init(a - 3, b); }),
      ctx.btn("+ a", () => { ctx.sfx.pop(); init(a + 3, b); }),
      ctx.btn("− b", () => { ctx.sfx.pop(); init(a, b - 2); }),
      ctx.btn("+ b", () => { ctx.sfx.pop(); init(a, b + 2); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Chop Square", chopSquare, { primary: true }),
      ctx.btn("Auto-Tile", autoTile, { className: "ld-btn-mint" }),
      ctx.btn("↺", () => { ctx.sfx.whoosh(); init(a, b); }, { ariaLabel: "Reset tiler" }),
    ]);

    init(42, 18);
  }

  // 8. UG: Clock Arithmetic & Modular Inverses
  function mountModularInverseWheel(ctx) {
    let modN = 7;
    let a = 3;
    let steps = 1;

    const svg = ctx.svg("Modular inverse clock wheel", "0 0 640 400");
    ctx.stage.append(svg);
    const wheelLayer = ctx.shape(svg, "g", {});
    const tableLayer = ctx.shape(svg, "g", {});

    function render() {
      wheelLayer.replaceChildren();
      tableLayer.replaceChildren();

      const cx = 204;
      const cy = 200;
      const R = 132;

      ctx.shape(wheelLayer, "circle", {
        cx,
        cy,
        r: R,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 2,
      });

      const pos = Array.from({ length: modN }, (_, i) => {
        const ang = (i / modN) * 2 * Math.PI - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      // Draw orbit chords 0 -> a -> 2a -> ... -> steps*a
      let prev = 0;
      let hitOneAt = null;
      for (let k = 1; k <= steps; k++) {
        const cur = (k * a) % modN;
        if (cur === 1 && hitOneAt === null) hitOneAt = k;
        const p1 = pos[prev];
        const p2 = pos[cur];
        ctx.shape(wheelLayer, "line", {
          x1: p1[0],
          y1: p1[1],
          x2: p2[0],
          y2: p2[1],
          stroke: cur === 1 ? "#10b981" : "#0284c7",
          "stroke-width": cur === 1 ? 3.5 : 2.2,
          opacity: 0.85,
        });
        prev = cur;
      }

      const inv = modInv(a, modN);
      const curPos = (steps * a) % modN;

      pos.forEach(([bx, by], i) => {
        const isA = i === a;
        const isOne = i === 1;
        const isCur = i === curPos;
        const g = ctx.shape(wheelLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "circle", {
          cx: bx,
          cy: by,
          r: isCur ? 19 : 16,
          fill: isOne && curPos === 1 ? "#10b981" : isA ? "#fbbf24" : isCur ? "#38bdf8" : "var(--surface)",
          stroke: isOne ? "#0f6e56" : "var(--ink)",
          "stroke-width": isOne || isCur ? 2.8 : 1.6,
        });
        ctx.shape(
          g,
          "text",
          {
            x: bx,
            y: by + 5,
            "text-anchor": "middle",
            "font-size": 13.5,
            "font-weight": 800,
            fill: isA || isCur || (isOne && curPos === 1) ? "#0f172a" : "var(--ink)",
          },
          String(i),
        );
        g.onclick = () => {
          if (i > 0) {
            a = i;
            steps = 1;
            ctx.sfx.pop();
            render();
          }
        };
      });

      ctx.shape(
        wheelLayer,
        "text",
        { x: cx, y: cy - 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
        `${steps} × ${a} ≡ ${curPos}`,
      );
      ctx.shape(
        wheelLayer,
        "text",
        { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" },
        `(mod ${modN})`,
      );

      // Right table
      ctx.shape(tableLayer, "rect", {
        x: 382,
        y: 34,
        width: 220,
        height: 330,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        tableLayer,
        "text",
        { x: 492, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        `Multiples of ${a} mod ${modN}`,
      );

      const showRows = Math.min(modN, 9);
      for (let k = 1; k <= showRows; k++) {
        const val = (k * a) % modN;
        const ry = 82 + (k - 1) * 30;
        const isInvRow = val === 1;
        ctx.shape(tableLayer, "rect", {
          x: 398,
          y: ry - 16,
          width: 188,
          height: 24,
          rx: 8,
          fill: isInvRow ? "var(--ld-mint)" : k === steps ? "var(--ld-amber)" : "var(--surface)",
          stroke: isInvRow ? "#0f6e56" : "var(--line)",
          "stroke-width": isInvRow ? 1.8 : 1,
        });
        ctx.shape(
          tableLayer,
          "text",
          {
            x: 492,
            y: ry,
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 800,
            fill: isInvRow ? "var(--ld-mint-ink)" : k === steps ? "var(--ld-amber-ink)" : "var(--ink)",
          },
          `${k} · ${a} ≡ ${val}${isInvRow ? "  ★ inverse!" : ""}`,
        );
      }

      ctx.status(
        inv === null
          ? `⚠ gcd(${a}, ${modN}) = ${gcd(a, modN)} > 1 — ${a} has NO inverse mod ${modN}!`
          : curPos === 1
            ? `🌟 Found! ${a}⁻¹ ≡ ${steps} (mod ${modN}) because ${a}×${steps} ≡ 1.`
            : `Tap +Step or click any bead on the mod-${modN} clock to hunt for 1!`,
        curPos === 1 ? "good" : inv === null ? "warn" : "",
      );
      addReadout(ctx, [
        ["Modulus", `mod ${modN}`],
        ["Element a", String(a), "var(--ld-amber-ink)"],
        ["Inverse a⁻¹", inv === null ? "None (not coprime)" : String(inv), inv !== null ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("mod 5", () => { modN = 5; a = clamp(a, 1, 4); steps = 1; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("mod 7", () => { modN = 7; a = clamp(a, 1, 6); steps = 1; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("mod 8", () => { modN = 8; a = clamp(a, 1, 7); steps = 1; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("mod 11", () => { modN = 11; a = clamp(a, 1, 10); steps = 1; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("mod 12", () => { modN = 12; a = clamp(a, 1, 11); steps = 1; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− a", () => { a = a > 1 ? a - 1 : modN - 1; steps = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("+ a", () => { a = a < modN - 1 ? a + 1 : 1; steps = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Step", () => {
        steps = steps < modN ? steps + 1 : 1;
        if ((steps * a) % modN === 1) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Jump a⁻¹", () => {
        const inv = modInv(a, modN);
        if (inv !== null) {
          steps = inv;
          ctx.sfx.win();
        } else {
          steps = modN;
          ctx.sfx.boing();
        }
        render();
      }, { className: "ld-btn-mint" }),
    ]);

    render();
  }

  // 9. MS: Polynomial Ring Division over F_p[x]
  function mountFiniteFieldPoly(ctx) {
    let p = 3;
    let A = [2, 1, 0, 2]; // 2x^3 + x^2 + 2
    let B = [2, 1]; // 2x + 1
    let step = 0;

    const svg = ctx.svg("Polynomial division in Fp[x]", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function polyMod(arr, mod) {
      const out = arr.map((v) => ((v % mod) + mod) % mod);
      while (out.length > 1 && out[0] === 0) out.shift();
      return out;
    }

    function polyDivModP(numArr, denArr, mod) {
      const den = polyMod(denArr, mod);
      let rem = polyMod(numArr, mod);
      if (den.length === 1 && den[0] === 0) return { q: [0], rem, steps: [] };
      const lcInv = modInv(den[0], mod);
      const qLen = Math.max(0, rem.length - den.length + 1);
      const q = Array(qLen).fill(0);
      const steps = [];
      let work = rem.slice();
      for (let i = 0; i < qLen; i++) {
        const lead = work[0];
        const factor = (lead * lcInv) % mod;
        const pow = qLen - 1 - i;
        q[i] = factor;
        const sub = Array(work.length).fill(0);
        for (let j = 0; j < den.length; j++) {
          sub[j] = (factor * den[j]) % mod;
          work[j] = ((work[j] - sub[j]) % mod + mod) % mod;
        }
        steps.push({ pow, factor, sub, after: work.slice() });
        work.shift();
      }
      return { q: polyMod(q, mod), rem: polyMod(work, mod), steps };
    }

    function fmtFp(coefs) {
      const deg = coefs.length - 1;
      const parts = [];
      coefs.forEach((c, i) => {
        if (c === 0) return;
        const pw = deg - i;
        parts.push(pw === 0 ? String(c) : pw === 1 ? `${c === 1 ? "" : c}x` : `${c === 1 ? "" : c}x^${pw}`);
      });
      return parts.join(" + ") || "0";
    }

    function render() {
      stageLayer.replaceChildren();
      const res = polyDivModP(A, B, p);
      const maxSteps = res.steps.length;
      step = clamp(step, 0, maxSteps);

      // Top interactive coefficient tiles for A(x) and B(x)
      ctx.shape(stageLayer, "rect", {
        x: 36,
        y: 34,
        width: 568,
        height: 88,
        rx: 18,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 54, y: 66, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        `A(x) mod ${p} (tap coeff):`,
      );
      A.forEach((c, i) => {
        const bx = 248 + i * 54;
        const g = ctx.shape(stageLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", { x: bx, y: 44, width: 46, height: 32, rx: 9, fill: "var(--yellow-soft)", stroke: "#d97706", "stroke-width": 1.6 });
        ctx.shape(
          g,
          "text",
          { x: bx + 23, y: 65, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--yellow-ink)" },
          `${c}x^${3 - i}`.replace("x^0", "").replace("x^1", "x"),
        );
        g.onclick = () => {
          A[i] = (A[i] + 1) % p;
          if (i === 0 && A[0] === 0) A[0] = 1;
          step = 0;
          ctx.sfx.pop();
          render();
        };
      });

      ctx.shape(
        stageLayer,
        "text",
        { x: 54, y: 104, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        `B(x) mod ${p} (tap coeff):`,
      );
      B.forEach((c, i) => {
        const bx = 248 + i * 54;
        const g = ctx.shape(stageLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", { x: bx, y: 82, width: 46, height: 32, rx: 9, fill: "var(--sky-soft)", stroke: "#0284c7", "stroke-width": 1.6 });
        ctx.shape(
          g,
          "text",
          { x: bx + 23, y: 103, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cat-numbers-ink)" },
          `${c}${i === 0 ? "x" : ""}`,
        );
        g.onclick = () => {
          B[i] = (B[i] + 1) % p;
          if (i === 0 && B[0] === 0) B[0] = 1;
          step = 0;
          ctx.sfx.pop();
          render();
        };
      });

      // Lower reduction steps
      ctx.shape(stageLayer, "rect", {
        x: 36,
        y: 134,
        width: 568,
        height: 228,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const lcInv = modInv(B[0], p);
      ctx.shape(
        stageLayer,
        "text",
        { x: 56, y: 162, "font-size": 14, "font-weight": 800, fill: "var(--accent)" },
        `In 𝔽_${p}[x]: lc(B) = ${B[0]}, so lc(B)⁻¹ ≡ ${lcInv} (mod ${p})`,
      );

      for (let i = 0; i < step; i++) {
        const st = res.steps[i];
        const sy = 194 + i * 48;
        ctx.shape(stageLayer, "rect", {
          x: 52,
          y: sy - 20,
          width: 536,
          height: 38,
          rx: 12,
          fill: "var(--surface)",
          stroke: "var(--line)",
          "stroke-width": 1.4,
        });
        ctx.shape(
          stageLayer,
          "text",
          { x: 66, y: sy + 4, "font-size": 13, "font-weight": 800, fill: "var(--violet)" },
          `Step ${i + 1}: q_term = ${st.factor}${st.pow === 0 ? "" : st.pow === 1 ? "x" : `x^${st.pow}`}  →  rem: [${st.after.join(", ")}]`,
        );
      }

      const done = step >= maxSteps;
      ctx.status(
        done
          ? `🌟 Done in 𝔽_${p}[x]! Q(x) = ${fmtFp(res.q)}, R(x) = ${fmtFp(res.rem)}.`
          : `Tap any coefficient tile to edit mod ${p}, or step through division!`,
        done ? "good" : "",
      );
      addReadout(ctx, [
        ["Field", `𝔽_${p}[x]`],
        ["A(x)", fmtFp(A)],
        ["Q(x)", done ? fmtFp(res.q) : "Stepping…", "var(--ld-mint-ink)"],
        ["R(x)", done ? fmtFp(res.rem) : "…", "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("𝔽₂[x]", () => { p = 2; A = [1, 1, 0, 1]; B = [1, 1]; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("𝔽₃[x]", () => { p = 3; A = [2, 1, 0, 2]; B = [2, 1]; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("𝔽₅[x]", () => { p = 5; A = [3, 4, 2, 1]; B = [2, 3]; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Step Division →", () => {
        const res = polyDivModP(A, B, p);
        step = Math.min(res.steps.length, step + 1);
        if (step === res.steps.length) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Auto-Reduce", () => {
        const res = polyDivModP(A, B, p);
        step = res.steps.length;
        ctx.sfx.win();
        render();
      }, { className: "ld-btn-violet" }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset steps" }),
    ]);

    render();
  }

  // 10. MS: Chinese Remainder Theorem Grid
  function mountChineseRemainderGrid(ctx) {
    let m1 = 3;
    let m2 = 5;
    let r1 = 2;
    let r2 = 3;

    const svg = ctx.svg("Chinese remainder theorem residue grid", "0 0 640 400");
    ctx.stage.append(svg);
    const gridLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 132, gy0 = 46, gw = 432, gh = 278;

    const hR1 = ctx.handle(handleLayer, gx0 + 40, gy0 + gh + 26, {
      color: "#0284c7",
      r: 13,
      label: "r₁",
      attrs: { "aria-label": "Drag residue r1" },
      onDrag: {
        onMove: (px) => {
          const cw = gw / m1;
          const next = clamp(Math.floor((px - gx0) / cw), 0, m1 - 1);
          if (next !== r1) {
            r1 = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const hR2 = ctx.handle(handleLayer, gx0 - 34, gy0 + 40, {
      color: "#d97706",
      r: 13,
      label: "r₂",
      attrs: { "aria-label": "Drag residue r2" },
      onDrag: {
        onMove: (_, py) => {
          const ch = gh / m2;
          const next = clamp(Math.floor((py - gy0) / ch), 0, m2 - 1);
          if (next !== r2) {
            r2 = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function solveCRT() {
      const N = m1 * m2;
      const matches = [];
      for (let x = 0; x < N; x++) {
        if (x % m1 === r1 && x % m2 === r2) matches.push(x);
      }
      return { N, matches };
    }

    function render() {
      gridLayer.replaceChildren();
      const cw = gw / m1;
      const ch = gh / m2;
      const g = gcd(m1, m2);
      const { N, matches } = solveCRT();

      // Axis tracks
      ctx.shape(gridLayer, "line", { x1: gx0 + cw / 2, y1: gy0 + gh + 26, x2: gx0 + gw - cw / 2, y2: gy0 + gh + 26, stroke: "#0284c7", "stroke-width": 4, opacity: 0.35 });
      ctx.shape(gridLayer, "line", { x1: gx0 - 34, y1: gy0 + ch / 2, x2: gx0 - 34, y2: gy0 + gh - ch / 2, stroke: "#d97706", "stroke-width": 4, opacity: 0.35 });
      moveHandle(hR1, gx0 + (r1 + 0.5) * cw, gy0 + gh + 26);
      moveHandle(hR2, gx0 - 34, gy0 + (r2 + 0.5) * ch);

      // Cells for every (c, r)
      for (let row = 0; row < m2; row++) {
        for (let col = 0; col < m1; col++) {
          const cx = gx0 + col * cw;
          const cy = gy0 + row * ch;
          const isCol = col === r1;
          const isRow = row === r2;
          const both = isCol && isRow;

          // Find numbers x in 0..N-1 in cell (col, row)
          const nums = [];
          for (let x = 0; x < N; x++) {
            if (x % m1 === col && x % m2 === row) nums.push(x);
          }

          const cell = ctx.shape(gridLayer, "g", { class: "ld-clickable" });
          ctx.shape(cell, "rect", {
            x: cx + 2,
            y: cy + 2,
            width: cw - 4,
            height: ch - 4,
            rx: 10,
            fill: both
              ? nums.length
                ? "var(--accent)"
                : "var(--ld-coral)"
              : isCol
                ? "var(--ld-sky)"
                : isRow
                  ? "var(--ld-amber)"
                  : "var(--surface-low)",
            stroke: both ? "#0f6e56" : "var(--line)",
            "stroke-width": both ? 2.6 : 1.2,
          });
          ctx.shape(
            cell,
            "text",
            {
              x: cx + cw / 2,
              y: cy + ch / 2 + 5,
              "text-anchor": "middle",
              "font-size": nums.length > 1 ? 12 : 14.5,
              "font-weight": 800,
              fill: both ? (nums.length ? "var(--accent-on)" : "var(--ld-red-ink)") : isCol ? "var(--ld-sky-ink)" : isRow ? "var(--ld-amber-ink)" : "var(--ink)",
            },
            nums.length ? nums.join(", ") : "∅",
          );
          cell.onclick = () => {
            r1 = col;
            r2 = row;
            if (nums.length === 1) ctx.sfx.win();
            else if (nums.length === 0) ctx.sfx.boing();
            else ctx.sfx.pop();
            render();
          };
        }
      }

      ctx.status(
        g === 1
          ? `🌟 Coprime ${m1}×${m2}! Unique x ≡ ${matches[0]} (mod ${N}).`
          : matches.length
            ? `gcd(${m1},${m2})=${g}: ${matches.length} solutions (${matches.join(", ")}).`
            : `∅ Empty! gcd(${m1},${m2})=${g}, ${r1} ≢ ${r2} (mod ${g}).`,
        matches.length === 1 ? "good" : matches.length === 0 ? "warn" : "",
      );
      addReadout(ctx, [
        ["System", `x ≡ ${r1} (mod ${m1}); ${r2} (mod ${m2})`],
        ["gcd(m₁, m₂)", `${g} (${g === 1 ? "coprime" : "shared"})`],
        ["Solution", matches.length ? `${matches.join(", ")} (mod ${N})` : "None (∅)", matches.length === 1 ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("3 × 5", () => { m1 = 3; m2 = 5; r1 = 2; r2 = 3; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("4 × 5", () => { m1 = 4; m2 = 5; r1 = 1; r2 = 4; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("3 × 7", () => { m1 = 3; m2 = 7; r1 = 2; r2 = 5; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("4 × 6 (gcd=2)", () => { m1 = 4; m2 = 6; r1 = 1; r2 = 2; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− r₁", () => { r1 = (r1 - 1 + m1) % m1; ctx.sfx.pop(); render(); }),
      ctx.btn("+ r₁", () => { r1 = (r1 + 1) % m1; ctx.sfx.pop(); render(); }),
      ctx.btn("− r₂", () => { r2 = (r2 - 1 + m2) % m2; ctx.sfx.pop(); render(); }),
      ctx.btn("+ r₂", () => { r2 = (r2 + 1) % m2; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 11. PhD: Continued-Fraction Convergents
  function mountContinuedFractions(ctx) {
    const targets = [
      { name: "√2", val: Math.SQRT2, cf: [1, 2, 2, 2, 2, 2, 2] },
      { name: "φ (Golden)", val: (1 + Math.sqrt(5)) / 2, cf: [1, 1, 1, 1, 1, 1, 1, 1] },
      { name: "π", val: Math.PI, cf: [3, 7, 15, 1, 292] },
      { name: "e", val: Math.E, cf: [2, 1, 2, 1, 1, 4, 1] },
      { name: "43/19", val: 43 / 19, cf: [2, 3, 1, 4] },
    ];
    let tIdx = 0;
    let depth = 3;

    const svg = ctx.svg("Continued fraction nested squares and convergents", "0 0 640 400");
    ctx.stage.append(svg);
    const tileLayer = ctx.shape(svg, "g", {});
    const zoomLayer = ctx.shape(svg, "g", {});

    const palette = ["#93c5fd", "#fde68a", "#a7f3d0", "#ddd6fe", "#fbcfe8", "#fed7aa"];

    function convergents(cf, k) {
      let pPrev = 1, pCur = cf[0];
      let qPrev = 0, qCur = 1;
      const list = [{ p: pCur, q: qCur }];
      for (let i = 1; i < Math.min(k, cf.length); i++) {
        const a = cf[i];
        const pNext = a * pCur + pPrev;
        const qNext = a * qCur + qPrev;
        list.push({ p: pNext, q: qNext });
        pPrev = pCur; pCur = pNext;
        qPrev = qCur; qCur = qNext;
      }
      return list;
    }

    function render() {
      tileLayer.replaceChildren();
      zoomLayer.replaceChildren();

      const tgt = targets[tIdx];
      const convs = convergents(tgt.cf, depth);
      const last = convs[convs.length - 1];

      // Left nested square unfolding using current convergent rectangle p x q
      ctx.shape(tileLayer, "rect", {
        x: 34,
        y: 34,
        width: 316,
        height: 328,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const wRatio = tgt.val;
      const drawW = 264;
      const drawH = Math.min(256, drawW / wRatio);
      const ox = 60;
      const oy = 68 + (256 - drawH) / 2;
      ctx.shape(tileLayer, "rect", {
        x: ox,
        y: oy,
        width: drawW,
        height: drawH,
        fill: "var(--surface)",
        stroke: "var(--ink)",
        "stroke-width": 2,
      });

      // Tile according to cf[0..depth-1]
      let rx = ox, ry = oy, rw = drawW, rh = drawH;
      for (let i = 0; i < Math.min(depth, tgt.cf.length); i++) {
        const count = Math.min(tgt.cf[i], 8);
        const col = palette[i % palette.length];
        for (let s = 0; s < count; s++) {
          const side = Math.min(rw, rh);
          if (side < 1.5) break;
          ctx.shape(tileLayer, "rect", {
            x: rx,
            y: ry,
            width: side,
            height: side,
            fill: col,
            stroke: "#0f172a",
            "stroke-width": 1.1,
          });
          if (rw >= rh) {
            rx += side;
            rw -= side;
          } else {
            ry += side;
            rh -= side;
          }
        }
      }

      // Right convergent zigzag error ladder
      ctx.shape(zoomLayer, "rect", {
        x: 366,
        y: 34,
        width: 240,
        height: 328,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        zoomLayer,
        "text",
        { x: 486, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        `${tgt.name} ≈ [${tgt.cf.slice(0, depth).join("; ")}]`,
      );
      const midX = 486;
      ctx.shape(zoomLayer, "line", { x1: midX, y1: 76, x2: midX, y2: 336, stroke: "#10b981", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      convs.forEach((c, idx) => {
        const err = c.p / c.q - tgt.val;
        const y = 94 + idx * 38;
        const dx = clamp(Math.sign(err) * Math.min(82, Math.log10(Math.abs(err) * 1e5 + 1) * 16), -82, 82);
        ctx.shape(zoomLayer, "line", { x1: midX, y1: y, x2: midX + dx, y2: y, stroke: err < 0 ? "#0284c7" : "#d97706", "stroke-width": 3 });
        ctx.shape(zoomLayer, "circle", { cx: midX + dx, cy: y, r: 6, fill: err < 0 ? "#0284c7" : "#d97706" });
        ctx.shape(
          zoomLayer,
          "text",
          {
            x: err < 0 ? midX + 8 : midX - 8,
            y: y + 4,
            "text-anchor": err < 0 ? "start" : "end",
            "font-size": 12,
            "font-weight": 800,
            fill: "var(--ink)",
          },
          `${c.p}/${c.q}`,
        );
      });

      const err = Math.abs(last.p / last.q - tgt.val);
      ctx.status(
        `Convergent ${last.p}/${last.q} = ${(last.p / last.q).toFixed(6)} · Error = ${err.toExponential(2)}`,
        err < 1e-3 ? "good" : "",
      );
      addReadout(ctx, [
        ["Target α", `${tgt.name} (${tgt.val.toFixed(6)})`],
        ["CF Terms", `[${tgt.cf.slice(0, depth).join("; ")}]`],
        ["Convergent", `${last.p} / ${last.q}`, "var(--ld-mint-ink)"],
        ["|α − p/q|", err.toExponential(2), "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(
      ctx,
      targets.map((t, idx) =>
        ctx.btn(t.name, () => {
          tIdx = idx;
          depth = Math.min(3, t.cf.length);
          ctx.sfx.pop();
          render();
        }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Unfold Next aₙ", () => {
        depth = Math.min(targets[tIdx].cf.length, depth + 1);
        if (depth === targets[tIdx].cf.length) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺ Depth 1", () => {
        depth = 1;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 12. PhD: Euclidean Domain Norm Landscape (Z[i])
  function mountGaussianNorm(ctx) {
    const betas = [
      { label: "2 + i", re: 2, im: 1 },
      { label: "1 + 2i", re: 1, im: 2 },
      { label: "2 + 2i", re: 2, im: 2 },
      { label: "3 + i", re: 3, im: 1 },
    ];
    let bIdx = 0;
    let aRe = 3;
    let aIm = 2;

    const svg = ctx.svg("Gaussian integer Euclidean domain norm", "0 0 640 400");
    ctx.stage.append(svg);
    const planeLayer = ctx.shape(svg, "g", {});
    const normLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 212, cy = 200, unit = 32; // [-5, 5] -> +/-160px

    const aHandle = ctx.handle(handleLayer, cx + aRe * unit, cy - aIm * unit, {
      color: "#d97706",
      r: 13,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag Gaussian integer alpha" },
      onDrag: {
        onMove: (px, py) => {
          const nRe = clamp(Math.round((px - cx) / unit), -5, 5);
          const nIm = clamp(Math.round((cy - py) / unit), -4, 4);
          if (nRe !== aRe || nIm !== aIm) {
            aRe = nRe;
            aIm = nIm;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function fmtComplex(re, im) {
      if (im === 0) return String(re);
      const imPart = Math.abs(im) === 1 ? "i" : `${Math.abs(im)}i`;
      if (re === 0) return im < 0 ? `−${imPart}` : imPart;
      return `${re} ${im < 0 ? "−" : "+"} ${imPart}`;
    }

    function render() {
      planeLayer.replaceChildren();
      normLayer.replaceChildren();

      const beta = betas[bIdx];
      const normB = beta.re * beta.re + beta.im * beta.im;

      // Exact quotient in Q[i] rounded to nearest Z[i]
      const qReal = (aRe * beta.re + aIm * beta.im) / normB;
      const qImag = (aIm * beta.re - aRe * beta.im) / normB;
      const qRe = Math.round(qReal);
      const qIm = Math.round(qImag);

      const qbRe = qRe * beta.re - qIm * beta.im;
      const qbIm = qRe * beta.im + qIm * beta.re;
      const rRe = aRe - qbRe;
      const rIm = aIm - qbIm;
      const normR = rRe * rRe + rIm * rIm;

      // Left Gaussian plane
      ctx.shape(planeLayer, "rect", {
        x: 34,
        y: 34,
        width: 356,
        height: 332,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      // Integer grid dots
      for (let gx = -5; gx <= 5; gx++) {
        for (let gy = -4; gy <= 4; gy++) {
          ctx.shape(planeLayer, "circle", {
            cx: cx + gx * unit,
            cy: cy - gy * unit,
            r: 2,
            fill: "var(--muted)",
            opacity: 0.4,
          });
        }
      }
      ctx.shape(planeLayer, "line", { x1: cx - 166, y1: cy, x2: cx + 166, y2: cy, stroke: "var(--muted)", "stroke-width": 1.2 });
      ctx.shape(planeLayer, "line", { x1: cx, y1: cy - 140, x2: cx, y2: cy + 140, stroke: "var(--muted)", "stroke-width": 1.2 });

      // Lattice multiples Z[i]*beta
      for (let u = -3; u <= 3; u++) {
        for (let v = -3; v <= 3; v++) {
          const lx = u * beta.re - v * beta.im;
          const ly = u * beta.im + v * beta.re;
          if (Math.abs(lx) <= 5 && Math.abs(ly) <= 4) {
            ctx.shape(planeLayer, "circle", {
              cx: cx + lx * unit,
              cy: cy - ly * unit,
              r: 6.5,
              fill: u === qRe && v === qIm ? "#10b981" : "#38bdf8",
              stroke: "#0f172a",
              "stroke-width": 1.4,
              opacity: 0.85,
            });
          }
        }
      }

      // Voronoi disk around nearest q*beta of radius sqrt(N(beta)/2)
      const qx = cx + qbRe * unit;
      const qy = cy - qbIm * unit;
      const vorR = Math.sqrt(normB / 2) * unit;
      ctx.shape(planeLayer, "circle", {
        cx: qx,
        cy: qy,
        r: vorR,
        fill: "#10b981",
        "fill-opacity": 0.14,
        stroke: "#0f6e56",
        "stroke-width": 1.8,
        "stroke-dasharray": "5 4",
      });

      // Remainder vector r = alpha - q*beta
      const ax = cx + aRe * unit;
      const ay = cy - aIm * unit;
      ctx.shape(planeLayer, "line", {
        x1: qx,
        y1: qy,
        x2: ax,
        y2: ay,
        stroke: "#ef4444",
        "stroke-width": 3,
      });
      moveHandle(aHandle, ax, ay);

      // Right Norm Descent comparison
      ctx.shape(normLayer, "rect", {
        x: 404,
        y: 34,
        width: 202,
        height: 332,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        normLayer,
        "text",
        { x: 505, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        "Norm Descent in ℤ[i]",
      );
      ctx.shape(
        normLayer,
        "text",
        { x: 505, y: 84, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" },
        `N(z) = a² + b²`,
      );

      const maxBar = 160;
      const bH = maxBar;
      const rH = Math.max(4, (normR / normB) * maxBar);

      ctx.shape(normLayer, "rect", { x: 444, y: 120, width: 46, height: bH, rx: 10, fill: "#38bdf8" });
      ctx.shape(
        normLayer,
        "text",
        { x: 467, y: 298, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" },
        `N(β)=${normB}`,
      );

      ctx.shape(normLayer, "rect", {
        x: 520,
        y: 120 + (maxBar - rH),
        width: 46,
        height: rH,
        rx: 10,
        fill: normR === 0 ? "#10b981" : "#f59e0b",
      });
      ctx.shape(
        normLayer,
        "text",
        { x: 543, y: 298, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" },
        `N(r)=${normR}`,
      );
      ctx.shape(
        normLayer,
        "text",
        { x: 505, y: 342, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--accent)" },
        `✓ N(r) ≤ ½ N(β) < N(β)`,
      );

      ctx.status(
        `α = (${fmtComplex(qRe, qIm)})·(${beta.label}) + (${fmtComplex(rRe, rIm)}) · N(r)=${normR} < ${normB}`,
        normR === 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Dividend α", fmtComplex(aRe, aIm), "var(--ld-amber-ink)"],
        ["Divisor β", beta.label, "var(--ld-blue-ink)"],
        ["Nearest q", fmtComplex(qRe, qIm), "var(--ld-mint-ink)"],
        ["Remainder r", `${fmtComplex(rRe, rIm)} (N=${normR})`],
      ]);
    }

    ctrlRow(
      ctx,
      betas.map((b, idx) =>
        ctx.btn(`β = ${b.label}`, () => {
          bIdx = idx;
          ctx.sfx.pop();
          render();
        }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Snap Lattice", () => {
        const b = betas[bIdx];
        aRe = clamp(b.re + b.im, -5, 5);
        aIm = clamp(b.im - b.re, -4, 4);
        ctx.sfx.win();
        render();
      }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Reset α", () => {
        aRe = 3;
        aIm = 2;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 12b. PhD: Fermat Cycles, Euler Totient & Toy RSA
  function mountFermatTotientRsa(ctx) {
    const primePairs = [
      { p: 3, q: 5, e: 3 },
      { p: 3, q: 7, e: 5 },
      { p: 3, q: 11, e: 3 },
      { p: 5, q: 7, e: 5 },
    ];
    let pairIdx = 0;
    let m = 2;
    let k = 1;
    let rsaStage = 0; // 0: ready, 1: encrypted, 2: decrypted

    const svg = ctx.svg("Fermat modular power wheel and toy RSA lockbox", "0 0 640 400");
    ctx.stage.append(svg);
    const wheelLayer = ctx.shape(svg, "g", {});
    const rsaLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 98;
    const trackX1 = 330;
    const trackY = 354;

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

    const mHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "m",
      pulse: true,
      attrs: { "aria-label": "Drag message m" },
      onDrag: {
        onMove: (px) => {
          const { p, q } = primePairs[pairIdx];
          const n = p * q;
          const frac = clamp((px - trackX0) / (trackX1 - trackX0), 0, 1);
          const next = clamp(Math.round(2 + frac * (n - 3)), 2, n - 1);
          if (next !== m) {
            m = next;
            rsaStage = 0;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      wheelLayer.replaceChildren();
      rsaLayer.replaceChildren();

      const { p, q, e } = primePairs[pairIdx];
      const n = p * q;
      const phi = (p - 1) * (q - 1);
      const d = modInv(e, phi) || e;
      m = clamp(m, 2, n - 1);
      k = clamp(k, 1, p - 1);

      const mModP = m % p;
      const coprimeP = mModP !== 0;
      const coprimeN = gcd(m, n) === 1;

      // Left panel: Fermat's Little Theorem Modular Power Wheel (mod p)
      ctx.shape(wheelLayer, "rect", {
        x: 26,
        y: 26,
        width: 332,
        height: 348,
        rx: 20,
        fill: "var(--ld-svg-panel)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        wheelLayer,
        "text",
        { x: 192, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        `Fermat Wheel: m^k mod p  (p = ${p})`,
      );

      const cx = 192;
      const cy = 176;
      const rad = 92;
      const coords = Array.from({ length: p }, (_, r) => {
        const ang = (r / p) * 2 * Math.PI - Math.PI / 2;
        return [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
      });

      // Compute orbit values m^1 .. m^k mod p
      const orbit = [];
      for (let step = 1; step <= k; step++) {
        orbit.push(modPowBig(m, step, p));
      }

      // Draw orbit segments 1 -> m^1 -> ... -> m^k
      let prevCoord = coords[1];
      for (let i = 0; i < orbit.length; i++) {
        const nextCoord = coords[orbit[i]];
        if (prevCoord[0] !== nextCoord[0] || prevCoord[1] !== nextCoord[1]) {
          ctx.shape(wheelLayer, "line", {
            x1: prevCoord[0],
            y1: prevCoord[1],
            x2: nextCoord[0],
            y2: nextCoord[1],
            stroke: "var(--ld-svg-orbit)",
            "stroke-width": i === orbit.length - 1 ? 3.4 : 2.2,
            opacity: i === orbit.length - 1 ? 1 : 0.65,
          });
        }
        prevCoord = nextCoord;
      }

      const currentVal = orbit[orbit.length - 1];
      const fermatSnap = coprimeP && k === p - 1 && currentVal === 1;

      // Center badge on wheel
      ctx.shape(wheelLayer, "circle", {
        cx,
        cy,
        r: 42,
        fill: fermatSnap ? "var(--ld-svg-prime-bg)" : "var(--ld-svg-card)",
        stroke: fermatSnap ? "var(--ld-svg-prime-stroke)" : "var(--line-strong)",
        "stroke-width": 2,
      });
      ctx.shape(
        wheelLayer,
        "text",
        { x: cx, y: cy - 4, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: fermatSnap ? "var(--ld-svg-prime-ink)" : "var(--ink)" },
        `${m}^${k} mod ${p}`,
      );
      ctx.shape(
        wheelLayer,
        "text",
        { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: fermatSnap ? "var(--ld-svg-prime-ink)" : "var(--ld-svg-accent-ink)" },
        `≡ ${currentVal}`,
      );

      // Residue nodes 0 .. p-1
      coords.forEach(([nx, ny], r) => {
        const isCurrent = r === currentVal;
        const isOne = r === 1;
        const nodeG = ctx.shape(wheelLayer, "g", { class: "ld-clickable" });
        ctx.shape(nodeG, "circle", {
          cx: nx,
          cy: ny,
          r: isCurrent ? 22 : 18,
          fill: isCurrent
            ? "var(--ld-svg-wheel-active)"
            : isOne && coprimeP
              ? "var(--ld-svg-comp-bg)"
              : "var(--ld-svg-wheel-node)",
          stroke: isCurrent ? "var(--ink)" : isOne ? "var(--ld-svg-comp-stroke)" : "var(--line-strong)",
          "stroke-width": isCurrent ? 2.6 : 1.6,
        });
        ctx.shape(
          nodeG,
          "text",
          {
            x: nx,
            y: ny + 5,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 800,
            fill: isCurrent ? "var(--ld-svg-wheel-active-ink)" : isOne && coprimeP ? "var(--ld-svg-comp-ink)" : "var(--ink)",
          },
          String(r),
        );
        nodeG.onclick = () => {
          const cand = r < 2 ? r + p : r;
          if (cand >= 2 && cand < n) {
            m = cand;
            rsaStage = 0;
            ctx.sfx.pop();
            render();
          }
        };
      });

      ctx.shape(
        wheelLayer,
        "text",
        { x: 192, y: 312, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: coprimeP ? (fermatSnap ? "var(--ld-svg-prime-ink)" : "var(--muted)") : "var(--ld-svg-warn-ink)" },
        coprimeP
          ? fermatSnap
            ? `✓ Fermat snap! ${m}^${p - 1} ≡ 1 (mod ${p})`
            : `Step k → ${p - 1} to snap back to 1 (mod ${p})`
          : `m=${m} is divisible by p=${p} (m ≡ 0 mod ${p})`,
      );

      // Draggable message m slider rail
      ctx.shape(wheelLayer, "text", { x: 38, y: 358, "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `m=${m}`);
      ctx.shape(wheelLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      const hx = trackX0 + ((m - 2) / Math.max(1, n - 3)) * (trackX1 - trackX0);
      moveHandle(mHandle, hx, trackY);

      // Right panel: Totient & Toy RSA Lockbox
      ctx.shape(rsaLayer, "rect", {
        x: 370,
        y: 26,
        width: 244,
        height: 348,
        rx: 20,
        fill: "var(--ld-svg-panel)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(rsaLayer, "text", { x: 492, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Toy RSA & Totient φ(n)");

      // Key params card
      ctx.shape(rsaLayer, "rect", { x: 386, y: 64, width: 212, height: 74, rx: 14, fill: "var(--ld-svg-card)", stroke: "var(--line)", "stroke-width": 1.4 });
      ctx.shape(rsaLayer, "text", { x: 492, y: 86, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ld-svg-sky-ink)" }, `p=${p}, q=${q}  →  n = ${n}`);
      ctx.shape(rsaLayer, "text", { x: 492, y: 106, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ld-svg-violet-ink)" }, `φ(n) = (${p}−1)(${q}−1) = ${phi}`);
      ctx.shape(rsaLayer, "text", { x: 492, y: 126, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, `e=${e}, d=${d}  (ed ≡ ${(e * d) % phi} mod ${phi})`);

      const cipher = modPowBig(m, e, n);
      const plain = modPowBig(cipher, d, n);
      const eulerVal = modPowBig(m, phi, n);

      // Step 1: Plaintext m
      ctx.shape(rsaLayer, "rect", { x: 386, y: 150, width: 212, height: 54, rx: 14, fill: "var(--ld-svg-card)", stroke: "var(--ld-svg-accent-ink)", "stroke-width": 1.8 });
      ctx.shape(rsaLayer, "text", { x: 492, y: 172, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `1. Message m = ${m}`);
      ctx.shape(rsaLayer, "text", { x: 492, y: 192, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--muted)" }, coprimeN ? `m^φ(n) = ${m}^${phi} ≡ ${eulerVal} (mod ${n})` : `gcd(${m}, ${n}) = ${gcd(m, n)} > 1`);

      // Step 2: Encrypt
      ctx.shape(rsaLayer, "rect", {
        x: 386,
        y: 216,
        width: 212,
        height: 58,
        rx: 14,
        fill: rsaStage >= 1 ? "var(--ld-svg-comp-bg)" : "var(--ld-svg-card)",
        stroke: rsaStage >= 1 ? "var(--ld-svg-comp-stroke)" : "var(--line)",
        "stroke-width": rsaStage >= 1 ? 2 : 1.4,
      });
      ctx.shape(rsaLayer, "text", { x: 492, y: 239, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: rsaStage >= 1 ? "var(--ld-svg-comp-ink)" : "var(--ink)" }, `2. Encrypt: c = m^e mod n`);
      ctx.shape(
        rsaLayer,
        "text",
        { x: 492, y: 260, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: rsaStage >= 1 ? "var(--ld-svg-comp-ink)" : "var(--muted)" },
        rsaStage >= 1 ? `🔒 ${m}^${e} mod ${n} = ${cipher}` : `Tap 🔒 Encrypt to lock`,
      );

      // Step 3: Decrypt
      ctx.shape(rsaLayer, "rect", {
        x: 386,
        y: 286,
        width: 212,
        height: 62,
        rx: 14,
        fill: rsaStage >= 2 ? "var(--ld-svg-prime-bg)" : "var(--ld-svg-card)",
        stroke: rsaStage >= 2 ? "var(--ld-svg-prime-stroke)" : "var(--line)",
        "stroke-width": rsaStage >= 2 ? 2.2 : 1.4,
      });
      ctx.shape(rsaLayer, "text", { x: 492, y: 309, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: rsaStage >= 2 ? "var(--ld-svg-prime-ink)" : "var(--ink)" }, `3. Decrypt: c^d mod n`);
      ctx.shape(
        rsaLayer,
        "text",
        { x: 492, y: 332, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: rsaStage >= 2 ? "var(--ld-svg-prime-ink)" : "var(--muted)" },
        rsaStage >= 2 ? `🔓 ${cipher}^${d} mod ${n} = ${plain} ✓` : `Tap 🔓 Decrypt to unlock`,
      );

      ctx.status(
        rsaStage >= 2
          ? `🌟 Unlocked! (${m}^${e})^${d} ≡ ${plain} (mod ${n})!`
          : fermatSnap
            ? `🌟 Fermat snap: ${m}^${p - 1} ≡ 1 (mod ${p}). Try RSA!`
            : `Drag m, step k mod ${p}, or test Toy RSA (n=${n}).`,
        rsaStage >= 2 || fermatSnap ? "good" : "",
      );
      addReadout(ctx, [
        ["Primes (p,q)", `(${p},${q}) · n=${n}, φ=${phi}`],
        [`${m}^${k} mod ${p}`, String(currentVal), "var(--accent)"],
        ["Cipher c", rsaStage >= 1 ? `${cipher} (mod ${n})` : "Ready"],
        ["Recovered", rsaStage >= 2 ? `${plain} (= m)` : "…"],
      ]);
    }

    ctrlRow(
      ctx,
      primePairs.map((item, idx) =>
        ctx.btn(`(${item.p}, ${item.q})`, () => {
          pairIdx = idx;
          m = clamp(m, 2, item.p * item.q - 1);
          k = 1;
          rsaStage = 0;
          ctx.sfx.pop();
          render();
        }, { className: idx % 3 === 0 ? "ld-btn-sky" : idx % 3 === 1 ? "ld-btn-amber" : "ld-btn-mint" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Step k →", () => {
        const { p } = primePairs[pairIdx];
        k = k >= p - 1 ? 1 : k + 1;
        if (k === p - 1 && m % p !== 0) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { className: "ld-btn-violet" }),
      ctx.btn("🔒 Encrypt", () => {
        rsaStage = 1;
        ctx.sfx.chime();
        render();
      }, { className: "ld-btn-amber" }),
      ctx.btn("🔓 Decrypt", () => {
        rsaStage = 2;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("↺", () => {
        k = 1;
        rsaStage = 0;
        ctx.sfx.whoosh();
        render();
      }, { ariaLabel: "Reset Fermat and RSA" }),
    ]);

    render();
  }

  S.create({
    id: "long_division",
    title: "Sharing Factory",
    icon: "🏭",
    subtitle: "Fair shares, long division, polynomials, GCD & Gaussian norms.",
    help: "Share apples into baskets (Ages 3–6), pack tens bundles, divide polynomials, and shrink Gaussian remainders in ℤ[i] (PhD). Drag handles, tap tiles, and watch leftovers disappear!",
    chapters: [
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
          summary:
            "Division splits a pile of things into equal groups. When the pile doesn't split evenly, the extra apples left on the picnic blanket are the remainder r — always smaller than the number of baskets!",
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
          summary:
            "Instead of counting 89 apples one by one, bundle them into tens! Share as many whole tens as you can, unpack the leftover bundles into singles, and share the ones.",
          formula: "89 = 8 tens + 9 ones → 9 friends get 9 each, remainder 8",
          note: "Try 89 ÷ 9 or 0 ÷ 3 using the quick presets.",
        },
        mount: (ctx) => mountBundlePacking(wrapCtx(ctx)),
      },
      {
        id: "long-division-tableau",
        tier: "7-12",
        icon: "✏️",
        title: "Long-Division Tableau",
        prompt: "Step digit-by-digit through Divide, Multiply, Subtract, and Bring Down!",
        speech: {
          en: "Divide, multiply, subtract, and bring down one digit at a time!",
          fr: "Divise, multiplie, soustrais et abaisse un chiffre à la fois !",
          zh: "按照除、乘、减、落下一位的顺序，一步步完成长除法！",
          yue: "跟住除、乘、減、拉落嚟嘅步驟，一步步計好長除法！",
        },
        biggerIdea: {
          summary:
            "The standard long-division bracket is simply Bundle Packing written down neatly by place value: hundreds first, then tens, then ones.",
          formula: "Divide → Multiply → Subtract → Bring Down",
          note: "Tap any digit 0–9 on the keypad when Divide lights up!",
        },
        mount: (ctx) => mountLongDivisionTableau(wrapCtx(ctx)),
      },
      {
        id: "decimal-repeating-lab",
        tier: "7-12",
        icon: "🔁",
        title: "Decimal & Repeating Lab",
        prompt: "Keep pulling down zeros past the decimal point and catch the repeating remainder loop!",
        speech: {
          en: "Watch what happens when a remainder shows up twice — the decimals repeat forever!",
          fr: "Regarde ce qui se passe quand un reste revient : les décimales se répètent pour toujours !",
          zh: "过了小数点继续补零除法，看看余数一旦重复就会进入循环！",
          yue: "過咗小數點繼續補零除落去，睇下餘數一重複就會無限循環！",
        },
        biggerIdea: {
          summary:
            "Dividing by d only has d − 1 possible nonzero remainders (1 through d − 1). By the Pigeonhole Principle, if you never hit 0, a remainder MUST repeat — locking the decimal digits into an endless loop!",
          formula: "1/7 = 0.(142857)̅   ·   period ≤ d − 1",
          note: "Compare 1 ÷ 7 (period 6) with 3 ÷ 8 (terminates at 0.375)!",
        },
        mount: (ctx) => mountDecimalRepeatingLab(wrapCtx(ctx)),
      },
      {
        id: "prime-factor-tree",
        tier: "7-12",
        icon: "🌲",
        title: "Prime Factor Tree, GCD & LCM",
        prompt: "Tap dashed composite branches to crack them into prime leaves, then overlap Venn rings for GCD & LCM!",
        speech: {
          en: "Tap composite branches until glowing prime leaves remain, then slide the Venn rings to see GCD and LCM!",
          fr: "Touche les branches composées jusqu'aux feuilles premières, puis superpose les cercles de Venn !",
          zh: "点击合数树枝把它们拆成发光的质数叶子，再拉动维恩图圆环找出最大公约数和最小公倍数！",
          yue: "撳合數樹枝將佢哋拆做發光嘅質數葉仔，再拉動溫氏圖圓環搵出最大公因數同最小公倍數！",
        },
        biggerIdea: {
          summary:
            "Every whole number breaks down into one unique multiset of prime building blocks! Overlapping those primes in a Venn diagram puts shared twins in the middle for GCD and everything inside the two rings for LCM.",
          formula: "A = ∏ pᵢ^{aᵢ},  B = ∏ pᵢ^{bᵢ}   ·   GCD = ∏ pᵢ^{min(aᵢ,bᵢ)}   ·   LCM = ∏ pᵢ^{max(aᵢ,bᵢ)}",
          note: "Check that A × B always equals GCD × LCM!",
        },
        mount: (ctx) => mountPrimeFactorTree(wrapCtx(ctx)),
      },
      {
        id: "polynomial-long-division",
        tier: "hs",
        icon: "📈",
        title: "Polynomial Long Division",
        prompt: "Line up powers of x and peel off one term at a time just like base-10 division!",
        speech: {
          en: "Match the highest power of x, multiply the divisor, and subtract down!",
          fr: "Aligne la plus grande puissance de x, multiplie le diviseur et soustrais !",
          zh: "对齐 x 的各次幂，逐项消去最高次项完成多项式长除法！",
          yue: "對齊 x 嘅唔同次方，逐項消去最高次項完成多項式長除法！",
        },
        biggerIdea: {
          summary:
            "Polynomials behave just like integers written in base x! Matching the leading term strips away the highest power until the remainder has smaller degree than the divisor.",
          formula: "P(x) = (x − c)·Q(x) + R,   where R = P(c)",
          note: "Notice how the Remainder Theorem matches the red/green dot at x = c on the curve.",
        },
        mount: (ctx) => mountPolynomialLongDivision(wrapCtx(ctx)),
      },
      {
        id: "synthetic-factor-theorem",
        tier: "hs",
        icon: "🎯",
        title: "Synthetic Division & Roots",
        prompt: "Drag the orange r handle along the x-axis and watch the remainder drop to zero at a root!",
        speech: {
          en: "Slide r along the axis — whenever the curve hits zero, x minus r is an exact factor!",
          fr: "Fais glisser r sur l'axe : dès que le reste vaut zéro, x moins r divise exactement !",
          zh: "沿坐标轴拖动 r，当余数归零时，x 减 r 就是多项式的因式！",
          yue: "沿住坐標軸拖動 r，當餘數變成零嗰陣，x 減 r 就係多項式嘅因式！",
        },
        biggerIdea: {
          summary:
            "Synthetic division strips away all the x's and keeps only the coefficients. By the Factor Theorem, P(r) = 0 if and only if (x − r) divides P(x) with zero remainder.",
          formula: "P(r) = 0  ⇔  (x − r) | P(x)",
          note: "Drag r onto each green root dot on the x-axis!",
        },
        mount: (ctx) => mountSyntheticFactorTheorem(wrapCtx(ctx)),
      },
      {
        id: "euclidean-gcd-tiler",
        tier: "ug",
        icon: "🧱",
        title: "Euclidean GCD Tiler",
        prompt: "Tap the leftover strip to chop off big squares until the final square tiles the whole rectangle!",
        speech: {
          en: "Chop off the biggest square you can — the last square size is the greatest common divisor!",
          fr: "Découpe le plus grand carré possible : le dernier carré donne le PGCD !",
          zh: "不断切下最大的正方形，最后恰好铺满的小正方形边长就是最大公约数！",
          yue: "不斷切走最大嘅正方形，最後啱啱好鋪滿嘅細正方形邊長就係最大公因數！",
        },
        biggerIdea: {
          summary:
            "Since gcd(a, b) = gcd(b, a mod b), every square you chop off leaves behind a smaller rectangle with the exact same greatest common divisor. The final square tiles both a and b cleanly!",
          formula: "gcd(a, b) = gcd(b, r) = s·a + t·b",
          note: "Try 34 × 21 (consecutive Fibonacci numbers) to see the slowest possible Euclid tiling!",
        },
        mount: (ctx) => mountEuclideanTiler(wrapCtx(ctx)),
      },
      {
        id: "modular-inverse-wheel",
        tier: "ug",
        icon: "🕒",
        title: "Modular Inverse Wheel",
        prompt: "Step around the clock by a until you land on 1 — that step count is 1/a mod n!",
        speech: {
          en: "Spin around the modular clock to find which multiplier brings you right back to one!",
          fr: "Tourne sur l'horloge modulaire pour trouver l'inverse qui te ramène à un !",
          zh: "在模运算时钟上绕圈，找到能乘出一的模逆元！",
          yue: "喺模運算時鐘上面兜圈，搵出可以乘出一個一嘅模逆元！",
        },
        biggerIdea: {
          summary:
            "You can divide by a modulo n whenever a has a multiplicative inverse a⁻¹ with a·a⁻¹ ≡ 1 (mod n). That happens if and only if gcd(a, n) = 1.",
          formula: "a · a⁻¹ ≡ 1 (mod n)  ⇔  gcd(a, n) = 1",
          note: "Switch to mod 8 or mod 12 and pick an even number to see why it can never hit 1!",
        },
        mount: (ctx) => mountModularInverseWheel(wrapCtx(ctx)),
      },
      {
        id: "finite-field-poly",
        tier: "ms",
        icon: "𝔽",
        title: "Ring Division in 𝔽_p[x]",
        prompt: "Tap coefficients to edit polynomials over a finite field, then divide modulo prime p!",
        speech: {
          en: "In a finite field, every nonzero leading coefficient has a modular inverse so division works!",
          fr: "Dans un corps fini, tout coefficient dominant non nul possède un inverse !",
          zh: "在有限域里，每个非零首项系数都有逆元，因此多项式带余除法照样成立！",
          yue: "喺有限域入面，每個非零首項係數都有逆元，所以多項式帶餘除法一樣成立！",
        },
        biggerIdea: {
          summary:
            "Because 𝔽_p is a field when p is prime, 𝔽_p[x] is a Euclidean domain! We invert the leading coefficient of B(x) modulo p and reduce every subtraction into {0, …, p − 1}.",
          formula: "A(x) = Q(x)B(x) + R(x) in 𝔽_p[x],   deg R < deg B",
          note: "Try toggling between 𝔽₂[x], 𝔽₃[x], and 𝔽₅[x].",
        },
        mount: (ctx) => mountFiniteFieldPoly(wrapCtx(ctx)),
      },
      {
        id: "chinese-remainder-grid",
        tier: "ms",
        icon: "🔲",
        title: "Chinese Remainder Grid",
        prompt: "Drag r₁ and r₂ handles to see how two modular clocks pinpoint a single number!",
        speech: {
          en: "Slide the two clock remainders to watch their row and column lock onto one unique number!",
          fr: "Déplace les deux restes pour voir la ligne et la colonne désigner un nombre unique !",
          zh: "拖动两个余数游标，看行列交点怎样唯一锁定大周期里的数字！",
          yue: "拖動兩個餘數游標，睇下行同列嘅交點點樣唯一鎖定大週期入面嘅數字！",
        },
        biggerIdea: {
          summary:
            "When gcd(m₁, m₂) = 1, the map x ↦ (x mod m₁, x mod m₂) is a bijection from ℤ/(m₁m₂)ℤ onto ℤ/m₁ℤ × ℤ/m₂ℤ. When they share a common factor, some cells hold multiple numbers and others hold none!",
          formula: "ℤ/(m₁m₂)ℤ  ≅  ℤ/m₁ℤ × ℤ/m₂ℤ   iff   gcd(m₁, m₂) = 1",
          note: "Try the 4 × 6 preset to spot the empty ∅ cells!",
        },
        mount: (ctx) => mountChineseRemainderGrid(wrapCtx(ctx)),
      },
      {
        id: "continued-fractions",
        tier: "phd",
        icon: "🌀",
        title: "Continued Fractions",
        prompt: "Unfold nested squares to generate the sharpest possible rational approximations!",
        speech: {
          en: "Keep peeling off unit squares from the remaining rectangle to unfold a continued fraction!",
          fr: "Détache les carrés successifs pour dérouler la fraction continue et ses réduites !",
          zh: "不断切出正方形来展开连分数，看渐近分数如何逼近无理数！",
          yue: "不斷切出正方形嚟展開連分數，睇下漸近分數點樣逼近無理數！",
        },
        biggerIdea: {
          summary:
            "Continued fractions generalize Euclid's algorithm to real numbers. Truncating after n steps produces convergents pₙ/qₙ that alternate above and below α and beat every rational with smaller denominator!",
          formula: "|α − pₙ/qₙ| < 1 / (qₙ · qₙ₊₁)",
          note: "Look at π = [3; 7, 15, 1, 292]: that huge 292 makes 355/113 astonishingly accurate!",
        },
        mount: (ctx) => mountContinuedFractions(wrapCtx(ctx)),
      },
      {
        id: "gaussian-norm-domain",
        tier: "phd",
        icon: "💠",
        title: "Gaussian Norm ℤ[i]",
        prompt: "Drag α across the complex lattice to watch nearest-lattice rounding force N(r) < N(β)!",
        speech: {
          en: "Drag alpha across the Gaussian lattice and watch the remainder always shrink inside the norm disk!",
          fr: "Déplace alpha sur le réseau de Gauss et observe que la norme du reste reste toujours plus petite !",
          zh: "在高斯整数格点上拖动 α，余数的范数永远严格小于除数的范数！",
          yue: "喺高斯整數格點上面拖動 α，餘數嘅範數永遠嚴格細過除數嘅範數！",
        },
        biggerIdea: {
          summary:
            "The Gaussian integers ℤ[i] = {a + bi} form a Euclidean domain under the norm N(a + bi) = a² + b². Rounding α/β to the nearest integer lattice point q guarantees N(r) ≤ ½ N(β) < N(β)!",
          formula: "α = q·β + r   with   N(r) ≤ ½ N(β) < N(β)",
          note: "Every Euclidean domain is automatically a Principal Ideal Domain and a Unique Factorization Domain.",
        },
        mount: (ctx) => mountGaussianNorm(wrapCtx(ctx)),
      },
      {
        id: "fermat-totient-rsa",
        tier: "phd",
        icon: "🔐",
        title: "Fermat Cycles, Totient & Toy RSA",
        prompt: "Drag m around the modular power wheel to watch orbits snap to 1 at p−1, then lock and unlock Toy RSA!",
        speech: {
          en: "Spin powers around the prime clock to see Fermat's Little Theorem snap to one, then encrypt and decrypt with toy RSA!",
          fr: "Fais tourner les puissances sur l'horloge première pour voir le petit théorème de Fermat revenir à un, puis chiffre en RSA !",
          zh: "在素数模时钟上步进幂次，看费马小定理在 p 减 1 步跳回 1，再用玩具 RSA 加密和解密！",
          yue: "喺質數模時鐘上面行次方，睇費馬小定理點樣喺 p 減 1 步跳返去 1，再用玩具 RSA 加密同解密！",
        },
        biggerIdea: {
          summary:
            "Fermat's Little Theorem says multiplying m by itself p−1 times mod prime p always snaps back to 1 (when p ∤ m). Euler extended this to n = pq with totient φ(n) = (p−1)(q−1), letting public key e and private key d undo each other!",
          formula: "m^{p−1} ≡ 1 (mod p)   ·   φ(pq) = (p−1)(q−1)   ·   (m^e)^d ≡ m (mod pq)",
          note: "All modular powers run in BigInt arithmetic so exponents never overflow.",
        },
        mount: (ctx) => mountFermatTotientRsa(wrapCtx(ctx)),
      },
    ],
  });

  document.title = "Long Division · Sharing Factory · Baby Apps";
})();
