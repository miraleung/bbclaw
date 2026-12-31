/* Combinatorics · Outfit Factory — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    const origStatus = ctx.status;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--cb-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    ctx.status = (msg, tone) => {
      const s = String(msg ?? "");
      origStatus(s.length <= 56 ? s : s.slice(0, 55) + "…", tone);
    };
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
    const row = ctx.E("div", { class: "cb-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function makeClickable(node, onActivate, ariaLabel, pressed = null) {
    if (ariaLabel) node.setAttribute("aria-label", ariaLabel);
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    if (pressed !== null) node.setAttribute("aria-pressed", String(Boolean(pressed)));
    node.onclick = (e) => {
      e.stopPropagation();
      onActivate(e);
    };
    node.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onActivate(e);
      }
    };
    return node;
  }

  function fact(n) {
    const k = Math.max(0, Math.min(12, Math.trunc(n)));
    let res = 1;
    for (let i = 2; i <= k; i++) res *= i;
    return res;
  }

  function comb(n, k) {
    const nn = Math.trunc(n);
    const kk = Math.trunc(k);
    if (kk < 0 || kk > nn || nn < 0) return 0;
    const r = Math.min(kk, nn - kk);
    let num = 1;
    for (let i = 1; i <= r; i++) {
      num = (num * (nn - r + i)) / i;
    }
    return Math.round(num);
  }

  function perm(n, k) {
    const nn = Math.trunc(n);
    const kk = Math.trunc(k);
    if (kk < 0 || kk > nn || nn < 0) return 0;
    let res = 1;
    for (let i = 0; i < kk; i++) res *= nn - i;
    return res;
  }

  function derangement(n) {
    if (n <= 0) return 1;
    if (n === 1) return 0;
    let d0 = 1,
      d1 = 0;
    for (let i = 2; i <= n; i++) {
      const next = (i - 1) * (d0 + d1);
      d0 = d1;
      d1 = next;
    }
    return d1;
  }

  // 1. 3-6: Outfit Product Grid (hats × shirts)
  function mountOutfitProductGrid(ctx) {
    let hats = 2;
    let shirts = 3;
    let found = new Set();

    const hatList = [
      { icon: "🧢", name: "Cap" },
      { icon: "🎩", name: "Top Hat" },
      { icon: "👑", name: "Crown" },
    ];
    const shirtList = [
      { name: "Sky", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { name: "Amber", fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
      { name: "Mint", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
      { name: "Violet", fill: "var(--cb-svg-violet-fill)", stroke: "var(--cb-svg-violet)" },
    ];

    const svg = ctx.svg("Outfit product grid", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function render() {
      stageLayer.replaceChildren();
      const total = hats * shirts;

      // Grid box geometry
      const gx = 108;
      const gy = 74;
      const gw = 504;
      const gh = 248;
      const gap = 10;
      const cellW = (gw - gap * (shirts - 1)) / shirts;
      const cellH = (gh - gap * (hats - 1)) / hats;

      // Top shirt headers
      for (let c = 0; c < shirts; c++) {
        const cx = gx + c * (cellW + gap) + cellW / 2;
        const sh = shirtList[c];
        ctx.shape(stageLayer, "rect", {
          x: cx - 34,
          y: 18,
          width: 68,
          height: 44,
          rx: 14,
          fill: sh.fill,
          stroke: sh.stroke,
          "stroke-width": 2,
        });
        ctx.shape(stageLayer, "text", { x: cx, y: 47, "text-anchor": "middle", "font-size": 22 }, "👕");
      }

      // Left hat headers + outfit cells
      for (let r = 0; r < hats; r++) {
        const cy = gy + r * (cellH + gap) + cellH / 2;
        const ht = hatList[r];
        ctx.shape(stageLayer, "rect", {
          x: 24,
          y: cy - 26,
          width: 68,
          height: 52,
          rx: 14,
          fill: "var(--cb-svg-panel)",
          stroke: "var(--cb-svg-panel-stroke)",
          "stroke-width": 1.8,
        });
        ctx.shape(stageLayer, "text", { x: 58, y: cy + 8, "text-anchor": "middle", "font-size": 24 }, ht.icon);

        for (let c = 0; c < shirts; c++) {
          const x = gx + c * (cellW + gap);
          const y = gy + r * (cellH + gap);
          const key = `${r},${c}`;
          const isFound = found.has(key);
          const sh = shirtList[c];

          const card = ctx.shape(stageLayer, "g", { class: "outfit-card" });
          ctx.shape(card, "rect", {
            x,
            y,
            width: cellW,
            height: cellH,
            rx: 16,
            fill: isFound ? sh.fill : "var(--cb-svg-panel)",
            stroke: isFound ? sh.stroke : "var(--cb-svg-panel-stroke)",
            "stroke-width": isFound ? 3 : 1.8,
            "stroke-dasharray": isFound ? null : "6 4",
          });
          ctx.shape(
            card,
            "text",
            { x: x + cellW * 0.34, y: y + cellH * 0.56, "text-anchor": "middle", "font-size": hats === 3 ? 22 : 26 },
            ht.icon,
          );
          ctx.shape(
            card,
            "text",
            { x: x + cellW * 0.68, y: y + cellH * 0.56, "text-anchor": "middle", "font-size": hats === 3 ? 22 : 26 },
            "👕",
          );
          ctx.shape(
            card,
            "text",
            {
              x: x + cellW / 2,
              y: y + cellH - 10,
              "text-anchor": "middle",
              "font-size": 11.5,
              "font-weight": 800,
              fill: isFound ? "var(--cb-svg-ink)" : "var(--cb-svg-muted)",
            },
            isFound ? `✓ ${sh.name}` : "Tap!",
          );

          makeClickable(
            card,
            () => {
              if (found.has(key)) {
                found.delete(key);
                ctx.sfx.pop();
              } else {
                found.add(key);
                if (found.size === total) ctx.sfx.win();
                else ctx.sfx.pop();
              }
              render();
            },
            `${ht.name} with ${sh.name} shirt`,
            isFound,
          );
        }
      }

      // Bottom celebration / progress bar
      const complete = found.size === total;
      ctx.shape(stageLayer, "rect", {
        x: 24,
        y: 338,
        width: 588,
        height: 44,
        rx: 16,
        fill: complete ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.5 : 1.6,
      });
      const fillW = total > 0 ? Math.round((found.size / total) * 588) : 0;
      if (fillW > 12 && !complete) {
        ctx.shape(stageLayer, "rect", {
          x: 24,
          y: 338,
          width: fillW,
          height: 44,
          rx: 16,
          fill: "var(--cb-svg-mint-fill)",
        });
      }
      ctx.shape(
        stageLayer,
        "text",
        {
          x: 318,
          y: 366,
          "text-anchor": "middle",
          "font-size": 16,
          "font-weight": 800,
          fill: complete ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-ink)",
        },
        complete
          ? `🌟 Find all! ${hats} × ${shirts} = ${total} sunny outfits!`
          : `Collected ${found.size} / ${total} outfits (${hats} hats × ${shirts} shirts)`,
      );

      addReadout(ctx, [
        ["Hats × Shirts", `${hats} × ${shirts}`],
        ["Outfits Found", `${found.size} / ${total}`, complete ? "var(--cb-svg-mint)" : null],
        ["Grid Total", `${total} pairs`],
      ]);
      ctx.status(
        complete ? `🌟 Found all ${total}/${total} outfits!` : `${found.size}/${total} outfits found — tap each pair!`,
        complete ? "good" : "",
      );
    }

    const gridChip = ctx.chipGroup(
      [
        { value: "2x3", label: "2×3 (6)" },
        { value: "3x3", label: "3×3 (9)" },
        { value: "3x4", label: "3×4 (12)" },
      ],
      "2x3",
      (v) => {
        const [h, s] = v.split("x").map(Number);
        hats = h;
        shirts = s;
        found.clear();
        render();
      },
    );
    ctrlRow(ctx, [gridChip]);
    ctrlRow(ctx, [
      ctx.btn(
        "🌟 Find all!",
        () => {
          for (let r = 0; r < hats; r++) for (let c = 0; c < shirts; c++) found.add(`${r},${c}`);
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Reset", () => {
        found.clear();
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2. 3-6: Cone Order vs Scoop Bowl
  function mountIceCreamTower(ctx) {
    const flavors = [
      { id: "S", icon: "🍓", name: "Berry", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
      { id: "C", icon: "🍫", name: "Choco", fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
      { id: "V", icon: "🍦", name: "Cream", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { id: "L", icon: "🍋", name: "Lemon", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
    ];
    let mode = "cone"; // "cone" (ordered P(4,2)=12) | "bowl" (unordered C(4,2)=6)
    let scoops = [];
    let collectedCones = new Map();
    let collectedBowls = new Map();
    let duplicateNotice = "";

    const svg = ctx.svg("Cone order versus scoop bowl", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function activeMap() {
      return mode === "cone" ? collectedCones : collectedBowls;
    }

    function totalPossible() {
      return mode === "cone" ? perm(4, 2) : comb(4, 2);
    }

    function makeKey(pair) {
      if (mode === "cone") return pair.join("-");
      return [...pair].sort().join("+");
    }

    function serveCurrent() {
      if (scoops.length < 2) return;
      const key = makeKey(scoops);
      const map = activeMap();
      if (map.has(key)) {
        duplicateNotice =
          mode === "bowl"
            ? `Same bowl! {${scoops.map((i) => flavors[i].icon).join(",")}} ignores order`
            : `Already served ${scoops.map((i) => flavors[i].icon).join("-")}!`;
        ctx.sfx.whoosh();
      } else {
        map.set(key, [...scoops]);
        duplicateNotice = "";
        if (map.size === totalPossible()) ctx.sfx.win();
        else ctx.sfx.chime();
      }
      scoops = [];
      render();
    }

    function addScoop(idx) {
      if (scoops.length >= 2) scoops = [idx];
      else if (scoops.includes(idx)) {
        duplicateNotice = "Pick 2 different flavors!";
        ctx.sfx.whoosh();
        render();
        return;
      } else {
        scoops.push(idx);
      }
      duplicateNotice = "";
      ctx.sfx.pop();
      if (scoops.length === 2) {
        // Let learner either see the 2-scoop build or click Serve; auto-highlight Serve
      }
      render();
    }

    function render() {
      stageLayer.replaceChildren();
      const map = activeMap();
      const target = totalPossible();

      // Left builder panel
      ctx.shape(stageLayer, "rect", {
        x: 16,
        y: 16,
        width: 266,
        height: 368,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 149, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        mode === "cone" ? "🍦 Cone: Order Matters!" : "🥣 Bowl: Order Doesn't Matter!",
      );

      // 4 clickable flavor scoops
      flavors.forEach((f, idx) => {
        const fx = 28 + idx * 61;
        const picked = scoops.includes(idx);
        const btn = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
        ctx.shape(btn, "rect", {
          x: fx,
          y: 56,
          width: 56,
          height: 54,
          rx: 14,
          fill: picked ? f.fill : "var(--cb-svg-panel-soft)",
          stroke: picked ? f.stroke : "var(--cb-svg-panel-stroke)",
          "stroke-width": picked ? 2.8 : 1.5,
        });
        ctx.shape(btn, "text", { x: fx + 28, y: 88, "text-anchor": "middle", "font-size": 24 }, f.icon);
        ctx.shape(
          btn,
          "text",
          { x: fx + 28, y: 105, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "var(--cb-svg-muted)" },
          f.name,
        );
        makeClickable(btn, () => addScoop(idx), `Add ${f.name} scoop`, picked);
      });

      // Visual cone or bowl in center-left
      if (mode === "cone") {
        // Waffle cone
        ctx.shape(stageLayer, "polygon", {
          points: "115,244 183,244 149,314",
          fill: "var(--cb-svg-amber-fill)",
          stroke: "var(--cb-svg-amber)",
          "stroke-width": 2.4,
        });
        // Bottom scoop = scoop[0], Top scoop = scoop[1]
        for (let i = 0; i < 2; i++) {
          const cy = i === 0 ? 222 : 174;
          if (scoops[i] !== undefined) {
            const f = flavors[scoops[i]];
            ctx.shape(stageLayer, "circle", {
              cx: 149,
              cy,
              r: 27,
              fill: f.fill,
              stroke: f.stroke,
              "stroke-width": 2.4,
            });
            ctx.shape(stageLayer, "text", { x: 149, y: cy + 8, "text-anchor": "middle", "font-size": 24 }, f.icon);
            ctx.shape(
              stageLayer,
              "text",
              { x: 96, y: cy + 4, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--cb-svg-muted)" },
              i === 0 ? "1st" : "2nd",
            );
          } else {
            ctx.shape(stageLayer, "circle", {
              cx: 149,
              cy,
              r: 25,
              fill: "none",
              stroke: "var(--cb-svg-grid)",
              "stroke-width": 2,
              "stroke-dasharray": "5 4",
            });
          }
        }
      } else {
        // Bowl
        ctx.shape(stageLayer, "path", {
          d: "M84 226 H214 C210 278 182 296 149 296 C116 296 88 278 84 226 Z",
          fill: "var(--cb-svg-blue-fill)",
          stroke: "var(--cb-svg-blue)",
          "stroke-width": 2.4,
        });
        for (let i = 0; i < 2; i++) {
          const cx = i === 0 ? 123 : 175;
          const cy = 204;
          if (scoops[i] !== undefined) {
            const f = flavors[scoops[i]];
            ctx.shape(stageLayer, "circle", {
              cx,
              cy,
              r: 25,
              fill: f.fill,
              stroke: f.stroke,
              "stroke-width": 2.4,
            });
            ctx.shape(stageLayer, "text", { x: cx, y: cy + 8, "text-anchor": "middle", "font-size": 23 }, f.icon);
          } else {
            ctx.shape(stageLayer, "circle", {
              cx,
              cy,
              r: 23,
              fill: "none",
              stroke: "var(--cb-svg-grid)",
              "stroke-width": 2,
              "stroke-dasharray": "5 4",
            });
          }
        }
      }

      // Serve & Collect button on stage
      const canServe = scoops.length === 2;
      const serveG = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
      ctx.shape(serveG, "rect", {
        x: 36,
        y: 326,
        width: 226,
        height: 44,
        rx: 22,
        fill: canServe ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
        stroke: canServe ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": canServe ? 2.5 : 1.5,
      });
      ctx.shape(
        serveG,
        "text",
        {
          x: 149,
          y: 353,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: canServe ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-muted)",
        },
        canServe ? "✓ Serve & Collect!" : `Pick ${2 - scoops.length} more scoop`,
      );
      makeClickable(serveG, serveCurrent, "Serve and collect treat");

      // Right shelf panel
      ctx.shape(stageLayer, "rect", {
        x: 296,
        y: 16,
        width: 328,
        height: 368,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 460, y: 42, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 },
        `${mode === "cone" ? "Cones" : "Bowls"} Collected: ${map.size} / ${target}`,
      );
      ctx.shape(
        stageLayer,
        "text",
        {
          x: 460,
          y: 62,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 700,
          fill: duplicateNotice ? "var(--cb-svg-coral)" : "var(--cb-svg-muted)",
        },
        duplicateNotice || (mode === "cone" ? "🍓-🍫 ≠ 🍫-🍓 (top vs bottom counts!)" : "{🍓,🍫} = {🍫,🍓} (order ignored!)"),
      );

      // Display collected items in 3 cols × 4 rows
      const cols = 3;
      const entries = [...map.entries()];
      for (let slot = 0; slot < target; slot++) {
        const col = slot % cols;
        const row = Math.floor(slot / cols);
        const bx = 312 + col * 100;
        const by = 78 + row * 72;
        const entry = entries[slot];
        ctx.shape(stageLayer, "rect", {
          x: bx,
          y: by,
          width: 92,
          height: 60,
          rx: 14,
          fill: entry ? (mode === "cone" ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-blue-fill)") : "var(--cb-svg-panel-soft)",
          stroke: entry ? (mode === "cone" ? "var(--cb-svg-amber)" : "var(--cb-svg-blue)") : "var(--cb-svg-grid)",
          "stroke-width": entry ? 2 : 1.4,
          "stroke-dasharray": entry ? null : "4 3",
        });
        if (entry) {
          const [, pair] = entry;
          ctx.shape(
            stageLayer,
            "text",
            { x: bx + 46, y: by + 32, "text-anchor": "middle", "font-size": 21 },
            `${flavors[pair[0]].icon}${mode === "cone" ? "▸" : "+"}${flavors[pair[1]].icon}`,
          );
          ctx.shape(
            stageLayer,
            "text",
            { x: bx + 46, y: by + 51, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--cb-svg-muted)" },
            mode === "cone" ? "Order #" + (slot + 1) : "Set #" + (slot + 1),
          );
        } else {
          ctx.shape(
            stageLayer,
            "text",
            { x: bx + 46, y: by + 35, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" },
            "?",
          );
        }
      }

      const done = map.size === target;
      addReadout(ctx, [
        ["Mode", mode === "cone" ? "Cone (Ordered)" : "Bowl (Unordered)"],
        ["Collected", `${map.size} / ${target}`, done ? "var(--cb-svg-mint)" : null],
        ["Compare", `12 cones vs 6 bowls`],
      ]);
      ctx.status(
        done
          ? `🌟 All ${target} ${mode === "cone" ? "cones" : "bowls"} collected!`
          : duplicateNotice || `Tap 2 flavors, then Serve (${map.size}/${target})`,
        done ? "good" : duplicateNotice ? "warn" : "",
      );
    }

    const modeChip = ctx.chipGroup(
      [
        { value: "cone", icon: "🍦", label: "Cone (Order)" },
        { value: "bowl", icon: "🥣", label: "Bowl (Set)" },
      ],
      "cone",
      (v) => {
        mode = v;
        scoops = [];
        duplicateNotice = "";
        render();
      },
    );
    ctrlRow(ctx, [modeChip]);
    ctrlRow(ctx, [
      ctx.btn("✓ Serve", serveCurrent, { className: "cb-btn-mint" }),
      ctx.btn("Clear Scoops", () => {
        scoops = [];
        duplicateNotice = "";
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Reset", () => {
        scoops = [];
        activeMap().clear();
        duplicateNotice = "";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 3. 7-12: Animal Lineup n!
  function mountFactorialLineup(ctx) {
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
        if (found.size === fact(n)) ctx.sfx.win();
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
      const total = fact(n);
      const complete = found.size === total;

      // Top lineup card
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

        // Spot label (n-i choices)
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
            } else {
              swapSpots(selectedSpot, i);
            }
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

      // Bottom shelf of discovered lineups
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
          makeClickable(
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

      addReadout(ctx, [
        ["Friends (n)", `${n}`],
        ["Formula", `${n}! = ${total}`],
        ["Discovered", `${found.size} / ${total}`, complete ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(
        complete ? `🌟 Found all ${total} lineups (${n}!)!` : `Lineups found: ${found.size}/${total} — swap friends!`,
        complete ? "good" : "",
      );
    }

    const nChip = ctx.chipGroup(
      [
        { value: "3", label: "3 Friends (3!=6)" },
        { value: "4", label: "4 Friends (4!=24)" },
      ],
      "3",
      (v) => {
        resetN(Number(v));
      },
    );
    ctrlRow(ctx, [nChip]);
    ctrlRow(ctx, [
      ctx.btn(
        "🔀 New Swap",
        () => {
          // Find an undiscovered permutation if any, else shuffle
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

  // 4. 7-12: Pigeonhole Socks
  function mountPigeonholeSocks(ctx) {
    const colors = [
      { id: 0, name: "Coral", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
      { id: 1, name: "Sky", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { id: 2, name: "Mint", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
    ];
    let c = 3; // 2 or 3 colors (pigeonholes)
    let k = 1; // 1..8 socks drawn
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
      for (let i = 0; i < k; i++) {
        counts[i % c]++;
      }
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

      // Left Mystery Drawer + k slider track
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
      ctx.shape(
        baseLayer,
        "text",
        { x: 125, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        "Dark Sock Bin",
      );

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
      makeClickable(
        bag,
        () => {
          applyWorstCase(k < 8 ? k + 1 : 1);
          if (k === c + 1) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        },
        "Draw another sock",
      );

      ctx.shape(
        baseLayer,
        "text",
        { x: 125, y: 202, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 },
        `Socks Drawn: k = ${k}`,
      );
      ctx.shape(
        baseLayer,
        "text",
        { x: 125, y: 222, "text-anchor": "middle", "font-size": 11.5, fill: "var(--cb-svg-muted)" },
        `Drag handle (1 to 8)`,
      );

      // Track line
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
      moveHandle(kHandle, hx, trackY);

      // Right Pigeonhole Drawers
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
        ctx.shape(
          drawer,
          "text",
          { x: dx + dw / 2, y: 42, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 },
          `${col.name}`,
        );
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

        // Draw up to 8 socks neatly inside the drawer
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

        makeClickable(drawer, () => dropIntoDrawer(i), `Drop sock into ${col.name} drawer`);
      }

      // Bottom Pigeonhole Proof Bar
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

      addReadout(ctx, [
        ["Colors (holes)", `${c}`],
        ["Socks (pigeons)", `${k}`],
        ["Pair Forced?", guaranteed ? `Yes (k ≥ ${c + 1})` : `Not yet (need ${c + 1})`, guaranteed ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(
        guaranteed
          ? `🌟 ${k} socks in ${c} colors forces a match!`
          : `Pigeons: ${k} socks · Holes: ${c} colors (need ${c + 1})`,
        guaranteed ? "good" : "",
      );
    }

    const cChip = ctx.chipGroup(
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
    );
    ctrlRow(ctx, [cChip]);
    ctrlRow(ctx, [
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

  // 5. hs: Permutations vs Choose nCr
  function mountChooseCommittee(ctx) {
    const people = ["A", "B", "C", "D", "E", "F"];
    let n = 5;
    let k = 2;
    let collapsed = true; // false = P(n,k), true = C(n,k)
    let showSymmetry = false;
    let chosen = new Set([0, 1]);

    const svg = ctx.svg("Permutations versus Combinations nCr", "0 0 640 400");
    ctx.stage.append(svg);
    const baseLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const kX0 = 330;
    const kX1 = 590;
    const kY = 58;

    function syncChosenToK(targetK) {
      k = clamp(Math.round(targetK), 0, n);
      while (chosen.size > k) {
        const last = [...chosen].pop();
        chosen.delete(last);
      }
      for (let i = 0; i < n && chosen.size < k; i++) {
        if (!chosen.has(i)) chosen.add(i);
      }
    }

    const kHandle = ctx.handle(handleLayer, kX0, kY, {
      color: "var(--cb-svg-blue)",
      r: 13,
      hitR: 24,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag k committee size" },
      onDrag: {
        onMove: (px) => {
          const t = clamp((px - kX0) / (kX1 - kX0), 0, 1);
          const nextK = clamp(Math.round(t * n), 0, n);
          if (nextK !== k) {
            syncChosenToK(nextK);
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function enumerateSubsets(nn, kk) {
      const res = [];
      function bt(start, cur) {
        if (cur.length === kk) {
          res.push([...cur]);
          return;
        }
        for (let i = start; i < nn; i++) {
          cur.push(i);
          bt(i + 1, cur);
          cur.pop();
        }
      }
      bt(0, []);
      return res;
    }

    function render() {
      baseLayer.replaceChildren();
      const pVal = perm(n, k);
      const kFact = fact(k);
      const cVal = comb(n, k);
      const cSym = comb(n, n - k);

      // Top bar: Players + k slider
      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 88,
        rx: 18,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      ctx.shape(
        baseLayer,
        "text",
        { x: 32, y: 36, "text-anchor": "start", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-muted)" },
        `Tap teammates (n = ${n})`,
      );

      for (let i = 0; i < n; i++) {
        const px = 34 + i * 44;
        const isIn = chosen.has(i);
        const g = ctx.shape(baseLayer, "g", { class: "cb-clickable" });
        ctx.shape(g, "circle", {
          cx: px + 18,
          cy: 68,
          r: 18,
          fill: isIn ? "var(--cb-svg-mint-fill)" : showSymmetry ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isIn ? "var(--cb-svg-mint)" : showSymmetry ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": isIn || showSymmetry ? 2.4 : 1.4,
        });
        ctx.shape(g, "text", { x: px + 18, y: 73, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, people[i]);
        makeClickable(
          g,
          () => {
            if (chosen.has(i)) chosen.delete(i);
            else chosen.add(i);
            k = chosen.size;
            ctx.sfx.pop();
            render();
          },
          `Toggle player ${people[i]}`,
          isIn,
        );
      }

      // k slider track on top right
      ctx.shape(
        baseLayer,
        "text",
        { x: (kX0 + kX1) / 2, y: 36, "text-anchor": "middle", "font-size": 13, "font-weight": 800 },
        `Choose k = ${k} (Bench n−k = ${n - k})`,
      );
      ctx.shape(baseLayer, "line", {
        x1: kX0,
        y1: kY,
        x2: kX1,
        y2: kY,
        stroke: "var(--cb-svg-grid)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      moveHandle(kHandle, kX0 + (n > 0 ? (k / n) * (kX1 - kX0) : 0), kY);

      // Middle: P(n,k) vs C(n,k) visual buckets
      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 112,
        width: 608,
        height: 194,
        rx: 18,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const subsets = enumerateSubsets(n, k);
      const maxShow = 10;
      const shown = subsets.slice(0, maxShow);
      const cols = Math.min(5, Math.max(1, shown.length));
      const boxW = shown.length <= 3 ? 172 : 112;
      const boxGap = 8;
      const bxStart = 320 - (cols * boxW + (cols - 1) * boxGap) / 2;

      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 136, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        collapsed
          ? `Collapsed ${k}! identical orders → C(${n},${k}) = ${cVal} teams`
          : `Expanded: ${cVal} teams × ${k}! (${kFact}) orders = P(${n},${k}) = ${pVal}`,
      );

      shown.forEach((sub, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const bx = bxStart + col * (boxW + boxGap);
        const by = 148 + row * 68;
        const matchesUser = sub.length === chosen.size && sub.every((x) => chosen.has(x));
        const teamStr = sub.length ? sub.map((x) => people[x]).join("") : "∅";
        const benchStr = people
          .slice(0, n)
          .filter((_, idxP) => !sub.includes(idxP))
          .join("");

        ctx.shape(baseLayer, "rect", {
          x: bx,
          y: by,
          width: boxW,
          height: 58,
          rx: 12,
          fill: matchesUser ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: matchesUser ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": matchesUser ? 2.4 : 1.4,
        });
        ctx.shape(
          baseLayer,
          "text",
          { x: bx + boxW / 2, y: by + 25, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
          collapsed ? `{${teamStr}}` : `${teamStr} (×${kFact})`,
        );
        ctx.shape(
          baseLayer,
          "text",
          {
            x: bx + boxW / 2,
            y: by + 45,
            "text-anchor": "middle",
            "font-size": 11,
            "font-weight": 700,
            fill: showSymmetry ? "var(--cb-svg-amber-ink)" : "var(--cb-svg-muted)",
          },
          showSymmetry ? `out: {${benchStr || "∅"}}` : collapsed ? `1 team` : `${kFact} orders`,
        );
      });

      if (subsets.length > maxShow) {
        ctx.shape(
          baseLayer,
          "text",
          { x: 320, y: 296, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-muted)" },
          `Showing ${maxShow} of ${cVal} teams (${pVal} total ordered lineups)`,
        );
      }

      // Bottom formula comparison
      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 316,
        width: 608,
        height: 68,
        rx: 18,
        fill: showSymmetry ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-blue-fill)",
        stroke: showSymmetry ? "var(--cb-svg-amber)" : "var(--cb-svg-blue)",
        "stroke-width": 2,
      });
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 344, "text-anchor": "middle", "font-size": 15, "font-weight": 800 },
        `P(${n},${k}) = ${pVal}   ÷   ${k}! (${kFact})   =   C(${n},${k}) = ${cVal}`,
      );
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 368, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        `Symmetry: picking ${k} in = leaving ${n - k} out ⇒ C(${n},${k}) = C(${n},${n - k}) = ${cSym}`,
      );

      addReadout(ctx, [
        [`P(${n}, ${k})`, `${pVal}`],
        [`Divide by ${k}!`, `÷ ${kFact}`],
        [`C(${n}, ${k}) = C(${n}, ${n - k})`, `${cVal}`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`C(${n},${k}) = P(${n},${k})/${k}! = ${cVal} (= C(${n},${n - k}))`, "good");
    }

    const nChip = ctx.chipGroup(
      [
        { value: "4", label: "n = 4" },
        { value: "5", label: "n = 5" },
        { value: "6", label: "n = 6" },
      ],
      "5",
      (v) => {
        n = Number(v);
        syncChosenToK(Math.min(k, n));
        render();
      },
    );
    ctrlRow(ctx, [nChip]);

    let collapseBtn, symBtn;
    collapseBtn = ctx.btn(
      "Collapse k! Orders",
      () => {
        collapsed = !collapsed;
        collapseBtn.setAttribute("aria-pressed", String(collapsed));
        collapseBtn.classList.toggle("is-active", collapsed);
        ctx.sfx.whoosh();
        render();
      },
      { pressed: true, active: true, className: "cb-btn-mint" },
    );
    symBtn = ctx.btn(
      "Symmetry C(n,n−k)",
      () => {
        showSymmetry = !showSymmetry;
        symBtn.setAttribute("aria-pressed", String(showSymmetry));
        symBtn.classList.toggle("is-active", showSymmetry);
        ctx.sfx.chime();
        render();
      },
      { pressed: false, className: "cb-btn-amber" },
    );
    ctrlRow(ctx, [collapseBtn, symBtn]);

    render();
  }

  // 6. hs: Pascal's Triangle & Grid Paths
  function mountPascalTrianglePaths(ctx) {
    let selN = 4;
    let selK = 2;
    let showRowSum = false;
    let walkSteps = []; // "R" or "U"

    const svg = ctx.svg("Pascal triangle and grid paths", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function stepRight() {
      const rightCount = walkSteps.filter((s) => s === "R").length;
      if (rightCount < selK) {
        walkSteps.push("R");
        if (walkSteps.length === selN) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      } else {
        ctx.sfx.whoosh();
      }
    }

    function stepUp() {
      const upCount = walkSteps.filter((s) => s === "U").length;
      if (upCount < selN - selK) {
        walkSteps.push("U");
        if (walkSteps.length === selN) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      } else {
        ctx.sfx.whoosh();
      }
    }

    function render() {
      stageLayer.replaceChildren();

      // Left panel: Pascal's Triangle rows 0..6
      ctx.shape(stageLayer, "rect", {
        x: 12,
        y: 12,
        width: 344,
        height: 376,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const cxCenter = 184;
      const dx = 45;
      const dy = 45;
      const topY = 44;

      // Connecting arrows from parents (selN-1, selK-1) and (selN-1, selK)
      const childX = cxCenter + (selK - selN / 2) * dx;
      const childY = topY + selN * dy;
      if (selN > 0) {
        for (const pk of [selK - 1, selK]) {
          if (pk >= 0 && pk <= selN - 1) {
            const px = cxCenter + (pk - (selN - 1) / 2) * dx;
            const py = topY + (selN - 1) * dy;
            ctx.shape(stageLayer, "line", {
              x1: px,
              y1: py,
              x2: childX,
              y2: childY,
              stroke: "var(--cb-svg-amber)",
              "stroke-width": 3,
              "stroke-linecap": "round",
            });
          }
        }
      }

      for (let r = 0; r <= 6; r++) {
        for (let c = 0; c <= r; c++) {
          const x = cxCenter + (c - r / 2) * dx;
          const y = topY + r * dy;
          const isSel = r === selN && c === selK;
          const isParent = r === selN - 1 && (c === selK - 1 || c === selK);
          const isRow = showRowSum && r === selN;
          const val = comb(r, c);

          const node = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
          ctx.shape(node, "circle", {
            cx: x,
            cy: y,
            r: 18.5,
            fill: isSel
              ? "var(--cb-svg-mint-fill)"
              : isParent
                ? "var(--cb-svg-amber-fill)"
                : isRow
                  ? "var(--cb-svg-blue-fill)"
                  : "var(--cb-svg-panel-soft)",
            stroke: isSel
              ? "var(--cb-svg-mint)"
              : isParent
                ? "var(--cb-svg-amber)"
                : isRow
                  ? "var(--cb-svg-blue)"
                  : "var(--cb-svg-panel-stroke)",
            "stroke-width": isSel || isParent ? 2.6 : 1.4,
          });
          ctx.shape(
            node,
            "text",
            { x, y: y + 5, "text-anchor": "middle", "font-size": val >= 10 ? 12.5 : 14, "font-weight": 800 },
            String(val),
          );
          makeClickable(
            node,
            () => {
              selN = r;
              selK = c;
              walkSteps = [];
              ctx.sfx.pop();
              render();
            },
            `Select C(${r},${c}) equals ${val}`,
            isSel,
          );
        }
      }

      const leftVal = selN > 0 && selK > 0 ? comb(selN - 1, selK - 1) : 0;
      const rightVal = selN > 0 && selK < selN ? comb(selN - 1, selK) : 0;
      ctx.shape(
        stageLayer,
        "text",
        { x: 184, y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-amber)" },
        selN === 0
          ? "C(0,0) = 1 · Row 0 sum = 2⁰ = 1"
          : `C(${selN},${selK}) = ${leftVal} + ${rightVal} = ${comb(selN, selK)}`,
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 184, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-blue)" },
        `Row ${selN} sum = 2^${selN} = ${2 ** selN}`,
      );

      // Right panel: Matching street grid (selK right × (selN - selK) up)
      ctx.shape(stageLayer, "rect", {
        x: 368,
        y: 12,
        width: 260,
        height: 376,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 498, y: 38, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        `Street Grid: ${selK}→ × ${selN - selK}↑`,
      );

      const cols = Math.max(1, selK);
      const rows = Math.max(1, selN - selK);
      const gx0 = 412;
      const gx1 = 584;
      const gy0 = 248; // bottom (0,0)
      const gy1 = 76; // top
      const cellW = selK === 0 ? 0 : (gx1 - gx0) / cols;
      const cellH = selN - selK === 0 ? 0 : (gy0 - gy1) / rows;
      const ox = selK === 0 ? 498 : gx0;
      const oy = selN - selK === 0 ? 162 : gy0;

      // Grid lines
      for (let i = 0; i <= selK; i++) {
        const x = ox + i * cellW;
        ctx.shape(stageLayer, "line", {
          x1: x,
          y1: oy,
          x2: x,
          y2: oy - (selN - selK) * cellH,
          stroke: "var(--cb-svg-grid)",
          "stroke-width": 2.4,
        });
      }
      for (let j = 0; j <= selN - selK; j++) {
        const y = oy - j * cellH;
        ctx.shape(stageLayer, "line", {
          x1: ox,
          y1: y,
          x2: ox + selK * cellW,
          y2: y,
          stroke: "var(--cb-svg-grid)",
          "stroke-width": 2.4,
        });
      }

      // Walked path
      let curR = 0;
      let curU = 0;
      let dPath = `M ${ox} ${oy}`;
      for (const s of walkSteps) {
        if (s === "R") curR++;
        else curU++;
        dPath += ` L ${ox + curR * cellW} ${oy - curU * cellH}`;
      }
      ctx.shape(stageLayer, "path", {
        d: dPath,
        fill: "none",
        stroke: "var(--cb-svg-mint)",
        "stroke-width": 5,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });

      // Goal flag & walker
      const goalX = ox + selK * cellW;
      const goalY = oy - (selN - selK) * cellH;
      ctx.shape(stageLayer, "circle", { cx: goalX, cy: goalY, r: 9, fill: "var(--cb-svg-amber)" });
      ctx.shape(stageLayer, "text", { x: goalX + 12, y: goalY + 4, "font-size": 13, "font-weight": 800 }, "🏁");
      const wx = ox + curR * cellW;
      const wy = oy - curU * cellH;
      ctx.shape(stageLayer, "circle", {
        cx: wx,
        cy: wy,
        r: 10,
        fill: "var(--cb-svg-mint)",
        stroke: "var(--cb-svg-panel)",
        "stroke-width": 2.5,
      });

      // Clickable Right & Up step buttons inside SVG
      const rBtn = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
      const canR = curR < selK;
      ctx.shape(rBtn, "rect", {
        x: 386,
        y: 274,
        width: 104,
        height: 44,
        rx: 14,
        fill: canR ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-panel-soft)",
        stroke: canR ? "var(--cb-svg-blue)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": canR ? 2 : 1.2,
      });
      ctx.shape(rBtn, "text", { x: 438, y: 301, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "→ Right");
      makeClickable(rBtn, stepRight, "Step right on grid");

      const uBtn = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
      const canU = curU < selN - selK;
      ctx.shape(uBtn, "rect", {
        x: 506,
        y: 274,
        width: 104,
        height: 44,
        rx: 14,
        fill: canU ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
        stroke: canU ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": canU ? 2 : 1.2,
      });
      ctx.shape(uBtn, "text", { x: 558, y: 301, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "↑ Up");
      makeClickable(uBtn, stepUp, "Step up on grid");

      const arrived = walkSteps.length === selN;
      ctx.shape(
        stageLayer,
        "text",
        { x: 498, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 },
        walkSteps.length ? walkSteps.map((s) => (s === "R" ? "→" : "↑")).join(" ") : "Tap → or ↑ to walk",
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 498, y: 368, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-mint)" },
        arrived ? `🏁 Reached goal! 1 of ${comb(selN, selK)} paths` : `${comb(selN, selK)} total shortest paths`,
      );

      addReadout(ctx, [
        [`Pascal C(${selN},${selK})`, `${comb(selN, selK)}`],
        [`Parents Sum`, selN === 0 ? "1 (Apex)" : `${leftVal} + ${rightVal}`],
        [`Row ${selN} Sum (2^${selN})`, `${2 ** selN}`],
      ]);
      ctx.status(
        arrived
          ? `🏁 Walked 1 of ${comb(selN, selK)} paths to (${selK}, ${selN - selK})!`
          : `C(${selN},${selK}) = ${comb(selN, selK)} · Row ${selN} sum = ${2 ** selN}`,
        arrived ? "good" : "",
      );
    }

    let rowBtn;
    rowBtn = ctx.btn(
      "Highlight 2ⁿ Row",
      () => {
        showRowSum = !showRowSum;
        rowBtn.setAttribute("aria-pressed", String(showRowSum));
        rowBtn.classList.toggle("is-active", showRowSum);
        ctx.sfx.chime();
        render();
      },
      { pressed: false, className: "cb-btn-sky" },
    );
    ctrlRow(ctx, [
      ctx.btn("→ Right", stepRight, { className: "cb-btn-mint" }),
      ctx.btn("↑ Up", stepUp, { className: "cb-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      rowBtn,
      ctx.btn("↺ Clear Walk", () => {
        walkSteps = [];
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 7. ug: Stars & Bars Candy Dividers
  function mountStarsAndBars(ctx) {
    let n = 5; // candy stars ★
    let k = 3; // jars
    let positiveOnly = false; // false => >=0 (C(n+k-1, k-1)), true => >=1 (C(n-1, k-1))
    let bars = [2, 4]; // positions in [0..n], sorted non-decreasing
    let seen = new Set(["2,4"]);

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
        // Strictly increasing inside 1..n-1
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
      return positiveOnly ? comb(n - 1, k - 1) : comb(n + k - 1, k - 1);
    }

    function render() {
      normalizeBars();
      if (handles.length !== k - 1) rebuildHandles();
      baseLayer.replaceChildren();

      const counts = countsFromBars();
      const total = totalWays();

      // Top stars & bars track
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

      // Guide track
      ctx.shape(baseLayer, "line", {
        x1: starTrackX0 - 16,
        y1: 92,
        x2: starTrackX1 + 16,
        y2: 92,
        stroke: "var(--cb-svg-grid)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });

      // Stars positioned between slots i..i+1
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

      // Draw divider vertical bars and position handles (stagger y slightly if stacked on same slot)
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
        moveHandle(handles[i], bx, 146 - stackIdx * 10);
      }

      // Bottom Jars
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
        ctx.shape(
          baseLayer,
          "text",
          { x: jx + jarW / 2, y: 210, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 },
          `Jar ${j + 1}: ${counts[j]}`,
        );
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

      // Formula bar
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

      addReadout(ctx, [
        ["Split", `${counts.join(" + ")} = ${n}`],
        ["Formula", positiveOnly ? `C(${n - 1},${k - 1})` : `C(${n + k - 1},${k - 1})`],
        ["Total Ways", `${total} (${seen.size} seen)`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`Split (${counts.join(", ")}) — ${total} total ways`, "good");
    }

    const nChip = ctx.chipGroup(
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
    );
    const kChip = ctx.chipGroup(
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
    );
    ctrlRow(ctx, [nChip]);
    ctrlRow(ctx, [kChip]);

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
    ctrlRow(ctx, [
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

  // 8. ug: Inclusion-Exclusion Venn (dragChapter!)
  function mountInclusionExclusionVenn(ctx) {
    let setsCount = 2; // 2 or 3
    let bx = 355; // Circle B center x (draggable!)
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

      // Background canvas box (clicking adds or toggles a token)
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

      // Venn circles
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

      ctx.shape(
        baseLayer,
        "text",
        { x: ax - 54, y: ay - R + 24, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-blue)" },
        "Set A",
      );
      ctx.shape(
        baseLayer,
        "text",
        { x: bx + 54, y: by - R + 24, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-amber-ink)" },
        "Set B",
      );

      // Clicking empty Venn area drops a new token (up to 12)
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

      // Tokens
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
        makeClickable(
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

      moveHandle(overlapHandle, bx + R, by);

      const s = classifyTokens();
      const naive = s.nA + s.nB + (setsCount === 3 ? s.nC : 0);

      // Bottom Inclusion-Exclusion banner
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

      addReadout(ctx, [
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

    const setsChip = ctx.chipGroup(
      [
        { value: "2", label: "2 Sets (A, B)" },
        { value: "3", label: "3 Sets (A, B, C)" },
      ],
      "2",
      (v) => {
        setsCount = Number(v);
        render();
      },
    );
    ctrlRow(ctx, [setsChip]);
    ctrlRow(ctx, [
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

  // 9. ms: Catalan Mountain Dyck Paths
  function mountCatalanMountainDyck(ctx) {
    let n = 3; // n pairs => 2n steps
    let steps = []; // 1 = Up, -1 = Down
    let found = new Map();
    let seaWarning = false;

    const svg = ctx.svg("Catalan mountain Dyck paths", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function catalan(m) {
      return Math.round(comb(2 * m, m) / (m + 1));
    }

    function currentHeight() {
      return steps.reduce((a, b) => a + b, 0);
    }

    function pushStep(dir) {
      if (steps.length >= 2 * n) return;
      const h = currentHeight();
      if (dir === -1 && h === 0) {
        seaWarning = true;
        ctx.sfx.whoosh();
        render();
        return;
      }
      // Also guard: cannot climb higher than remaining steps allow to return to 0!
      const remAfter = 2 * n - (steps.length + 1);
      if (h + dir > remAfter) {
        seaWarning = true;
        ctx.sfx.whoosh();
        render();
        return;
      }
      seaWarning = false;
      steps.push(dir);
      if (steps.length === 2 * n && h + dir === 0) {
        const key = steps.map((s) => (s === 1 ? "(" : ")")).join("");
        const isNew = !found.has(key);
        found.set(key, [...steps]);
        if (found.size === catalan(n) && isNew) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function render() {
      stageLayer.replaceChildren();
      const target = catalan(n);
      const h = currentHeight();
      const complete = found.size === target;

      // Mountain canvas
      ctx.shape(stageLayer, "rect", {
        x: 20,
        y: 14,
        width: 600,
        height: 240,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const gx0 = 56;
      const gx1 = 584;
      const seaY = 202;
      const stepW = (gx1 - gx0) / (2 * n);
      const stepH = Math.min(38, 146 / n);

      // Sea below y = 0
      ctx.shape(stageLayer, "rect", {
        x: 24,
        y: seaY,
        width: 592,
        height: 48,
        rx: 12,
        fill: "var(--cb-svg-sea)",
      });
      ctx.shape(stageLayer, "line", {
        x1: 32,
        y1: seaY,
        x2: 608,
        y2: seaY,
        stroke: "var(--cb-svg-blue)",
        "stroke-width": 2.4,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 40, y: seaY + 28, "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-blue)" },
        seaWarning ? "⚠ Stay above sea level (height ≥ 0) and return to 0!" : "🌊 Sea Level (y = 0) — never dip below!",
      );

      // Mountain polyline
      let pts = [[gx0, seaY]];
      let curH = 0;
      for (let i = 0; i < steps.length; i++) {
        curH += steps[i];
        pts.push([gx0 + (i + 1) * stepW, seaY - curH * stepH]);
      }
      if (pts.length > 1) {
        const lastX = pts[pts.length - 1][0];
        const polyPts = [...pts, [lastX, seaY], [gx0, seaY]].map((p) => p.join(",")).join(" ");
        ctx.shape(stageLayer, "polygon", { points: polyPts, fill: "var(--cb-svg-mint-fill)" });
        ctx.shape(stageLayer, "polyline", {
          points: pts.map((p) => p.join(",")).join(" "),
          fill: "none",
          stroke: "var(--cb-svg-mint)",
          "stroke-width": 4.5,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
      }

      // Guide dots along step columns
      for (let i = 0; i <= 2 * n; i++) {
        ctx.shape(stageLayer, "circle", {
          cx: gx0 + i * stepW,
          cy: seaY,
          r: 3.5,
          fill: i === 2 * n ? "var(--cb-svg-amber)" : "var(--cb-svg-muted)",
        });
      }

      // Hiker dot
      const [hx, hy] = pts[pts.length - 1];
      ctx.shape(stageLayer, "circle", {
        cx: hx,
        cy: hy,
        r: 9,
        fill: "var(--cb-svg-amber)",
        stroke: "var(--cb-svg-panel)",
        "stroke-width": 2.5,
      });

      // Parentheses ribbon
      const parenStr = steps.map((s) => (s === 1 ? "(" : ")")).join(" ");
      ctx.shape(stageLayer, "rect", {
        x: 20,
        y: 262,
        width: 600,
        height: 40,
        rx: 14,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.5,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 320, y: 287, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--cb-svg-violet)" },
        steps.length ? `Parentheses: ${parenStr}` : `Tap ↗ Up or ↘ Down (${2 * n} steps needed)`,
      );

      // Discovered Catalan paths shelf
      ctx.shape(stageLayer, "rect", {
        x: 20,
        y: 310,
        width: 600,
        height: 76,
        rx: 18,
        fill: complete ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.2 : 1.5,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 320, y: 332, "text-anchor": "middle", "font-size": 13, "font-weight": 800 },
        `Valid Mountains Found: ${found.size} / C_${n} = ${target}`,
      );

      const entries = [...found.entries()];
      const maxChips = Math.min(target, 7);
      const hasMore = target > 7 && found.size > 7;
      const chipW = hasMore ? 68 : 78;
      const chipGap = hasMore ? 5 : 6;
      const extraW = hasMore ? 72 : 0;
      const rowW = maxChips * chipW + (maxChips - 1) * chipGap + extraW;
      const chipX0 = 320 - rowW / 2;
      for (let i = 0; i < maxChips; i++) {
        const cx = chipX0 + i * (chipW + chipGap);
        const entry = entries[i];
        const g = ctx.shape(stageLayer, "g", { class: entry ? "cb-clickable" : "" });
        ctx.shape(g, "rect", {
          x: cx,
          y: 342,
          width: chipW,
          height: 32,
          rx: 10,
          fill: entry ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
          stroke: entry ? "var(--cb-svg-amber)" : "var(--cb-svg-grid)",
          "stroke-width": 1.4,
        });
        ctx.shape(
          g,
          "text",
          { x: cx + chipW / 2, y: 363, "text-anchor": "middle", "font-size": hasMore ? 11 : 12, "font-weight": 800 },
          entry ? entry[0] : "?",
        );
        if (entry) {
          makeClickable(
            g,
            () => {
              steps = [...entry[1]];
              seaWarning = false;
              ctx.sfx.pop();
              render();
            },
            `Replay mountain ${entry[0]}`,
          );
        }
      }
      if (hasMore) {
        const moreX = chipX0 + maxChips * (chipW + chipGap) + 34;
        ctx.shape(
          stageLayer,
          "text",
          { x: moreX, y: 363, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-muted)" },
          `+${found.size - 7} more`,
        );
      }

      addReadout(ctx, [
        ["Pairs (n)", `${n} (${2 * n} steps)`],
        ["Height", `${h}`],
        [`Catalan C_${n}`, `${found.size} / ${target}`, complete ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(
        complete
          ? `🌟 Found all C_${n} = ${target} Catalan mountains!`
          : `Height ${h} · Step ${steps.length}/${2 * n} · Found ${found.size}/${target}`,
        complete ? "good" : seaWarning ? "warn" : "",
      );
    }

    const nChip = ctx.chipGroup(
      [
        { value: "2", label: "n=2 (C₂=2)" },
        { value: "3", label: "n=3 (C₃=5)" },
        { value: "4", label: "n=4 (C₄=14)" },
      ],
      "3",
      (v) => {
        n = Number(v);
        steps = [];
        found.clear();
        seaWarning = false;
        render();
      },
    );
    ctrlRow(ctx, [nChip]);
    ctrlRow(ctx, [
      ctx.btn("↗ Up (+1)", () => pushStep(1), { className: "cb-btn-mint" }),
      ctx.btn("↘ Down (−1)", () => pushStep(-1), { className: "cb-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⌫ Undo", () => {
        if (steps.length) {
          steps.pop();
          seaWarning = false;
          ctx.sfx.pop();
          render();
        }
      }),
      ctx.btn("↺ New Path", () => {
        steps = [];
        seaWarning = false;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 10. ms: Derangements !n & Hat Swaps
  function mountDerangementsHatSwap(ctx) {
    const guests = [
      { id: 0, guest: "🦊", hat: "🎩", color: "var(--cb-svg-coral)", fill: "var(--cb-svg-coral-fill)" },
      { id: 1, guest: "🐼", hat: "🧢", color: "var(--cb-svg-blue)", fill: "var(--cb-svg-blue-fill)" },
      { id: 2, guest: "🐶", hat: "👑", color: "var(--cb-svg-amber)", fill: "var(--cb-svg-amber-fill)" },
      { id: 3, guest: "🐱", hat: "🎓", color: "var(--cb-svg-violet)", fill: "var(--cb-svg-violet-fill)" },
    ];
    let n = 4;
    let hats = [1, 0, 3, 2]; // start on a valid derangement or identity? Let's start with [0,1,2,3] so user fixes fixed points!
    hats = [0, 1, 2, 3];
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
      const fp = fixedPointsCount();
      if (fp === 0) {
        const key = hats.join("-");
        const isNew = !found.has(key);
        found.set(key, [...hats]);
        if (found.size === derangement(n) && isNew) ctx.sfx.win();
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
      const totalD = derangement(n);
      const totalP = fact(n);
      const fp = fixedPointsCount();
      const isDer = fp === 0;
      const ratioPct = ((totalD / totalP) * 100).toFixed(1);

      // Top guest stage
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

        // Hat worn on top
        ctx.shape(g, "text", { x: cx + cardW / 2, y: 66, "text-anchor": "middle", "font-size": 30 }, worn.hat);
        // Guest animal below
        ctx.shape(g, "text", { x: cx + cardW / 2, y: 112, "text-anchor": "middle", "font-size": 34 }, owner.guest);
        // Badge: own hat vs swapped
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

        makeClickable(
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
          ? `🌟 Valid Derangement! Zero guests wear their own hat!`
          : `Tap two guests to swap hats (${fp} fixed point${fp === 1 ? "" : "s"} left)`,
      );

      // Bottom left: Found derangements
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
          makeClickable(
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

      // Bottom right: 1/e asymptote gauge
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
      ctx.shape(
        stageLayer,
        "text",
        { x: 515, y: 244, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 },
        `!${n} / ${n}! vs 1/e`,
      );
      // Horizontal probability bar 0..60%
      const barX = 430;
      const barW = 170;
      const barY = 280;
      ctx.shape(stageLayer, "rect", {
        x: barX,
        y: barY,
        width: barW,
        height: 26,
        rx: 8,
        fill: "var(--cb-svg-panel-soft)",
        stroke: "var(--cb-svg-grid)",
      });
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
      // 1/e dashed marker (~36.79%)
      const eX = barX + ((1 / Math.E) / 0.6) * barW;
      ctx.shape(stageLayer, "line", {
        x1: eX,
        y1: barY - 10,
        x2: eX,
        y2: barY + 38,
        stroke: "var(--cb-svg-violet)",
        "stroke-width": 2.4,
        "stroke-dasharray": "4 3",
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: eX, y: barY + 54, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cb-svg-violet)" },
        `1/e ≈ 36.8%`,
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 515, y: 364, "text-anchor": "middle", "font-size": 13, "font-weight": 800 },
        `!${n}/${n}! = ${totalD}/${totalP} = ${ratioPct}%`,
      );

      addReadout(ctx, [
        [`Fixed Points`, `${fp}`, isDer ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        [`Derangements !${n}`, `${found.size} / ${totalD}`],
        [`!${n} / ${n}!`, `${ratioPct}% (1/e ≈ 36.8%)`],
      ]);
      ctx.status(
        isDer ? `🌟 Valid derangement! (${found.size}/${totalD} found)` : `${fp} guest(s) have own hat — swap to fix!`,
        isDer ? "good" : "",
      );
    }

    const nChip = ctx.chipGroup(
      [
        { value: "3", label: "3 Guests (!3=2)" },
        { value: "4", label: "4 Guests (!4=9)" },
      ],
      "4",
      (v) => setN(Number(v)),
    );
    ctrlRow(ctx, [nChip]);
    ctrlRow(ctx, [
      ctx.btn(
        "🔀 Find Next !n",
        () => {
          // Deterministic cyclic/paired derangement search
          const all = [];
          function gen(arr, l) {
            if (l === arr.length) {
              if (arr.every((v, i) => v !== i)) all.push([...arr]);
            } else {
              for (let i = l; i < arr.length; i++) {
                [arr[l], arr[i]] = [arr[i], arr[l]];
                gen(arr, l + 1);
                [arr[l], arr[i]] = [arr[i], arr[l]];
              }
            }
          }
          gen(Array.from({ length: n }, (_, i) => i), 0);
          const unseen = all.find((p) => !found.has(p.join("-")));
          hats = unseen ? unseen : all[0];
          found.set(hats.join("-"), [...hats]);
          if (found.size === derangement(n)) ctx.sfx.win();
          else ctx.sfx.chime();
          selected = null;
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

  // 11. phd: Generating Function Coins (NO banned emojis — use 💰 / crisp SVG coins!)
  function mountGeneratingFunctionCoins(ctx) {
    let bag1 = true; // (1 + x + x^2) -> 0, 1, or 2 pennies
    let bag2 = true; // (1 + x^2 + x^4) -> 0, 1, or 2 nickels(2c)
    let bag5 = true; // (1 + x^5) -> 0 or 1 five-cent coin
    let targetS = 4;

    const svg = ctx.svg("Generating function coin polynomials", "0 0 640 400");
    ctx.stage.append(svg);
    const baseLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 56;
    const barX1 = 584;
    const handleY = 272;

    function activeFactors() {
      const factors = [];
      if (bag1) factors.push({ label: "(1+x+x²)", terms: [0, 1, 2], coin: "1¢" });
      if (bag2) factors.push({ label: "(1+x²+x⁴)", terms: [0, 2, 4], coin: "2¢" });
      if (bag5) factors.push({ label: "(1+x⁵)", terms: [0, 5], coin: "5¢" });
      return factors;
    }

    function expandProduct() {
      const factors = activeFactors();
      let dist = new Map([[0, [""]]]);
      for (const f of factors) {
        const next = new Map();
        for (const [sum, combos] of dist.entries()) {
          for (const t of f.terms) {
            const ns = sum + t;
            const addStr = t === 0 ? "" : f.coin === "1¢" ? (t === 2 ? "1¢+1¢" : "1¢") : f.coin === "2¢" ? (t === 4 ? "2¢+2¢" : "2¢") : "5¢";
            const list = next.get(ns) || [];
            for (const c of combos) {
              list.push(c && addStr ? `${c}+${addStr}` : c || addStr);
            }
            next.set(ns, list);
          }
        }
        dist = next;
      }
      const maxDeg = Math.max(0, ...dist.keys());
      return { factors, dist, maxDeg };
    }

    const sHandle = ctx.handle(handleLayer, barX0, handleY, {
      color: "var(--cb-svg-amber)",
      r: 14,
      hitR: 24,
      label: "S",
      pulse: true,
      attrs: { "aria-label": "Drag target sum S along x powers" },
      onDrag: {
        onMove: (px) => {
          const { maxDeg } = expandProduct();
          const t = clamp((px - barX0) / (barX1 - barX0), 0, 1);
          const nextS = clamp(Math.round(t * maxDeg), 0, maxDeg);
          if (nextS !== targetS) {
            targetS = nextS;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      baseLayer.replaceChildren();
      const { factors, dist, maxDeg } = expandProduct();
      targetS = clamp(targetS, 0, maxDeg);

      // Top polynomial banner
      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 54,
        rx: 16,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-violet)" },
        `P(x) = ${factors.map((f) => f.label).join(" · ")}`,
      );

      // Bar chart panel
      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 78,
        width: 608,
        height: 214,
        rx: 18,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      let maxCoeff = 1;
      for (let d = 0; d <= maxDeg; d++) {
        maxCoeff = Math.max(maxCoeff, (dist.get(d) || []).length);
      }

      const countCols = maxDeg + 1;
      const slotW = (barX1 - barX0) / Math.max(1, countCols - 1);
      const rectW = clamp(slotW * 0.72, 18, 46);
      const baseY = 236;
      const maxH = 128;

      for (let d = 0; d <= maxDeg; d++) {
        const cx = countCols === 1 ? 320 : barX0 + d * slotW;
        const coeff = (dist.get(d) || []).length;
        const bh = coeff > 0 ? Math.max(12, (coeff / maxCoeff) * maxH) : 4;
        const isSel = d === targetS;

        const bg = ctx.shape(baseLayer, "g", { class: "cb-clickable" });
        ctx.shape(bg, "rect", {
          x: cx - rectW / 2,
          y: baseY - bh,
          width: rectW,
          height: bh,
          rx: 7,
          fill: isSel ? "var(--cb-svg-amber-fill)" : coeff > 0 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isSel ? "var(--cb-svg-amber)" : coeff > 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": isSel ? 2.6 : 1.4,
        });
        if (coeff > 0) {
          ctx.shape(
            bg,
            "text",
            { x: cx, y: baseY - bh - 6, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 },
            String(coeff),
          );
        }
        ctx.shape(
          bg,
          "text",
          {
            x: cx,
            y: baseY + 16,
            "text-anchor": "middle",
            "font-size": 11,
            "font-weight": isSel ? 800 : 700,
            fill: isSel ? "var(--cb-svg-amber)" : "var(--cb-svg-muted)",
          },
          `x^${d}`,
        );
        makeClickable(
          bg,
          () => {
            targetS = d;
            ctx.sfx.pop();
            render();
          },
          `Select sum S equals ${d}`,
          isSel,
        );
      }

      const hx = countCols === 1 ? 320 : barX0 + targetS * slotW;
      moveHandle(sHandle, hx, handleY);

      // Bottom combinations card
      const ways = dist.get(targetS) || [];
      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 304,
        width: 608,
        height: 82,
        rx: 18,
        fill: ways.length ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel)",
        stroke: ways.length ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": 2,
      });
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 332, "text-anchor": "middle", "font-size": 15, "font-weight": 800 },
        `[x^${targetS}] P(x) = ${ways.length} way${ways.length === 1 ? "" : "s"} to make ${targetS}¢`,
      );
      const comboText =
        ways.length === 0
          ? `Impossible with current coin bags (coefficient = 0)`
          : ways
              .slice(0, 4)
              .map((w) => (w ? w : "0¢ (no coins)"))
              .join("   |   ") + (ways.length > 4 ? `  (+${ways.length - 4} more)` : "");
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 362, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        comboText,
      );

      addReadout(ctx, [
        ["Target Sum S", `${targetS}¢`],
        [`Coefficient [x^${targetS}]`, `${ways.length} ways`, ways.length ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Max Sum", `${maxDeg}¢`],
      ]);
      ctx.status(`[x^${targetS}] P(x) = ${ways.length} coin ways for ${targetS}¢`, ways.length ? "good" : "warn");
    }

    function toggleBag(which, button) {
      const nextCount = (which === 1 ? !bag1 : bag1 ? 1 : 0) + (which === 2 ? !bag2 : bag2 ? 1 : 0) + (which === 5 ? !bag5 : bag5 ? 1 : 0);
      if (nextCount === 0) {
        ctx.sfx.whoosh();
        return; // Keep at least 1 active bag
      }
      if (which === 1) bag1 = !bag1;
      if (which === 2) bag2 = !bag2;
      if (which === 5) bag5 = !bag5;
      const on = which === 1 ? bag1 : which === 2 ? bag2 : bag5;
      button.setAttribute("aria-pressed", String(on));
      button.classList.toggle("is-active", on);
      ctx.sfx.pop();
      render();
    }

    const b1 = ctx.btn("1¢ (0..2)", () => toggleBag(1, b1), { pressed: true, active: true, className: "cb-btn-mint" });
    const b2 = ctx.btn("2¢ (0..2)", () => toggleBag(2, b2), { pressed: true, active: true, className: "cb-btn-sky" });
    const b5 = ctx.btn("5¢ (0..1)", () => toggleBag(5, b5), { pressed: true, active: true, className: "cb-btn-amber" });
    ctrlRow(ctx, [b1, b2, b5]);
    ctrlRow(ctx, [
      ctx.btn("S − 1", () => {
        if (targetS > 0) {
          targetS--;
          ctx.sfx.pop();
          render();
        }
      }),
      ctx.btn("S + 1", () => {
        const { maxDeg } = expandProduct();
        if (targetS < maxDeg) {
          targetS++;
          ctx.sfx.pop();
          render();
        }
      }),
    ]);

    render();
  }

  // 12. phd: Ramsey Party R(3,3) = 6
  function mountRamseyPartyK6(ctx) {
    let n = 6; // 5 (K5) or 6 (K6)
    let brush = "cycle"; // "cycle" | "red" | "blue"
    let edges = new Map(); // "i-j" -> 0 (none), 1 (Red), 2 (Blue)

    const svg = ctx.svg("Ramsey theory complete graph K5 and K6", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function edgeKey(i, j) {
      return i < j ? `${i}-${j}` : `${j}-${i}`;
    }

    function initGraph(newN, preset = "empty") {
      n = newN;
      edges = new Map();
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          let val = 0;
          if (preset === "k5-safe" && n === 5) {
            const diff = (j - i + 5) % 5;
            val = diff === 1 || diff === 4 ? 1 : 2;
          } else if (preset === "random") {
            val = Math.random() < 0.5 ? 1 : 2;
          }
          edges.set(edgeKey(i, j), val);
        }
      }
    }

    function findMonoTriangles() {
      const redTris = [];
      const blueTris = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const c1 = edges.get(edgeKey(i, j));
          if (!c1) continue;
          for (let k = j + 1; k < n; k++) {
            const c2 = edges.get(edgeKey(i, k));
            const c3 = edges.get(edgeKey(j, k));
            if (c1 === c2 && c2 === c3) {
              if (c1 === 1) redTris.push([i, j, k]);
              else blueTris.push([i, j, k]);
            }
          }
        }
      }
      return { redTris, blueTris };
    }

    function render() {
      stageLayer.replaceChildren();
      const cx = 198;
      const cy = 200;
      const R = 144;
      const pts = Array.from({ length: n }, (_, i) => {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      const { redTris, blueTris } = findMonoTriangles();
      const totalEdges = (n * (n - 1)) / 2;
      const coloredCount = [...edges.values()].filter((v) => v > 0).length;
      const allColored = coloredCount === totalEdges;
      const totalMono = redTris.length + blueTris.length;

      // Graph panel
      ctx.shape(stageLayer, "rect", {
        x: 16,
        y: 16,
        width: 364,
        height: 368,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      // Highlight monochromatic triangles softly behind edges
      for (const tri of redTris) {
        ctx.shape(stageLayer, "polygon", {
          points: tri.map((v) => pts[v].join(",")).join(" "),
          fill: "var(--cb-svg-coral-fill)",
          opacity: 0.7,
        });
      }
      for (const tri of blueTris) {
        ctx.shape(stageLayer, "polygon", {
          points: tri.map((v) => pts[v].join(",")).join(" "),
          fill: "var(--cb-svg-blue-fill)",
          opacity: 0.7,
        });
      }

      // Draw edges with wide transparent click targets
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const key = edgeKey(i, j);
          const col = edges.get(key) || 0;
          const [x1, y1] = pts[i];
          const [x2, y2] = pts[j];
          const eg = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
          ctx.shape(eg, "line", {
            x1,
            y1,
            x2,
            y2,
            stroke: col === 1 ? "var(--cb-svg-coral)" : col === 2 ? "var(--cb-svg-blue)" : "var(--cb-svg-grid)",
            "stroke-width": col === 0 ? 2.5 : 4.2,
            "stroke-dasharray": col === 0 ? "5 4" : null,
            "stroke-linecap": "round",
          });
          ctx.shape(eg, "line", {
            x1,
            y1,
            x2,
            y2,
            stroke: "transparent",
            "stroke-width": 18,
          });
          makeClickable(
            eg,
            () => {
              const cur = edges.get(key) || 0;
              const next = brush === "red" ? 1 : brush === "blue" ? 2 : (cur + 1) % 3;
              edges.set(key, next);
              const after = findMonoTriangles();
              const afterAll = [...edges.values()].filter((v) => v > 0).length === totalEdges;
              if (n === 5 && afterAll && after.redTris.length + after.blueTris.length === 0) ctx.sfx.win();
              else if (after.redTris.length + after.blueTris.length > totalMono) ctx.sfx.whoosh();
              else ctx.sfx.pop();
              render();
            },
            `Color edge between guest ${i + 1} and ${j + 1}`,
          );
        }
      }

      // Draw guest vertices
      for (let i = 0; i < n; i++) {
        const [vx, vy] = pts[i];
        ctx.shape(stageLayer, "circle", {
          cx: vx,
          cy: vy,
          r: 17,
          fill: i === 0 ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
          stroke: i === 0 ? "var(--cb-svg-amber)" : "var(--cb-svg-ink)",
          "stroke-width": 2.4,
        });
        ctx.shape(stageLayer, "text", { x: vx, y: vy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, String(i + 1));
      }

      // Right info & Pigeonhole Proof panel
      ctx.shape(stageLayer, "rect", {
        x: 392,
        y: 16,
        width: 232,
        height: 368,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800 },
        `Party Graph K_${n}`,
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        `Colored: ${coloredCount} / ${totalEdges} edges`,
      );

      // Guest 1 degree check
      let g1Red = 0,
        g1Blue = 0;
      for (let j = 1; j < n; j++) {
        const c = edges.get(edgeKey(0, j));
        if (c === 1) g1Red++;
        if (c === 2) g1Blue++;
      }

      ctx.shape(stageLayer, "rect", {
        x: 408,
        y: 84,
        width: 200,
        height: 92,
        rx: 14,
        fill: "var(--cb-svg-amber-fill)",
        stroke: "var(--cb-svg-amber)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 106, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 },
        `Guest #1 meets ${n - 1} others:`,
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 130, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-coral-ink)" },
        `🔴 Red: ${g1Red}   ·   🔵 Blue: ${g1Blue}`,
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 158, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        n === 6 ? "5 edges ⇒ ≥3 share a color!" : "4 edges ⇒ can stay 2 Red + 2 Blue",
      );

      // Triangle counter card
      const safeWin = n === 5 && allColored && totalMono === 0;
      ctx.shape(stageLayer, "rect", {
        x: 408,
        y: 192,
        width: 200,
        height: 174,
        rx: 16,
        fill: safeWin ? "var(--cb-svg-mint-fill)" : totalMono > 0 ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-panel-soft)",
        stroke: safeWin ? "var(--cb-svg-mint)" : totalMono > 0 ? "var(--cb-svg-coral)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": 2,
      });
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 220, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        `Mono Triangles: ${totalMono}`,
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 246, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-coral-ink)" },
        `All-Red ▲: ${redTris.length}`,
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-blue-ink)" },
        `All-Blue ▲: ${blueTris.length}`,
      );
      ctx.shape(
        stageLayer,
        "text",
        {
          x: 508,
          y: 306,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: safeWin ? "var(--cb-svg-mint-ink)" : totalMono > 0 ? "var(--cb-svg-coral-ink)" : "var(--cb-svg-muted)",
        },
        safeWin
          ? "🌟 K₅ Safe! Zero ▲!"
          : totalMono > 0
            ? n === 6
              ? "Proof: K₆ ALWAYS has ≥1 ▲!"
              : "Oops — mono ▲ formed!"
            : "Tap edges to paint!",
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 344, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        "Ramsey R(3,3) = 6",
      );

      addReadout(ctx, [
        ["Graph", `K_${n} (${totalEdges} edges)`],
        ["Colored", `${coloredCount} / ${totalEdges}`],
        ["Mono Triangles", `${totalMono}`, safeWin ? "var(--cb-svg-mint)" : totalMono > 0 ? "var(--cb-svg-coral)" : null],
      ]);
      ctx.status(
        safeWin
          ? `🌟 K₅ solved with 0 monochromatic triangles!`
          : totalMono > 0
            ? `Found ${totalMono} monochromatic triangle(s) in K_${n}`
            : `Tap edges of K_${n} (${coloredCount}/${totalEdges} colored)`,
        safeWin ? "good" : totalMono > 0 ? "warn" : "",
      );
    }

    const graphChip = ctx.chipGroup(
      [
        { value: "5", label: "K₅ (Possible!)" },
        { value: "6", label: "K₆ (Impossible!)" },
      ],
      "6",
      (v) => {
        initGraph(Number(v), "empty");
        render();
      },
    );
    const brushChip = ctx.chipGroup(
      [
        { value: "cycle", label: "Cycle" },
        { value: "red", label: "🔴 Red" },
        { value: "blue", label: "🔵 Blue" },
      ],
      "cycle",
      (v) => {
        brush = v;
      },
    );
    ctrlRow(ctx, [graphChip]);
    ctrlRow(ctx, [brushChip]);
    ctrlRow(ctx, [
      ctx.btn(
        "🌟 K₅ Safe Demo",
        () => {
          graphChip.setValue("5");
          initGraph(5, "k5-safe");
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn(
        "🎲 Paint All",
        () => {
          initGraph(n, "random");
          ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-sky" },
      ),
      ctx.btn("↺ Clear", () => {
        initGraph(n, "empty");
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    initGraph(6, "empty");
    render();
  }

  S.create({
    id: "combinatorics",
    title: "Combinatorics · Outfit Factory",
    icon: "👕",
    subtitle: "Count outfit pairs, swap animal seats, split candies, and tame huge choices.",
    help: "Tap and drag directly on the stage in all 12 chapters from Ages 3–6 to PhD. Open 'Open the bigger idea' anytime for the math behind the play.",
    chapters: [
      {
        id: "outfit-product-grid",
        tier: "3-6",
        icon: "👕",
        title: "Outfit Product Grid",
        prompt: "Tap every hat-and-shirt card until the whole outfit closet is full!",
        speech: {
          en: "Each hat can match every shirt. Tap every square to fill the outfit grid!",
          fr: "Chaque chapeau va avec chaque chemise. Touche toutes les tenues !",
          zh: "每顶帽子都能配每件上衣。点一点，找出全部搭配！",
          yue: "每頂帽都可以襯每件衫。撳下每一格，搵齊全部配搭！",
        },
        biggerIdea: {
          summary: "When two choices don't get in each other's way, every row of hats pairs with every column of shirts—so you multiply instead of guessing!",
          formula: "|H × S| = m × n  (2×3 = 6, 3×3 = 9, 3×4 = 12)",
          note: "This Cartesian product grid is the Product Rule of counting—the bedrock of probability sample spaces.",
        },
        mount: (ctx) => mountOutfitProductGrid(wrapCtx(ctx)),
      },
      {
        id: "ice-cream-tower",
        tier: "3-6",
        icon: "🍦",
        title: "Cone Order vs Scoop Bowl",
        prompt: "Stack cones where top-vs-bottom matters, or bowls where scoops mix together!",
        speech: {
          en: "On a cone, strawberry on top is different from chocolate on top. In a bowl, they are the same!",
          fr: "Sur un cornet, l'ordre compte. Dans un bol, l'ordre ne change rien !",
          zh: "甜筒讲究上下顺序，而碗里把口味放在一起，顺序不重要！",
          yue: "甜筒講究上下次序，但係碗入面擺埋一齊就唔理次序啦！",
        },
        biggerIdea: {
          summary: "A tall cone remembers which scoop went on first and second, while a cozy scoop bowl mixes the same two flavors into one happy treat.",
          formula: "Ordered cones P(4,2) = 4×3 = 12  vs  Unordered bowls C(4,2) = 12/2 = 6",
          note: "Order matters ⇒ permutations P(n,k). Order ignored ⇒ combinations C(n,k) = P(n,k)/k!.",
        },
        mount: (ctx) => mountIceCreamTower(wrapCtx(ctx)),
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
        mount: (ctx) => mountFactorialLineup(wrapCtx(ctx)),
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
        mount: (ctx) => mountPigeonholeSocks(wrapCtx(ctx)),
      },
      {
        id: "choose-committee-ncr",
        tier: "hs",
        icon: "👥",
        title: "Permutations vs Choose nCr",
        prompt: "Pick k teammates, then collapse k! duplicate orderings into C(n,k)!",
        speech: {
          en: "Permutations count every seating order. Divide by k factorial to collapse them into combinations!",
          fr: "Divise les arrangements par k factorielle pour obtenir les combinaisons C(n, k) !",
          zh: "排列数除以 k 的阶乘，把相同小队的不同顺序合并，就得到组合数！",
          yue: "將排列數除以 k 階乘，合併同一隊嘅唔同排法，就係組合數！",
        },
        biggerIdea: {
          summary: "Every committee of k teammates can stand in k! different lines, so dividing P(n,k) by k! bundles all identical teams into one choice.",
          formula: "C(n,k) = P(n,k) / k! = n! / (k!(n−k)!) = C(n, n−k)",
          note: "Choosing k people for the team automatically chooses n−k people for the bench—that's why C(n,k) = C(n,n−k).",
        },
        mount: (ctx) => mountChooseCommittee(wrapCtx(ctx)),
      },
      {
        id: "pascal-triangle-paths",
        tier: "hs",
        icon: "🔺",
        title: "Pascal's Triangle & Grid Paths",
        prompt: "Tap any Pascal number or walk → and ↑ on the street grid to count paths!",
        speech: {
          en: "Every number in Pascal's triangle adds the two shoulders above it, and equals the grid paths there!",
          fr: "Chaque nombre du triangle de Pascal est la somme des deux au-dessus et compte les chemins !",
          zh: "杨辉三角的每个数等于上方两数之和，也等于网格上的最短路径数！",
          yue: "巴斯卡三角形入面每個數等於上面兩個數相加，亦等於格仔最短路徑數！",
        },
        biggerIdea: {
          summary: "To reach any corner on a city grid, your very last step came from the left or from below—just like adding the two numbers right above in Pascal's Triangle!",
          formula: "C(n,k) = C(n−1,k−1) + C(n−1,k)   and   ∑ C(n,k) = 2ⁿ",
          note: "Each row sum equals 2ⁿ because every of the n items is independently either in or out of a subset.",
        },
        mount: (ctx) => mountPascalTrianglePaths(wrapCtx(ctx)),
      },
      {
        id: "stars-and-bars",
        tier: "ug",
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
        mount: (ctx) => mountStarsAndBars(wrapCtx(ctx)),
      },
      {
        id: "inclusion-exclusion-venn",
        tier: "ug",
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
        mount: (ctx) => mountInclusionExclusionVenn(wrapCtx(ctx)),
      },
      {
        id: "catalan-parentheses-dyck",
        tier: "ms",
        icon: "⛰️",
        title: "Catalan Mountain Dyck Paths",
        prompt: "Climb ↗ Up and ↘ Down to trace valid mountains that never dip under water!",
        speech: {
          en: "Climb up and down without dipping below sea level to build Catalan mountains and balanced brackets!",
          fr: "Monte et descends sans passer sous la mer pour tracer les chemins de Catalan !",
          zh: "向上爬再向下走，不掉进海平面以下，就能画出卡特兰山脉和合法括号！",
          yue: "向上行再向下行，唔跌落海平面以下，就可以畫出卡特蘭山脈同合法括號！",
        },
        biggerIdea: {
          summary: "Every mountain hike that stays above sea level matches a tidy string of opening and closing parentheses—and André's reflection trick counts them cleanly.",
          formula: "C_n = (1/(n+1)) C(2n, n)   (C₂ = 2, C₃ = 5, C₄ = 14)",
          note: "Catalan numbers also count binary trees, polygon triangulations, and stack-sortable permutations.",
        },
        mount: (ctx) => mountCatalanMountainDyck(wrapCtx(ctx)),
      },
      {
        id: "derangements-hat-swap",
        tier: "ms",
        icon: "🎩",
        title: "Derangements !n & Hat Swaps",
        prompt: "Swap hats between guests until NO guest wears their own hat back!",
        speech: {
          en: "Swap the guests' hats so nobody gets their own hat! Watch the ratio approach one over e.",
          fr: "Échange les chapeaux pour que personne ne retrouve le sien : le rapport tend vers 1 sur e !",
          zh: "交换客人的帽子，让每个人都拿不到自己的帽子，比例会逼近 e 分之一！",
          yue: "調換客人嘅帽，令到無人戴返自己頂帽，比例會接近 e 分之一！",
        },
        biggerIdea: {
          summary: "Imagine guests tossing hats into the air in the dark. A derangement is a scramble with zero lucky matches—and roughly 36.8% of scrambles pull it off!",
          formula: "!n = n! ∑_{k=0}^n (−1)^k / k!   ⇒   lim (!n / n!) = 1/e ≈ 36.79%",
          note: "Derived directly by Inclusion-Exclusion over fixed-point sets F_i = {guest i keeps hat i}.",
        },
        mount: (ctx) => mountDerangementsHatSwap(wrapCtx(ctx)),
      },
      {
        id: "generating-functions-coins",
        tier: "phd",
        icon: "💰",
        title: "Generating Function Coins",
        prompt: "Toggle coin bags and drag the S handle to read [xˢ] combinations off a polynomial!",
        speech: {
          en: "Multiply coin polynomials together and drag S to read how many ways make that exact sum!",
          fr: "Multiplie les polynômes de pièces et lis le coefficient de x puissance S !",
          zh: "把硬币多项式相乘，拖动目标总和 S，就能直接读出凑出 S 的方案数！",
          yue: "將銀仔多項式乘埋一齊，拉動目標總和 S 就可以讀出有幾多種方法！",
        },
        biggerIdea: {
          summary: "Exponents add when polynomials multiply—so each coin bag becomes a neat bracket, and the coefficient in front of xˢ counts every exact way to pay S cents!",
          formula: "[xˢ] (1+x+x²)(1+x²+x⁴)(1+x⁵) = # of coin selections summing to S",
          note: "Ordinary generating functions convert constrained integer partition problems into polynomial multiplication and Cauchy residues.",
        },
        mount: (ctx) => mountGeneratingFunctionCoins(wrapCtx(ctx)),
      },
      {
        id: "ramsey-party-k6",
        tier: "phd",
        icon: "🕸️",
        title: "Ramsey Party R(3,3) = 6",
        prompt: "Paint every edge Red or Blue and try to dodge a single-color triangle!",
        speech: {
          en: "Try coloring every line red or blue without making a same-color triangle. Five guests succeed, six is impossible!",
          fr: "Essaie d'éviter un triangle unicolore : possible à cinq sommets, impossible à six !",
          zh: "用红蓝两色连线，试着避开同色三角形：五个人可以做到，六个人绝对不可能！",
          yue: "用紅藍兩色畫線，試下避開同色三角形：五個人做到，六個人絕對冇可能！",
        },
        biggerIdea: {
          summary: "With 5 party guests, a tidy red pentagon and blue star keeps every triangle mixed. Invite a 6th guest, and pure chaos vanishes—a monochromatic triangle MUST appear!",
          formula: "R(3,3) = 6: every 2-coloring of K₆ contains a monochromatic K₃",
          note: "Proof: Guest 1 has 5 edges ⇒ ≥3 share one color (say Red to {u,v,w}). Any Red edge in {u,v,w} closes a Red K₃; otherwise {u,v,w} is a Blue K₃.",
        },
        mount: (ctx) => mountRamseyPartyK6(wrapCtx(ctx)),
      },
    ],
  });
})();
