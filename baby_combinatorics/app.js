/* Combinatorics · Outfit Factory — 68 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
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
    return Number.isFinite(num) ? Math.round(num) : 0;
  }

  function perm(n, k) {
    const nn = Math.trunc(n);
    const kk = Math.trunc(k);
    if (kk < 0 || kk > nn || nn < 0) return 0;
    let res = 1;
    for (let i = 0; i < kk; i++) res *= nn - i;
    return Number.isFinite(res) ? res : 0;
  }

  function derangement(n) {
    if (n <= 0) return 1;
    if (n === 1) return 0;
    let d0 = 1;
    let d1 = 0;
    for (let i = 2; i <= n; i++) {
      const next = (i - 1) * (d0 + d1);
      d0 = d1;
      d1 = next;
    }
    return d1;
  }

  function catalan(n) {
    const m = Math.max(0, Math.min(10, Math.trunc(n)));
    return Math.round(comb(2 * m, m) / (m + 1));
  }

  function fib(n) {
    const m = Math.max(0, Math.min(30, Math.trunc(n)));
    if (m <= 1) return m;
    let a = 0;
    let b = 1;
    for (let i = 2; i <= m; i++) {
      const nxt = a + b;
      a = b;
      b = nxt;
    }
    return b;
  }

  function stirling2(n, k) {
    if (n === 0 && k === 0) return 1;
    if (n <= 0 || k <= 0 || k > n) return 0;
    const dp = Array.from({ length: n + 1 }, () => Array(k + 1).fill(0));
    dp[0][0] = 1;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= Math.min(i, k); j++) {
        dp[i][j] = j * dp[i - 1][j] + dp[i - 1][j - 1];
      }
    }
    return dp[n][k];
  }

  function stirling1(n, k) {
    if (n === 0 && k === 0) return 1;
    if (n <= 0 || k <= 0 || k > n) return 0;
    const dp = Array.from({ length: n + 1 }, () => Array(k + 1).fill(0));
    dp[0][0] = 1;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= Math.min(i, k); j++) {
        dp[i][j] = (i - 1) * dp[i - 1][j] + dp[i - 1][j - 1];
      }
    }
    return dp[n][k];
  }

  function bell(n) {
    if (n <= 0) return 1;
    let sum = 0;
    for (let k = 1; k <= n; k++) sum += stirling2(n, k);
    return sum;
  }

  function gcd(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x;
  }

  function modPow(base, exp, mod) {
    let res = 1 % mod;
    let b = ((base % mod) + mod) % mod;
    let e = Math.max(0, Math.trunc(exp));
    while (e > 0) {
      if (e & 1) res = (res * b) % mod;
      b = (b * b) % mod;
      e >>= 1;
    }
    return res;
  }

  // --- Unit 1 (Ages 3–6): Synchronous initialChapters for instant 0-fetch boot ---

  // 1. 3-6: Outfit Product Grid (hats × shirts) [PRESERVED]
  function mountOutfitProductGrid(ctx) {
    let hats = 2;
    let shirts = 3;
    const found = new Set();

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

      const gx = 108;
      const gy = 74;
      const gw = 504;
      const gh = 248;
      const gap = 10;
      const cellW = (gw - gap * (shirts - 1)) / shirts;
      const cellH = (gh - gap * (hats - 1)) / hats;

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

  // 2. 3-6: Cone Order vs Scoop Bowl [PRESERVED]
  function mountIceCreamTower(ctx) {
    const flavors = [
      { id: "S", icon: "🍓", name: "Berry", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
      { id: "C", icon: "🍫", name: "Choco", fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
      { id: "V", icon: "🍦", name: "Cream", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { id: "L", icon: "🍋", name: "Lemon", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
    ];
    let mode = "cone";
    let scoops = [];
    const collectedCones = new Map();
    const collectedBowls = new Map();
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
      render();
    }

    function render() {
      stageLayer.replaceChildren();
      const map = activeMap();
      const target = totalPossible();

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

      if (mode === "cone") {
        ctx.shape(stageLayer, "polygon", {
          points: "115,244 183,244 149,314",
          fill: "var(--cb-svg-amber-fill)",
          stroke: "var(--cb-svg-amber)",
          "stroke-width": 2.4,
        });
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
        ["Compare", "12 cones vs 6 bowls"],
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

  // 3. 3-6: Bead Necklace Orders
  function mountBeadNecklaceOrders(ctx) {
    const beads = [
      { id: 0, icon: "🍓", name: "Red", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
      { id: 1, icon: "🍋", name: "Yellow", fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
      { id: 2, icon: "🫐", name: "Blue", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { id: 3, icon: "🍏", name: "Green", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
    ];
    let n = 3;
    let order = [0, 1, 2];
    let sel = null;
    let found = new Map([["0-1-2", [0, 1, 2]]]);

    const svg = ctx.svg("Bead necklace orders", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function setCount(newN) {
      n = newN;
      order = Array.from({ length: n }, (_, i) => i);
      sel = null;
      found = new Map([[order.join("-"), [...order]]]);
      render();
    }

    function swapBeads(i, j) {
      if (i === j) return;
      [order[i], order[j]] = [order[j], order[i]];
      sel = null;
      const key = order.join("-");
      if (!found.has(key)) {
        found.set(key, [...order]);
        if (found.size === fact(n)) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const total = fact(n);
      const complete = found.size === total;

      ctx.shape(layer, "rect", {
        x: 20,
        y: 16,
        width: 600,
        height: 158,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      // Cord
      ctx.shape(layer, "path", {
        d: "M 74 96 Q 320 128 566 96",
        fill: "none",
        stroke: "var(--cb-svg-amber)",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });

      const gap = n === 3 ? 136 : 108;
      const x0 = 320 - ((n - 1) * gap) / 2;
      for (let i = 0; i < n; i++) {
        const bx = x0 + i * gap;
        const by = 96 + (i === 0 || i === n - 1 ? 4 : 12);
        const b = beads[order[i]];
        const isSel = sel === i;
        const g = ctx.shape(layer, "g", { class: "stem-draggable" });
        ctx.shape(g, "circle", {
          cx: bx,
          cy: by,
          r: 36,
          fill: b.fill,
          stroke: isSel ? "var(--cb-svg-violet)" : b.stroke,
          "stroke-width": isSel ? 4.5 : 2.6,
        });
        ctx.shape(g, "text", { x: bx, y: by + 10, "text-anchor": "middle", "font-size": 30 }, b.icon);
        ctx.shape(
          layer,
          "text",
          { x: bx, y: 44, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-muted)" },
          `#${i + 1}`,
        );

        let dragged = false;
        ctx.drag(g, {
          onStart: () => {
            dragged = false;
          },
          onMove: (px) => {
            if (Math.abs(px - bx) > gap * 0.4) dragged = true;
          },
          onEnd: (px) => {
            if (dragged) {
              let best = i;
              let bestD = Infinity;
              for (let j = 0; j < n; j++) {
                const d = Math.abs(px - (x0 + j * gap));
                if (d < bestD) {
                  bestD = d;
                  best = j;
                }
              }
              if (best !== i) {
                swapBeads(i, best);
                return;
              }
            }
            if (sel === null) {
              sel = i;
              ctx.sfx.pop();
              render();
            } else if (sel === i) {
              sel = null;
              ctx.sfx.pop();
              render();
            } else {
              swapBeads(sel, i);
            }
          },
        });
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", `${b.name} bead at slot ${i + 1}`);
        g.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (sel === null) {
              sel = i;
              render();
            } else swapBeads(sel, i);
          }
        };
      }

      // Shelf of discovered necklaces
      ctx.shape(layer, "rect", {
        x: 20,
        y: 186,
        width: 600,
        height: 198,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.5 : 1.6,
      });
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 210, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        complete
          ? `🌟 All ${total}/${total} bead necklaces strung!`
          : `Necklaces Found: ${found.size} / ${total} (drag or tap two beads to swap)`,
      );

      const cols = n === 3 ? 3 : 6;
      const bw = n === 3 ? 176 : 90;
      const bh = n === 3 ? 64 : 34;
      const bx0 = n === 3 ? 42 : 36;
      const gx = n === 3 ? 18 : 7;
      const gy = n === 3 ? 14 : 6;
      const entries = [...found.entries()];
      const curKey = order.join("-");

      for (let idx = 0; idx < total; idx++) {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const cx = bx0 + c * (bw + gx);
        const cy = 224 + r * (bh + gy);
        const entry = entries[idx];
        const isCur = entry && entry[0] === curKey;
        const g = ctx.shape(layer, "g", { class: entry ? "cb-clickable" : "" });
        ctx.shape(g, "rect", {
          x: cx,
          y: cy,
          width: bw,
          height: bh,
          rx: 10,
          fill: isCur ? "var(--cb-svg-mint-fill)" : entry ? "var(--cb-svg-panel-soft)" : "none",
          stroke: isCur ? "var(--cb-svg-mint)" : entry ? "var(--cb-svg-panel-stroke)" : "var(--cb-svg-grid)",
          "stroke-width": isCur ? 2.4 : 1.3,
          "stroke-dasharray": entry ? null : "4 3",
        });
        if (entry) {
          ctx.shape(
            g,
            "text",
            { x: cx + bw / 2, y: cy + (n === 3 ? 40 : 23), "text-anchor": "middle", "font-size": n === 3 ? 23 : 14 },
            entry[1].map((id) => beads[id].icon).join(n === 3 ? "·" : ""),
          );
          makeClickable(
            g,
            () => {
              order = [...entry[1]];
              sel = null;
              ctx.sfx.pop();
              render();
            },
            `Load necklace ${idx + 1}`,
          );
        } else {
          ctx.shape(
            g,
            "text",
            { x: cx + bw / 2, y: cy + (n === 3 ? 38 : 22), "text-anchor": "middle", "font-size": 12, fill: "var(--cb-svg-muted)" },
            "?",
          );
        }
      }

      addReadout(ctx, [
        ["Beads", `${n}`],
        ["Found", `${found.size} / ${total}`, complete ? "var(--cb-svg-mint)" : null],
        ["Rule", `${n}! = ${total}`],
      ]);
      ctx.status(complete ? `🌟 Found all ${total} necklaces!` : `${found.size}/${total} necklaces — swap beads!`, complete ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "3", label: "3 Beads (6)" },
          { value: "4", label: "4 Beads (24)" },
        ],
        "3",
        (v) => setCount(Number(v)),
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn(
        "🔀 Find Next",
        () => {
          const perms = [];
          const gen = (a, l) => {
            if (l === a.length) perms.push([...a]);
            else {
              for (let i = l; i < a.length; i++) {
                [a[l], a[i]] = [a[i], a[l]];
                gen(a, l + 1);
                [a[l], a[i]] = [a[i], a[l]];
              }
            }
          };
          gen(Array.from({ length: n }, (_, i) => i), 0);
          const unseen = perms.find((p) => !found.has(p.join("-")));
          if (unseen) order = unseen;
          else [order[0], order[1]] = [order[1], order[0]];
          sel = null;
          found.set(order.join("-"), [...order]);
          if (found.size === fact(n)) ctx.sfx.win();
          else ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Reset", () => {
        ctx.sfx.whoosh();
        setCount(n);
      }),
    ]);

    setCount(3);
  }

  // 4. 3-6: Pigeonhole Socks in Boxes
  function mountSockBoxPigeonhole(ctx) {
    let boxes = 3;
    let socks = [0, 0, 0];
    const boxThemes = [
      { name: "Coral Box", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
      { name: "Sky Box", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { name: "Mint Box", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
    ];

    const svg = ctx.svg("Socks in cozy boxes", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function totalSocks() {
      return socks.slice(0, boxes).reduce((a, b) => a + b, 0);
    }

    function dropBalanced() {
      if (totalSocks() >= boxes * 3) {
        socks = [0, 0, 0];
        ctx.sfx.whoosh();
        render();
        return;
      }
      // Put into box with fewest socks first (adversarial spread)
      let minIdx = 0;
      for (let i = 1; i < boxes; i++) {
        if (socks[i] < socks[minIdx]) minIdx = i;
      }
      socks[minIdx]++;
      if (totalSocks() === boxes + 1) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const total = totalSocks();
      const hasDouble = socks.slice(0, boxes).some((c) => c >= 2);
      const forced = total >= boxes + 1;

      // Top Sock Basket
      const basket = ctx.shape(layer, "g", { class: "cb-clickable" });
      ctx.shape(basket, "rect", {
        x: 150,
        y: 14,
        width: 340,
        height: 82,
        rx: 22,
        fill: "var(--cb-svg-amber-fill)",
        stroke: "var(--cb-svg-amber)",
        "stroke-width": 2.4,
      });
      ctx.shape(basket, "text", { x: 204, y: 66, "text-anchor": "middle", "font-size": 38 }, "🧦");
      ctx.shape(
        basket,
        "text",
        { x: 355, y: 48, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-amber-ink)" },
        total < boxes * 3 ? "Tap Basket to Drop +1 Sock!" : "Boxes Full — Tap to Empty",
      );
      ctx.shape(
        basket,
        "text",
        { x: 355, y: 74, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-ink)" },
        `Total dropped: ${total} sock${total === 1 ? "" : "s"}`,
      );
      makeClickable(basket, dropBalanced, "Drop one sock into boxes");

      // Cozy Boxes
      const gap = 18;
      const bw = (596 - gap * (boxes - 1)) / boxes;
      for (let i = 0; i < boxes; i++) {
        const bx = 22 + i * (bw + gap);
        const th = boxThemes[i];
        const cnt = socks[i];
        const cozyPair = cnt >= 2;

        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: bx,
          y: 112,
          width: bw,
          height: 196,
          rx: 22,
          fill: cozyPair ? th.fill : "var(--cb-svg-panel)",
          stroke: cozyPair ? th.stroke : "var(--cb-svg-panel-stroke)",
          "stroke-width": cozyPair ? 3.2 : 1.8,
        });
        ctx.shape(
          g,
          "text",
          { x: bx + bw / 2, y: 140, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
          th.name,
        );
        ctx.shape(
          g,
          "text",
          {
            x: bx + bw / 2,
            y: 162,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": 800,
            fill: cozyPair ? th.stroke : "var(--cb-svg-muted)",
          },
          cozyPair ? `🌟 ${cnt} socks · Cozy Pair!` : `${cnt} sock${cnt === 1 ? "" : "s"}`,
        );

        for (let s = 0; s < cnt; s++) {
          const sx = bx + bw * (cnt === 1 ? 0.5 : s % 2 === 0 ? 0.34 : 0.66);
          const sy = 214 + Math.floor(s / 2) * 44;
          ctx.shape(g, "text", { x: sx, y: sy, "text-anchor": "middle", "font-size": 32 }, "🧦");
        }
        ctx.shape(
          g,
          "text",
          { x: bx + bw / 2, y: 294, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" },
          "Tap box to add +1",
        );

        makeClickable(
          g,
          () => {
            if (socks[i] < 4) {
              socks[i]++;
              if (socks[i] === 2) ctx.sfx.win();
              else ctx.sfx.pop();
              render();
            } else {
              ctx.sfx.whoosh();
            }
          },
          `Add sock to ${th.name}`,
        );
      }

      ctx.shape(layer, "rect", {
        x: 22,
        y: 322,
        width: 596,
        height: 62,
        rx: 18,
        fill: forced ? "var(--cb-svg-mint-fill)" : hasDouble ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel)",
        stroke: forced ? "var(--cb-svg-mint)" : hasDouble ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": forced || hasDouble ? 2.4 : 1.6,
      });
      ctx.shape(
        layer,
        "text",
        {
          x: 320,
          y: 358,
          "text-anchor": "middle",
          "font-size": 15,
          "font-weight": 800,
          fill: forced ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-ink)",
        },
        forced
          ? `🌟 ${total} socks in ${boxes} boxes — a shared box is GUARANTEED!`
          : `Drop ${boxes + 1 - total} more sock${boxes + 1 - total === 1 ? "" : "s"} to guarantee two share!`,
      );

      addReadout(ctx, [
        ["Boxes", `${boxes}`],
        ["Socks", `${total}`],
        ["Forced Share?", forced ? `Yes! (${total} > ${boxes})` : `Need ${boxes + 1}`, forced ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(forced ? `🌟 ${total} socks > ${boxes} boxes: forced share!` : `${total} socks in ${boxes} boxes`, forced ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2 Boxes (need 3)" },
          { value: "3", label: "3 Boxes (need 4)" },
        ],
        "3",
        (v) => {
          boxes = Number(v);
          socks = [0, 0, 0];
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🧦 +1 Fair Sock", dropBalanced, { className: "cb-btn-mint" }),
      ctx.btn("↺ Empty Boxes", () => {
        socks = [0, 0, 0];
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 5. 3-6: Grid Street Paths
  function mountGridStreetPaths(ctx) {
    let cols = 2;
    let rows = 2;
    let steps = [];
    let found = new Map();

    const svg = ctx.svg("Grid street paths", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function curPos() {
      let r = 0;
      let u = 0;
      for (const s of steps) {
        if (s === "R") r++;
        else u++;
      }
      return { r, u };
    }

    function takeStep(dir) {
      const { r, u } = curPos();
      if (dir === "R" && r >= cols) {
        ctx.sfx.whoosh();
        return;
      }
      if (dir === "U" && u >= rows) {
        ctx.sfx.whoosh();
        return;
      }
      steps.push(dir);
      const nr = r + (dir === "R" ? 1 : 0);
      const nu = u + (dir === "U" ? 1 : 0);
      if (nr === cols && nu === rows) {
        const key = steps.join("");
        const isNew = !found.has(key);
        found.set(key, [...steps]);
        if (found.size === comb(cols + rows, cols) && isNew) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const total = comb(cols + rows, cols);
      const { r, u } = curPos();
      const arrived = r === cols && u === rows;
      const complete = found.size === total;

      // Left map panel
      ctx.shape(layer, "rect", {
        x: 16,
        y: 16,
        width: 356,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const gx0 = 76;
      const gy0 = 310;
      const cw = 236 / cols;
      const ch = 228 / rows;

      for (let i = 0; i <= cols; i++) {
        ctx.shape(layer, "line", {
          x1: gx0 + i * cw,
          y1: gy0,
          x2: gx0 + i * cw,
          y2: gy0 - rows * ch,
          stroke: "var(--cb-svg-grid)",
          "stroke-width": 5,
          "stroke-linecap": "round",
        });
      }
      for (let j = 0; j <= rows; j++) {
        ctx.shape(layer, "line", {
          x1: gx0,
          y1: gy0 - j * ch,
          x2: gx0 + cols * cw,
          y2: gy0 - j * ch,
          stroke: "var(--cb-svg-grid)",
          "stroke-width": 5,
          "stroke-linecap": "round",
        });
      }

      // Walked path
      let px = gx0;
      let py = gy0;
      let d = `M ${px} ${py}`;
      for (const s of steps) {
        if (s === "R") px += cw;
        else py -= ch;
        d += ` L ${px} ${py}`;
      }
      ctx.shape(layer, "path", {
        d,
        fill: "none",
        stroke: "var(--cb-svg-mint)",
        "stroke-width": 8,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });

      // Goal doghouse
      ctx.shape(layer, "circle", {
        cx: gx0 + cols * cw,
        cy: gy0 - rows * ch,
        r: 22,
        fill: "var(--cb-svg-amber-fill)",
        stroke: "var(--cb-svg-amber)",
        "stroke-width": 2.4,
      });
      ctx.shape(layer, "text", { x: gx0 + cols * cw, y: gy0 - rows * ch + 9, "text-anchor": "middle", "font-size": 24 }, "🏠");

      // Puppy
      ctx.shape(layer, "circle", {
        cx: px,
        cy: py,
        r: 22,
        fill: "var(--cb-svg-mint-fill)",
        stroke: "var(--cb-svg-mint)",
        "stroke-width": 2.6,
      });
      ctx.shape(layer, "text", { x: px, y: py + 9, "text-anchor": "middle", "font-size": 24 }, "🐶");

      // Tappable next-corner targets directly on the grid!
      if (r < cols) {
        const tx = px + cw;
        const ty = py;
        const gR = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(gR, "circle", { cx: tx, cy: ty, r: 22, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4, "stroke-dasharray": "4 3" });
        ctx.shape(gR, "text", { x: tx, y: ty + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--cb-svg-blue-ink)" }, "→");
        makeClickable(gR, () => takeStep("R"), "Walk right one block");
      }
      if (u < rows) {
        const tx = px;
        const ty = py - ch;
        const gU = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(gU, "circle", { cx: tx, cy: ty, r: 22, fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)", "stroke-width": 2.4, "stroke-dasharray": "4 3" });
        ctx.shape(gU, "text", { x: tx, y: ty + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--cb-svg-amber-ink)" }, "↑");
        makeClickable(gU, () => takeStep("U"), "Walk up one block");
      }

      ctx.shape(
        layer,
        "text",
        { x: 194, y: 365, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: arrived ? "var(--cb-svg-mint)" : "var(--cb-svg-muted)" },
        arrived ? "🎉 Puppy reached home!" : "Tap → or ↑ circles to walk!",
      );

      // Right routes panel
      ctx.shape(layer, "rect", {
        x: 386,
        y: 16,
        width: 238,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.5 : 1.6,
      });
      ctx.shape(
        layer,
        "text",
        { x: 505, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 },
        `Routes Found: ${found.size} / ${total}`,
      );

      const entries = [...found.entries()];
      const listCols = 2;
      for (let i = 0; i < total; i++) {
        const c = i % listCols;
        const rw = Math.floor(i / listCols);
        const rx = 400 + c * 108;
        const ry = 62 + rw * 58;
        const entry = entries[i];
        const g = ctx.shape(layer, "g", { class: entry ? "cb-clickable" : "" });
        ctx.shape(g, "rect", {
          x: rx,
          y: ry,
          width: 100,
          height: 46,
          rx: 12,
          fill: entry ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: entry ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": 1.4,
        });
        ctx.shape(
          g,
          "text",
          { x: rx + 50, y: ry + 28, "text-anchor": "middle", "font-size": entry ? 14 : 12, "font-weight": 800 },
          entry ? entry[1].map((s) => (s === "R" ? "→" : "↑")).join("") : "?",
        );
        if (entry) {
          makeClickable(
            g,
            () => {
              steps = [...entry[1]];
              ctx.sfx.pop();
              render();
            },
            `Replay route ${i + 1}`,
          );
        }
      }

      addReadout(ctx, [
        ["Grid", `${cols}→ × ${rows}↑`],
        ["Routes", `${found.size} / ${total}`, complete ? "var(--cb-svg-mint)" : null],
        ["Steps", `${steps.length} / ${cols + rows}`],
      ]);
      ctx.status(complete ? `🌟 Found all ${total} puppy paths!` : `Routes found: ${found.size}/${total}`, complete ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2x2", label: "2×2 (6)" },
          { value: "3x2", label: "3×2 (10)" },
        ],
        "2x2",
        (v) => {
          const [c, r] = v.split("x").map(Number);
          cols = c;
          rows = r;
          steps = [];
          found.clear();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("→ Walk Right", () => takeStep("R"), { className: "cb-btn-sky" }),
      ctx.btn("↑ Walk Up", () => takeStep("U"), { className: "cb-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↺ Walk Again", () => {
        steps = [];
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 6. 3-6: Fair Pairing Handshakes
  function mountFairPairingHandshakes(ctx) {
    const animals = [
      { icon: "🐶", name: "Pup" },
      { icon: "🐱", name: "Cat" },
      { icon: "🦊", name: "Fox" },
      { icon: "🐼", name: "Panda" },
      { icon: "🐸", name: "Frog" },
    ];
    let n = 4;
    let sel = null;
    const pairs = new Set();

    const svg = ctx.svg("Fair pairing handshakes", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function pKey(a, b) {
      return a < b ? `${a}-${b}` : `${b}-${a}`;
    }

    function togglePair(a, b) {
      if (a === b) return;
      const k = pKey(a, b);
      if (pairs.has(k)) {
        pairs.delete(k);
        ctx.sfx.pop();
      } else {
        pairs.add(k);
        if (pairs.size === comb(n, 2)) ctx.sfx.win();
        else ctx.sfx.chime();
      }
      sel = null;
      render();
    }

    function render() {
      layer.replaceChildren();
      const total = comb(n, 2);
      const complete = pairs.size === total;

      ctx.shape(layer, "rect", {
        x: 16,
        y: 16,
        width: 364,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const cx = 198;
      const cy = 200;
      const R = 128;
      const pts = Array.from({ length: n }, (_, i) => {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      // Ribbons between pairs
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const k = pKey(i, j);
          const on = pairs.has(k);
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "line", {
            x1: pts[i][0],
            y1: pts[i][1],
            x2: pts[j][0],
            y2: pts[j][1],
            stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
            "stroke-width": on ? 5 : 2.5,
            "stroke-dasharray": on ? null : "6 5",
            "stroke-linecap": "round",
          });
          ctx.shape(g, "line", {
            x1: pts[i][0],
            y1: pts[i][1],
            x2: pts[j][0],
            y2: pts[j][1],
            stroke: "transparent",
            "stroke-width": 22,
          });
          makeClickable(g, () => togglePair(i, j), `Handshake between ${animals[i].name} and ${animals[j].name}`, on);
        }
      }

      for (let i = 0; i < n; i++) {
        const [vx, vy] = pts[i];
        const isSel = sel === i;
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "circle", {
          cx: vx,
          cy: vy,
          r: 28,
          fill: isSel ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isSel ? "var(--cb-svg-amber)" : "var(--cb-svg-blue)",
          "stroke-width": isSel ? 3.5 : 2.2,
        });
        ctx.shape(g, "text", { x: vx, y: vy + 9, "text-anchor": "middle", "font-size": 26 }, animals[i].icon);
        makeClickable(
          g,
          () => {
            if (sel === null) {
              sel = i;
              ctx.sfx.pop();
              render();
            } else if (sel === i) {
              sel = null;
              ctx.sfx.pop();
              render();
            } else {
              togglePair(sel, i);
            }
          },
          `Select ${animals[i].name} to shake hands`,
          isSel,
        );
      }

      // Right checklist panel
      ctx.shape(layer, "rect", {
        x: 394,
        y: 16,
        width: 230,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.5 : 1.6,
      });
      ctx.shape(
        layer,
        "text",
        { x: 509, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 },
        `Handshakes: ${pairs.size} / ${total}`,
      );

      const allKeys = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) allKeys.push([i, j, pKey(i, j)]);
      allKeys.forEach(([i, j, k], idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const rx = 408 + col * 104;
        const ry = 62 + row * 56;
        const on = pairs.has(k);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: rx,
          y: ry,
          width: 96,
          height: 44,
          rx: 12,
          fill: on ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": 1.6,
        });
        ctx.shape(
          g,
          "text",
          { x: rx + 48, y: ry + 29, "text-anchor": "middle", "font-size": 18 },
          `${animals[i].icon}🤝${animals[j].icon}`,
        );
        makeClickable(g, () => togglePair(i, j), `Toggle handshake ${i + 1}-${j + 1}`, on);
      });

      addReadout(ctx, [
        ["Friends (n)", `${n}`],
        ["Handshakes", `${pairs.size} / ${total}`, complete ? "var(--cb-svg-mint)" : null],
        ["Formula", `${n}×${n - 1} ÷ 2 = ${total}`],
      ]);
      ctx.status(complete ? `🌟 All ${total} handshakes shared!` : `Tap two friends or ribbons (${pairs.size}/${total})`, complete ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "3", label: "3 Friends (3)" },
          { value: "4", label: "4 Friends (6)" },
          { value: "5", label: "5 Friends (10)" },
        ],
        "4",
        (v) => {
          n = Number(v);
          sel = null;
          pairs.clear();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn(
        "🤝 Connect All",
        () => {
          for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.add(pKey(i, j));
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Clear", () => {
        pairs.clear();
        sel = null;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 7. 3-6: Tower Stacking Permutations
  function mountTowerStackOrders(ctx) {
    const blocks = [
      { id: 0, name: "Berry", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
      { id: 1, name: "Sky", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { id: 2, name: "Mint", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
    ];
    let stack = [0, 1, 2]; // bottom -> top
    let sel = null;
    const found = new Map([["0-1-2", [0, 1, 2]]]);

    const svg = ctx.svg("Tower stacking permutations", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function swapBlocks(i, j) {
      if (i === j) return;
      [stack[i], stack[j]] = [stack[j], stack[i]];
      sel = null;
      const key = stack.join("-");
      if (!found.has(key)) {
        found.set(key, [...stack]);
        if (found.size === 6) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const complete = found.size === 6;

      // Left build pad
      ctx.shape(layer, "rect", {
        x: 20,
        y: 16,
        width: 244,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        layer,
        "text",
        { x: 142, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 },
        "Drag or Tap Blocks",
      );
      ctx.shape(layer, "rect", { x: 46, y: 326, width: 192, height: 14, rx: 7, fill: "var(--cb-svg-amber)" });

      for (let pos = 0; pos < 3; pos++) {
        const b = blocks[stack[pos]];
        const by = 250 - pos * 80;
        const isSel = sel === pos;
        const g = ctx.shape(layer, "g", { class: "stem-draggable" });
        ctx.shape(g, "rect", {
          x: 68,
          y: by,
          width: 148,
          height: 68,
          rx: 16,
          fill: b.fill,
          stroke: isSel ? "var(--cb-svg-violet)" : b.stroke,
          "stroke-width": isSel ? 4 : 2.6,
        });
        ctx.shape(
          g,
          "text",
          { x: 142, y: by + 40, "text-anchor": "middle", "font-size": 16, "font-weight": 800 },
          `${b.name} (${pos === 0 ? "Bottom" : pos === 1 ? "Middle" : "Top"})`,
        );

        let moved = false;
        ctx.drag(g, {
          onStart: () => {
            moved = false;
          },
          onMove: (_, py) => {
            if (Math.abs(py - (by + 34)) > 36) moved = true;
          },
          onEnd: (_, py) => {
            if (moved) {
              let best = pos;
              let bestD = Infinity;
              for (let p = 0; p < 3; p++) {
                const d = Math.abs(py - (250 - p * 80 + 34));
                if (d < bestD) {
                  bestD = d;
                  best = p;
                }
              }
              if (best !== pos) {
                swapBlocks(pos, best);
                return;
              }
            }
            if (sel === null) {
              sel = pos;
              ctx.sfx.pop();
              render();
            } else if (sel === pos) {
              sel = null;
              ctx.sfx.pop();
              render();
            } else {
              swapBlocks(sel, pos);
            }
          },
        });
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", `${b.name} block`);
        g.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (sel === null) {
              sel = pos;
              render();
            } else swapBlocks(sel, pos);
          }
        };
      }

      // Right shelf of all 6 towers
      ctx.shape(layer, "rect", {
        x: 280,
        y: 16,
        width: 344,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.5 : 1.6,
      });
      ctx.shape(
        layer,
        "text",
        { x: 452, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 },
        `Towers Found: ${found.size} / 6 (3! = 3×2×1)`,
      );

      const entries = [...found.entries()];
      const curKey = stack.join("-");
      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const tx = 296 + col * 106;
        const ty = 64 + row * 154;
        const entry = entries[i];
        const isCur = entry && entry[0] === curKey;
        const g = ctx.shape(layer, "g", { class: entry ? "cb-clickable" : "" });
        ctx.shape(g, "rect", {
          x: tx,
          y: ty,
          width: 96,
          height: 140,
          rx: 14,
          fill: isCur ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isCur ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": isCur ? 2.4 : 1.4,
        });
        if (entry) {
          for (let p = 0; p < 3; p++) {
            const bl = blocks[entry[1][p]];
            ctx.shape(g, "rect", {
              x: tx + 16,
              y: ty + 96 - p * 34,
              width: 64,
              height: 28,
              rx: 7,
              fill: bl.fill,
              stroke: bl.stroke,
              "stroke-width": 2,
            });
          }
          makeClickable(
            g,
            () => {
              stack = [...entry[1]];
              sel = null;
              ctx.sfx.pop();
              render();
            },
            `Load tower ${i + 1}`,
          );
        } else {
          ctx.shape(
            g,
            "text",
            { x: tx + 48, y: ty + 76, "text-anchor": "middle", "font-size": 22, fill: "var(--cb-svg-muted)" },
            "?",
          );
        }
      }

      addReadout(ctx, [
        ["Blocks", "3 (3×2×1)"],
        ["Towers Found", `${found.size} / 6`, complete ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(complete ? "🌟 All 6 block towers stacked!" : `Stacked ${found.size}/6 towers — swap blocks!`, complete ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.btn(
        "🔀 Next Tower",
        () => {
          const all = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
          const next = all.find((p) => !found.has(p.join("-"))) || all[(found.size) % 6];
          stack = [...next];
          sel = null;
          found.set(stack.join("-"), [...stack]);
          if (found.size === 6) ctx.sfx.win();
          else ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Reset", () => {
        stack = [0, 1, 2];
        sel = null;
        found.clear();
        found.set("0-1-2", [0, 1, 2]);
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 8. 3-6: Secret Lock Combinations
  function mountSecretLockDials(ctx) {
    const wheelA = ["⭐", "🌙", "☀️"];
    const wheelB = ["🍎", "🍇", "🍋"];
    const wheelC = ["🔑", "🔔"];
    let numDials = 2;
    let idx = [0, 0, 0];
    const unlocked = new Set(["0-0"]);

    const svg = ctx.svg("Secret lock combinations", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function curKey() {
      return idx.slice(0, numDials).join("-");
    }

    function spinDial(d) {
      const len = d === 0 ? wheelA.length : d === 1 ? wheelB.length : wheelC.length;
      idx[d] = (idx[d] + 1) % len;
      const k = curKey();
      const total = numDials === 2 ? 9 : 18;
      if (!unlocked.has(k)) {
        unlocked.add(k);
        if (unlocked.size === total) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const total = numDials === 2 ? 9 : 18;
      const complete = unlocked.size === total;

      // Left Lock Body
      ctx.shape(layer, "rect", {
        x: 20,
        y: 16,
        width: 288,
        height: 368,
        rx: 24,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      // Shackle arch
      ctx.shape(layer, "path", {
        d: complete ? "M 114 96 V 60 A 50 42 0 0 1 214 60 V 74" : "M 114 106 V 66 A 50 42 0 0 1 214 66 V 106",
        fill: "none",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)",
        "stroke-width": 14,
        "stroke-linecap": "round",
      });
      ctx.shape(layer, "rect", {
        x: 42,
        y: 102,
        width: 244,
        height: 214,
        rx: 24,
        fill: "var(--cb-svg-amber-fill)",
        stroke: "var(--cb-svg-amber)",
        "stroke-width": 2.6,
      });

      const wheels = numDials === 2 ? [wheelA, wheelB] : [wheelA, wheelB, wheelC];
      const dw = numDials === 2 ? 86 : 64;
      const dGap = 14;
      const dx0 = 164 - (numDials * dw + (numDials - 1) * dGap) / 2;

      wheels.forEach((w, d) => {
        const x = dx0 + d * (dw + dGap);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x,
          y: 132,
          width: dw,
          height: 122,
          rx: 16,
          fill: "var(--cb-svg-panel)",
          stroke: "var(--cb-svg-amber)",
          "stroke-width": 2.4,
        });
        ctx.shape(g, "text", { x: x + dw / 2, y: 158, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-muted)" }, "▲");
        ctx.shape(g, "text", { x: x + dw / 2, y: 204, "text-anchor": "middle", "font-size": 34 }, w[idx[d]]);
        ctx.shape(g, "text", { x: x + dw / 2, y: 240, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cb-svg-muted)" }, `${w.length} icons`);
        makeClickable(g, () => spinDial(d), `Spin dial ${d + 1}`);
      });

      ctx.shape(
        layer,
        "text",
        { x: 164, y: 354, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cb-svg-ink)" },
        "Tap any dial to spin a new code!",
      );

      // Right Codebook
      ctx.shape(layer, "rect", {
        x: 322,
        y: 16,
        width: 302,
        height: 368,
        rx: 24,
        fill: "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.5 : 1.6,
      });
      ctx.shape(
        layer,
        "text",
        { x: 473, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 },
        `Codes Found: ${unlocked.size} / ${total}`,
      );

      const cols = 3;
      const bw = 88;
      const bh = numDials === 2 ? 84 : 42;
      const allCombos = [];
      for (let a = 0; a < wheelA.length; a++) {
        for (let b = 0; b < wheelB.length; b++) {
          if (numDials === 2) allCombos.push([a, b]);
          else for (let c = 0; c < wheelC.length; c++) allCombos.push([a, b, c]);
        }
      }

      allCombos.forEach((combo, pos) => {
        const col = pos % cols;
        const row = Math.floor(pos / cols);
        const bx = 336 + col * 94;
        const by = 64 + row * (bh + 8);
        const key = combo.join("-");
        const seen = unlocked.has(key);
        const isCur = key === curKey();
        ctx.shape(layer, "rect", {
          x: bx,
          y: by,
          width: bw,
          height: bh,
          rx: 12,
          fill: isCur ? "var(--cb-svg-amber-fill)" : seen ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isCur ? "var(--cb-svg-amber)" : seen ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": isCur ? 2.4 : 1.4,
        });
        const label = seen
          ? combo.map((v, d) => (d === 0 ? wheelA[v] : d === 1 ? wheelB[v] : wheelC[v])).join("")
          : "?";
        ctx.shape(
          layer,
          "text",
          { x: bx + bw / 2, y: by + bh / 2 + 7, "text-anchor": "middle", "font-size": numDials === 2 ? 22 : 16, "font-weight": 800 },
          label,
        );
      });

      addReadout(ctx, [
        ["Dials", numDials === 2 ? "3 × 3 = 9" : "3 × 3 × 2 = 18"],
        ["Unlocked", `${unlocked.size} / ${total}`, complete ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(complete ? `🔓 All ${total} lock codes found!` : `Found ${unlocked.size}/${total} lock codes`, complete ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2 Dials (3×3=9)" },
          { value: "3", label: "3 Dials (3×3×2=18)" },
        ],
        "2",
        (v) => {
          numDials = Number(v);
          idx = [0, 0, 0];
          unlocked.clear();
          unlocked.add(curKey());
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn(
        "🔓 Unlock All",
        () => {
          for (let a = 0; a < 3; a++) {
            for (let b = 0; b < 3; b++) {
              if (numDials === 2) unlocked.add(`${a}-${b}`);
              else for (let c = 0; c < 2; c++) unlocked.add(`${a}-${b}-${c}`);
            }
          }
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Lock Reset", () => {
        idx = [0, 0, 0];
        unlocked.clear();
        unlocked.add(curKey());
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 9. 3-6: Coloring Without Neighbors
  function mountMapNeighborColors(ctx) {
    const palette = [
      { id: 0, name: "Mint", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
      { id: 1, name: "Sky", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { id: 2, name: "Amber", fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
      { id: 3, name: "Coral", fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
    ];
    let brush = 0;
    // 5 garden regions with polygon coords & adjacency
    const patches = [
      { id: 0, name: "Sun", pts: "64,54 244,54 244,186 64,186", cx: 154, cy: 120 },
      { id: 1, name: "Pond", pts: "244,54 434,54 434,160 244,186", cx: 339, cy: 114 },
      { id: 2, name: "Oak", pts: "64,186 244,186 210,334 64,334", cx: 146, cy: 262 },
      { id: 3, name: "Hill", pts: "244,186 434,160 434,334 210,334", cx: 336, cy: 256 },
      { id: 4, name: "Gate", pts: "434,54 576,54 576,334 434,334", cx: 505, cy: 194 },
    ];
    const edges = [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 3],
      [1, 4],
      [2, 3],
      [3, 4],
    ];
    let colors = [0, 0, -1, -1, -1]; // starts with a neighbor clash on 0-1 so child fixes it!

    const svg = ctx.svg("Garden coloring without matching neighbors", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function clashes() {
      return edges.filter(([a, b]) => colors[a] >= 0 && colors[a] === colors[b]);
    }

    function render() {
      layer.replaceChildren();
      const bad = clashes();
      const allColored = colors.every((c) => c >= 0);
      const solved = allColored && bad.length === 0;
      const usedColors = new Set(colors.filter((c) => c >= 0)).size;

      ctx.shape(layer, "rect", {
        x: 22,
        y: 20,
        width: 596,
        height: 360,
        rx: 24,
        fill: "var(--cb-svg-panel)",
        stroke: solved ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": solved ? 3 : 1.6,
      });

      const clashingNodes = new Set(bad.flat());

      for (const p of patches) {
        const cIdx = colors[p.id];
        const pal = cIdx >= 0 ? palette[cIdx] : null;
        const hasClash = clashingNodes.has(p.id);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "polygon", {
          points: p.pts,
          fill: pal ? pal.fill : "var(--cb-svg-panel-soft)",
          stroke: hasClash ? "var(--cb-svg-coral)" : pal ? pal.stroke : "var(--cb-svg-panel-stroke)",
          "stroke-width": hasClash ? 4.5 : 2.6,
          "stroke-dasharray": hasClash ? "7 4" : null,
        });
        ctx.shape(
          g,
          "text",
          { x: p.cx, y: p.cy - 4, "text-anchor": "middle", "font-size": 16, "font-weight": 800 },
          p.name,
        );
        if (hasClash && C && typeof C.callout === "function") {
          C.callout(ctx, g, p.cx, p.cy + 18, "⚠ Clash!", {
            fontSize: 12,
            fontWeight: 800,
            bg: "var(--cb-svg-panel)",
            stroke: "var(--cb-svg-coral)",
            color: "var(--cb-svg-coral-ink)",
            padX: 9,
            padY: 3,
          });
        } else {
          ctx.shape(
            g,
            "text",
            {
              x: p.cx,
              y: p.cy + 18,
              "text-anchor": "middle",
              "font-size": 12,
              "font-weight": 800,
              fill: "var(--cb-svg-muted)",
            },
            pal ? pal.name : "Tap to paint",
          );
        }

        makeClickable(
          g,
          () => {
            colors[p.id] = brush;
            const nowBad = clashes();
            const nowAll = colors.every((c) => c >= 0);
            if (nowAll && nowBad.length === 0) ctx.sfx.win();
            else if (nowBad.some((pair) => pair.includes(p.id))) ctx.sfx.whoosh();
            else ctx.sfx.pop();
            render();
          },
          `Paint ${p.name} patch ${palette[brush].name}`,
        );
      }

      ctx.shape(
        layer,
        "text",
        {
          x: 320,
          y: 364,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: solved ? "var(--cb-svg-mint)" : bad.length ? "var(--cb-svg-coral)" : "var(--cb-svg-muted)",
        },
        solved
          ? `🌟 Valid map! Colored with ${usedColors} colors & 0 neighbor clashes!`
          : bad.length
            ? `Oops! ${bad.length} touching pair(s) share a color — repaint one!`
            : `Paint every patch so touching neighbors stay different!`,
      );

      addReadout(ctx, [
        ["Colored", `${colors.filter((c) => c >= 0).length} / 5`],
        ["Clashes", `${bad.length}`, bad.length === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Colors Used", `${usedColors} (min 3)`],
      ]);
      ctx.status(
        solved ? `🌟 Valid garden coloring (${usedColors} colors)!` : bad.length ? `${bad.length} neighbor clash(es)!` : "Tap patches to paint",
        solved ? "good" : bad.length ? "warn" : "",
      );
    }

    const colorChip = ctx.chipGroup(
      palette.map((p) => ({ value: String(p.id), label: p.name })),
      "0",
      (v) => {
        brush = Number(v);
      },
    );
    ctrlRow(ctx, [colorChip]);
    ctrlRow(ctx, [
      ctx.btn(
        "🎨 3-Color Solve",
        () => {
          colors = [0, 1, 1, 2, 0];
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Clear Paint", () => {
        colors = [-1, -1, -1, -1, -1];
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  const initialChapters = [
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
      id: "bead-necklace-orders",
      tier: "3-6",
      icon: "📿",
      title: "Bead Necklace Orders",
      prompt: "Drag or tap two beads on the cord to swap them and string every necklace!",
      speech: {
        en: "Swap beads along the string to find every unique colorful necklace!",
        fr: "Échange les perles sur le fil pour découvrir tous les colliers possibles !",
        zh: "拖动或点击交换串绳上的彩色珠子，找出全部不同的项链排法！",
        yue: "拉動或者撳兩粒珠仔調換次序，搵出全部唔同嘅頸鏈串法！",
      },
      biggerIdea: {
        summary: "Each spot along the cord picks from the beads that haven't been placed yet—so 3 beads give 3×2×1 = 6 necklaces, and 4 beads give 24!",
        formula: "n! = n × (n − 1) × … × 1  (3! = 6, 4! = 24)",
        note: "Unlike closed circular bracelets, a straight string with a clasp remembers left-to-right order.",
      },
      mount: (ctx) => mountBeadNecklaceOrders(wrapCtx(ctx)),
    },
    {
      id: "sock-box-pigeonhole",
      tier: "3-6",
      icon: "🧦",
      title: "Socks in Cozy Boxes",
      prompt: "Drop socks into the boxes until two socks MUST share the same cozy box!",
      speech: {
        en: "Drop one more sock than you have boxes, and at least one box has to hold two!",
        fr: "Avec une chaussette de plus que de boîtes, une boîte contient forcément deux chaussettes !",
        zh: "放进去的袜子比盒子多一只时，至少有一个盒子必须装两只袜子！",
        yue: "放入去嘅襪多過個盒一隻時，至少有一個盒一定會裝住兩隻襪！",
      },
      biggerIdea: {
        summary: "Even if you spread socks as evenly as possible—one in each box—the very next sock has nowhere empty left to land!",
        formula: "k > b  ⇒  at least one box holds ≥ 2 socks",
        note: "This simple sharing truth grows into Dirichlet's Pigeonhole Principle.",
      },
      mount: (ctx) => mountSockBoxPigeonhole(wrapCtx(ctx)),
    },
    {
      id: "grid-street-paths",
      tier: "3-6",
      icon: "🐶",
      title: "Puppy Grid Paths",
      prompt: "Guide the puppy right → and up ↑ along the streets to find every shortest route home!",
      speech: {
        en: "Walk only right and up along the neighborhood blocks to count every way home!",
        fr: "Marche seulement vers la droite et vers le haut pour compter tous les chemins !",
        zh: "沿着街区只向右或向上走，数一数小狗回家有多少条最短路线！",
        yue: "沿住街區只可以向右或者向上行，數下小狗返屋企有幾多條最短路線！",
      },
      biggerIdea: {
        summary: "Every shortest walk takes the exact same number of right steps and up steps—only the order of turns changes!",
        formula: "Paths on w×h grid = C(w + h, w)  (2×2 ⇒ 6,  3×2 ⇒ 10)",
        note: "Choosing which steps go right automatically fixes the up steps.",
      },
      mount: (ctx) => mountGridStreetPaths(wrapCtx(ctx)),
    },
    {
      id: "fair-pairing-handshakes",
      tier: "3-6",
      icon: "🤝",
      title: "Fair Pairing Handshakes",
      prompt: "Tap any two friends or dashed ribbons until every pair has shaken hands!",
      speech: {
        en: "Connect every pair of friends once with a handshake ribbon and count all pairs!",
        fr: "Relie chaque paire d'amis une seule fois pour compter toutes les poignées de main !",
        zh: "让每对朋友握一次手，数一数一共有多少条握手丝带！",
        yue: "令每對朋友握一次手，數下總共有幾多條握手絲帶！",
      },
      biggerIdea: {
        summary: "Each friend shakes hands with everyone else, and dividing by 2 makes sure A-with-B and B-with-A aren't counted twice!",
        formula: "Handshakes = n(n − 1) / 2  (3→3, 4→6, 5→10)",
        note: "These ribbons form the edges of the complete graph Kₙ.",
      },
      mount: (ctx) => mountFairPairingHandshakes(wrapCtx(ctx)),
    },
    {
      id: "tower-stack-orders",
      tier: "3-6",
      icon: "🧱",
      title: "Tower Stacking Orders",
      prompt: "Drag colorful blocks up and down to build all 6 different 3-block towers!",
      speech: {
        en: "Swap blocks up and down to discover all six tall tower orders!",
        fr: "Empile et échange les blocs de haut en bas pour trouver les six tours différentes !",
        zh: "上下拖动或交换彩色积木，搭出全部六种不同顺序的小高塔！",
        yue: "上下拉動或者調換彩色積木，砌出全部六種唔同次序嘅小高塔！",
      },
      biggerIdea: {
        summary: "Pick any of 3 blocks for the bottom, 2 remaining blocks for the middle, and 1 block for the top: 3 × 2 × 1 = 6!",
        formula: "3! = 3 × 2 × 1 = 6 vertical orders",
        note: "Every tower is a permutation of the three colors.",
      },
      mount: (ctx) => mountTowerStackOrders(wrapCtx(ctx)),
    },
    {
      id: "secret-lock-dials",
      tier: "3-6",
      icon: "🔒",
      title: "Secret Lock Combinations",
      prompt: "Tap each dial wheel to spin picture codes and unlock every treasure combo!",
      speech: {
        en: "Spin the lock wheels to discover every secret picture code!",
        fr: "Fais tourner les roues du cadenas pour trouver tous les codes secrets !",
        zh: "拨动密码锁上的图案转轮，找出全部秘密组合！",
        yue: "轉動密碼鎖上面嘅圖案轉輪，搵出全部秘密組合！",
      },
      biggerIdea: {
        summary: "Because each dial spins freely without blocking the others, you multiply the number of pictures on every wheel!",
        formula: "Total codes = d₁ × d₂ × … × dₘ  (3×3 = 9, 3×3×2 = 18)",
        note: "Combination locks are actually Cartesian products of dial symbols.",
      },
      mount: (ctx) => mountSecretLockDials(wrapCtx(ctx)),
    },
    {
      id: "map-neighbor-colors",
      tier: "3-6",
      icon: "🎨",
      title: "Coloring Without Neighbors",
      prompt: "Pick paint colors and tap garden patches so no touching neighbors match!",
      speech: {
        en: "Paint every garden patch so touching neighbors always wear different colors!",
        fr: "Colorie chaque parcelle pour que deux voisines n'aient jamais la même couleur !",
        zh: "给花园地块涂颜色，让相邻的块块永远不撞色！",
        yue: "幫花園地塊油顏色，令相鄰嘅地塊永遠唔會撞色！",
      },
      biggerIdea: {
        summary: "Proper graph coloring picks one label per region while forbidding shared borders from having the same color—and our 5-patch garden only needs 3 colors!",
        formula: "χ(G) ≤ Δ(G) + 1   (here χ = 3 colors suffice)",
        note: "Even giant planar maps never need more than 4 colors (Four-Color Theorem)!",
      },
      mount: (ctx) => mountMapNeighborColors(wrapCtx(ctx)),
    },
  ];

  window.ComboLab = {
    clamp,
    fmt,
    safeDiv,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    makeClickable,
    fact,
    comb,
    perm,
    derangement,
    catalan,
    fib,
    stirling2,
    stirling1,
    bell,
    gcd,
    modPow,
    u1Chapters: initialChapters,
  };

  S.create({
    id: "combinatorics",
    title: "Combinatorics · Outfit Factory",
    icon: "👕",
    subtitle: "Count outfits, paths, trees, Ramsey parties, Young tableaux, sandpiles & genome assembly.",
    help: "Tap and drag directly on the stage across 68 chapters in 8 units from Ages 3–6 to PhD + Extra.",
    initialChapters,
    units: [
      {
        id: "u1-early-counting",
        level: "3-6",
        course: "Early Counting",
        title: "Unit 1 · Outfits, Orders & Boxes",
        shortTitle: "Unit 1 · Outfits",
        icon: "👕",
        script: "units/u1-early-counting.js",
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
        id: "u2-counting-principles",
        level: "7-12",
        course: "Counting Principles",
        title: "Unit 2 · Trees, Stars & Bars, Venn & Brackets",
        shortTitle: "Unit 2 · Counting",
        icon: "🌳",
        script: "units/u2-counting-principles.js",
        chapters: [
          { id: "multiplication-tree", tier: "7-12", title: "Multiplication Decision Trees", icon: "🌳", prompt: "Tap branches or toggle stage sizes to watch the decision tree multiply leaves!", formula: "Total leaves = b₁ × b₂ × b₃" },
          { id: "factorial-lineup", tier: "7-12", title: "Animal Lineup n!", icon: "🐾", prompt: "Drag or tap animal friends to swap spots and discover every lineup!", formula: "n! = n × (n − 1) × … × 1" },
          { id: "pigeonhole-socks", tier: "7-12", title: "Pigeonhole Socks", icon: "🧦", prompt: "Drag the sock handle or tap drawers in the dark until a matching pair is forced!", formula: "k > c ⇒ ≥ ⌈k/c⌉ ≥ 2 in one box" },
          { id: "stars-and-bars", tier: "7-12", title: "Stars & Bars Candy Dividers", icon: "🍬", prompt: "Slide the divider bars between candies to split n sweets into k jars!", formula: "C(n + k − 1, k − 1)" },
          { id: "inclusion-exclusion-venn", tier: "7-12", title: "Inclusion-Exclusion Venn", icon: "⭕", prompt: "Drag the ↔ overlap handle and tap tokens to stop double-counting!", formula: "|A∪B| = |A| + |B| − |A∩B|" },
          { id: "derangements-hat-swap", tier: "7-12", title: "Derangements !n & Secret Santa", icon: "🎩", prompt: "Swap hats between guests until NO guest wears their own hat back!", formula: "!n = n! ∑ (−1)^k / k! ≈ n!/e" },
          { id: "lattice-grid-walks", tier: "7-12", title: "Lattice Grid Walks & Obstacles", icon: "🗺️", prompt: "Tap grid corners to add or clear puddles and watch DP route counts update live!", formula: "W(x,y) = W(x−1,y) + W(x,y−1)" },
          { id: "tournament-brackets", tier: "7-12", title: "Knockout vs Round-Robin Brackets", icon: "🏆", prompt: "Tap teams to crown winners and compare n−1 knockout games vs C(n,2) round-robin!", formula: "Knockout: n − 1 vs Round-Robin: C(n,2)" },
        ],
      },
      {
        id: "u3-hs-combinatorics",
        level: "hs",
        course: "High School Combinatorics",
        title: "Unit 3 · Binomials, Catalan, Euler & Hall",
        shortTitle: "Unit 3 · HS Combo",
        icon: "🔺",
        script: "units/u3-hs-combinatorics.js",
        chapters: [
          { id: "choose-committee-ncr", tier: "hs", title: "Permutations vs Choose nCr", icon: "👥", prompt: "Pick k teammates, then collapse k! duplicate orderings into C(n,k)!", formula: "C(n,k) = P(n,k) / k!" },
          { id: "pascal-triangle-paths", tier: "hs", title: "Pascal's Triangle & Grid Paths", icon: "🔺", prompt: "Tap any Pascal number or walk → and ↑ on the street grid to count paths!", formula: "C(n,k) = C(n−1,k−1) + C(n−1,k)" },
          { id: "pigeonhole-proofs-mod", tier: "hs", title: "Pigeonhole Modular & Square Proofs", icon: "🎯", prompt: "Drop dots into unit sub-squares or pick integers mod m until a collision forces a proof!", formula: "k > m² ⇒ two dots within √2/m" },
          { id: "catalan-parentheses-dyck", tier: "hs", title: "Catalan Mountain Dyck Paths", icon: "⛰️", prompt: "Climb ↗ Up and ↘ Down to trace valid mountains that never dip under water!", formula: "Cₙ = C(2n,n) / (n + 1)" },
          { id: "fibonacci-domino-tilings", tier: "hs", title: "Fibonacci Domino Tilings", icon: "🀫", prompt: "Tap board slots to place 1×1 squares or 1×2 dominoes and verify F_{n+1} tilings!", formula: "T(n) = T(n−1) + T(n−2) = Fₙ₊₁" },
          { id: "eulerian-konigsberg-bridges", tier: "hs", title: "Eulerian Trails & Königsberg", icon: "🌉", prompt: "Cross bridges across the Pregel river, or build an 8th bridge to unlock an Eulerian trail!", formula: "Euler trail ⇔ 0 or 2 odd-degree vertices" },
          { id: "bipartite-hall-marriage", tier: "hs", title: "Bipartite Matching & Hall's Theorem", icon: "💞", prompt: "Tap edges to match workers to jobs, or spot Hall's bottleneck where |N(S)| < |S|!", formula: "Perfect matching ⇔ ∀S, |N(S)| ≥ |S|" },
          { id: "multinomial-circular-burnside", tier: "hs", title: "Multinomial Words & Circular Seating", icon: "🎡", prompt: "Swap word letters for n!/(a!b!c!) anagrams or spin circular seats to divide out rotations!", formula: "n! / (a!b!c!)  |  (n−1)! circular" },
        ],
      },
      {
        id: "u4-ug-enumerative",
        level: "ug",
        course: "Undergraduate Enumerative & Graph Theory",
        title: "Unit 4 · Generating Functions, Trees & Extremal",
        shortTitle: "Unit 4 · UG Enum",
        icon: "🕸️",
        script: "units/u4-ug-enumerative.js",
        chapters: [
          { id: "generating-functions-coins", tier: "ug", title: "Generating Function Coins", icon: "💰", prompt: "Toggle coin bags and drag the S handle to read [xˢ] combinations off a polynomial!", formula: "[xˢ] ∏ (1 + x^{cᵢ} + …)" },
          { id: "exponential-generating-functions", tier: "ug", title: "Exponential Generating Functions", icon: "📈", prompt: "Compare OGF vs EGF coefficients n![xⁿ/n!] for labeled sequences, sets, and derangements!", formula: "e^{−x}/(1−x) = ∑ !n · xⁿ/n!" },
          { id: "stirling-numbers-kinds", tier: "ug", title: "Stirling Numbers 1st & 2nd Kind", icon: "🌀", prompt: "Split n elements into k cycles c(n,k) or k non-empty blocks S(n,k)!", formula: "xⁿ = ∑ S(n,k) x^{k̲}" },
          { id: "bell-set-partitions", tier: "ug", title: "Bell Numbers & Set Partitions", icon: "🔔", prompt: "Assign elements into groups to explore all Bₙ set partitions and Bell's recurrence!", formula: "Bₙ₊₁ = ∑ C(n,k) Bₖ" },
          { id: "prufer-cayley-trees", tier: "ug", title: "Prüfer Codes & Cayley's nⁿ⁻²", icon: "🌲", prompt: "Tap Prüfer digits or prune the smallest leaf to walk the tree ↔ sequence bijection!", formula: "# labeled trees on n = nⁿ⁻²" },
          { id: "chromatic-polynomials", tier: "ug", title: "Chromatic Polynomials P(G, k)", icon: "🎨", prompt: "Test k-colorings on graphs and step deletion-contraction P(G) = P(G−e) − P(G/e)!", formula: "P(G,k) = P(G−e,k) − P(G/e,k)" },
          { id: "ramsey-party-k6", tier: "ug", title: "Ramsey Party R(3,3) = 6", icon: "🕸️", prompt: "Paint every edge Red or Blue and try to dodge a single-color triangle!", formula: "R(3,3) = 6" },
          { id: "turan-extremal-graphs", tier: "ug", title: "Turán Triangle-Free Graphs", icon: "📐", prompt: "Add edges on n vertices without making a triangle and test Mantel's ⌊n²/4⌋ ceiling!", formula: "ex(n, K₃) = ⌊n² / 4⌋" },
          { id: "polya-necklace-enumeration", tier: "ug", title: "Pólya Necklace Enumeration", icon: "📿", prompt: "Rotate and flip k-colored rings to verify Pólya's cycle-index average!", formula: "Z_G(k, k, …) = (1/|G|) ∑ k^{c(g)}" },
          { id: "sperner-chains-posets", tier: "ug", title: "Sperner Antichains & Posets", icon: "💎", prompt: "Pick subsets in the Boolean lattice Bₙ to build the largest incomparable antichain!", formula: "max |A| = C(n, ⌊n/2⌋)" },
        ],
      },
      {
        id: "u5-ms-algebraic",
        level: "ms",
        course: "Graduate Algebraic & Spectral Combinatorics",
        title: "Unit 5 · Tableaux, Matroids, Tutte & Expanders",
        shortTitle: "Unit 5 · MS Algebraic",
        icon: "📊",
        script: "units/u5-ms-algebraic.js",
        chapters: [
          { id: "young-tableaux-hooks", tier: "ms", title: "Young Tableaux & Hook-Length", icon: "📊", prompt: "Tap any box in a Ferrers diagram to inspect its hook length and compute f^λ!", formula: "f^λ = n! / ∏ h(□)" },
          { id: "rsk-correspondence", tier: "ms", title: "RSK Insertion Correspondence", icon: "📥", prompt: "Step numbers into (P, Q) Young tableaux and watch row 1 equal the longest increasing subseq!", formula: "w ↔ (P, Q),  |P₁| = LIS(w)" },
          { id: "symmetric-schur-polynomials", tier: "ms", title: "Symmetric Schur Polynomials", icon: "💠", prompt: "Fill semistandard Young tableaux (SSYT) to build s_λ(x₁, x₂, x₃) monomial by monomial!", formula: "s_λ(x) = ∑_{T∈SSYT} x^{wt(T)}" },
          { id: "matroids-greedy-bases", tier: "ms", title: "Matroids & Greedy Bases", icon: "⚖️", prompt: "Toggle edges or vectors to verify exchange axioms and watch Greedy find the max-weight basis!", formula: "I₁,I₂∈𝓘, |I₁|<|I₂| ⇒ ∃e: I₁∪{e}∈𝓘" },
          { id: "tutte-polynomial-trees", tier: "ms", title: "Tutte Polynomial & Spanning Trees", icon: "🌿", prompt: "Delete or contract edges to evaluate T_G(1,1) spanning trees and T_G(2,0) acyclic orientations!", formula: "T_G(x,y) = T_{G−e} + T_{G/e}" },
          { id: "lovasz-local-lemma", tier: "ms", title: "Lovász Local Lemma Intuition", icon: "🎲", prompt: "Drag probability p and dependency degree d across e·p·(d+1) ≤ 1 to dodge all bad events!", formula: "e·p·(d + 1) ≤ 1 ⇒ P(∩ Āᵢ) > 0" },
          { id: "szemeredi-regularity-3ap", tier: "ms", title: "Szemerédi Regularity & 3-APs", icon: "🟦", prompt: "Toggle edges to test ε-regular bipartite density and spot monochromatic 3-term progressions!", formula: "|d(X,Y) − d(A,B)| ≤ ε" },
          { id: "expander-spectral-gap", tier: "ms", title: "Expander Graphs & Spectral Gap", icon: "🕸️", prompt: "Compare cycle vs expander graphs, watch lazy random walks mix, and track λ₁ − λ₂!", formula: "h(G) ≥ (d − λ₂) / 2" },
        ],
      },
      {
        id: "u6-ms-phd-probabilistic",
        level: "phd",
        course: "Probabilistic, Analytic & Geometric Combinatorics",
        title: "Unit 6 · Random Graphs, Designs, Ehrhart & Clusters",
        shortTitle: "Unit 6 · Prob & Geom",
        icon: "🔬",
        script: "units/u6-ms-phd-probabilistic.js",
        chapters: [
          { id: "analytic-singularity-transfer", tier: "ms", title: "Analytic Singularity Transfer", icon: "🌀", prompt: "Drag dominant pole ρ in ℂ to watch coefficient asymptotics [zⁿ]f(z) ~ C·ρ⁻ⁿ·n^{α−1}!", formula: "[zⁿ](1 − z/ρ)^{−α} ~ ρ⁻ⁿ n^{α−1}/Γ(α)" },
          { id: "random-graph-phase-transition", tier: "ms", title: "Random Graphs G(n,p) Giant Component", icon: "🌐", prompt: "Drag mean degree c = np past c = 1 to watch the giant component snap into existence!", formula: "c = np > 1 ⇒ θ = 1 − e^{−cθ} > 0" },
          { id: "probabilistic-alteration-moment", tier: "ms", title: "Probabilistic Alteration & 2nd Moment", icon: "🧪", prompt: "Tune edge probability p to delete bad triangles and survive with a large independent set!", formula: "α(G) ≥ n − (n choose 3)p³ / …" },
          { id: "steiner-triple-systems", tier: "ms", title: "Steiner Triple Systems STS(7)", icon: "🌟", prompt: "Tap lines on the Fano plane PG(2,2) so every pair of 7 points meets in a unique triple!", formula: "b = v(v − 1) / 6  (STS(7): 7 blocks)" },
          { id: "ehrhart-lattice-polynomials", tier: "phd", title: "Ehrhart Lattice Polynomials", icon: "📐", prompt: "Dilate a lattice polygon by t = 1..4 and verify L_P(t) = Area·t² + ½∂·t + 1!", formula: "L_P(t) = Vol(P)·tᵈ + … + 1" },
          { id: "hyperplane-zaslavsky-regions", tier: "phd", title: "Hyperplanes & Zaslavsky Regions", icon: "✂️", prompt: "Drag arrangement lines into concurrency to watch regions drop per Zaslavsky's χ_A(−1)!", formula: "r(𝒜) = (−1)ⁿ χ_𝒜(−1)" },
          { id: "cluster-associahedron", tier: "phd", title: "Cluster Algebras & Associahedra", icon: "💠", prompt: "Flip polygon diagonals to mutate cluster variables via Ptolemy's exchange x·x' = ac + bd!", formula: "xᵢ x'ᵢ = xₐx_c + x_b x_d" },
          { id: "flag-algebras-mantel", tier: "phd", title: "Flag Algebras & Cauchy-Schwarz", icon: "🚩", prompt: "Tune edge density p and graph balance to verify Razborov's flag sum-of-squares Mantel bound!", formula: "t(K₃, G) ≥ 0 ⇒ t(K₂) ≤ 1/2" },
        ],
      },
      {
        id: "u7-phd-frontiers",
        level: "phd",
        course: "PhD Combinatorial Frontiers",
        title: "Unit 7 · Incidences, VC, Sandpiles & Graphons",
        shortTitle: "Unit 7 · PhD Frontiers",
        icon: "🧬",
        script: "units/u7-phd-frontiers.js",
        chapters: [
          { id: "szemeredi-trotter-incidences", tier: "phd", title: "Szemerédi-Trotter Incidences", icon: "✨", prompt: "Drag lines across a point grid to maximize incidences and test the (mn)^{2/3} + m + n bound!", formula: "I(P, L) = O((mn)^{2/3} + m + n)" },
          { id: "vc-dimension-sauer-shelah", tier: "phd", title: "VC Dimension & Sauer-Shelah", icon: "🎯", prompt: "Drag classifier cutoffs or toggle points to shatter subsets and test the Sauer-Shelah cap!", formula: "|ℱ| ≤ ∑_{i=0}^d C(n, i)" },
          { id: "additive-cauchy-davenport", tier: "phd", title: "Cauchy-Davenport & Sumsets A+A", icon: "➕", prompt: "Pick elements A ⊆ ℤₚ to squeeze |A+A| down to min(p, 2|A| − 1) in arithmetic progressions!", formula: "|A + B| ≥ min(p, |A| + |B| − 1)" },
          { id: "coxeter-bruhat-intervals", tier: "phd", title: "Coxeter Groups & Bruhat Poset", icon: "🪢", prompt: "Apply adjacent swaps sᵢ in S₃/S₄ to climb the Bruhat interval and track inversion length ℓ(w)!", formula: "u ≤ v ⇔ subword of reduced expr" },
          { id: "permanent-vs-determinant", tier: "phd", title: "Permanent vs Determinant (#P)", icon: "🧮", prompt: "Toggle matrix entries to watch det(M) cancel with ±signs while perm(M) counts every matching!", formula: "perm(A) = ∑_{σ∈Sₙ} ∏ A_{i,σ(i)}" },
          { id: "chip-firing-sandpile", tier: "phd", title: "Chip-Firing & Abelian Sandpile", icon: "⏳", prompt: "Tap grid cells to drop sand grains and watch toppling cascades reach recurrent states!", formula: "xᵢ ≥ deg(i) ⇒ fire xᵢ − 4, +1 nbrs" },
          { id: "tropical-grassmannian-trees", tier: "phd", title: "Tropical Grassmannian Trees", icon: "🌴", prompt: "Drag tropical Plücker weights wᵢⱼ to satisfy the tropical 3-term relation and morph 4-leaf trees!", formula: "max(w₁₂+w₃₄, w₁₃+w₂₄, w₁₄+w₂₃) achieved ≥2×" },
          { id: "graphons-homomorphism-density", tier: "phd", title: "Graphons & Homomorphism Density", icon: "🟦", prompt: "Switch or paint symmetric kernel W(x,y) to integrate edge density t(K₂,W) and triangle t(K₃,W)!", formula: "t(F, W) = ∫ ∏_{(i,j)∈E} W(xᵢ,xⱼ) dx" },
        ],
      },
      {
        id: "u8-extra-applications",
        level: "ug",
        isExtra: true,
        course: "Extra Material · Real-World & Challenge Labs",
        title: "Unit 8 · Genomes, Ising, Voting & Challenge Labs",
        shortTitle: "Unit 8 · Extra Labs",
        icon: "🌟",
        script: "units/u8-extra-applications.js",
        chapters: [
          { id: "extra-dna-debruijn-assembly", tier: "ug", isExtra: true, title: "DNA k-mer de Bruijn Assembly", icon: "🧬", prompt: "Step an Eulerian path across overlapping 3-mers to assemble the full DNA strand!", formula: "Euler path in de Bruijn G_{k−1} ⇒ read" },
          { id: "extra-rubiks-burnside-count", tier: "ug", isExtra: true, title: "Rubik's Cube & Burnside Count", icon: "🧊", prompt: "Spin symmetry transformations of a 2×2 face to average fixed colorings via Burnside's Lemma!", formula: "|X/G| = (1/|G|) ∑ |X^g|" },
          { id: "extra-ising-dimer-tilings", tier: "phd", isExtra: true, title: "Ising Spins & Dimer Tilings", icon: "🧲", prompt: "Flip lattice spins or domino dimers to compute Boltzmann energy H = −J ∑ sᵢsⱼ and Z!", formula: "Z(β) = ∑_σ exp(−β H(σ))" },
          { id: "extra-latin-square-sudoku", tier: "7-12", isExtra: true, title: "Latin Squares & Orthogonal Pairs", icon: "🔢", prompt: "Tap cells to finish the 3×3 number-and-letter grid so every pair appears once!", formula: "Every row & column is a permutation" },
          { id: "extra-network-coding-butterfly", tier: "ms", isExtra: true, title: "Network Coding Butterfly Graph", icon: "🦋", prompt: "Toggle XOR coding at the bottleneck edge so BOTH receivers recover both packets a and b!", formula: "a ⊕ b at bottleneck ⇒ {a, b} at both sinks" },
          { id: "extra-challenge-ramsey-k5", tier: "3-6", isExtra: true, title: "Challenge: Paint K₅ Safe!", icon: "⭐", prompt: "Paint all 10 star-and-pentagon lines Red or Blue without making a single-color triangle!", formula: "K₅ safe 2-coloring (R(3,3) > 5)" },
          { id: "extra-rna-catalan-folding", tier: "hs", isExtra: true, title: "RNA Secondary Structure Folding", icon: "🧬", prompt: "Pair RNA bases A–U and G–C with noncrossing arcs to discover Catalan hairpin folds!", formula: "Noncrossing arcs on n pairs = Cₙ" },
          { id: "extra-arrows-voting-paradox", tier: "hs", isExtra: true, title: "Arrow's Voting & Condorcet Cycles", icon: "🗳️", prompt: "Drag voter group sizes to trigger a Condorcet rock-paper-scissors cycle A ≻ B ≻ C ≻ A!", formula: "No IIA, non-dictatorial, unanimous rule" },
          { id: "extra-kidney-exchange-matching", tier: "ug", isExtra: true, title: "Optimal Kidney Exchange Matching", icon: "🏥", prompt: "Select compatible 2-cycles and 3-cycles on the donor graph to maximize patient transplants!", formula: "max ∑ |Cᵢ| over vertex-disjoint cycles" },
        ],
      },
    ],
  });

  document.title = "Combinatorics · Outfit Factory · Baby Apps";
})();
