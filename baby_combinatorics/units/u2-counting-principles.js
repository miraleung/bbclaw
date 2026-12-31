/* Unit 2 (Ages 7–12): Counting Principles — Trees, Lineups, Pigeonhole, Stars & Bars, Venn, Derangements, Lattice Walks, Brackets. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp } = C;

  function helpers() {
    return window.ComboLab;
  }

  // 1. 7-12: Multiplication Decision Trees
  function mountMultiplicationTree(ctx) {
    const H = helpers();
    const stages = [
      { name: "Base", opts: ["🥪 Wrap", "🍕 Slice", "🌮 Taco"] },
      { name: "Side", opts: ["🥗 Salad", "🍎 Apple", "🥨 Pretzel"] },
      { name: "Drink", opts: ["💧 Water", "🧃 Juice"] },
    ];
    let b1 = 2;
    let b2 = 3;
    let b3 = 2;
    let picked = [0, 0, 0];

    const svg = ctx.svg("Multiplication decision tree", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const total = b1 * b2 * b3;

      ctx.shape(layer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 372,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const rootX = 56;
      const rootY = 186;
      const x1 = 186;
      const x2 = 368;
      const x3 = 554;

      // Stage headers
      [
        [rootX, "Start"],
        [x1, `1st (${b1})`],
        [x2, `2nd (${b2})`],
        [x3, `3rd (${b3})`],
      ].forEach(([hx, label]) => {
        ctx.shape(
          layer,
          "text",
          { x: hx, y: 38, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-muted)" },
          label,
        );
      });

      // Compute leaf positions
      const yTop = 58;
      const yBot = 324;
      const leafStep = total > 1 ? (yBot - yTop) / (total - 1) : 0;
      const leaves = [];
      for (let i = 0; i < b1; i++) {
        for (let j = 0; j < b2; j++) {
          for (let k = 0; k < b3; k++) {
            const idx = (i * b2 + j) * b3 + k;
            const ly = total === 1 ? 190 : yTop + idx * leafStep;
            leaves.push({ i, j, k, y: ly });
          }
        }
      }

      // Draw edges and intermediate nodes
      for (let i = 0; i < b1; i++) {
        const subLeaves2 = leaves.filter((l) => l.i === i);
        const y1 = (subLeaves2[0].y + subLeaves2[subLeaves2.length - 1].y) / 2;
        const on1 = picked[0] === i;
        ctx.shape(layer, "line", {
          x1: rootX,
          y1: rootY,
          x2: x1,
          y2: y1,
          stroke: on1 ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": on1 ? 4 : 2,
        });

        for (let j = 0; j < b2; j++) {
          const subLeaves3 = subLeaves2.filter((l) => l.j === j);
          const y2 = (subLeaves3[0].y + subLeaves3[subLeaves3.length - 1].y) / 2;
          const on2 = on1 && picked[1] === j;
          ctx.shape(layer, "line", {
            x1: x1,
            y1: y1,
            x2: x2,
            y2: y2,
            stroke: on2 ? "var(--cb-svg-blue)" : "var(--cb-svg-grid)",
            "stroke-width": on2 ? 3.5 : 1.7,
          });

          for (const lf of subLeaves3) {
            const on3 = on2 && picked[2] === lf.k;
            ctx.shape(layer, "line", {
              x1: x2,
              y1: y2,
              x2: x3,
              y2: lf.y,
              stroke: on3 ? "var(--cb-svg-amber)" : "var(--cb-svg-grid)",
              "stroke-width": on3 ? 3.5 : 1.4,
            });
            const lg = ctx.shape(layer, "g", { class: "cb-clickable" });
            ctx.shape(lg, "circle", {
              cx: x3,
              cy: lf.y,
              r: total >= 12 ? 9 : 11,
              fill: on3 ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
              stroke: on3 ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
              "stroke-width": on3 ? 2.4 : 1.3,
            });
            ctx.shape(
              lg,
              "text",
              { x: x3 + 16, y: lf.y + 4, "text-anchor": "start", "font-size": 11, "font-weight": 800, fill: on3 ? "var(--cb-svg-amber)" : "var(--cb-svg-muted)" },
              stages[2].opts[lf.k].split(" ")[0],
            );
            H.makeClickable(
              lg,
              () => {
                picked = [lf.i, lf.j, lf.k];
                ctx.sfx.chime();
                render();
              },
              `Pick branch ${lf.i + 1}-${lf.j + 1}-${lf.k + 1}`,
              on3,
            );
          }

          const g2 = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g2, "circle", {
            cx: x2,
            cy: y2,
            r: 14,
            fill: on2 ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-panel-soft)",
            stroke: on2 ? "var(--cb-svg-blue)" : "var(--cb-svg-panel-stroke)",
            "stroke-width": on2 ? 2.4 : 1.4,
          });
          ctx.shape(g2, "text", { x: x2, y: y2 + 5, "text-anchor": "middle", "font-size": 14 }, stages[1].opts[j].split(" ")[0]);
          H.makeClickable(
            g2,
            () => {
              picked[0] = i;
              picked[1] = j;
              ctx.sfx.pop();
              render();
            },
            `Select ${stages[1].opts[j]}`,
          );
        }

        const g1 = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g1, "circle", {
          cx: x1,
          cy: y1,
          r: 18,
          fill: on1 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: on1 ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": on1 ? 2.6 : 1.5,
        });
        ctx.shape(g1, "text", { x: x1, y: y1 + 6, "text-anchor": "middle", "font-size": 18 }, stages[0].opts[i].split(" ")[0]);
        H.makeClickable(
          g1,
          () => {
            picked[0] = i;
            ctx.sfx.pop();
            render();
          },
          `Select ${stages[0].opts[i]}`,
        );
      }

      ctx.shape(layer, "circle", { cx: rootX, cy: rootY, r: 18, fill: "var(--cb-svg-violet-fill)", stroke: "var(--cb-svg-violet)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: rootX, y: rootY + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "🍱");

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 368, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--cb-svg-mint)" },
        `Selected: ${stages[0].opts[picked[0]]} → ${stages[1].opts[picked[1]]} → ${stages[2].opts[picked[2]]}  (${b1}×${b2}×${b3} = ${total} leaves)`,
      );

      H.addReadout(ctx, [
        ["Branches", `${b1} × ${b2} × ${b3}`],
        ["Total Leaves", `${total}`, "var(--cb-svg-mint)"],
        ["Chosen Path", `${picked.map((x) => x + 1).join(" → ")}`],
      ]);
      ctx.status(`Tree multiplies branches: ${b1} × ${b2} × ${b3} = ${total}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2x2x2", label: "2×2×2 (8)" },
          { value: "2x3x2", label: "2×3×2 (12)" },
          { value: "3x3x2", label: "3×3×2 (18)" },
        ],
        "2x3x2",
        (v) => {
          const [a, b, c] = v.split("x").map(Number);
          b1 = a;
          b2 = b;
          b3 = c;
          picked = [0, 0, 0];
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🎲 Random Branch",
        () => {
          picked = [Math.floor(Math.random() * b1), Math.floor(Math.random() * b2), Math.floor(Math.random() * b3)];
          ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-mint" },
      ),
    ]);

    render();
  }

  // 2. 7-12: Animal Lineup n! [PRESERVED]
  function mountFactorialLineup(ctx) {
    const H = helpers();
    const friends = [
      { id: 0, icon: "🐶", name: "Pup", fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
      { id: 1, icon: "🐱", name: "Cat", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { id: 2, icon: "🦊", name: "Fox", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
      { id: 3, icon: "🐼", name: "Panda", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
    ];
    let n = 3;
    let lineup = [0, 1, 2];
    let selectedSpot = null;
    let found = new Map();

    const svg = ctx.svg("Animal lineup permutations", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function recordLineup() {
      const key = lineup.join("-");
      const isNew = !found.has(key);
      if (isNew) {
        found.set(key, [...lineup]);
        if (found.size === H.fact(n)) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      return isNew;
    }

    function swapSpots(i, j) {
      if (i === j || i < 0 || j < 0 || i >= n || j >= n) return;
      [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
      selectedSpot = null;
      recordLineup();
      render();
    }

    function resetN(newN) {
      n = newN;
      lineup = Array.from({ length: n }, (_, i) => i);
      selectedSpot = null;
      found = new Map();
      found.set(lineup.join("-"), [...lineup]);
      render();
    }

    function render() {
      stageLayer.replaceChildren();
      const total = H.fact(n);
      const complete = found.size === total;

      ctx.shape(stageLayer, "rect", {
        x: 20,
        y: 16,
        width: 600,
        height: 156,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const slotW = n === 3 ? 136 : 116;
      const gap = n === 3 ? 28 : 18;
      const startX = 320 - (n * slotW + (n - 1) * gap) / 2;

      for (let i = 0; i < n; i++) {
        const sx = startX + i * (slotW + gap);
        const f = friends[lineup[i]];
        const isSel = selectedSpot === i;

        ctx.shape(
          stageLayer,
          "text",
          { x: sx + slotW / 2, y: 38, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-muted)" },
          `Spot ${i + 1} (${n - i} ${n - i === 1 ? "choice" : "choices"})`,
        );

        const card = ctx.shape(stageLayer, "g", { class: "stem-draggable" });
        ctx.shape(card, "rect", {
          x: sx,
          y: 46,
          width: slotW,
          height: 86,
          rx: 18,
          fill: f.fill,
          stroke: isSel ? "var(--cb-svg-violet)" : f.stroke,
          "stroke-width": isSel ? 4 : 2.2,
        });
        ctx.shape(card, "text", { x: sx + slotW / 2, y: 94, "text-anchor": "middle", "font-size": 34 }, f.icon);
        ctx.shape(
          card,
          "text",
          { x: sx + slotW / 2, y: 120, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 },
          f.name,
        );

        let moved = false;
        ctx.drag(card, {
          onStart: () => {
            moved = false;
          },
          onMove: (px) => {
            if (Math.abs(px - (sx + slotW / 2)) > slotW * 0.45) moved = true;
          },
          onEnd: (px) => {
            if (moved) {
              let targetSpot = 0;
              let bestDist = Infinity;
              for (let j = 0; j < n; j++) {
                const cx = startX + j * (slotW + gap) + slotW / 2;
                const d = Math.abs(px - cx);
                if (d < bestDist) {
                  bestDist = d;
                  targetSpot = j;
                }
              }
              if (targetSpot !== i) {
                swapSpots(i, targetSpot);
                return;
              }
            }
            if (selectedSpot === null) {
              selectedSpot = i;
              ctx.sfx.pop();
              render();
            } else if (selectedSpot === i) {
              selectedSpot = null;
              ctx.sfx.pop();
              render();
            } else {
              swapSpots(selectedSpot, i);
            }
          },
        });
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.setAttribute("aria-label", `${f.name} at spot ${i + 1}`);
        card.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (selectedSpot === null) {
              selectedSpot = i;
              render();
            } else swapSpots(selectedSpot, i);
          }
        };
      }

      const eqText = Array.from({ length: n }, (_, i) => n - i).join(" × ") + ` = ${total} lineups (${n}!)`;
      ctx.shape(
        stageLayer,
        "text",
        { x: 320, y: 158, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-mint)" },
        eqText,
      );

      ctx.shape(stageLayer, "rect", {
        x: 20,
        y: 182,
        width: 600,
        height: 202,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.5 : 1.6,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 320, y: 206, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        complete
          ? `🌟 All ${total}/${total} lineups found!`
          : `Lineup Logbook: ${found.size} / ${total} (tap or drag two friends to swap)`,
      );

      const cols = n === 3 ? 3 : 6;
      const badgeW = n === 3 ? 180 : 92;
      const badgeH = n === 3 ? 64 : 34;
      const bx0 = n === 3 ? 42 : 34;
      const bGapX = n === 3 ? 18 : 7;
      const bGapY = n === 3 ? 14 : 6;
      const entries = [...found.entries()];
      const curKey = lineup.join("-");

      for (let idx = 0; idx < total; idx++) {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const bx = bx0 + c * (badgeW + bGapX);
        const by = 220 + r * (badgeH + bGapY);
        const entry = entries[idx];
        const isCurrent = entry && entry[0] === curKey;
        const g = ctx.shape(stageLayer, "g", { class: entry ? "cb-clickable" : "" });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: badgeW,
          height: badgeH,
          rx: n === 3 ? 14 : 9,
          fill: isCurrent ? "var(--cb-svg-mint-fill)" : entry ? "var(--cb-svg-panel-soft)" : "none",
          stroke: isCurrent ? "var(--cb-svg-mint)" : entry ? "var(--cb-svg-panel-stroke)" : "var(--cb-svg-grid)",
          "stroke-width": isCurrent ? 2.4 : 1.3,
          "stroke-dasharray": entry ? null : "4 3",
        });
        if (entry) {
          const icons = entry[1].map((id) => friends[id].icon).join(n === 3 ? " " : "");
          ctx.shape(
            g,
            "text",
            { x: bx + badgeW / 2, y: by + (n === 3 ? 40 : 23), "text-anchor": "middle", "font-size": n === 3 ? 24 : 15 },
            icons,
          );
          H.makeClickable(
            g,
            () => {
              lineup = [...entry[1]];
              selectedSpot = null;
              ctx.sfx.pop();
              render();
            },
            `Load lineup ${idx + 1}`,
          );
        } else {
          ctx.shape(
            g,
            "text",
            { x: bx + badgeW / 2, y: by + (n === 3 ? 38 : 22), "text-anchor": "middle", "font-size": 12, fill: "var(--cb-svg-muted)" },
            "?",
          );
        }
      }

      H.addReadout(ctx, [
        ["Friends (n)", `${n}`],
        ["Formula", `${n}! = ${total}`],
        ["Discovered", `${found.size} / ${total}`, complete ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(
        complete ? `🌟 Found all ${total} lineups (${n}!)!` : `Lineups found: ${found.size}/${total} — swap friends!`,
        complete ? "good" : "",
      );
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "3", label: "3 Friends (3!=6)" },
          { value: "4", label: "4 Friends (4!=24)" },
        ],
        "3",
        (v) => resetN(Number(v)),
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🔀 New Swap",
        () => {
          const allPerms = [];
          function gen(arr, l) {
            if (l === arr.length) allPerms.push([...arr]);
            else {
              for (let i = l; i < arr.length; i++) {
                [arr[l], arr[i]] = [arr[i], arr[l]];
                gen(arr, l + 1);
                [arr[l], arr[i]] = [arr[i], arr[l]];
              }
            }
          }
          gen(Array.from({ length: n }, (_, i) => i), 0);
          const unseen = allPerms.find((p) => !found.has(p.join("-")));
          if (unseen) lineup = unseen;
          else {
            const i = Math.floor(Math.random() * n);
            const j = (i + 1) % n;
            [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
          }
          selectedSpot = null;
          recordLineup();
          render();
        },
        { className: "cb-btn-sky" },
      ),
      ctx.btn("↺ Reset", () => {
        ctx.sfx.whoosh();
        resetN(n);
      }),
    ]);

    resetN(3);
  }

  // 3. 7-12: Pigeonhole Socks [PRESERVED]
  function mountPigeonholeSocks(ctx) {
    const H = helpers();
    const colors = [
      { id: 0, name: "Coral", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
      { id: 1, name: "Sky", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { id: 2, name: "Mint", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
    ];
    let c = 3;
    let k = 1;
    let counts = [1, 0, 0];

    const svg = ctx.svg("Pigeonhole principle socks", "0 0 640 400");
    ctx.stage.append(svg);
    const baseLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 42;
    const trackX1 = 212;
    const trackY = 260;

    function applyWorstCase(newK) {
      k = clamp(Math.round(newK), 1, 8);
      counts = [0, 0, 0];
      for (let i = 0; i < k; i++) counts[i % c]++;
    }

    const kHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "var(--cb-svg-amber)",
      r: 14,
      hitR: 24,
      label: "🧦",
      pulse: true,
      attrs: { "aria-label": "Drag sock count k from 1 to 8" },
      onDrag: {
        onMove: (px) => {
          const t = clamp((px - trackX0) / (trackX1 - trackX0), 0, 1);
          const nextK = clamp(Math.round(1 + t * 7), 1, 8);
          if (nextK !== k) {
            applyWorstCase(nextK);
            if (nextK === c + 1) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function dropIntoDrawer(idx) {
      if (k >= 8) {
        applyWorstCase(1);
        ctx.sfx.whoosh();
        render();
        return;
      }
      k++;
      counts[idx]++;
      const maxInOne = Math.max(...counts.slice(0, c));
      if (maxInOne >= 2 && k === c + 1) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function drawSockIcon(parent, x, y, fill, stroke) {
      const g = ctx.shape(parent, "g", {});
      ctx.shape(g, "path", {
        d: `M${x - 7} ${y - 12} H${x + 4} V${y + 3} L${x + 12} ${y + 8} A5 5 0 0 1 ${x + 6} ${y + 16} L${x - 7} ${y + 8} Z`,
        fill,
        stroke,
        "stroke-width": 2,
      });
    }

    function render() {
      baseLayer.replaceChildren();
      const maxInOne = Math.max(...counts.slice(0, c));
      const hasPair = maxInOne >= 2;
      const guaranteed = k >= c + 1;

      ctx.shape(baseLayer, "rect", {
        x: 18,
        y: 16,
        width: 214,
        height: 274,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(baseLayer, "text", { x: 125, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Dark Sock Bin");

      const bag = ctx.shape(baseLayer, "g", { class: "cb-clickable" });
      ctx.shape(bag, "rect", {
        x: 52,
        y: 56,
        width: 146,
        height: 112,
        rx: 22,
        fill: "var(--cb-svg-violet-fill)",
        stroke: "var(--cb-svg-violet)",
        "stroke-width": 2.4,
      });
      ctx.shape(bag, "text", { x: 125, y: 108, "text-anchor": "middle", "font-size": 38 }, "🧦");
      ctx.shape(
        bag,
        "text",
        { x: 125, y: 142, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-violet-ink)" },
        k < 8 ? "+ Draw Worst-Case" : "Full (8 socks)",
      );
      H.makeClickable(
        bag,
        () => {
          applyWorstCase(k < 8 ? k + 1 : 1);
          if (k === c + 1) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        },
        "Draw another sock",
      );

      ctx.shape(baseLayer, "text", { x: 125, y: 202, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Socks Drawn: k = ${k}`);
      ctx.shape(baseLayer, "text", { x: 125, y: 222, "text-anchor": "middle", "font-size": 11.5, fill: "var(--cb-svg-muted)" }, "Drag handle (1 to 8)");

      ctx.shape(baseLayer, "line", {
        x1: trackX0,
        y1: trackY,
        x2: trackX1,
        y2: trackY,
        stroke: "var(--cb-svg-grid)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      const hx = trackX0 + ((k - 1) / 7) * (trackX1 - trackX0);
      H.moveHandle(kHandle, hx, trackY);

      const dAreaW = 374;
      const dGap = 12;
      const dw = (dAreaW - dGap * (c - 1)) / c;
      for (let i = 0; i < c; i++) {
        const dx = 248 + i * (dw + dGap);
        const col = colors[i];
        const cnt = counts[i];
        const matched = cnt >= 2;

        const drawer = ctx.shape(baseLayer, "g", { class: "cb-clickable" });
        ctx.shape(drawer, "rect", {
          x: dx,
          y: 16,
          width: dw,
          height: 274,
          rx: 18,
          fill: matched ? col.fill : "var(--cb-svg-panel)",
          stroke: matched ? col.stroke : "var(--cb-svg-panel-stroke)",
          "stroke-width": matched ? 3 : 1.6,
        });
        ctx.shape(drawer, "text", { x: dx + dw / 2, y: 42, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, col.name);
        ctx.shape(
          drawer,
          "text",
          {
            x: dx + dw / 2,
            y: 62,
            "text-anchor": "middle",
            "font-size": 12,
            "font-weight": 800,
            fill: matched ? col.stroke : "var(--cb-svg-muted)",
          },
          matched ? `${cnt} socks · PAIR!` : `${cnt} sock${cnt === 1 ? "" : "s"}`,
        );

        for (let s = 0; s < cnt; s++) {
          const sx = dx + (s % 2 === 0 ? dw * 0.34 : dw * 0.66);
          const sy = 98 + Math.floor(s / 2) * 42;
          drawSockIcon(drawer, sx, sy, col.fill, col.stroke);
        }

        ctx.shape(
          drawer,
          "text",
          { x: dx + dw / 2, y: 275, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--cb-svg-muted)" },
          "Tap to drop here",
        );

        H.makeClickable(drawer, () => dropIntoDrawer(i), `Drop sock into ${col.name} drawer`);
      }

      ctx.shape(baseLayer, "rect", {
        x: 18,
        y: 306,
        width: 604,
        height: 76,
        rx: 18,
        fill: guaranteed ? "var(--cb-svg-mint-fill)" : hasPair ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel)",
        stroke: guaranteed ? "var(--cb-svg-mint)" : hasPair ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": guaranteed || hasPair ? 2.4 : 1.6,
      });
      ctx.shape(
        baseLayer,
        "text",
        {
          x: 320,
          y: 336,
          "text-anchor": "middle",
          "font-size": 15.5,
          "font-weight": 800,
          fill: guaranteed ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-ink)",
        },
        guaranteed
          ? `🧦 PAIR GUARANTEED! ${k} socks > ${c} colors ⇒ ⌈${k}/${c}⌉ = ${Math.ceil(k / c)} in a box`
          : hasPair
            ? `Lucky pair with ${k} socks! Worst case needs ${c + 1} socks.`
            : `No pair yet (${k} ≤ ${c}). Draw ${c + 1 - k} more to FORCE a match!`,
      );
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 362, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        `Pigeons = ${k} socks · Holes = ${c} colors · Threshold = c + 1 = ${c + 1}`,
      );

      H.addReadout(ctx, [
        ["Colors (holes)", `${c}`],
        ["Socks (pigeons)", `${k}`],
        ["Pair Forced?", guaranteed ? `Yes (k ≥ ${c + 1})` : `Not yet (need ${c + 1})`, guaranteed ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(
        guaranteed ? `🌟 ${k} socks in ${c} colors forces a match!` : `Pigeons: ${k} socks · Holes: ${c} colors (need ${c + 1})`,
        guaranteed ? "good" : "",
      );
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2 Colors (need 3)" },
          { value: "3", label: "3 Colors (need 4)" },
        ],
        "3",
        (v) => {
          c = Number(v);
          applyWorstCase(Math.min(k, 8));
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "+ Draw Sock",
        () => {
          applyWorstCase(k < 8 ? k + 1 : 1);
          if (k === c + 1) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn(
        "Jump to c+1",
        () => {
          applyWorstCase(c + 1);
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-amber" },
      ),
      ctx.btn("↺ Reset", () => {
        applyWorstCase(1);
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 4. 7-12: Stars & Bars Candy Dividers [PRESERVED]
  function mountStarsAndBars(ctx) {
    const H = helpers();
    let n = 5;
    let k = 3;
    let positiveOnly = false;
    let bars = [2, 4];
    const seen = new Set(["2,4"]);

    const svg = ctx.svg("Stars and bars candy dividers", "0 0 640 400");
    ctx.stage.append(svg);
    const baseLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const starTrackX0 = 76;
    const starTrackX1 = 564;

    function normalizeBars() {
      const targetLen = k - 1;
      if (bars.length !== targetLen) {
        bars = Array.from({ length: targetLen }, (_, i) =>
          clamp(Math.round(((i + 1) * n) / k), positiveOnly ? 1 : 0, positiveOnly ? n - 1 : n),
        );
      }
      if (positiveOnly) {
        bars.sort((a, b) => a - b);
        for (let i = 0; i < bars.length; i++) {
          const minV = i + 1;
          const maxV = n - (bars.length - i);
          bars[i] = clamp(bars[i], minV, maxV);
        }
      } else {
        bars = bars.map((b) => clamp(b, 0, n)).sort((a, b) => a - b);
      }
    }

    function countsFromBars() {
      const pts = [0, ...bars, n];
      return Array.from({ length: k }, (_, i) => pts[i + 1] - pts[i]);
    }

    function slotX(pos) {
      return starTrackX0 + (pos / n) * (starTrackX1 - starTrackX0);
    }

    let handles = [];
    function rebuildHandles() {
      handleLayer.replaceChildren();
      handles = [];
      for (let i = 0; i < k - 1; i++) {
        const idx = i;
        const h = ctx.handle(handleLayer, slotX(bars[idx]), 124, {
          color: idx % 2 === 0 ? "var(--cb-svg-coral)" : "var(--cb-svg-violet)",
          r: 13,
          hitR: 24,
          label: "|",
          pulse: idx === 0,
          attrs: { "aria-label": `Drag divider bar ${idx + 1}` },
          onDrag: {
            onMove: (px) => {
              const raw = clamp(Math.round(((px - starTrackX0) / (starTrackX1 - starTrackX0)) * n), 0, n);
              let nextVal = raw;
              if (positiveOnly) {
                const lo = idx > 0 ? bars[idx - 1] + 1 : 1;
                const hi = idx < bars.length - 1 ? bars[idx + 1] - 1 : n - 1;
                nextVal = clamp(raw, lo, hi);
              } else {
                const lo = idx > 0 ? bars[idx - 1] : 0;
                const hi = idx < bars.length - 1 ? bars[idx + 1] : n;
                nextVal = clamp(raw, lo, hi);
              }
              if (nextVal !== bars[idx]) {
                bars[idx] = nextVal;
                seen.add(bars.join(","));
                ctx.sfx.pop();
                render();
              }
            },
          },
        });
        handles.push(h);
      }
    }

    function totalWays() {
      return positiveOnly ? H.comb(n - 1, k - 1) : H.comb(n + k - 1, k - 1);
    }

    function render() {
      normalizeBars();
      if (handles.length !== k - 1) rebuildHandles();
      baseLayer.replaceChildren();

      const counts = countsFromBars();
      const total = totalWays();

      ctx.shape(baseLayer, "rect", {
        x: 20,
        y: 14,
        width: 600,
        height: 158,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 38, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        positiveOnly
          ? `Positive Jars (≥1 each): ${n} stars, choose ${k - 1} of ${n - 1} inner gaps`
          : `Any Jars (≥0 each): ${n} stars + ${k - 1} divider bars`,
      );

      ctx.shape(baseLayer, "line", {
        x1: starTrackX0 - 16,
        y1: 92,
        x2: starTrackX1 + 16,
        y2: 92,
        stroke: "var(--cb-svg-grid)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });

      for (let i = 0; i < n; i++) {
        const sx = (slotX(i) + slotX(i + 1)) / 2;
        ctx.shape(baseLayer, "circle", {
          cx: sx,
          cy: 92,
          r: 22,
          fill: "var(--cb-svg-amber-fill)",
          stroke: "var(--cb-svg-amber)",
          "stroke-width": 2,
        });
        ctx.shape(baseLayer, "text", { x: sx, y: 99, "text-anchor": "middle", "font-size": 21 }, "🍬");
      }

      const slotStack = new Map();
      for (let i = 0; i < bars.length; i++) {
        const pos = bars[i];
        const stackIdx = slotStack.get(pos) || 0;
        slotStack.set(pos, stackIdx + 1);
        const bx = slotX(pos) + (stackIdx === 0 ? 0 : stackIdx * 8 - 4);
        const col = i % 2 === 0 ? "var(--cb-svg-coral)" : "var(--cb-svg-violet)";
        ctx.shape(baseLayer, "line", {
          x1: bx,
          y1: 52,
          x2: bx,
          y2: 142,
          stroke: col,
          "stroke-width": 4.5,
          "stroke-linecap": "round",
        });
        H.moveHandle(handles[i], bx, 146 - stackIdx * 10);
      }

      const jarAreaW = 600;
      const jarGap = 14;
      const jarW = (jarAreaW - jarGap * (k - 1)) / k;
      const jarColors = [
        { fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
        { fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
        { fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
        { fill: "var(--cb-svg-violet-fill)", stroke: "var(--cb-svg-violet)" },
      ];

      for (let j = 0; j < k; j++) {
        const jx = 20 + j * (jarW + jarGap);
        const jc = jarColors[j % jarColors.length];
        ctx.shape(baseLayer, "rect", {
          x: jx,
          y: 186,
          width: jarW,
          height: 124,
          rx: 18,
          fill: counts[j] > 0 ? jc.fill : "var(--cb-svg-panel)",
          stroke: jc.stroke,
          "stroke-width": 2.2,
        });
        ctx.shape(baseLayer, "text", { x: jx + jarW / 2, y: 210, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Jar ${j + 1}: ${counts[j]}`);
        const starsStr = counts[j] > 0 ? "★ ".repeat(counts[j]).trim() : "empty (0)";
        ctx.shape(
          baseLayer,
          "text",
          {
            x: jx + jarW / 2,
            y: 256,
            "text-anchor": "middle",
            "font-size": counts[j] >= 5 ? 16 : 20,
            "font-weight": 800,
            fill: counts[j] > 0 ? "var(--cb-svg-amber-ink)" : "var(--cb-svg-muted)",
          },
          starsStr,
        );
      }

      ctx.shape(baseLayer, "rect", {
        x: 20,
        y: 322,
        width: 600,
        height: 62,
        rx: 18,
        fill: "var(--cb-svg-mint-fill)",
        stroke: "var(--cb-svg-mint)",
        "stroke-width": 2,
      });
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 348, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" },
        `${counts.join(" + ")} = ${n} candies`,
      );
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 371, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-ink)" },
        positiveOnly
          ? `Positive variant: C(${n}−1, ${k}−1) = C(${n - 1}, ${k - 1}) = ${total} ways (seen ${seen.size})`
          : `Standard: C(${n}+${k}−1, ${k}−1) = C(${n + k - 1}, ${k - 1}) = ${total} ways (seen ${seen.size})`,
      );

      H.addReadout(ctx, [
        ["Split", `${counts.join(" + ")} = ${n}`],
        ["Formula", positiveOnly ? `C(${n - 1},${k - 1})` : `C(${n + k - 1},${k - 1})`],
        ["Total Ways", `${total} (${seen.size} seen)`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`Split (${counts.join(", ")}) — ${total} total ways`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "4", label: "4 ★" },
          { value: "5", label: "5 ★" },
          { value: "6", label: "6 ★" },
        ],
        "5",
        (v) => {
          n = Number(v);
          seen.clear();
          normalizeBars();
          seen.add(bars.join(","));
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2 Jars" },
          { value: "3", label: "3 Jars" },
          { value: "4", label: "4 Jars" },
        ],
        "3",
        (v) => {
          k = Number(v);
          seen.clear();
          bars = [];
          normalizeBars();
          seen.add(bars.join(","));
          rebuildHandles();
          render();
        },
      ),
    ]);

    let posBtn;
    posBtn = ctx.btn(
      "Positive Jars (≥1)",
      () => {
        positiveOnly = !positiveOnly;
        posBtn.setAttribute("aria-pressed", String(positiveOnly));
        posBtn.classList.toggle("is-active", positiveOnly);
        seen.clear();
        normalizeBars();
        seen.add(bars.join(","));
        ctx.sfx.chime();
        render();
      },
      { pressed: false, className: "cb-btn-amber" },
    );
    H.ctrlRow(ctx, [
      posBtn,
      ctx.btn(
        "🎲 Random Split",
        () => {
          bars = Array.from({ length: k - 1 }, () =>
            positiveOnly ? 1 + Math.floor(Math.random() * (n - 1)) : Math.floor(Math.random() * (n + 1)),
          );
          normalizeBars();
          seen.add(bars.join(","));
          ctx.sfx.pop();
          render();
        },
        { className: "cb-btn-sky" },
      ),
    ]);

    rebuildHandles();
    render();
  }

  // 5. 7-12: Inclusion-Exclusion Venn [PRESERVED dragChapter]
  function mountInclusionExclusionVenn(ctx) {
    const H = helpers();
    let setsCount = 2;
    let bx = 355;
    const ax = 225;
    const ay = 166;
    const by = 166;
    const cx = 290;
    const cy = 240;
    const R = 94;

    let tokens = [
      { id: 1, x: 175, y: 152, active: true },
      { id: 2, x: 200, y: 196, active: true },
      { id: 3, x: 268, y: 146, active: true },
      { id: 4, x: 290, y: 178, active: true },
      { id: 5, x: 312, y: 150, active: true },
      { id: 6, x: 382, y: 148, active: true },
      { id: 7, x: 405, y: 192, active: true },
      { id: 8, x: 290, y: 274, active: true },
    ];

    const svg = ctx.svg("Inclusion-Exclusion Venn diagram", "0 0 640 400");
    ctx.stage.append(svg);
    const baseLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const overlapHandle = ctx.handle(handleLayer, bx + R, by, {
      color: "var(--cb-svg-amber)",
      r: 14,
      hitR: 24,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag Circle B to change set overlap" },
      onDrag: {
        onMove: (px) => {
          const nextBx = clamp(Math.round(px - R), 240, 445);
          if (nextBx !== bx) {
            bx = nextBx;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function dist(x1, y1, x2, y2) {
      return Math.hypot(x1 - x2, y1 - y2);
    }

    function classifyTokens() {
      let nA = 0,
        nB = 0,
        nC = 0,
        nAB = 0,
        nAC = 0,
        nBC = 0,
        nABC = 0,
        nUnion = 0;
      for (const t of tokens) {
        if (!t.active) continue;
        const inA = dist(t.x, t.y, ax, ay) <= R;
        const inB = dist(t.x, t.y, bx, by) <= R;
        const inC = setsCount === 3 && dist(t.x, t.y, cx, cy) <= R;
        if (inA) nA++;
        if (inB) nB++;
        if (inC) nC++;
        if (inA && inB) nAB++;
        if (inA && inC) nAC++;
        if (inB && inC) nBC++;
        if (inA && inB && inC) nABC++;
        if (inA || inB || inC) nUnion++;
      }
      return { nA, nB, nC, nAB, nAC, nBC, nABC, nUnion };
    }

    function render() {
      baseLayer.replaceChildren();

      const bg = ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 294,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      ctx.shape(baseLayer, "circle", {
        cx: ax,
        cy: ay,
        r: R,
        fill: "var(--cb-svg-venn-a)",
        stroke: "var(--cb-svg-blue)",
        "stroke-width": 2.8,
        "pointer-events": "none",
      });
      ctx.shape(baseLayer, "circle", {
        cx: bx,
        cy: by,
        r: R,
        fill: "var(--cb-svg-venn-b)",
        stroke: "var(--cb-svg-amber)",
        "stroke-width": 2.8,
        "pointer-events": "none",
      });
      if (setsCount === 3) {
        ctx.shape(baseLayer, "circle", {
          cx,
          cy,
          r: R,
          fill: "var(--cb-svg-venn-c)",
          stroke: "var(--cb-svg-violet)",
          "stroke-width": 2.8,
          "pointer-events": "none",
        });
        ctx.shape(
          baseLayer,
          "text",
          { x: cx, y: cy + R - 14, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-violet)" },
          "Set C",
        );
      }

      ctx.shape(baseLayer, "text", { x: ax - 54, y: ay - R + 24, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-blue)" }, "Set A");
      ctx.shape(baseLayer, "text", { x: bx + 54, y: by - R + 24, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-amber-ink)" }, "Set B");

      bg.style.cursor = "crosshair";
      bg.onclick = (e) => {
        const ctm = svg.getScreenCTM();
        if (!ctm) return;
        const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
        if (pt.x < 36 || pt.x > 604 || pt.y < 34 || pt.y > 290) return;
        if (tokens.length < 12) {
          tokens.push({ id: tokens.length + 1, x: Math.round(pt.x), y: Math.round(pt.y), active: true });
          ctx.sfx.pop();
          render();
        }
      };

      for (const t of tokens) {
        const inA = t.active && dist(t.x, t.y, ax, ay) <= R;
        const inB = t.active && dist(t.x, t.y, bx, by) <= R;
        const inC = t.active && setsCount === 3 && dist(t.x, t.y, cx, cy) <= R;
        const countIn = (inA ? 1 : 0) + (inB ? 1 : 0) + (inC ? 1 : 0);

        const tg = ctx.shape(baseLayer, "g", { class: "cb-clickable" });
        ctx.shape(tg, "circle", {
          cx: t.x,
          cy: t.y,
          r: 14,
          fill: !t.active
            ? "var(--cb-svg-panel-soft)"
            : countIn >= 2
              ? "var(--cb-svg-coral-fill)"
              : countIn === 1
                ? "var(--cb-svg-mint-fill)"
                : "var(--cb-svg-panel)",
          stroke: !t.active
            ? "var(--cb-svg-grid)"
            : countIn >= 2
              ? "var(--cb-svg-coral)"
              : countIn === 1
                ? "var(--cb-svg-mint)"
                : "var(--cb-svg-muted)",
          "stroke-width": countIn >= 2 ? 2.6 : 1.8,
        });
        ctx.shape(
          tg,
          "text",
          {
            x: t.x,
            y: t.y + 4.5,
            "text-anchor": "middle",
            "font-size": 12,
            "font-weight": 800,
            fill: t.active ? "var(--cb-svg-ink)" : "var(--cb-svg-muted)",
          },
          countIn >= 2 ? `${countIn}×` : String(t.id),
        );
        H.makeClickable(
          tg,
          () => {
            t.active = !t.active;
            ctx.sfx.pop();
            render();
          },
          `Toggle token ${t.id}`,
          t.active,
        );
      }

      H.moveHandle(overlapHandle, bx + R, by);

      const s = classifyTokens();
      const naive = s.nA + s.nB + (setsCount === 3 ? s.nC : 0);

      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 316,
        width: 608,
        height: 70,
        rx: 18,
        fill: "var(--cb-svg-mint-fill)",
        stroke: "var(--cb-svg-mint)",
        "stroke-width": 2,
      });
      const formulaLine =
        setsCount === 2
          ? `|A∪B| = |A|(${s.nA}) + |B|(${s.nB}) − |A∩B|(${s.nAB}) = ${s.nUnion}`
          : `|A∪B∪C| = ${s.nA}+${s.nB}+${s.nC} − (${s.nAB}+${s.nAC}+${s.nBC}) + ${s.nABC} = ${s.nUnion}`;
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 344, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" },
        formulaLine,
      );
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 370, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-coral-ink)" },
        naive > s.nUnion
          ? `Naive sum = ${naive} overcounted by ${naive - s.nUnion} (coral badges counted 2× or 3×!)`
          : `Zero overlap double-counting right now! Drag ↔ closer to overlap.`,
      );

      H.addReadout(ctx, [
        ["Naive Sum", `${naive}`],
        ["True Union", `${s.nUnion}`, "var(--cb-svg-mint)"],
        [setsCount === 2 ? "|A ∩ B|" : "|A∩B∩C|", setsCount === 2 ? `${s.nAB}` : `${s.nABC}`],
      ]);
      ctx.status(
        setsCount === 2
          ? `|A∪B| = ${s.nA} + ${s.nB} − ${s.nAB} = ${s.nUnion} (naive ${naive})`
          : `|A∪B∪C| = ${s.nUnion} (naive sum ${naive})`,
        "good",
      );
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2 Sets (A, B)" },
          { value: "3", label: "3 Sets (A, B, C)" },
        ],
        "2",
        (v) => {
          setsCount = Number(v);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "Tight Overlap",
        () => {
          bx = 295;
          ctx.sfx.whoosh();
          render();
        },
        { className: "cb-btn-amber" },
      ),
      ctx.btn(
        "Separate Sets",
        () => {
          bx = 445;
          ctx.sfx.whoosh();
          render();
        },
        { className: "cb-btn-sky" },
      ),
      ctx.btn("↺ Reset Tokens", () => {
        tokens = tokens.slice(0, 8).map((t) => ({ ...t, active: true }));
        bx = 355;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 6. 7-12: Derangements !n & Secret Santa Hat Swaps [PRESERVED]
  function mountDerangementsHatSwap(ctx) {
    const H = helpers();
    const guests = [
      { id: 0, guest: "🦊", hat: "🎩" },
      { id: 1, guest: "🐼", hat: "🧢" },
      { id: 2, guest: "🐶", hat: "👑" },
      { id: 3, guest: "🐱", hat: "🎓" },
    ];
    let n = 4;
    let hats = [0, 1, 2, 3];
    let selected = null;
    let found = new Map();

    const svg = ctx.svg("Derangements hat swap", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function fixedPointsCount() {
      let fp = 0;
      for (let i = 0; i < n; i++) if (hats[i] === i) fp++;
      return fp;
    }

    function swapGuests(i, j) {
      if (i === j || i < 0 || j < 0 || i >= n || j >= n) return;
      [hats[i], hats[j]] = [hats[j], hats[i]];
      selected = null;
      if (fixedPointsCount() === 0) {
        const key = hats.join("-");
        const isNew = !found.has(key);
        found.set(key, [...hats]);
        if (found.size === H.derangement(n) && isNew) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function setN(nextN) {
      n = nextN;
      hats = Array.from({ length: n }, (_, i) => i);
      selected = null;
      found = new Map();
      render();
    }

    function render() {
      stageLayer.replaceChildren();
      const totalD = H.derangement(n);
      const totalP = H.fact(n);
      const fp = fixedPointsCount();
      const isDer = fp === 0;
      const ratioPct = ((totalD / totalP) * 100).toFixed(1);

      ctx.shape(stageLayer, "rect", {
        x: 18,
        y: 14,
        width: 604,
        height: 194,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: isDer ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": isDer ? 2.6 : 1.6,
      });

      const cardW = n === 3 ? 156 : 128;
      const gap = n === 3 ? 28 : 16;
      const x0 = 320 - (n * cardW + (n - 1) * gap) / 2;

      for (let i = 0; i < n; i++) {
        const cx = x0 + i * (cardW + gap);
        const owner = guests[i];
        const worn = guests[hats[i]];
        const isOwn = hats[i] === i;
        const isSel = selected === i;

        const g = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: cx,
          y: 28,
          width: cardW,
          height: 146,
          rx: 18,
          fill: isOwn ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-mint-fill)",
          stroke: isSel ? "var(--cb-svg-amber)" : isOwn ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)",
          "stroke-width": isSel ? 4 : 2.2,
        });

        ctx.shape(g, "text", { x: cx + cardW / 2, y: 66, "text-anchor": "middle", "font-size": 30 }, worn.hat);
        ctx.shape(g, "text", { x: cx + cardW / 2, y: 112, "text-anchor": "middle", "font-size": 34 }, owner.guest);
        ctx.shape(
          g,
          "text",
          {
            x: cx + cardW / 2,
            y: 140,
            "text-anchor": "middle",
            "font-size": 11.5,
            "font-weight": 800,
            fill: isOwn ? "var(--cb-svg-coral-ink)" : "var(--cb-svg-mint-ink)",
          },
          isOwn ? `✗ Own Hat #${i + 1}` : `✓ Hat #${hats[i] + 1}`,
        );
        ctx.shape(
          g,
          "text",
          { x: cx + cardW / 2, y: 162, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--cb-svg-muted)" },
          `Guest #${i + 1} (${owner.hat})`,
        );

        H.makeClickable(
          g,
          () => {
            if (selected === null) {
              selected = i;
              ctx.sfx.pop();
              render();
            } else if (selected === i) {
              selected = null;
              ctx.sfx.pop();
              render();
            } else {
              swapGuests(selected, i);
            }
          },
          `Swap hat with guest ${i + 1}`,
          isSel,
        );
      }

      ctx.shape(
        stageLayer,
        "text",
        {
          x: 320,
          y: 196,
          "text-anchor": "middle",
          "font-size": 13.5,
          "font-weight": 800,
          fill: isDer ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)",
        },
        isDer
          ? "🌟 Valid Derangement! Zero guests wear their own hat!"
          : `Tap two guests to swap hats (${fp} fixed point${fp === 1 ? "" : "s"} left)`,
      );

      ctx.shape(stageLayer, "rect", {
        x: 18,
        y: 220,
        width: 378,
        height: 164,
        rx: 18,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 207, y: 244, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 },
        `Derangements Found: ${found.size} / !${n} = ${totalD}`,
      );

      const entries = [...found.entries()];
      const cols = 3;
      for (let idx = 0; idx < totalD; idx++) {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const bx = 32 + c * 118;
        const by = 258 + r * 40;
        const entry = entries[idx];
        const g = ctx.shape(stageLayer, "g", { class: entry ? "cb-clickable" : "" });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: 110,
          height: 32,
          rx: 10,
          fill: entry ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: entry ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": 1.4,
        });
        ctx.shape(
          g,
          "text",
          { x: bx + 55, y: by + 22, "text-anchor": "middle", "font-size": entry ? 16 : 12, "font-weight": 800 },
          entry ? entry[1].map((h) => guests[h].hat).join("") : "?",
        );
        if (entry) {
          H.makeClickable(
            g,
            () => {
              hats = [...entry[1]];
              selected = null;
              ctx.sfx.pop();
              render();
            },
            `Load derangement ${idx + 1}`,
          );
        }
      }

      ctx.shape(stageLayer, "rect", {
        x: 408,
        y: 220,
        width: 214,
        height: 164,
        rx: 18,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(stageLayer, "text", { x: 515, y: 244, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `!${n} / ${n}! vs 1/e`);
      const barX = 430;
      const barW = 170;
      const barY = 280;
      ctx.shape(stageLayer, "rect", { x: barX, y: barY, width: barW, height: 26, rx: 8, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-grid)" });
      const fillRatio = clamp((totalD / totalP) / 0.6, 0, 1);
      ctx.shape(stageLayer, "rect", {
        x: barX,
        y: barY,
        width: Math.round(fillRatio * barW),
        height: 26,
        rx: 8,
        fill: "var(--cb-svg-amber-fill)",
        stroke: "var(--cb-svg-amber)",
        "stroke-width": 1.8,
      });
      const eX = barX + ((1 / Math.E) / 0.6) * barW;
      ctx.shape(stageLayer, "line", { x1: eX, y1: barY - 10, x2: eX, y2: barY + 38, stroke: "var(--cb-svg-violet)", "stroke-width": 2.4, "stroke-dasharray": "4 3" });
      ctx.shape(stageLayer, "text", { x: eX, y: barY + 54, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cb-svg-violet)" }, "1/e ≈ 36.8%");
      ctx.shape(stageLayer, "text", { x: 515, y: 364, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `!${n}/${n}! = ${totalD}/${totalP} = ${ratioPct}%`);

      H.addReadout(ctx, [
        ["Fixed Points", `${fp}`, isDer ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        [`Derangements !${n}`, `${found.size} / ${totalD}`],
        [`!${n} / ${n}!`, `${ratioPct}% (1/e ≈ 36.8%)`],
      ]);
      ctx.status(isDer ? `🌟 Valid derangement! (${found.size}/${totalD} found)` : `${fp} guest(s) have own hat — swap to fix!`, isDer ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "3", label: "3 Guests (!3=2)" },
          { value: "4", label: "4 Guests (!4=9)" },
        ],
        "4",
        (v) => setN(Number(v)),
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🔀 Find Next !n",
        () => {
          const perms = [];
          function gen(arr, l) {
            if (l === arr.length) {
              if (arr.every((v, idx) => v !== idx)) perms.push([...arr]);
            } else {
              for (let i = l; i < arr.length; i++) {
                [arr[l], arr[i]] = [arr[i], arr[l]];
                gen(arr, l + 1);
                [arr[l], arr[i]] = [arr[i], arr[l]];
              }
            }
          }
          gen(Array.from({ length: n }, (_, i) => i), 0);
          const unseen = perms.find((p) => !found.has(p.join("-"))) || perms[0];
          hats = [...unseen];
          found.set(hats.join("-"), [...hats]);
          selected = null;
          if (found.size === H.derangement(n)) ctx.sfx.win();
          else ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Reset Hats", () => {
        ctx.sfx.whoosh();
        setN(n);
      }),
    ]);

    render();
  }

  // 7. 7-12: Lattice Grid Walks & Obstacles
  function mountLatticeGridWalks(ctx) {
    const H = helpers();
    const W = 5;
    const R = 4;
    let blocked = new Set(["2,2"]);

    const svg = ctx.svg("Lattice grid walks with obstacles", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function computeDP() {
      const dp = Array.from({ length: W + 1 }, () => Array(R + 1).fill(0));
      for (let x = 0; x <= W; x++) {
        for (let y = 0; y <= R; y++) {
          if (blocked.has(`${x},${y}`)) {
            dp[x][y] = 0;
          } else if (x === 0 && y === 0) {
            dp[x][y] = 1;
          } else {
            dp[x][y] = (x > 0 ? dp[x - 1][y] : 0) + (y > 0 ? dp[x][y - 1] : 0);
          }
        }
      }
      return dp;
    }

    function render() {
      layer.replaceChildren();
      const dp = computeDP();
      const total = dp[W][R];
      const freeTotal = H.comb(W + R, W);

      ctx.shape(layer, "rect", {
        x: 20,
        y: 16,
        width: 600,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const gx0 = 78;
      const gy0 = 330;
      const cw = 96;
      const ch = 68;

      // Grid edges
      for (let x = 0; x <= W; x++) {
        for (let y = 0; y <= R; y++) {
          const sx = gx0 + x * cw;
          const sy = gy0 - y * ch;
          if (x < W) {
            const ok = !blocked.has(`${x},${y}`) && !blocked.has(`${x + 1},${y}`);
            ctx.shape(layer, "line", {
              x1: sx,
              y1: sy,
              x2: sx + cw,
              y2: sy,
              stroke: ok ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
              "stroke-width": ok ? 3.2 : 1.5,
              "stroke-dasharray": ok ? null : "4 4",
            });
          }
          if (y < R) {
            const ok = !blocked.has(`${x},${y}`) && !blocked.has(`${x},${y + 1}`);
            ctx.shape(layer, "line", {
              x1: sx,
              y1: sy,
              x2: sx,
              y2: sy - ch,
              stroke: ok ? "var(--cb-svg-blue)" : "var(--cb-svg-grid)",
              "stroke-width": ok ? 3.2 : 1.5,
              "stroke-dasharray": ok ? null : "4 4",
            });
          }
        }
      }

      // Grid vertices
      for (let x = 0; x <= W; x++) {
        for (let y = 0; y <= R; y++) {
          const sx = gx0 + x * cw;
          const sy = gy0 - y * ch;
          const key = `${x},${y}`;
          const isStart = x === 0 && y === 0;
          const isGoal = x === W && y === R;
          const isBlocked = blocked.has(key);
          const val = dp[x][y];

          const g = ctx.shape(layer, "g", { class: isStart || isGoal ? "" : "cb-clickable" });
          ctx.shape(g, "circle", {
            cx: sx,
            cy: sy,
            r: 20,
            fill: isBlocked
              ? "var(--cb-svg-coral-fill)"
              : isGoal
                ? "var(--cb-svg-amber-fill)"
                : isStart
                  ? "var(--cb-svg-mint-fill)"
                  : "var(--cb-svg-panel-soft)",
            stroke: isBlocked
              ? "var(--cb-svg-coral)"
              : isGoal
                ? "var(--cb-svg-amber)"
                : isStart
                  ? "var(--cb-svg-mint)"
                  : "var(--cb-svg-panel-stroke)",
            "stroke-width": isBlocked || isGoal || isStart ? 2.6 : 1.6,
          });
          ctx.shape(
            g,
            "text",
            {
              x: sx,
              y: sy + 5,
              "text-anchor": "middle",
              "font-size": isBlocked ? 17 : val >= 100 ? 11.5 : 13,
              "font-weight": 800,
              fill: isBlocked ? "var(--cb-svg-coral-ink)" : "var(--cb-svg-ink)",
            },
            isBlocked ? "🌊" : String(val),
          );

          if (!isStart && !isGoal) {
            H.makeClickable(
              g,
              () => {
                if (blocked.has(key)) blocked.delete(key);
                else blocked.add(key);
                ctx.sfx.pop();
                render();
              },
              `Toggle obstacle at (${x},${y})`,
              isBlocked,
            );
          }
        }
      }

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 368, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cb-svg-ink)" },
        `Paths from (0,0) to (${W},${R}): ${total} (without obstacles: ${freeTotal})`,
      );

      H.addReadout(ctx, [
        ["Valid Paths", `${total}`, total > 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Open Grid", `${freeTotal} paths`],
        ["Puddles", `${blocked.size}`],
      ]);
      ctx.status(`DP paths to (${W},${R}) = ${total} (${blocked.size} obstacle${blocked.size === 1 ? "" : "s"})`, total > 0 ? "good" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.btn(
        "🌊 Block Center",
        () => {
          blocked = new Set(["2,2", "3,1"]);
          ctx.sfx.pop();
          render();
        },
        { className: "cb-btn-amber" },
      ),
      ctx.btn(
        "✨ Clear Puddles",
        () => {
          blocked.clear();
          ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-mint" },
      ),
    ]);

    render();
  }

  // 8. 7-12: Tournament Brackets (Knockout vs Round-Robin)
  function mountTournamentBrackets(ctx) {
    const H = helpers();
    const teams = ["🦁", "🐯", "🐻", "🦊", "🐼", "🐨", "🐸", "🐧"];
    let mode = "knockout"; // "knockout" | "roundrobin"
    let qfWinners = [0, 2, 4, 6]; // winners of (0v1, 2v3, 4v5, 6v7)
    let sfWinners = [0, 4]; // winners of qf0vqf1, qf2vqf3
    let champ = 0;

    const svg = ctx.svg("Tournament brackets comparison", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();

      ctx.shape(layer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 372,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      if (mode === "knockout") {
        ctx.shape(
          layer,
          "text",
          { x: 320, y: 40, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 },
          "Knockout Bracket: 8 Teams ⇒ 7 Eliminations (n − 1 games!)",
        );

        const r1Y = Array.from({ length: 8 }, (_, i) => 68 + i * 38);
        const qfY = [87, 163, 239, 315];
        const sfY = [125, 277];
        const chY = 201;

        // Round 1 -> QF lines
        for (let m = 0; m < 4; m++) {
          const tA = 2 * m;
          const tB = 2 * m + 1;
          ctx.shape(layer, "polyline", {
            points: `96,${r1Y[tA]} 154,${r1Y[tA]} 154,${r1Y[tB]} 96,${r1Y[tB]}`,
            fill: "none",
            stroke: "var(--cb-svg-grid)",
            "stroke-width": 2.2,
          });
          ctx.shape(layer, "line", { x1: 154, y1: qfY[m], x2: 196, y2: qfY[m], stroke: "var(--cb-svg-mint)", "stroke-width": 2.4 });

          for (const t of [tA, tB]) {
            const isWin = qfWinners[m] === t;
            const g = ctx.shape(layer, "g", { class: "cb-clickable" });
            ctx.shape(g, "rect", {
              x: 34,
              y: r1Y[t] - 16,
              width: 66,
              height: 32,
              rx: 10,
              fill: isWin ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
              stroke: isWin ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
              "stroke-width": isWin ? 2.4 : 1.4,
            });
            ctx.shape(g, "text", { x: 67, y: r1Y[t] + 6, "text-anchor": "middle", "font-size": 18 }, teams[t]);
            H.makeClickable(
              g,
              () => {
                qfWinners[m] = t;
                const sfIdx = Math.floor(m / 2);
                if (sfWinners[sfIdx] !== qfWinners[2 * sfIdx] && sfWinners[sfIdx] !== qfWinners[2 * sfIdx + 1]) {
                  sfWinners[sfIdx] = t;
                }
                if (champ !== sfWinners[0] && champ !== sfWinners[1]) champ = sfWinners[0];
                ctx.sfx.pop();
                render();
              },
              `Advance team ${t + 1}`,
              isWin,
            );
          }
        }

        // QF -> SF
        for (let s = 0; s < 2; s++) {
          const mA = 2 * s;
          const mB = 2 * s + 1;
          ctx.shape(layer, "polyline", {
            points: `262,${qfY[mA]} 308,${qfY[mA]} 308,${qfY[mB]} 262,${qfY[mB]}`,
            fill: "none",
            stroke: "var(--cb-svg-grid)",
            "stroke-width": 2.2,
          });
          ctx.shape(layer, "line", { x1: 308, y1: sfY[s], x2: 348, y2: sfY[s], stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });

          for (const m of [mA, mB]) {
            const tm = qfWinners[m];
            const isWin = sfWinners[s] === tm;
            const g = ctx.shape(layer, "g", { class: "cb-clickable" });
            ctx.shape(g, "rect", {
              x: 196,
              y: qfY[m] - 18,
              width: 68,
              height: 36,
              rx: 12,
              fill: isWin ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-panel-soft)",
              stroke: isWin ? "var(--cb-svg-blue)" : "var(--cb-svg-panel-stroke)",
              "stroke-width": isWin ? 2.4 : 1.4,
            });
            ctx.shape(g, "text", { x: 230, y: qfY[m] + 7, "text-anchor": "middle", "font-size": 20 }, teams[tm]);
            H.makeClickable(
              g,
              () => {
                sfWinners[s] = tm;
                if (champ !== sfWinners[0] && champ !== sfWinners[1]) champ = tm;
                ctx.sfx.pop();
                render();
              },
              `Advance team to semifinal`,
              isWin,
            );
          }
        }

        // SF -> Final
        ctx.shape(layer, "polyline", {
          points: `418,${sfY[0]} 464,${sfY[0]} 464,${sfY[1]} 418,${sfY[1]}`,
          fill: "none",
          stroke: "var(--cb-svg-grid)",
          "stroke-width": 2.4,
        });
        ctx.shape(layer, "line", { x1: 464, y1: chY, x2: 500, y2: chY, stroke: "var(--cb-svg-amber)", "stroke-width": 3 });

        for (let s = 0; s < 2; s++) {
          const tm = sfWinners[s];
          const isWin = champ === tm;
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x: 348,
            y: sfY[s] - 20,
            width: 72,
            height: 40,
            rx: 12,
            fill: isWin ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
            stroke: isWin ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
            "stroke-width": isWin ? 2.6 : 1.4,
          });
          ctx.shape(g, "text", { x: 384, y: sfY[s] + 8, "text-anchor": "middle", "font-size": 22 }, teams[tm]);
          H.makeClickable(
            g,
            () => {
              champ = tm;
              ctx.sfx.win();
              render();
            },
            `Crown champion`,
            isWin,
          );
        }

        // Champion Trophy box
        ctx.shape(layer, "rect", {
          x: 500,
          y: chY - 40,
          width: 100,
          height: 80,
          rx: 18,
          fill: "var(--cb-svg-amber-fill)",
          stroke: "var(--cb-svg-amber)",
          "stroke-width": 2.6,
        });
        ctx.shape(layer, "text", { x: 550, y: chY - 4, "text-anchor": "middle", "font-size": 30 }, teams[champ]);
        ctx.shape(layer, "text", { x: 550, y: chY + 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "🏆 Champ");
      } else {
        ctx.shape(
          layer,
          "text",
          { x: 320, y: 40, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 },
          `Round-Robin League: Everyone Plays Everyone ⇒ C(8,2) = ${H.comb(8, 2)} games!`,
        );

        const cx = 320;
        const cy = 205;
        const R = 132;
        const pts = Array.from({ length: 8 }, (_, i) => {
          const ang = (i * 2 * Math.PI) / 8 - Math.PI / 2;
          return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
        });
        for (let i = 0; i < 8; i++) {
          for (let j = i + 1; j < 8; j++) {
            ctx.shape(layer, "line", {
              x1: pts[i][0],
              y1: pts[i][1],
              x2: pts[j][0],
              y2: pts[j][1],
              stroke: i === champ || j === champ ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
              "stroke-width": i === champ || j === champ ? 2.6 : 1.4,
            });
          }
        }
        pts.forEach(([px, py], i) => {
          const isFocus = i === champ;
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "circle", {
            cx: px,
            cy: py,
            r: 22,
            fill: isFocus ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
            stroke: isFocus ? "var(--cb-svg-mint)" : "var(--cb-svg-blue)",
            "stroke-width": isFocus ? 3 : 2,
          });
          ctx.shape(g, "text", { x: px, y: py + 7, "text-anchor": "middle", "font-size": 21 }, teams[i]);
          H.makeClickable(
            g,
            () => {
              champ = i;
              ctx.sfx.pop();
              render();
            },
            `Highlight team ${i + 1} matches`,
          );
        });
        ctx.shape(
          layer,
          "text",
          { x: 320, y: 368, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-mint)" },
          `Each of 8 teams plays 7 games → 8×7/2 = 28 matches total!`,
        );
      }

      H.addReadout(ctx, [
        ["Teams", "8"],
        ["Knockout Games", "7 (n − 1)"],
        ["Round-Robin Games", "28 (C(8,2))"],
      ]);
      ctx.status(mode === "knockout" ? "Tap teams to advance in 7-game bracket!" : "Round-robin: 8×7/2 = 28 matches!", "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "knockout", label: "🏆 Knockout (7)" },
          { value: "roundrobin", label: "🕸️ Round-Robin (28)" },
        ],
        "knockout",
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🎲 Simulate Bracket",
        () => {
          qfWinners = [0, 1, 2, 3].map((m) => 2 * m + (Math.random() < 0.5 ? 0 : 1));
          sfWinners = [0, 1].map((s) => qfWinners[2 * s + (Math.random() < 0.5 ? 0 : 1)]);
          champ = sfWinners[Math.random() < 0.5 ? 0 : 1];
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
    ]);

    render();
  }

  const chapters = [
    {
      id: "multiplication-tree",
      tier: "7-12",
      icon: "🌳",
      title: "Multiplication Decision Trees",
      prompt: "Tap branches or toggle stage sizes to watch the decision tree multiply leaves!",
      speech: {
        en: "Multiply the number of branches at each stage to count every leaf at the end of the tree!",
        fr: "Multiplie les choix à chaque étape de l'arbre pour compter toutes les feuilles !",
        zh: "把树状图每一层的分支数相乘，就能直接算出末端的全部组合数！",
        yue: "將樹狀圖每一層嘅分支數相乘，就可以直接計出最尾有幾多種組合！",
      },
      biggerIdea: {
        summary: "When each choice splits into b₂ new twigs, and each twig splits into b₃ leaves, total paths multiply smoothly from left to right.",
        formula: "Total outcomes = b₁ × b₂ × b₃",
        note: "Click any circle along the tree to trace one highlighted path.",
      },
      mount: (ctx) => mountMultiplicationTree(helpers().wrapCtx(ctx)),
    },
    {
      id: "factorial-lineup",
      tier: "7-12",
      icon: "🐾",
      title: "Animal Lineup n!",
      prompt: "Drag or tap animal friends to swap spots and discover every lineup!",
      speech: {
        en: "Swap the animal friends in line! Watch how choices shrink from n down to one.",
        fr: "Échange les amis animaux dans la file pour trouver toutes les n factorielle façons !",
        zh: "交换小动物的排队位置，找出全部 n 的阶乘种排法！",
        yue: "調換小動物嘅排隊次序，搵出全部 n 階乘種排法！",
      },
      biggerIdea: {
        summary: "Whoever stands first has all n spots open, the next friend picks from n−1 spots, and so on until the last friend slips into the one spot left.",
        formula: "n! = n × (n − 1) × … × 2 × 1   (3! = 6,  4! = 24)",
        note: "Factorial n! grows explosively: 10! is already over 3.6 million lineups.",
      },
      mount: (ctx) => mountFactorialLineup(helpers().wrapCtx(ctx)),
    },
    {
      id: "pigeonhole-socks",
      tier: "7-12",
      icon: "🧦",
      title: "Pigeonhole Socks",
      prompt: "Drag the sock handle or tap drawers in the dark until a matching pair is forced!",
      speech: {
        en: "If you have three sock colors and pull four socks in the dark, a matching pair is guaranteed!",
        fr: "Avec c couleurs, tirer c plus une chaussettes garantit toujours une paire !",
        zh: "如果有c种颜色的袜子，盲摸c加1只就一定会凑成一双！",
        yue: "如果有c種顏色嘅襪，喺黑盒抽出c加1隻就一定配成一對！",
      },
      biggerIdea: {
        summary: "Even if the universe tries its hardest to give you one of every color, the very next sock has nowhere new to hide—it has to make a pair!",
        formula: "k > c  ⇒  at least one color has ≥ ⌈k/c⌉ ≥ 2 socks",
        note: "Dirichlet's Pigeonhole Principle proves existence without knowing which specific color matched.",
      },
      mount: (ctx) => mountPigeonholeSocks(helpers().wrapCtx(ctx)),
    },
    {
      id: "stars-and-bars",
      tier: "7-12",
      icon: "🍬",
      title: "Stars & Bars Candy Dividers",
      prompt: "Slide the divider bars between candies to split n sweets into k jars!",
      speech: {
        en: "Slide the bars between the candies! Each bar arrangement splits n candies across k jars.",
        fr: "Glisse les barres entre les bonbons pour partager n étoiles dans k bocaux !",
        zh: "拖动隔板把 n 颗糖果分进 k 个罐子，这就是隔板法组合公式！",
        yue: "拉動分隔棒將 n 粒糖分入 k 個樽，呢個就係隔板法組合公式！",
      },
      biggerIdea: {
        summary: "Line up n candies and k−1 wooden dividers in a row. Wherever you drop the dividers instantly decides how many sweets land in each jar!",
        formula: "x₁ + … + x_k = n (x_i ≥ 0): C(n+k−1, k−1)  |  (x_i ≥ 1): C(n−1, k−1)",
        note: "Stars and Bars turns integer composition equations into choosing divider slots along a line.",
      },
      mount: (ctx) => mountStarsAndBars(helpers().wrapCtx(ctx)),
    },
    {
      id: "inclusion-exclusion-venn",
      tier: "7-12",
      icon: "⭕",
      title: "Inclusion-Exclusion Venn",
      prompt: "Drag the ↔ overlap handle and tap tokens to stop double-counting!",
      speech: {
        en: "Drag the circles together! Subtract the overlap so shared tokens are only counted once.",
        fr: "Rapproche les cercles et soustrais l'intersection pour ne compter chaque jeton qu'une fois !",
        zh: "把圆圈拉近重叠，减去交集就能避免重复计数！",
        yue: "將圓圈拉近重疊，減去重疊部分就唔會重複數啦！",
      },
      biggerIdea: {
        summary: "Adding Circle A and Circle B counts every token sitting in the middle overlap twice—so Inclusion-Exclusion gently takes the overlap back out once.",
        formula: "|A∪B| = |A|+|B|−|A∩B|   |   |A∪B∪C| = ∑|A| − ∑|A∩B| + |A∩B∩C|",
        note: "For 3 sets, subtracting pairwise overlaps removes the triple center 3 times after adding it 3 times—so +|A∩B∩C| restores it!",
      },
      mount: (ctx) => mountInclusionExclusionVenn(helpers().wrapCtx(ctx)),
    },
    {
      id: "derangements-hat-swap",
      tier: "7-12",
      icon: "🎩",
      title: "Derangements !n & Secret Santa",
      prompt: "Swap hats between guests until NO guest wears their own hat back!",
      speech: {
        en: "Swap the guests' hats so nobody gets their own hat! Watch the ratio approach one over e.",
        fr: "Échange les chapeaux pour que personne ne retrouve le sien : le rapport tend vers 1 sur e !",
        zh: "交换客人的帽子，让每个人都拿不到自己的帽子，比例会逼近 e 分之一！",
        yue: "調換客人嘅帽，令到無人戴返自己頂帽，比例會接近 e 分之一！",
      },
      biggerIdea: {
        summary: "Imagine Secret Santa names tossed in a hat. A derangement is a scramble with zero self-matches—and roughly 36.8% of scrambles pull it off!",
        formula: "!n = n! ∑_{k=0}^n (−1)^k / k!   ⇒   lim (!n / n!) = 1/e ≈ 36.79%",
        note: "Derived directly by Inclusion-Exclusion over fixed-point sets F_i = {guest i keeps hat i}.",
      },
      mount: (ctx) => mountDerangementsHatSwap(helpers().wrapCtx(ctx)),
    },
    {
      id: "lattice-grid-walks",
      tier: "7-12",
      icon: "🗺️",
      title: "Lattice Grid Walks & Obstacles",
      prompt: "Tap grid corners to add or clear puddles and watch DP route counts update live!",
      speech: {
        en: "Tap corners to block paths with puddles, and watch every corner add the path counts from its left and bottom neighbors!",
        fr: "Ajoute ou enlève des flaques sur la grille et regarde le nombre de chemins se recalculer !",
        zh: "点击网格交叉点设置或清除水坑障碍，看看每个路口的路径数如何由下方和左方相加得到！",
        yue: "撳格仔路口加或者清走水氹障礙，睇下每個路口點樣將左邊同下邊路徑數加埋！",
      },
      biggerIdea: {
        summary: "When puddles block some corners, Pascal's shortcut still works locally: every open corner adds only the ways coming from left and below, setting blocked spots to 0.",
        formula: "W(x, y) = 0 if blocked, else W(x−1, y) + W(x, y−1)",
        note: "Dynamic programming solves obstacle grids in O(W·R) steps without listing every path.",
      },
      mount: (ctx) => mountLatticeGridWalks(helpers().wrapCtx(ctx)),
    },
    {
      id: "tournament-brackets",
      tier: "7-12",
      icon: "🏆",
      title: "Knockout vs Round-Robin Brackets",
      prompt: "Tap teams to crown winners and compare n−1 knockout games vs C(n,2) round-robin!",
      speech: {
        en: "Every knockout match eliminates one team, so eight teams need just seven games—while round-robin needs twenty-eight!",
        fr: "Chaque match éliminatoire sort une équipe : 7 matchs suffisent contre 28 en championnat !",
        zh: "淘汰赛每场淘汰一支队伍，所以8队只需要7场；而单循环赛每两队都交手，需要28场！",
        yue: "淘汰賽每場淘汰一隊，所以8隊只需7場；單循環賽每對都要對賽，需要28場！",
      },
      biggerIdea: {
        summary: "You don't need to count rounds to count knockout games! Every game produces one loser, and 7 teams must lose to leave 1 champion.",
        formula: "Knockout = n − 1 = 7   vs   Round-Robin = C(n, 2) = 28",
        note: "Bijective thinking turns a multi-round bracket sum (4+2+1) into a single subtraction (8−1).",
      },
      mount: (ctx) => mountTournamentBrackets(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("combinatorics", "u2-counting-principles", chapters);
})();
