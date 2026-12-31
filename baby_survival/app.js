/* Wilderness Camp — 68 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;

  const clamp = (v, lo, hi) => (EC ? EC.clamp(v, lo, hi) : Math.max(lo, Math.min(hi, v)));
  const lerp = (a, b, t) => (EC ? EC.lerp(a, b, t) : a + (b - a) * t);
  const safeDiv = (n, d, fb = 0) =>
    EC ? EC.safeDiv(n, d, fb) : !Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d;
  const fmt = (v, d = 2, fb = "0") => {
    if (EC) return EC.fmt(v, d, fb);
    if (!Number.isFinite(v)) return fb;
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };
  const fmtInt = (v) => {
    if (!Number.isFinite(v)) return "0";
    const r = Math.round(v * 10) / 10;
    return Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.round(r)) : r.toFixed(1);
  };

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function playWin(ctx) {
    if (ctx.sfx?.win) ctx.sfx.win();
    else ctx.sfx?.pop?.();
  }

  function playWhistleTone(freq = 2850, dur = 0.22) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!playWhistleTone.ac) playWhistleTone.ac = new AC();
      const ac = playWhistleTone.ac;
      if (ac.state === "suspended") ac.resume();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      gain.gain.setValueAtTime(0.001, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.14, ac.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur + 0.02);
    } catch {}
  }

  function wrapCtx(ctx) {
    if (ctx._survWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--surv-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 76 ? s.slice(0, 75) + "…" : s, tone);
    };
    ctx._survWrapped = true;
    return ctx;
  }

  function wrapCtxLight(ctx) {
    if (ctx._survLightWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "#0f172a", ...(attrs || {}) } : attrs,
        text,
      );
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 76 ? s.slice(0, 75) + "…" : s, tone);
    };
    ctx._survLightWrapped = true;
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g || !Number.isFinite(x) || !Number.isFinite(y)) return;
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
    if (EC?.readout) {
      EC.readout(ctx, rows);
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
    const row = ctx.E("div", { class: "surv-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!Array.isArray(pts) || !pts.length) return "";
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
      out.push((out.length === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1));
    }
    return out.join(" ");
  }

  function makeClip(ctx, svg, id, x = 36, y = 16, width = 568, height = 368, rx = 14) {
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id });
    ctx.shape(clip, "rect", { x, y, width, height, rx });
    return `url(#${id})`;
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    const { width = 3.5, dash = "", headSize = 11, opacity = 1 } = opts;
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", { cx: x1, cy: y1, r: 4, fill: color, opacity });
      return;
    }
    const ux = dx / len;
    const uy = dy / len;
    const hs = Math.min(headSize, len * 0.65);
    const sx = x2 - ux * (hs * 0.72);
    const sy = y2 - uy * (hs * 0.72);
    const attrs = {
      x1: fmt(x1, 1),
      y1: fmt(y1, 1),
      x2: fmt(sx, 1),
      y2: fmt(sy, 1),
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      opacity,
    };
    if (dash) attrs["stroke-dasharray"] = dash;
    ctx.shape(parent, "line", attrs);
    const ang = Math.atan2(dy, dx);
    const p1 = `${x2.toFixed(1)},${y2.toFixed(1)}`;
    const p2 = `${(x2 - hs * Math.cos(ang - 0.44)).toFixed(1)},${(y2 - hs * Math.sin(ang - 0.44)).toFixed(1)}`;
    const p3 = `${(x2 - hs * Math.cos(ang + 0.44)).toFixed(1)},${(y2 - hs * Math.sin(ang + 0.44)).toFixed(1)}`;
    ctx.shape(parent, "polygon", { points: `${p1} ${p2} ${p3}`, fill: color, opacity });
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (EC?.callout) {
      return EC.callout(ctx, parent, x, y, text, {
        bg: "var(--surv-svg-panel)",
        stroke: "var(--surv-svg-panel-stroke)",
        color: "var(--surv-svg-ink)",
        ...opts,
      });
    }
    return ctx.shape(parent, "text", {
      x: clamp(x, 42, 598),
      y: clamp(y, 24, 378),
      "text-anchor": "middle",
      "font-size": opts.fontSize || 12,
      "font-weight": 800,
      fill: opts.color || "var(--surv-svg-ink)",
    }, text);
  }

  function makeStageBtn(ctx, parent, label, onActivate, attrs = {}) {
    const g = ctx.shape(parent, "g", {
      class: ("surv-stage-btn " + (attrs.class || "")).trim(),
      role: "button",
      tabindex: "0",
      "aria-label": label,
      style: "cursor:pointer",
      ...attrs,
      onclick: (e) => {
        e?.stopPropagation?.();
        onActivate(e);
      },
      onkeydown: (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate(e);
        }
      },
    });
    return g;
  }

  window.BabySurvKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    fmtInt,
    dist,
    playWin,
    playWhistleTone,
    wrapCtx,
    wrapCtxLight,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
    makeClip,
    drawArrow,
    callout,
    makeStageBtn,
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6, Synchronous): Little Explorer Camp (9 chapters)
  // =========================================================================

  // 1.1 (Preserved Ch.0): Rule of 3s Priority Triage
  function mountRuleOfThrees(ctx) {
    const svg = ctx.svg("Rule of 3s survival priority board", "0 0 640 400");
    ctx.stage.append(svg);

    const scenarios = {
      blizzard: {
        label: "❄️ Blizzard",
        bg: "#e0f2fe",
        accent: "#0369a1",
        hint: "Freezing wind! Air first, then warm shelter & fire.",
        slots: ["3 min · Air", "3 hr · Shelter", "Heat · Warmth", "3 day · Water"],
        accept: [
          ["air"],
          ["shelter", "fire"],
          ["fire", "shelter", "water"],
          ["water", "food", "fire"],
        ],
      },
      desert: {
        label: "☀️ Desert",
        bg: "#fef3c7",
        accent: "#b45309",
        hint: "Blazing sun! Shade shelter stops sweat loss.",
        slots: ["3 min · Air", "3 hr · Shade", "3 day · Water", "3 wk · Food"],
        accept: [["air"], ["shelter"], ["water"], ["food", "fire"]],
      },
      smoke: {
        label: "💨 Smoke Room",
        bg: "#ffedd5",
        accent: "#dc2626",
        hint: "Thick smoke! Fresh air comes first, every second counts.",
        slots: ["3 min · Fresh Air", "3 hr · Safe Exit", "3 day · Water", "3 wk · Food"],
        accept: [["air"], ["shelter"], ["water", "fire"], ["food", "water"]],
      },
    };

    const cards = [
      { id: "air", icon: "🌬️", label: "Air", timer: "3 min", color: "#0369a1", x: 64, y: 322 },
      { id: "shelter", icon: "⛺", label: "Shelter", timer: "3 hr", color: "#15803d", x: 184, y: 322 },
      { id: "water", icon: "💧", label: "Water", timer: "3 day", color: "#1d4ed8", x: 304, y: 322 },
      { id: "fire", icon: "🔥", label: "Fire", timer: "Heat", color: "#c2410c", x: 424, y: 322 },
      { id: "food", icon: "🍲", label: "Food", timer: "3 wk", color: "#7e22ce", x: 544, y: 322 },
    ];

    const slotCoords = [
      { x: 19, y: 92, w: 146, h: 118 },
      { x: 171, y: 92, w: 146, h: 118 },
      { x: 323, y: 92, w: 146, h: 118 },
      { x: 475, y: 92, w: 146, h: 118 },
    ];

    let scenarioKey = "blizzard";
    let placed = [null, null, null, null];
    let selectedCard = null;
    let dragPos = null;

    const sceneBg = ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22 });
    const titleBanner = ctx.shape(svg, "text", {
      x: 320,
      y: 44,
      "text-anchor": "middle",
      "font-size": 19,
      "font-weight": 800,
    });
    const subBanner = ctx.shape(svg, "text", {
      x: 320,
      y: 68,
      "text-anchor": "middle",
      "font-size": 13.5,
      "font-weight": 700,
      fill: "#334155",
    });

    const slotsLayer = ctx.shape(svg, "g", {});
    const cardsLayer = ctx.shape(svg, "g", {});

    function scorePlacement() {
      const sc = scenarios[scenarioKey];
      let filled = 0;
      let correct = 0;
      for (let i = 0; i < 4; i++) {
        if (placed[i]) {
          filled++;
          if (sc.accept[i].includes(placed[i])) correct++;
        }
      }
      return { filled, correct };
    }

    function placeCardInSlot(cardId, slotIdx) {
      for (let i = 0; i < 4; i++) {
        if (placed[i] === cardId) placed[i] = null;
      }
      placed[slotIdx] = cardId;
      selectedCard = null;
      const { filled, correct } = scorePlacement();
      if (filled === 4 && correct === 4) {
        playWin(ctx);
        ctx.status("All 4 survival priorities matched! Rule of 3s ready!", "good");
      } else {
        ctx.sfx.pop();
        ctx.status(`Placed ${cards.find((c) => c.id === cardId).label} in Slot #${slotIdx + 1}.`);
      }
      render();
    }

    function render() {
      const sc = scenarios[scenarioKey];
      sceneBg.setAttribute("fill", sc.bg);
      sceneBg.setAttribute("stroke", sc.accent);
      sceneBg.setAttribute("stroke-width", "2.5");
      titleBanner.textContent = sc.label + " · Put Priorities in Order";
      subBanner.textContent = sc.hint;

      slotsLayer.replaceChildren();
      slotCoords.forEach((box, idx) => {
        const cardId = placed[idx];
        const card = cards.find((c) => c.id === cardId);
        const isGood = card && sc.accept[idx].includes(card.id);
        const g = ctx.shape(slotsLayer, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": `Priority slot ${idx + 1}: ${sc.slots[idx]}`,
          style: "cursor:pointer",
          onclick: () => {
            if (selectedCard) {
              placeCardInSlot(selectedCard, idx);
            } else if (placed[idx]) {
              placed[idx] = null;
              ctx.sfx.pop();
              render();
            }
          },
          onkeydown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (selectedCard) placeCardInSlot(selectedCard, idx);
              else if (placed[idx]) {
                placed[idx] = null;
                ctx.sfx.pop();
                render();
              }
            }
          },
        });
        ctx.shape(g, "rect", {
          x: box.x,
          y: box.y,
          width: box.w,
          height: box.h,
          rx: 16,
          fill: card ? "#ffffff" : "rgba(255,255,255,0.75)",
          stroke: card ? (isGood ? "#16a34a" : "#d97706") : sc.accent,
          "stroke-width": card ? 3 : 2,
          "stroke-dasharray": card ? "none" : "6 4",
        });
        ctx.shape(g, "text", {
          x: box.x + box.w / 2,
          y: box.y + 24,
          "text-anchor": "middle",
          "font-size": 11,
          "font-weight": 800,
          fill: sc.accent,
          text: `#${idx + 1} · ${sc.slots[idx]}`,
        });
        if (card) {
          ctx.shape(g, "text", {
            x: box.x + box.w / 2,
            y: box.y + 72,
            "text-anchor": "middle",
            "font-size": 36,
            text: card.icon,
          });
          ctx.shape(g, "text", {
            x: box.x + box.w / 2,
            y: box.y + 102,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 800,
            text: (isGood ? "✅ " : "↺ ") + card.label,
          });
        } else {
          ctx.shape(g, "text", {
            x: box.x + box.w / 2,
            y: box.y + 72,
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 700,
            fill: "#475569",
            text: "Drop or tap",
          });
        }
      });

      cardsLayer.replaceChildren();
      cards.forEach((card) => {
        const isPlaced = placed.includes(card.id);
        const isDragging = dragPos && dragPos.id === card.id;
        const cx = isDragging ? dragPos.x : card.x;
        const cy = isDragging ? dragPos.y : card.y;
        const isSelected = selectedCard === card.id;

        const g = ctx.shape(cardsLayer, "g", {
          class: "stem-draggable",
          role: "button",
          tabindex: "0",
          "aria-label": `${card.label} (${card.timer})`,
          opacity: isPlaced && !isDragging ? 0.42 : 1,
        });
        ctx.shape(g, "rect", {
          x: cx - 50,
          y: cy - 48,
          width: 100,
          height: 96,
          rx: 16,
          fill: "#ffffff",
          stroke: isSelected ? "#0f172a" : card.color,
          "stroke-width": isSelected ? 4 : 2.5,
        });
        ctx.shape(g, "text", {
          x: cx,
          y: cy - 30,
          "text-anchor": "middle",
          "font-size": 11,
          "font-weight": 800,
          fill: card.color,
          text: card.timer,
        });
        ctx.shape(g, "text", {
          x: cx,
          y: cy + 6,
          "text-anchor": "middle",
          "font-size": 28,
          text: card.icon,
        });
        ctx.shape(g, "text", {
          x: cx,
          y: cy + 34,
          "text-anchor": "middle",
          "font-size": 13.5,
          "font-weight": 800,
          text: card.label,
        });

        let moved = false;
        ctx.drag(g, {
          onStart: (x, y) => {
            moved = false;
            dragPos = { id: card.id, x, y };
          },
          onMove: (x, y) => {
            if (Math.hypot(x - card.x, y - card.y) > 8) moved = true;
            dragPos = { id: card.id, x: clamp(x, 55, 585), y: clamp(y, 50, 355) };
            render();
          },
          onEnd: (x, y) => {
            dragPos = null;
            if (!moved) {
              selectedCard = selectedCard === card.id ? null : card.id;
              ctx.sfx.pop();
              render();
              return;
            }
            const hitSlot = slotCoords.findIndex(
              (b) => x >= b.x - 10 && x <= b.x + b.w + 10 && y >= b.y - 10 && y <= b.y + b.h + 10,
            );
            if (hitSlot >= 0) placeCardInSlot(card.id, hitSlot);
            else render();
          },
        });
      });

      const { filled, correct } = scorePlacement();
      addReadout(ctx, [
        ["Scenario", sc.label],
        ["Slots Filled", `${filled} / 4`],
        ["Priority Match", `${correct} / 4`],
        ["Rule of 3s", "3m Air · 3h Shelter · 3d Water"],
      ]);
    }

    const chips = ctx.chipGroup(
      Object.entries(scenarios).map(([k, v]) => ({ value: k, label: v.label })),
      scenarioKey,
      (val) => {
        scenarioKey = val;
        placed = [null, null, null, null];
        selectedCard = null;
        render();
      },
    );
    const resetBtn = ctx.btn("↺ Reset Cards", () => {
      placed = [null, null, null, null];
      selectedCard = null;
      ctx.sfx.pop();
      render();
    });
    ctx.controls.append(chips, resetBtn);
    render();
  }

  // 1.2 (Preserved): Water Filter & Boiling
  function mountWaterPurify(ctx) {
    const svg = ctx.svg("Water filter and boiling pot stage", "0 0 640 400");
    ctx.stage.append(svg);

    const layersMeta = [
      { id: "cloth", label: "Cloth", color: "#f8fafc", stroke: "#94a3b8", icon: "⬜" },
      { id: "charcoal", label: "Charcoal", color: "#334155", stroke: "#0f172a", icon: "⬛" },
      { id: "fine", label: "Fine Sand", color: "#fde68a", stroke: "#d97706", icon: "🔸" },
      { id: "gravel", label: "Gravel", color: "#cbd5e1", stroke: "#64748b", icon: "🔘" },
    ];

    let bottleSlots = [null, null, null, null];
    let turbidity = 100;
    let potOnFire = false;
    let solarMode = false;
    let tempC = 20;
    let microbes = 10;
    let animPhase = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#ecfeff", stroke: "#0891b2", "stroke-width": 2 });
    const bottleGroup = ctx.shape(svg, "g", {});
    const potGroup = ctx.shape(svg, "g", {});
    const fireGroup = ctx.shape(svg, "g", {});
    const microbesGroup = ctx.shape(svg, "g", {});
    const thermoGroup = ctx.shape(svg, "g", {});

    function addLayer(id) {
      const emptyIdx = bottleSlots.indexOf(null);
      if (emptyIdx === -1) {
        ctx.status("Bottle filter is full! Pour muddy water now.", "warn");
        return;
      }
      if (bottleSlots.includes(id)) {
        ctx.status("That filter layer is already inside!", "warn");
        return;
      }
      bottleSlots[emptyIdx] = id;
      ctx.sfx.pop();
      render();
    }

    function pourWater() {
      const orderScore =
        (bottleSlots[0] === "cloth" ? 1 : 0) +
        (bottleSlots[1] === "charcoal" ? 1 : 0) +
        (bottleSlots[2] === "fine" ? 1 : 0) +
        (bottleSlots[3] === "gravel" ? 1 : 0);
      const count = bottleSlots.filter(Boolean).length;
      if (count === 0) {
        turbidity = 98;
        ctx.status("No filter layers! Mud passed straight into the pot.", "danger");
      } else {
        turbidity = Math.max(4, 95 - count * 18 - orderScore * 5);
        ctx.sfx.pop();
        ctx.status(
          orderScore === 4
            ? "Crystal clear filtered water! Now boil it to kill microbes!"
            : `Filtered (${count}/4 layers). Tip: Cloth -> Charcoal -> Sand -> Gravel!`,
          orderScore === 4 ? "good" : "warn",
        );
      }
      render();
    }

    function render() {
      bottleGroup.replaceChildren();
      ctx.shape(bottleGroup, "text", { x: 106, y: 38, "text-anchor": "middle", "font-size": 15, "font-weight": 800, text: "1. Bottle Filter" });
      ctx.shape(bottleGroup, "path", {
        d: "M 42 56 L 170 56 L 170 210 L 126 250 L 126 272 L 86 272 L 86 250 L 42 210 Z",
        fill: "#ffffff",
        stroke: "#0284c7",
        "stroke-width": 3,
      });
      for (let i = 0; i < 4; i++) {
        const y = 196 - i * 34;
        const item = layersMeta.find((m) => m.id === bottleSlots[i]);
        ctx.shape(bottleGroup, "rect", {
          x: 49,
          y,
          width: 114,
          height: 30,
          rx: 8,
          fill: item ? item.color : "#f1f5f9",
          stroke: item ? item.stroke : "#cbd5e1",
          "stroke-dasharray": item ? "none" : "4 3",
          "stroke-width": 2,
        });
        ctx.shape(bottleGroup, "text", {
          x: 106,
          y: y + 20,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: item?.id === "charcoal" ? "#ffffff" : "#0f172a",
          text: item ? `${item.icon} ${item.label}` : `Layer ${i + 1}`,
        });
      }

      ctx.shape(bottleGroup, "text", { x: 246, y: 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0369a1", text: "Tap Material:" });
      layersMeta.forEach((m, idx) => {
        const ty = 64 + idx * 54;
        const used = bottleSlots.includes(m.id);
        const tg = ctx.shape(bottleGroup, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": `Add ${m.label} filter layer`,
          style: "cursor:pointer",
          opacity: used ? 0.48 : 1,
          onclick: () => addLayer(m.id),
        });
        ctx.shape(tg, "rect", {
          x: 190,
          y: ty,
          width: 112,
          height: 44,
          rx: 12,
          fill: m.color,
          stroke: m.stroke,
          "stroke-width": 2.5,
        });
        ctx.shape(tg, "text", {
          x: 246,
          y: ty + 27,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: m.id === "charcoal" ? "#ffffff" : "#0f172a",
          text: `${m.icon} ${m.label}`,
        });
      });

      ctx.shape(bottleGroup, "rect", {
        x: 61,
        y: 295,
        width: 90,
        height: 68,
        rx: 10,
        fill: "#ffffff",
        stroke: "#0284c7",
        "stroke-width": 2.5,
        style: "cursor:pointer",
        onclick: pourWater,
      });
      const waterHex = turbidity > 60 ? "#92400e" : turbidity > 25 ? "#60a5fa" : "#38bdf8";
      ctx.shape(bottleGroup, "rect", { x: 65, y: 315, width: 82, height: 44, rx: 6, fill: waterHex, opacity: 0.78, "pointer-events": "none" });
      ctx.shape(bottleGroup, "text", { x: 106, y: 382, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Turbidity: ${turbidity}%` });

      potGroup.replaceChildren();
      ctx.shape(potGroup, "text", { x: 430, y: 38, "text-anchor": "middle", "font-size": 15, "font-weight": 800, text: "2. Boil or Solar Pasteurize" });

      const potY = potOnFire ? 178 : 132;
      ctx.shape(potGroup, "rect", {
        x: 345,
        y: potY,
        width: 170,
        height: 106,
        rx: 16,
        fill: "#64748b",
        stroke: "#334155",
        "stroke-width": 3,
        style: "cursor:pointer",
        onclick: () => {
          potOnFire = !potOnFire;
          ctx.sfx.pop();
          render();
        },
      });
      ctx.shape(potGroup, "rect", { x: 353, y: potY + 18, width: 154, height: 80, rx: 10, fill: waterHex, opacity: 0.85 });
      ctx.shape(potGroup, "text", {
        x: 430,
        y: potY - 8,
        "text-anchor": "middle",
        "font-size": 12.5,
        "font-weight": 800,
        text: potOnFire ? "Pot on Heat (Tap to lift)" : "Tap Pot or 'Heat Water'",
      });

      fireGroup.replaceChildren();
      if (solarMode) {
        ctx.shape(fireGroup, "circle", { cx: 430, cy: 332, r: 30, fill: "#fbbf24", stroke: "#d97706", "stroke-width": 3 });
        ctx.shape(fireGroup, "text", { x: 430, y: 342, "text-anchor": "middle", "font-size": 30, text: "☀️" });
      } else {
        ctx.shape(fireGroup, "ellipse", { cx: 430, cy: 352, rx: 66, ry: 14, fill: "#78350f" });
        if (potOnFire) {
          ctx.shape(fireGroup, "text", { x: 405, y: 342, "text-anchor": "middle", "font-size": 34, text: "🔥" });
          ctx.shape(fireGroup, "text", { x: 455, y: 342, "text-anchor": "middle", "font-size": 34, text: "🔥" });
        } else {
          ctx.shape(fireGroup, "text", { x: 430, y: 346, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "#ffffff", text: "Campfire Pit" });
        }
      }

      microbesGroup.replaceChildren();
      for (let m = 0; m < microbes; m++) {
        const mx = 372 + ((m * 31 + Math.sin(animPhase + m) * 10) % 116);
        const my = potY + 34 + ((m * 19 + Math.cos(animPhase * 1.3 + m) * 8) % 54);
        ctx.shape(microbesGroup, "circle", { cx: mx, cy: my, r: 4.5, fill: "#166534", stroke: "#dcfce7", "stroke-width": 1.2 });
      }
      if (tempC >= 85) {
        for (let b = 0; b < 6; b++) {
          const bx = 368 + b * 24;
          const by = potY + 86 - ((animPhase * 22 + b * 17) % 62);
          ctx.shape(microbesGroup, "circle", { cx: bx, cy: by, r: 4, fill: "rgba(255,255,255,0.85)" });
        }
      }

      thermoGroup.replaceChildren();
      ctx.shape(thermoGroup, "rect", { x: 554, y: 92, width: 28, height: 196, rx: 14, fill: "#ffffff", stroke: "#475569", "stroke-width": 2.5 });
      const fillH = Math.round(((tempC - 15) / 90) * 170);
      ctx.shape(thermoGroup, "rect", {
        x: 560,
        y: 280 - fillH,
        width: 16,
        height: fillH,
        rx: 8,
        fill: tempC >= 100 ? "#dc2626" : tempC >= 65 ? "#f59e0b" : "#0ea5e9",
      });
      ctx.shape(thermoGroup, "text", { x: 568, y: 312, "text-anchor": "middle", "font-size": 15, "font-weight": 800, text: `${Math.round(tempC)}°C` });
      ctx.shape(thermoGroup, "text", {
        x: 568,
        y: 334,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: microbes === 0 && turbidity <= 25 ? "#15803d" : "#b45309",
        text: microbes === 0 ? "✅ Safe!" : `${microbes} germs`,
      });

      addReadout(ctx, [
        ["Filter Layers", `${bottleSlots.filter(Boolean).length} / 4`],
        ["Water Clarity", `${100 - turbidity}%`],
        ["Temperature", `${Math.round(tempC)} °C`],
        ["Live Microbes", microbes === 0 ? "0 (Pasteurized!)" : String(microbes)],
      ]);
    }

    const timer = setInterval(() => {
      animPhase += 0.16;
      const targetTemp = potOnFire ? (solarMode ? 72 : 100) : 20;
      if (Math.abs(tempC - targetTemp) > 0.4) {
        tempC += (targetTemp - tempC) * 0.12;
      } else {
        tempC = targetTemp;
      }
      if (tempC >= 65 && microbes > 0) {
        if (Math.floor(animPhase * 3) % 3 === 0) microbes = Math.max(0, microbes - 1);
        if (microbes === 0) {
          playWin(ctx);
          ctx.status(
            turbidity <= 25
              ? "Safe, clear, germ-free drinking water!"
              : "Germs killed! Filter first for crystal-clear water.",
            turbidity <= 25 ? "good" : "warn",
          );
        }
      }
      render();
    }, 90);
    ctx.onCleanup(() => clearInterval(timer));

    ctrlRow(
      ctx,
      layersMeta.map((m) => ctx.btn(`${m.icon} + ${m.label}`, () => addLayer(m.id))),
    );
    ctrlRow(ctx, [
      ctx.btn("💧 Pour Water", pourWater, { primary: true }),
      ctx.btn("🔥 Heat / Lift Pot", () => {
        potOnFire = !potOnFire;
        ctx.sfx.pop();
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("☀️ Solar / Fire", () => {
        solarMode = !solarMode;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Reset", () => {
        bottleSlots = [null, null, null, null];
        turbidity = 100;
        potOnFire = false;
        tempC = 20;
        microbes = 10;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 1.3: Cozy Layer-Up Clothing (3-6)
  function mountCozyLayerUp(ctx) {
    const svg = ctx.svg("Layer-up clothing warmth puzzle", "0 0 640 400");
    ctx.stage.append(svg);

    const weatherModes = {
      sunny: { label: "☀️ Mild Sun", ambC: 18, wind: 5, target: [1, 2], sky: "var(--surv-sky)" },
      windy: { label: "💨 Breezy Ridge", ambC: 6, wind: 26, target: [2.2, 3.5], sky: "var(--surv-mint)" },
      snowy: { label: "❄️ Snowy Trail", ambC: -8, wind: 20, target: [3.2, 4.6], sky: "var(--surv-amber)" },
    };

    const gearList = [
      { id: "base", label: "Wool Shirt", icon: "👕", clo: 1.0, windBlock: 0.1, x: 96, y: 112 },
      { id: "fleece", label: "Cozy Fleece", icon: "🧥", clo: 1.4, windBlock: 0.2, x: 96, y: 202 },
      { id: "shell", label: "Wind Shell", icon: "🪁", clo: 0.5, windBlock: 0.75, x: 544, y: 112 },
      { id: "hat", label: "Knit Hat", icon: "🧢", clo: 0.9, windBlock: 0.4, x: 544, y: 202 },
    ];

    let weatherKey = "snowy";
    let worn = { base: false, fleece: false, shell: false, hat: false };
    let dragItem = null;

    const layer = ctx.shape(svg, "g", {});

    function calcWarmth() {
      const w = weatherModes[weatherKey];
      const rawClo = gearList.reduce((acc, g) => acc + (worn[g.id] ? g.clo : 0), 0.3);
      const windCut = gearList.reduce((acc, g) => acc + (worn[g.id] ? g.windBlock : 0), 0);
      const windPenalty = (w.wind / 30) * Math.max(0.15, 1 - windCut * 0.75);
      const effClo = rawClo / (1 + windPenalty * 0.55);
      const needClo = clamp((32 - w.ambC) / 10 + w.wind * 0.02, 1.0, 4.5);
      const skinTemp = clamp(34 + (effClo - needClo) * 2.1, 27, 39.5);
      const cozy = skinTemp >= 33.2 && skinTemp <= 36.8;
      return { rawClo, effClo, needClo, skinTemp, cozy };
    }

    function toggleGear(id) {
      worn[id] = !worn[id];
      const st = calcWarmth();
      if (st.cozy) playWin(ctx);
      else ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const w = weatherModes[weatherKey];
      const st = calcWarmth();

      // Backdrop panel
      ctx.shape(layer, "rect", {
        x: 18,
        y: 16,
        width: 604,
        height: 368,
        rx: 20,
        fill: "var(--surv-svg-panel)",
        stroke: "var(--surv-svg-panel-stroke)",
        "stroke-width": 2,
      });

      // Weather header pill
      callout(ctx, layer, 320, 42, `${w.label} · ${w.ambC}°C · Wind ${w.wind} km/h`, {
        fontSize: 13,
        color: "var(--surv-svg-blue)",
      });

      // Camper drop zone in center
      const zoneColor = st.cozy ? "var(--surv-svg-green)" : st.skinTemp < 33.2 ? "var(--surv-svg-blue)" : "var(--surv-svg-coral)";
      ctx.shape(layer, "rect", {
        x: 204,
        y: 72,
        width: 232,
        height: 244,
        rx: 22,
        fill: "var(--surv-svg-panel-alt)",
        stroke: zoneColor,
        "stroke-width": 3,
        "stroke-dasharray": st.cozy ? "none" : "7 5",
      });

      // Camper torso & head
      ctx.shape(layer, "circle", { cx: 320, cy: 146, r: 30, fill: "#fed7aa", stroke: "var(--surv-svg-ink)", "stroke-width": 2.5 });
      if (worn.hat) {
        ctx.shape(layer, "path", { d: "M 290 138 Q 320 98 350 138 Z", fill: "#dc2626", stroke: "var(--surv-svg-ink)", "stroke-width": 2 });
      }
      // Face expression
      const face = st.cozy ? "😊" : st.skinTemp < 33.2 ? "🥶" : "🥵";
      ctx.shape(layer, "text", { x: 320, y: 155, "text-anchor": "middle", "font-size": 24, text: face });

      // Body layers stacked visually
      ctx.shape(layer, "rect", {
        x: 278,
        y: 184,
        width: 84,
        height: 82,
        rx: 18,
        fill: worn.shell ? "#0284c7" : worn.fleece ? "#d97706" : worn.base ? "#16a34a" : "#cbd5e1",
        stroke: "var(--surv-svg-ink)",
        "stroke-width": 2.5,
      });
      if (worn.base) {
        ctx.shape(layer, "rect", { x: 288, y: 194, width: 64, height: 18, rx: 6, fill: "#bbf7d0" });
      }
      if (worn.fleece) {
        ctx.shape(layer, "rect", { x: 284, y: 214, width: 72, height: 22, rx: 8, fill: "#fde68a" });
      }
      if (worn.shell) {
        ctx.shape(layer, "rect", { x: 280, y: 238, width: 80, height: 20, rx: 8, fill: "#bae6fd" });
      }

      ctx.shape(layer, "text", {
        x: 320,
        y: 296,
        "text-anchor": "middle",
        "font-size": 13.5,
        "font-weight": 800,
        fill: zoneColor,
        text: st.cozy ? "✅ Just Right & Cozy!" : st.skinTemp < 33.2 ? "Needs More Warmth!" : "Too Hot — Drop a Layer!",
      });

      // Comfort thermometer bar along bottom
      ctx.shape(layer, "rect", { x: 84, y: 336, width: 472, height: 22, rx: 11, fill: "var(--surv-svg-panel-alt)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(layer, "rect", { x: 266, y: 336, width: 112, height: 22, rx: 6, fill: "var(--surv-svg-green-soft)" });
      const markerX = clamp(84 + ((st.skinTemp - 27) / 12.5) * 472, 92, 548);
      ctx.shape(layer, "circle", { cx: markerX, cy: 347, r: 10, fill: zoneColor, stroke: "#ffffff", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: 118, y: 374, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--surv-svg-blue)", text: "Chilly" });
      ctx.shape(layer, "text", { x: 322, y: 374, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--surv-svg-green)", text: "Cozy Zone" });
      ctx.shape(layer, "text", { x: 522, y: 374, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--surv-svg-coral)", text: "Sweaty" });

      // Draggable & clickable garment cards
      for (const gear of gearList) {
        const isDrag = dragItem && dragItem.id === gear.id;
        const gx = isDrag ? dragItem.x : gear.x;
        const gy = isDrag ? dragItem.y : gear.y;
        const active = worn[gear.id];
        const g = ctx.shape(layer, "g", {
          class: "stem-draggable",
          role: "button",
          tabindex: "0",
          "aria-label": `${gear.label} (${active ? "worn" : "pack"})`,
        });
        ctx.shape(g, "rect", {
          x: gx - 64,
          y: gy - 36,
          width: 128,
          height: 72,
          rx: 14,
          fill: active ? "var(--surv-svg-green-soft)" : "var(--surv-svg-panel-alt)",
          stroke: active ? "var(--surv-svg-green)" : "var(--surv-svg-panel-stroke)",
          "stroke-width": active ? 3 : 2,
        });
        ctx.shape(g, "text", { x: gx, y: gy - 4, "text-anchor": "middle", "font-size": 26, text: gear.icon });
        ctx.shape(g, "text", { x: gx, y: gy + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: (active ? "✓ " : "") + gear.label });

        let moved = false;
        ctx.drag(g, {
          onStart: (x, y) => {
            moved = false;
            dragItem = { id: gear.id, x, y };
          },
          onMove: (x, y) => {
            if (Math.hypot(x - gear.x, y - gear.y) > 8) moved = true;
            dragItem = { id: gear.id, x: clamp(x, 76, 564), y: clamp(y, 56, 344) };
            render();
          },
          onEnd: (x, y) => {
            dragItem = null;
            if (!moved) {
              toggleGear(gear.id);
              return;
            }
            const inCenter = x >= 200 && x <= 440 && y >= 70 && y <= 316;
            worn[gear.id] = inCenter;
            if (calcWarmth().cozy) playWin(ctx);
            else ctx.sfx.pop();
            render();
          },
        });
      }

      ctx.status(
        st.cozy
          ? "Cozy balance! Layers trap warm air without overheating."
          : "Drag or tap layers onto the camper to match the weather!",
        st.cozy ? "good" : "",
      );
      addReadout(ctx, [
        ["Weather", w.label],
        ["Warmth (clo)", `${fmt(st.effClo, 2)} / ${fmt(st.needClo, 2)}`],
        ["Comfort Temp", `${fmt(st.skinTemp, 1)} °C`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        Object.entries(weatherModes).map(([k, v]) => ({ value: k, label: v.label })),
        weatherKey,
        (v) => {
          weatherKey = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↺ Strip All Layers", () => {
        worn = { base: false, fleece: false, shell: false, hat: false };
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 1.4: Shade-Tree Sun Shelter (3-6)
  function mountShadeTreeShelter(ctx) {
    const svg = ctx.svg("Sun shadow and shade tree shelter playground", "0 0 640 400");
    ctx.stage.append(svg);

    let sunX = 460;
    let treeX = 320;
    const hikerX = 280;
    const groundY = 308;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function sunYForX(x) {
      const t = (x - 320) / 240;
      return 62 + t * t * 75;
    }

    const sunHandle = ctx.handle(handleLayer, sunX, sunYForX(sunX), {
      color: "#d97706",
      r: 15,
      hitR: 26,
      label: "☀️",
      pulse: true,
      attrs: { "aria-label": "Drag sun across sky" },
      onDrag: (px) => {
        sunX = clamp(px, 85, 555);
        render();
      },
    });

    const treeHandle = ctx.handle(handleLayer, treeX, 198, {
      color: "#0d7a5f",
      r: 14,
      hitR: 26,
      label: "🌳",
      attrs: { "aria-label": "Drag shade canopy left or right" },
      onDrag: (px) => {
        treeX = clamp(px, 110, 530);
        render();
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      const sy = sunYForX(sunX);
      moveHandle(sunHandle, sunX, sy);
      moveHandle(treeHandle, treeX, 198);

      // Sky & Meadow
      ctx.shape(sceneLayer, "rect", { x: 14, y: 14, width: 612, height: groundY - 14, rx: 20, fill: "var(--surv-sky)" });
      ctx.shape(sceneLayer, "rect", { x: 14, y: groundY - 12, width: 612, height: 86, rx: 16, fill: "var(--surv-mint)" });

      // Canopy edges at y = 198, half-width = 64
      const canL = treeX - 64;
      const canR = treeX + 64;
      const canY = 198;
      // Project sun rays through canopy edges down to groundY
      const proj = (cx) => clamp(sunX + ((cx - sunX) * (groundY - sy)) / Math.max(20, canY - sy), 24, 616);
      const shL = proj(canL);
      const shR = proj(canR);
      const minSh = Math.min(shL, shR);
      const maxSh = Math.max(shL, shR);

      // Sun rays
      ctx.shape(sceneLayer, "line", { x1: sunX, y1: sy, x2: shL, y2: groundY, stroke: "#f59e0b", "stroke-width": 2, "stroke-dasharray": "6 5", opacity: 0.7 });
      ctx.shape(sceneLayer, "line", { x1: sunX, y1: sy, x2: shR, y2: groundY, stroke: "#f59e0b", "stroke-width": 2, "stroke-dasharray": "6 5", opacity: 0.7 });

      // Cast shadow on ground
      ctx.shape(sceneLayer, "polygon", {
        points: `${canL},${canY} ${canR},${canY} ${shR},${groundY} ${shL},${groundY}`,
        fill: "rgba(15, 23, 42, 0.14)",
      });
      ctx.shape(sceneLayer, "ellipse", {
        cx: (minSh + maxSh) / 2,
        cy: groundY + 6,
        rx: Math.max(24, (maxSh - minSh) / 2),
        ry: 12,
        fill: "#0f766e",
        opacity: 0.35,
      });

      // Tree trunk & leafy canopy
      ctx.shape(sceneLayer, "rect", { x: treeX - 13, y: 214, width: 26, height: groundY - 212, rx: 6, fill: "#92400e" });
      ctx.shape(sceneLayer, "ellipse", { cx: treeX, cy: 186, rx: 66, ry: 42, fill: "#15803d", stroke: "#14532d", "stroke-width": 2.5 });

      // Camper on picnic blanket
      const inShade = hikerX >= minSh + 10 && hikerX <= maxSh - 10;
      ctx.shape(sceneLayer, "rect", { x: hikerX - 34, y: groundY - 6, width: 68, height: 14, rx: 7, fill: "#ef4444" });
      ctx.shape(sceneLayer, "circle", { cx: hikerX, cy: groundY - 26, r: 17, fill: "#fed7aa", stroke: "#7c2d12", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: hikerX, y: groundY - 20, "text-anchor": "middle", "font-size": 18, text: inShade ? "😎" : "🥵" });

      callout(
        ctx,
        sceneLayer,
        320,
        40,
        inShade ? "Cool Shade! Sun Rays Blocked ✅" : "Camper in Hot Sun — Move the Tree!",
        { color: inShade ? "var(--surv-svg-green)" : "var(--surv-svg-coral)", fontSize: 13.5 },
      );

      ctx.status(
        inShade ? "Hiker is cool in the shadow! Try moving the sun!" : "Drag the tree canopy to cover the camper with shade!",
        inShade ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Sun Position", sunX < 240 ? "Morning East" : sunX > 400 ? "Afternoon West" : "High Noon"],
        ["Ground Temp", inShade ? "24 °C (Cool Shade)" : "41 °C (Hot Sun)"],
        ["UV Exposure", inShade ? "Low (Blocked)" : "High (Direct)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌅 Morning", () => { sunX = 130; ctx.sfx.pop(); render(); }),
      ctx.btn("☀️ Noon", () => { sunX = 320; ctx.sfx.pop(); render(); }),
      ctx.btn("🌇 Afternoon", () => { sunX = 505; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 1.5: Stay-Together Buddy Whistle (3-6)
  function mountBuddyWhistle(ctx) {
    const svg = ctx.svg("Stay-together buddy trail and whistle signal", "0 0 640 400");
    ctx.stage.append(svg);

    const leader = { x: 155, y: 245 };
    let buddy = { x: 485, y: 155 };
    let ringR = 0;
    let blasts = 0;
    let rafId = null;

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const sceneLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const buddyHandle = ctx.handle(handleLayer, buddy.x, buddy.y, {
      color: "#d97706",
      r: 15,
      hitR: 26,
      label: "🎒",
      pulse: true,
      attrs: { "aria-label": "Drag buddy hiker closer to trail leader" },
      onDrag: (px, py) => {
        buddy = { x: clamp(px, 55, 585), y: clamp(py, 55, 345) };
        render();
      },
    });

    function blowWhistle() {
      playWhistleTone(2780, 0.22);
      blasts = (blasts % 3) + 1;
      ringR = 24;
      // Gently pull buddy 35% closer toward leader when whistle sounds!
      buddy.x = lerp(buddy.x, leader.x + 70, 0.35);
      buddy.y = lerp(buddy.y, leader.y, 0.35);
      if (dist(leader.x, leader.y, buddy.x, buddy.y) <= 135 && blasts === 3) {
        playWin(ctx);
      }
      if (!rafId) {
        const tick = () => {
          ringR += 10;
          render();
          if (ringR < 260) rafId = requestAnimationFrame(tick);
          else {
            ringR = 0;
            rafId = null;
            render();
          }
        };
        rafId = requestAnimationFrame(tick);
      }
      render();
    }

    function render() {
      sceneLayer.replaceChildren();
      moveHandle(buddyHandle, buddy.x, buddy.y);

      ctx.shape(sceneLayer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-mint)", stroke: "var(--surv-svg-green)", "stroke-width": 2 });
      // Winding forest trail
      ctx.shape(sceneLayer, "path", {
        d: "M 40 270 Q 190 235 320 205 T 600 135",
        fill: "none",
        stroke: "#d97706",
        "stroke-width": 28,
        "stroke-linecap": "round",
        opacity: 0.38,
      });

      // Safe sightline circle around leader
      const dPx = dist(leader.x, leader.y, buddy.x, buddy.y);
      const dMeters = Math.round(dPx / 9);
      const together = dPx <= 135;

      ctx.shape(sceneLayer, "circle", {
        cx: leader.x,
        cy: leader.y,
        r: 135,
        fill: together ? "rgba(13, 122, 95, 0.14)" : "rgba(190, 18, 60, 0.08)",
        stroke: together ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        "stroke-width": 2.5,
        "stroke-dasharray": "7 5",
      });

      // Expanding acoustic wave ring
      if (ringR > 0) {
        ctx.shape(sceneLayer, "circle", {
          cx: leader.x,
          cy: leader.y,
          r: ringR,
          fill: "none",
          stroke: "var(--surv-svg-blue)",
          "stroke-width": 3.5,
          opacity: clamp(1 - ringR / 260, 0.1, 0.9),
        });
      }

      // Sightline dashed line
      ctx.shape(sceneLayer, "line", {
        x1: leader.x,
        y1: leader.y,
        x2: buddy.x,
        y2: buddy.y,
        stroke: together ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        "stroke-width": 2.5,
        "stroke-dasharray": "5 5",
      });

      // Leader character
      ctx.shape(sceneLayer, "circle", { cx: leader.x, cy: leader.y, r: 24, fill: "#ffffff", stroke: "var(--surv-svg-green)", "stroke-width": 3 });
      ctx.shape(sceneLayer, "text", { x: leader.x, y: leader.y + 8, "text-anchor": "middle", "font-size": 24, text: "🥾" });

      // Clickable big stage whistle button
      const wBtn = makeStageBtn(ctx, sceneLayer, "Blow buddy whistle", blowWhistle);
      ctx.shape(wBtn, "rect", {
        x: 34,
        y: 34,
        width: 170,
        height: 48,
        rx: 16,
        fill: "var(--surv-svg-panel)",
        stroke: "var(--surv-svg-blue)",
        "stroke-width": 2.5,
      });
      ctx.shape(wBtn, "text", {
        x: 119,
        y: 64,
        "text-anchor": "middle",
        "font-size": 14,
        "font-weight": 800,
        fill: "var(--surv-svg-blue)",
        text: `📣 Whistle (${blasts}/3)`,
      });

      callout(
        ctx,
        sceneLayer,
        420,
        54,
        together ? `Buddy Safe in Sight (${dMeters} m) ✅` : `Too Far (${dMeters} m) — Blow Whistle!`,
        { color: together ? "var(--surv-svg-green)" : "var(--surv-svg-coral)", fontSize: 13 },
      );

      ctx.status(
        together ? "Buddies stay inside sight & earshot on every trail!" : "Tap the whistle or drag your buddy inside the green circle!",
        together ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Trail Distance", `${dMeters} m`],
        ["Sight Zone", together ? "In Sight ✅" : "Lost Sight ⚠️"],
        ["Whistle Blasts", `${blasts} / 3`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("📣 Blow Whistle", blowWhistle, { primary: true }),
      ctx.btn("↺ Wander Buddy", () => {
        buddy = { x: 515, y: 120 };
        blasts = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 1.6: Safe Berry vs Look-Alike Check (3-6)
  function mountSafeBerryCheck(ctx) {
    const svg = ctx.svg("Magnifying lens botanical berry safety check", "0 0 640 400");
    ctx.stage.append(svg);

    const bushes = [
      {
        id: "blueberry",
        name: "Wild Blueberry",
        safe: true,
        x: 135,
        y: 195,
        berryColor: "#1d4ed8",
        clue: "5-point star crown · Single smooth oval leaves",
        shortClue: "Star crown on berry",
        choice: null,
        inspected: false,
      },
      {
        id: "baneberry",
        name: "White Baneberry",
        safe: false,
        x: 320,
        y: 195,
        berryColor: "#f8fafc",
        clue: "Dark dot 'doll eye' · Bright red thick stem",
        shortClue: "Black dot + red stem!",
        choice: null,
        inspected: false,
      },
      {
        id: "holly",
        name: "Wild Holly",
        safe: false,
        x: 505,
        y: 195,
        berryColor: "#dc2626",
        clue: "Spiky sharp leaf points · Bitter toxic berry",
        shortClue: "Spiky sharp leaves!",
        choice: null,
        inspected: false,
      },
    ];

    let lens = { x: 220, y: 115 };
    const sceneLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const lensHandle = ctx.handle(handleLayer, lens.x, lens.y, {
      color: "#0369a1",
      r: 16,
      hitR: 26,
      label: "🔍",
      pulse: true,
      attrs: { "aria-label": "Drag magnifying glass over berry bushes" },
      onDrag: (px, py) => {
        lens = { x: clamp(px, 50, 590), y: clamp(py, 50, 320) };
        for (const b of bushes) {
          if (dist(lens.x, lens.y, b.x, b.y) < 64 && !b.inspected) {
            b.inspected = true;
            ctx.sfx.pop();
          }
        }
        render();
      },
    });

    function markBush(idx, pickSafe) {
      const b = bushes[idx];
      if (!b.inspected) {
        ctx.status("Slide the 🔍 lens over that bush first to inspect its clues!", "warn");
        return;
      }
      b.choice = pickSafe;
      const right = b.choice === b.safe;
      if (right && bushes.every((x) => x.choice === x.safe)) playWin(ctx);
      else ctx.sfx.pop();
      render();
    }

    function render() {
      sceneLayer.replaceChildren();
      moveHandle(lensHandle, lens.x, lens.y);

      ctx.shape(sceneLayer, "rect", {
        x: 14,
        y: 14,
        width: 612,
        height: 372,
        rx: 22,
        fill: "var(--surv-svg-panel)",
        stroke: "var(--surv-svg-green)",
        "stroke-width": 2,
      });

      callout(ctx, sceneLayer, 320, 42, "Rule: Never eat wild berries without inspecting with an adult!", {
        color: "var(--surv-svg-ink)",
        fontSize: 13,
      });

      const activeBush = bushes.find((b) => dist(lens.x, lens.y, b.x, b.y) < 68);

      bushes.forEach((b, idx) => {
        const focused = activeBush === b;
        ctx.shape(sceneLayer, "ellipse", {
          cx: b.x,
          cy: b.y,
          rx: 68,
          ry: 56,
          fill: "var(--surv-mint)",
          stroke: focused ? "var(--surv-svg-blue)" : "var(--surv-svg-green)",
          "stroke-width": focused ? 3.5 : 2,
        });

        // Leaves (spiky for holly, smooth for others)
        if (b.id === "holly") {
          ctx.shape(sceneLayer, "polygon", {
            points: `${b.x - 36},${b.y - 10} ${b.x - 18},${b.y - 34} ${b.x},${b.y - 14} ${b.x + 18},${b.y - 34} ${b.x + 36},${b.y - 10}`,
            fill: "#15803d",
          });
        } else if (b.id === "baneberry") {
          ctx.shape(sceneLayer, "line", { x1: b.x - 20, y1: b.y + 18, x2: b.x + 20, y2: b.y - 10, stroke: "#dc2626", "stroke-width": 5, "stroke-linecap": "round" });
        }

        // Berry cluster
        [[-16, -4], [4, -14], [18, 6]].forEach(([dx, dy]) => {
          ctx.shape(sceneLayer, "circle", {
            cx: b.x + dx,
            cy: b.y + dy,
            r: 12,
            fill: b.berryColor,
            stroke: "#0f172a",
            "stroke-width": 1.8,
          });
          if (b.id === "baneberry") {
            ctx.shape(sceneLayer, "circle", { cx: b.x + dx, cy: b.y + dy, r: 3.5, fill: "#0f172a" });
          } else if (b.id === "blueberry") {
            ctx.shape(sceneLayer, "circle", { cx: b.x + dx, cy: b.y + dy - 5, r: 2.5, fill: "#93c5fd" });
          }
        });

        ctx.shape(sceneLayer, "text", {
          x: b.x,
          y: b.y + 78,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          text: b.inspected ? b.shortClue : "Drag 🔍 here",
        });

        // Two compact stage decision buttons below each bush
        const safeBtn = makeStageBtn(ctx, sceneLayer, `Mark bush ${idx + 1} safe`, () => markBush(idx, true));
        ctx.shape(safeBtn, "rect", {
          x: b.x - 62,
          y: 294,
          width: 58,
          height: 40,
          rx: 10,
          fill: b.choice === true ? "#bbf7d0" : "var(--surv-svg-panel-alt)",
          stroke: b.choice === true ? "#15803d" : "var(--surv-svg-panel-stroke)",
          "stroke-width": 2,
        });
        ctx.shape(safeBtn, "text", { x: b.x - 33, y: 319, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: b.choice === true ? "#0f172a" : "var(--surv-svg-ink)", text: "🧺 Safe" });

        const noBtn = makeStageBtn(ctx, sceneLayer, `Mark bush ${idx + 1} do not eat`, () => markBush(idx, false));
        ctx.shape(noBtn, "rect", {
          x: b.x + 4,
          y: 294,
          width: 58,
          height: 40,
          rx: 10,
          fill: b.choice === false ? "#fecdd3" : "var(--surv-svg-panel-alt)",
          stroke: b.choice === false ? "#be123c" : "var(--surv-svg-panel-stroke)",
          "stroke-width": 2,
        });
        ctx.shape(noBtn, "text", { x: b.x + 33, y: 319, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: b.choice === false ? "#0f172a" : "var(--surv-svg-ink)", text: "🚫 Wild" });
      });

      if (activeBush) {
        callout(ctx, sceneLayer, 320, 362, `Lens Clue: ${activeBush.clue}`, {
          color: activeBush.safe ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
          fontSize: 12.5,
        });
      }

      const solved = bushes.filter((b) => b.choice === b.safe).length;
      ctx.status(
        solved === 3
          ? "All 3 bushes checked safely! Leave look-alikes untouched!"
          : "Drag 🔍 over each bush to inspect leaves & stems before sorting.",
        solved === 3 ? "good" : "",
      );
      addReadout(ctx, [
        ["Inspected", `${bushes.filter((b) => b.inspected).length} / 3 bushes`],
        ["Sorted Right", `${solved} / 3`],
        ["Active Clue", activeBush ? activeBush.name : "Move 🔍"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↺ Reset Check", () => {
        bushes.forEach((b) => {
          b.inspected = false;
          b.choice = null;
        });
        lens = { x: 220, y: 115 };
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 1.7: Flashlight Shadow Signal (3-6)
  function mountFlashlightSignal(ctx) {
    const svg = ctx.svg("Night campfire flashlight beam and shadow signal", "0 0 640 400");
    ctx.stage.append(svg);

    let aim = { x: 465, y: 128 };
    let lightOn = true;
    let flashes = [];
    const target = { x: 515, y: 115 };

    const sceneLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const beamHandle = ctx.handle(handleLayer, aim.x, aim.y, {
      color: "#eab308",
      r: 14,
      hitR: 26,
      label: "🔦",
      pulse: true,
      attrs: { "aria-label": "Aim flashlight beam across the night hill" },
      onDrag: (px, py) => {
        aim = { x: clamp(px, 160, 595), y: clamp(py, 48, 320) };
        render();
      },
    });

    function sendPulse(kind) {
      lightOn = true;
      flashes.push(kind);
      if (flashes.length > 6) flashes.shift();
      const locked = dist(aim.x, aim.y, target.x, target.y) < 58;
      if (locked && flashes.length >= 3) playWin(ctx);
      else ctx.sfx.tone(kind === "•" ? 660 : 440, kind === "•" ? 0.08 : 0.22);
      render();
    }

    function render() {
      sceneLayer.replaceChildren();
      moveHandle(beamHandle, aim.x, aim.y);

      // Night sky
      ctx.shape(sceneLayer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });
      // Stars
      [[90, 62], [170, 44], [290, 76], [410, 48], [565, 62]].forEach(([sx, sy]) => {
        ctx.shape(sceneLayer, "circle", { cx: sx, cy: sy, r: 2.5, fill: "#fde047" });
      });
      // Ridge
      ctx.shape(sceneLayer, "polygon", { points: "14,386 14,295 250,260 440,175 626,175 626,386", fill: "#1e293b" });

      // Flashlight origin & beam (drawn behind tower)
      const fx = 95;
      const fy = 285;
      const locked = lightOn && dist(aim.x, aim.y, target.x, target.y) < 58;

      if (lightOn) {
        const ang = Math.atan2(aim.y - fy, aim.x - fx);
        const spread = 0.22;
        const len = dist(fx, fy, aim.x, aim.y) + 28;
        const p1x = fx + Math.cos(ang - spread) * len;
        const p1y = fy + Math.sin(ang - spread) * len;
        const p2x = fx + Math.cos(ang + spread) * len;
        const p2y = fy + Math.sin(ang + spread) * len;
        ctx.shape(sceneLayer, "polygon", {
          points: `${fx},${fy} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`,
          fill: locked ? "rgba(250, 204, 21, 0.42)" : "rgba(253, 224, 71, 0.26)",
        });
      }

      // Ranger lookout tower on hill
      ctx.shape(sceneLayer, "rect", { x: target.x - 16, y: target.y + 18, width: 32, height: 46, fill: "#475569" });
      ctx.shape(sceneLayer, "rect", { x: target.x - 24, y: target.y - 8, width: 48, height: 28, rx: 6, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: target.x, y: target.y + 12, "text-anchor": "middle", "font-size": 18, text: "🗼" });

      ctx.shape(sceneLayer, "rect", { x: fx - 24, y: fy - 12, width: 42, height: 24, rx: 8, fill: "#ef4444", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: fx - 3, y: fy + 5, "text-anchor": "middle", "font-size": 14, text: "🔦" });

      // Stage quick-pulse buttons
      const shortBtn = makeStageBtn(ctx, sceneLayer, "Send short flash", () => sendPulse("•"));
      ctx.shape(shortBtn, "rect", { x: 42, y: 328, width: 112, height: 42, rx: 12, fill: "#1e293b", stroke: "#fde047", "stroke-width": 2 });
      ctx.shape(shortBtn, "text", { x: 98, y: 354, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fde047", text: "• Short Flash" });

      const longBtn = makeStageBtn(ctx, sceneLayer, "Send long flash", () => sendPulse("—"));
      ctx.shape(longBtn, "rect", { x: 168, y: 328, width: 112, height: 42, rx: 12, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 2 });
      ctx.shape(longBtn, "text", { x: 224, y: 354, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#38bdf8", text: "— Long Flash" });

      ctx.shape(sceneLayer, "text", {
        x: 455,
        y: 354,
        "text-anchor": "middle",
        "font-size": 15,
        "font-weight": 800,
        fill: "#f8fafc",
        text: flashes.length ? `Signal: ${flashes.join(" ")}` : "Aim at 🗼 & tap • or —",
      });

      ctx.status(
        locked ? "Ranger tower sees your flashlight beam! Send 3 flashes!" : "Drag the yellow beam handle onto the glowing lookout tower!",
        locked ? "good" : "",
      );
      addReadout(ctx, [
        ["Beam Lock", locked ? "On Tower ✅" : "Aim at 🗼"],
        ["Flash Pattern", flashes.join(" ") || "None yet"],
        ["Night Visibility", lightOn ? "High Contrast" : "Beam Off"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("• Short Flash", () => sendPulse("•")),
      ctx.btn("— Long Flash", () => sendPulse("—")),
      ctx.btn("💡 Light On/Off", () => { lightOn = !lightOn; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 1.8: Warm Campfire Circle Distance (3-6)
  function mountCampfireCircle(ctx) {
    const svg = ctx.svg("Campfire warmth and safety circle distance", "0 0 640 400");
    ctx.stage.append(svg);

    const fire = { x: 320, y: 205 };
    let seat = { x: 525, y: 205 };

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const seatHandle = ctx.handle(handleLayer, seat.x, seat.y, {
      color: "#0d7a5f",
      r: 15,
      hitR: 26,
      label: "🪑",
      pulse: true,
      attrs: { "aria-label": "Drag camper seat closer or farther from campfire" },
      onDrag: (px, py) => {
        seat = { x: clamp(px, 60, 580), y: clamp(py, 60, 345) };
        render();
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      moveHandle(seatHandle, seat.x, seat.y);

      ctx.shape(sceneLayer, "rect", {
        x: 14,
        y: 14,
        width: 612,
        height: 372,
        rx: 22,
        fill: "var(--surv-svg-panel)",
        stroke: "var(--surv-svg-panel-stroke)",
        "stroke-width": 2,
      });

      // Outer cold, Cozy Gold ring, Inner Danger spark ring
      ctx.shape(sceneLayer, "circle", { cx: fire.x, cy: fire.y, r: 162, fill: "var(--surv-svg-green-soft)", stroke: "var(--surv-svg-green)", "stroke-width": 2.5, "stroke-dasharray": "7 5" });
      ctx.shape(sceneLayer, "circle", { cx: fire.x, cy: fire.y, r: 78, fill: "var(--surv-svg-coral-soft)", stroke: "var(--surv-svg-coral)", "stroke-width": 2.5 });

      // Stone ring & fire
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.shape(sceneLayer, "circle", { cx: fire.x + Math.cos(a) * 34, cy: fire.y + Math.sin(a) * 34, r: 9, fill: "#64748b" });
      }
      ctx.shape(sceneLayer, "text", { x: fire.x, y: fire.y + 12, "text-anchor": "middle", "font-size": 40, text: "🔥" });

      const rPx = dist(fire.x, fire.y, seat.x, seat.y);
      const rMeters = clamp(rPx / 65, 0.3, 4.5);
      const heatWm2 = clamp(1200 / (rMeters * rMeters), 60, 4500);
      const zone = rPx < 78 ? "spark" : rPx <= 162 ? "cozy" : "chilly";

      ctx.shape(sceneLayer, "line", {
        x1: fire.x,
        y1: fire.y,
        x2: seat.x,
        y2: seat.y,
        stroke: zone === "cozy" ? "var(--surv-svg-green)" : zone === "spark" ? "var(--surv-svg-coral)" : "var(--surv-svg-blue)",
        "stroke-width": 2.5,
      });

      callout(
        ctx,
        sceneLayer,
        320,
        36,
        zone === "cozy"
          ? `Cozy Safety Circle (${fmt(rMeters, 1)} m) ✅`
          : zone === "spark"
            ? "Too Close — Step Back from Sparks! ⚠️"
            : "Too Far — Slide Seat into Green Ring!",
        { color: zone === "cozy" ? "var(--surv-svg-green)" : zone === "spark" ? "var(--surv-svg-coral)" : "var(--surv-svg-blue)", fontSize: 13 },
      );

      ctx.status(
        zone === "cozy" ? "Warmth feels cozy and safe from popping sparks!" : "Drag the chair into the green circle!",
        zone === "cozy" ? "good" : zone === "spark" ? "danger" : "warn",
      );
      addReadout(ctx, [
        ["Seat Distance", `${fmt(rMeters, 2)} m`],
        ["Radiant Heat", `${Math.round(heatWm2)} W/m²`],
        ["Safety Zone", zone === "cozy" ? "Cozy Ring ✅" : zone === "spark" ? "Too Close ⚠️" : "Chilly"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🪑 Move to Safe Ring", () => {
        seat = { x: 440, y: 205 };
        playWin(ctx);
        render();
      }, { primary: true }),
      ctx.btn("↺ Step Back", () => {
        seat = { x: 545, y: 205 };
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 1.9: Bandage Clean-and-Cover (3-6)
  function mountBandageCare(ctx) {
    const svg = ctx.svg("Clean rinse dry and bandage knee care board", "0 0 640 400");
    ctx.stage.append(svg);

    let step = 0; // 0: dirty -> 1: rinsed -> 2: patted dry -> 3: bandaged
    const tools = [
      { id: "rinse", label: "1. Clean Water", icon: "💧", x: 120, y: 315 },
      { id: "dry", label: "2. Soft Dab", icon: "🧻", x: 320, y: 315 },
      { id: "band", label: "3. Bandage", icon: "🩹", x: 520, y: 315 },
    ];

    const sceneLayer = ctx.shape(svg, "g", {});

    function applyTool(idx) {
      if (idx === step) {
        step++;
        if (step === 3) playWin(ctx);
        else ctx.sfx.pop();
      } else if (idx > step) {
        ctx.status(`First use: ${tools[step].label}!`, "warn");
      }
      render();
    }

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", {
        x: 14,
        y: 14,
        width: 612,
        height: 372,
        rx: 22,
        fill: "var(--surv-svg-panel)",
        stroke: "var(--surv-svg-panel-stroke)",
        "stroke-width": 2,
      });

      callout(ctx, sceneLayer, 320, 42, "First Aid Care: Rinse Mud -> Pat Dry -> Cover Cleanly", { fontSize: 13.5 });

      // Knee / arm skin pad
      ctx.shape(sceneLayer, "rect", { x: 140, y: 82, width: 360, height: 146, rx: 46, fill: "#fed7aa", stroke: "#c2410c", "stroke-width": 3 });
      // Scrape area
      ctx.shape(sceneLayer, "ellipse", { cx: 320, cy: 155, rx: 52, ry: 24, fill: step >= 1 ? "#fda4af" : "#991b1b" });
      if (step === 0) {
        // Mud specks before rinse
        [[-22, -6], [-5, 8], [16, -4], [28, 6]].forEach(([dx, dy]) => {
          ctx.shape(sceneLayer, "circle", { cx: 320 + dx, cy: 155 + dy, r: 4.5, fill: "#78350f" });
        });
      }
      if (step === 1) {
        // Water droplets before drying
        [[-18, -10], [10, 8], [26, -6]].forEach(([dx, dy]) => {
          ctx.shape(sceneLayer, "circle", { cx: 320 + dx, cy: 155 + dy, r: 4.5, fill: "#38bdf8" });
        });
      }
      if (step >= 3) {
        // Cozy bandage!
        ctx.shape(sceneLayer, "rect", { x: 248, y: 124, width: 144, height: 62, rx: 22, fill: "#fef3c7", stroke: "#d97706", "stroke-width": 2.5 });
        ctx.shape(sceneLayer, "rect", { x: 292, y: 132, width: 56, height: 46, rx: 10, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 1.5 });
        ctx.shape(sceneLayer, "text", { x: 320, y: 162, "text-anchor": "middle", "font-size": 20, text: "😊" });
      }

      // Clickable / draggable care tool cards
      tools.forEach((tool, idx) => {
        const done = idx < step;
        const next = idx === step;
        const btn = makeStageBtn(ctx, sceneLayer, tool.label, () => applyTool(idx));
        ctx.shape(btn, "rect", {
          x: tool.x - 76,
          y: tool.y - 44,
          width: 152,
          height: 82,
          rx: 16,
          fill: done ? "var(--surv-svg-green-soft)" : next ? "var(--surv-svg-amber-soft)" : "var(--surv-svg-panel-alt)",
          stroke: done ? "var(--surv-svg-green)" : next ? "var(--surv-svg-amber)" : "var(--surv-svg-panel-stroke)",
          "stroke-width": next ? 3 : 2,
        });
        ctx.shape(btn, "text", { x: tool.x, y: tool.y - 6, "text-anchor": "middle", "font-size": 26, text: done ? "✅" : tool.icon });
        ctx.shape(btn, "text", { x: tool.x, y: tool.y + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: tool.label });
      });

      ctx.status(
        step === 3 ? "Clean, dry, and covered! Ready to hike again!" : `Tap ${tools[step].label} to care for the scrape.`,
        step === 3 ? "good" : "",
      );
      addReadout(ctx, [
        ["Care Step", `${step} / 3 complete`],
        ["Wound State", step === 0 ? "Muddy" : step === 1 ? "Rinsed" : step === 2 ? "Dry" : "Protected ✅"],
      ]);
    }

    ctrlRow(ctx, [
      ...tools.map((t, idx) => ctx.btn(`${t.icon} ${t.label}`, () => applyTool(idx))),
      ctx.btn("↺ Reset", () => { step = 0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // =========================================================================
  // Unit 1 Export & 8-Unit Textbook Manifest (68 Chapters Total)
  // =========================================================================

  const unit1Chapters = [
    {
      id: "rule-of-threes",
      tier: "3-6",
      icon: "🏕️",
      title: "Rule of 3s Triage",
      prompt: "Drag or tap cards into #1–#4 priority order for each emergency.",
      speech: {
        en: "Air in three minutes, shelter in three hours, water in three days.",
        fr: "L'air en trois minutes, l'abri en trois heures, l'eau en trois jours.",
        zh: "缺氧三分钟，失温三小时，缺水三天。",
        yue: "缺氧三分鐘，失溫三小時，缺水三日。",
      },
      biggerIdea: {
        summary: "Survival triage ranks threats by how fast they harm the body: airway (~3 min), extreme cold/heat shelter (~3 hr), hydration (~3 days), and food (~3 weeks).",
        formula: "Priority = argmin(Time-to-Critical-Failure)",
        note: "Smoke shifts Air to #1 immediately; a blizzard elevates windproof shelter and heat far above food.",
      },
      mount: (ctx) => mountRuleOfThrees(wrapCtxLight(ctx)),
    },
    {
      id: "water-purify",
      tier: "3-6",
      icon: "💧",
      title: "Filter & Boil Water",
      prompt: "Layer the bottle filter, pour muddy water, then boil away germs.",
      speech: {
        en: "First filter out the mud, then boil the water until it bubbles!",
        fr: "Filtre d'abord la boue, puis fais bouillir l'eau jusqu'aux bulles.",
        zh: "先过滤泥沙，再把水烧开杀菌。",
        yue: "先過濾泥沙，再煲滾啲水殺菌。",
      },
      biggerIdea: {
        summary: "Sand, gravel, and charcoal strain sediment and absorb chemicals, while heating above 65°C pasteurizes and 100°C boiling kills pathogens.",
        formula: "Filtration (Turbidity ↓) + Pasteurization (T ≥ 65°C / 100°C Boil)",
        note: "Clear water can still hide invisible microbes—always purify with heat, UV, or filtration.",
      },
      mount: (ctx) => mountWaterPurify(wrapCtxLight(ctx)),
    },
    {
      id: "cozy-layer-up",
      tier: "3-6",
      icon: "🧥",
      title: "Cozy Layer-Up",
      prompt: "Drag warm layers onto the camper to stay cozy in sun, wind, or snow!",
      speech: {
        en: "Stack cozy layers in cold wind, and shed layers before you sweat in the sun!",
        fr: "Ajoute des couches douillettes au vent froid et retire-les au soleil !",
        zh: "大风雪天穿上保暖层，大太阳时脱掉多余外套别出汗！",
        yue: "大風雪著多幾層保暖，曬太陽就除返啲衫免得出汗！",
      },
      biggerIdea: {
        summary: "Dressing in thin layers traps warm air between fabrics while a wind shell blocks cold gusts from blowing your cozy heat pocket away.",
        formula: "R_cloth ≈ Σ R_layer / (1 + wind_leak)",
        note: "Sweating inside heavy coats wets your shirt and steals heat later when you rest.",
      },
      mount: (ctx) => mountCozyLayerUp(wrapCtx(ctx)),
    },
    {
      id: "shade-tree-shelter",
      tier: "3-6",
      icon: "🌳",
      title: "Shade-Tree Shelter",
      prompt: "Drag the sun and tree canopy so the camper stays inside cool shadow!",
      speech: {
        en: "As the sun moves across the sky, slide the leafy canopy to keep your camp cool!",
        fr: "Quand le soleil bouge dans le ciel, déplace l'arbre pour garder l'ombre fraîche !",
        zh: "太阳在空中移动时，挪动大树把阴凉留在帐篷上！",
        yue: "太陽喺天上移動，拉動大樹等陰涼遮住營地！",
      },
      biggerIdea: {
        summary: "Sunlight travels in straight rays! Blocking direct rays with leaves or a tarp drops surface temperature and keeps your body from losing water to sweat.",
        formula: "x_shadow = x_sun + (x_canopy − x_sun) · Δy_total / Δy_canopy",
        note: "Shadows swing eastward in late afternoon as the sun sinks in the west.",
      },
      mount: (ctx) => mountShadeTreeShelter(wrapCtx(ctx)),
    },
    {
      id: "buddy-whistle-stay",
      tier: "3-6",
      icon: "📣",
      title: "Buddy Whistle",
      prompt: "Keep your buddy inside the green sight circle and blow 3 whistle blasts!",
      speech: {
        en: "Stay where you can see your trail buddy, and blow three short whistles if separated!",
        fr: "Reste près de ton ami sur le sentier et siffle trois coups pour te signaler !",
        zh: "和伙伴保持在视线之内，走散时吹三声清脆的哨子！",
        yue: "同夥伴保持喺視線入面，走散時吹三聲哨子聯絡！",
      },
      biggerIdea: {
        summary: "Staying within sight and earshot keeps trail teams safe. Three sharp whistle blasts carry much farther through trees than shouting and save your voice.",
        formula: "Distress Signal = 3 × Sharp Whistle Blasts",
        note: "Hug-a-tree rule: if you ever lose the trail, stay in one bright spot and answer whistles.",
      },
      mount: (ctx) => mountBuddyWhistle(wrapCtx(ctx)),
    },
    {
      id: "safe-berry-check",
      tier: "3-6",
      icon: "🔍",
      title: "Safe Berry Check",
      prompt: "Slide the magnifying glass over each bush to inspect clues before sorting!",
      speech: {
        en: "Look closely with the magnifying glass! Never eat wild berries without an expert adult.",
        fr: "Observe bien à la loupe ! Ne mange jamais de baies sauvages sans un adulte expert.",
        zh: "用放大镜仔细观察叶子和茎，没有大人确认绝不乱吃野果！",
        yue: "用放大鏡睇清楚葉同莖，冇大人確認千祈唔好食野果！",
      },
      biggerIdea: {
        summary: "Many toxic plants copy the colors of safe berries! Botanists check leaf edges, stem colors, and berry crowns carefully before ever tasting anything.",
        formula: "Safe Foraging = 100% Positive ID + Adult Check",
        note: "White baneberry has black 'doll-eye' dots and red stems; holly has sharp spiky leaves.",
      },
      mount: (ctx) => mountSafeBerryCheck(wrapCtx(ctx)),
    },
    {
      id: "flashlight-shadow-signal",
      tier: "3-6",
      icon: "🔦",
      title: "Flashlight Signal",
      prompt: "Aim the flashlight beam onto the lookout tower and flash short or long bursts!",
      speech: {
        en: "Point your flashlight at the tower and blink three bright flashes across the dark hill!",
        fr: "Pointe ta lampe vers la tour et envoie trois éclats lumineux dans la nuit !",
        zh: "把电筒光束对准山头瞭望塔，发出三下明亮的闪烁信号！",
        yue: "將電筒光束對準山頭瞭望塔，閃三下求救信號！",
      },
      biggerIdea: {
        summary: "A focused beam of light cuts through darkness for miles! Aiming carefully onto a high lookout lets rescuers spot tiny flashes right away.",
        formula: "Signal Visibility ∝ Beam Brightness / Distance²",
        note: "Short flashes (•) and long flashes (—) spell clear messages even without sound.",
      },
      mount: (ctx) => mountFlashlightSignal(wrapCtx(ctx)),
    },
    {
      id: "campfire-circle-distance",
      tier: "3-6",
      icon: "🔥",
      title: "Campfire Circle",
      prompt: "Slide the seat into the green warmth ring—warm enough, yet safe from sparks!",
      speech: {
        en: "Sit inside the green campfire circle: cozy warm, yet safely back from popping sparks!",
        fr: "Assieds-toi dans le cercle vert du feu : bien au chaud, loin des étincelles !",
        zh: "坐在绿色安全圈里：既能烤暖身体，又不会被火星溅到！",
        yue: "坐喺綠色安全圈入面：夠暖又唔會俾火星彈到！",
      },
      biggerIdea: {
        summary: "Campfire heat spreads outward in glowing waves! Getting twice as far drops the heat to one-fourth, creating a sweet cozy ring around the stones.",
        formula: "q_rad ∝ 1 / r²   (Safe Zone: r_spark < r < r_cold)",
        note: "Always walk around the outside of the stone circle, never step inside.",
      },
      mount: (ctx) => mountCampfireCircle(wrapCtx(ctx)),
    },
    {
      id: "bandage-clean-cover",
      tier: "3-6",
      icon: "🩹",
      title: "Bandage Clean-Cover",
      prompt: "Rinse mud with clean water, pat dry gently, and cover the scrape with a bandage!",
      speech: {
        en: "First rinse dirt away with clean water, pat dry, then stick on a cozy bandage!",
        fr: "Rince d'abord la terre à l'eau propre, sèche doucement et pose un pansement !",
        zh: "先用清水冲掉泥沙，轻轻拍干，再贴上干净创可贴！",
        yue: "先用清水沖走泥沙，輕輕印乾，再貼上乾淨膠布！",
      },
      biggerIdea: {
        summary: "Rinsing grit out first keeps germs out before sealing a scrape! Patting dry helps the bandage adhesive grip cleanly onto skin.",
        formula: "Clean Care = 1. Rinse → 2. Dry → 3. Seal",
        note: "Clean running drinking water is best for washing away trail dirt.",
      },
      mount: (ctx) => mountBandageCare(wrapCtx(ctx)),
    },
  ];

  window.BabySurvUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-early-camp",
      level: "3-6",
      course: "Little Explorer Camp",
      title: "Unit 1 · Cozy Layers, Clean Water & Signals",
      shortTitle: "Unit 1 · Camp",
      icon: "🏕️",
      script: "units/u1-early-camp.js",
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
      id: "u2-field-skills",
      level: "7-12",
      course: "Junior Ranger Field Skills",
      title: "Unit 2 · Shelters, Fire, Stills & Trails",
      shortTitle: "Unit 2 · Ranger",
      icon: "⛺",
      script: "units/u2-field-skills.js",
      chapters: [
        { id: "shelter-loft", tier: "7-12", title: "Shelter & Loft", icon: "⛺", prompt: "Drag the roof peak and add dry ground padding to stop heat loss.", formula: "Q_cond = k·A·ΔT / d | Q_conv = h(v)·A·ΔT" },
        { id: "fire-triangle", tier: "7-12", title: "Fire Triangle", icon: "🔥", prompt: "Clear a ring, balance fuel + air gap, spark it, then douse & stir cold.", formula: "Combustion ⟺ Fuel ∧ O₂ ∧ Heat(T ≥ T_ign)" },
        { id: "knot-tying", tier: "7-12", title: "Knot Tying Lab", icon: "➰", prompt: "Drag the rope end through waypoints 1 → 4, then pull-test 150 kgf.", formula: "T_hold = T_tail · exp(μ · θ_wrap)" },
        { id: "shadow-stick-compass", tier: "7-12", title: "Shadow-Stick Compass", icon: "🧭", prompt: "Drag the sun from morning to noon to mark two shadow tips and find West–East!", formula: "Tip₁ → Tip₂ = West → East" },
        { id: "solar-still-condensation", tier: "7-12", title: "Solar Still Moisture", icon: "☀️", prompt: "Place the pebble weight and leafy greens to condense clean sun-distilled water!", formula: "Evaporation + Cool Film Condensation → Pure H₂O" },
        { id: "windchill-wet-fabric", tier: "7-12", title: "Windchill & Wet Fabric", icon: "🌬️", prompt: "Compare soaked cotton vs dry wool in rising wind gusts on the chill meter!", formula: "T_wc = 13.12 + 0.62T − 11.37v^{0.16} + 0.40Tv^{0.16}" },
        { id: "water-boil-uv-drops", tier: "7-12", title: "Boil vs UV & Drops", icon: "💧", prompt: "Tune elevation, cloudiness, and drop wait time to neutralize waterborne germs!", formula: "T_boil(z) ≈ 100 − 3.3·z_km | UV Dose = I·t" },
        { id: "trail-blaze-cairns", tier: "7-12", title: "Trail Blazes & Cairns", icon: "⛰️", prompt: "Align blaze rectangles and stone cairn ducks to guide hikers safely past forks!", formula: "Blaze Offset = Turn Direction | 3-Stone Stack = Trail" },
      ],
    },
    {
      id: "u3-physics-wilderness",
      level: "hs",
      course: "Wilderness Physics & Orienteering",
      title: "Unit 3 · Contours, Insulation, Osmosis & Waves",
      shortTitle: "Unit 3 · HS Field",
      icon: "🧭",
      script: "units/u3-physics-wilderness.js",
      chapters: [
        { id: "compass-nav", tier: "hs", title: "Compass & Polaris", icon: "🧭", prompt: "Sight two mountain peaks to triangulate camp, or locate Polaris.", formula: "p = p₁ + t₁·u(θ₁) = p₂ + t₂·u(θ₂)" },
        { id: "thermoregulation", tier: "hs", title: "Thermoregulation ODE", icon: "🌡️", prompt: "Compare dry wool vs wet cotton clo insulation under wind chill.", formula: "C_b dT_c/dt = M_base + M_shiv − A(T_c − T_a)/R" },
        { id: "ember-friction-heat", tier: "hs", title: "Ember Friction Heat", icon: "🔥", prompt: "Pump bow-drill speed and downward pressure to cross the 380°C wood char threshold!", formula: "P_fric = μ · F_n · v_spin | T_char ≥ 380°C" },
        { id: "filtration-pore-physics", tier: "hs", title: "Pore Size Filtration", icon: "🔬", prompt: "Dial filter pore diameter from 20 µm to 0.02 µm to trap Giardia, bacteria, and viruses!", formula: "d_pore < d_pathogen (Giardia 10µm > Bacteria 0.5µm > Virus 0.03µm)" },
        { id: "electrolyte-osmosis", tier: "hs", title: "Electrolyte Osmosis", icon: "🧂", prompt: "Compare seawater, plain water, and balanced ORS across a red blood cell membrane!", formula: "Π = i M R T | Isotonic ≈ 280–300 mOsm/L" },
        { id: "lightning-acoustic-range", tier: "hs", title: "Lightning 30-30 Range", icon: "⚡", prompt: "Drag air temperature and flash-to-bang delay Δt to compute storm strike distance!", formula: "d = v_s(T) · Δt ≈ (331.3 + 0.606 T_C) · Δt" },
        { id: "morse-heliograph", tier: "hs", title: "Morse & Heliograph", icon: "✦", prompt: "Aim the sunlight mirror and key real Morse • / — pulses across the canyon!", formula: "Dash = 3 · Dot | θ_reflect = θ_incident" },
      ],
    },
    {
      id: "u4-ug-field-science",
      level: "ug",
      course: "Undergraduate Field Engineering & Medicine",
      title: "Unit 4 · Hydrology, Sextant, Avalanche & Triage",
      shortTitle: "Unit 4 · UG Core",
      icon: "🎓",
      script: "units/u4-ug-field-science.js",
      chapters: [
        { id: "first-aid", tier: "ug", title: "First Aid & Hypothermia", icon: "➕", prompt: "Follow the safe clinical care order for wounds, splints, and hypothermia.", formula: "Splint Span = Joint_proximal + Fracture + Joint_distal" },
        { id: "emergency-signal", tier: "ug", title: "Rescue Signaling", icon: "📣", prompt: "Aim the mirror dot onto the plane, tap 3 whistle blasts, and set SOS.", formula: "θ_reflect = θ_incident | Distress = 3 × Signal" },
        { id: "penman-evapotranspiration", tier: "ug", title: "Penman-Monteith ET₀", icon: "🌾", prompt: "Drag net radiation R_n and humidity to model desert evapotranspiration water loss!", formula: "ET₀ = [Δ(R_n−G) + ρc_p VPD/r_a] / [λ(Δ + γ(1 + r_s/r_a))]" },
        { id: "sextant-celestial-fix", tier: "ug", title: "Celestial Sextant Fix", icon: "🔭", prompt: "Align horizon mirror altitude and UTC sun-noon clock to fix latitude & longitude!", formula: "φ = alt_Polaris | λ = 15° · (12:00 − UTC_noon)" },
        { id: "wet-bulb-heat-stroke", tier: "ug", title: "Wet-Bulb Limit 35°C", icon: "🌡️", prompt: "Drag dry-bulb T and relative humidity RH across the fatal 35°C wet-bulb frontier!", formula: "T_w = 35°C ⇒ Sweat evaporation ceases (Δh = 0)" },
        { id: "avalanche-slab-shear", tier: "ug", title: "Avalanche Slab Shear", icon: "🏔️", prompt: "Tilt mountain slope angle θ through 30°–45° to compare slab shear stress vs snow cohesion!", formula: "τ = ρ g h sinθ cosθ | FS = (c + σ_n tanφ) / τ" },
        { id: "river-froude-crossing", tier: "ug", title: "River Drag & Froude", icon: "🌊", prompt: "Drag river depth h and flow velocity v to test hydrodynamic drag & Froude stability!", formula: "F_d = ½ ρ C_d A v², Fr = v / √(gh)" },
        { id: "altitude-alveolar-oxygen", tier: "ug", title: "Alveolar O₂ P_AO2", icon: "⛰️", prompt: "Ascend from sea level to 8000 m and observe barometric pressure and alveolar O₂ drop!", formula: "P_AO₂ = F_IO₂(P_B − 47) − P_aCO₂ / R" },
        { id: "solar-lifepo4-offgrid", tier: "ug", title: "Solar + LiFePO4 Sizing", icon: "🔋", prompt: "Drag tilt angle, peak sun hours, and autonomy days to size off-grid panels & battery!", formula: "E_batt = (P_load · t_autonomy) / (η · DoD)" },
        { id: "start-wilderness-triage", tier: "ug", title: "START MCI Triage", icon: "🚑", prompt: "Inspect Respirations, Perfusion, and Mental status on 4 hikers to assign START color tags!", formula: "START: Walk→Green | RR>30 or CRT>2s or !Obey→Red" },
        { id: "carbon-biosand-isotherm", tier: "ug", title: "Carbon Adsorption Isotherm", icon: "⚗️", prompt: "Tune toxin concentration C_e and residence time to trace Langmuir & Freundlich curves!", formula: "q_e = (q_m K C_e) / (1 + K C_e)" },
      ],
    },
    {
      id: "u5-ms-systems-odes",
      level: "ms",
      course: "Graduate Physiological & Environmental Systems",
      title: "Unit 5 · Gagge ODE, RO Desalination, Hydro & Plumes",
      shortTitle: "Unit 5 · MS Systems",
      icon: "⚙️",
      script: "units/u5-ms-systems-odes.js",
      chapters: [
        { id: "weather-hazards", tier: "ms", title: "Weather Hazards", icon: "⛈️", prompt: "Read the falling barometer and move camp away from wash and ridge.", formula: "ΔP/Δt < −3 hPa/hr ⇒ Evacuate Wash & Ridge" },
        { id: "ration-budget", tier: "ms", title: "Ration & Electrolyte", icon: "🥪", prompt: "Balance 3 days of water, sodium tabs, and calories for your pace.", formula: "[Na⁺]_serum ≈ Na_total / TBW (135–145 mmol/L)" },
        { id: "gagge-two-node-ode", tier: "ms", title: "Gagge 2-Node Thermo ODE", icon: "📈", prompt: "Simulate coupled Core & Skin nodes via RK4 across clo, sweat, and skin blood flow!", formula: "C_c Ṫ_c = M−E_res−Q_cs | C_s Ṫ_s = Q_cs−Q_dry−E_sk" },
        { id: "ro-desalination-osmosis", tier: "ms", title: "RO Desalination Π = iMRT", icon: "🌊", prompt: "Drive pump pressure ΔP past seawater osmotic pressure Π ≈ 27 bar for freshwater flux!", formula: "J_w = A_w (ΔP − ΔΠ),  Π = i M R T" },
        { id: "micro-hydro-pelton", tier: "ms", title: "Micro-Hydro Pelton Power", icon: "⚡", prompt: "Drag penstock head H and flow Q while balancing Darcy-Weisbach pipe friction loss!", formula: "P_elec = η ρ g Q (H − h_f),  h_f = f(L/D)(v²/2g)" },
        { id: "aquaponics-nitrogen-loop", tier: "ms", title: "Aquaponics N-Cycle ODE", icon: "🐟", prompt: "Balance fish feed, Nitrosomonas/Nitrobacter biofilter, and plant uptake without NH₃ spikes!", formula: "NH₃ → NO₂⁻ → NO₃⁻ → Plant Biomass" },
        { id: "wildfire-gaussian-plume", tier: "ms", title: "Wildfire Smoke Plume", icon: "💨", prompt: "Drag wind speed and stability class to map downwind PM2.5 Gaussian dispersion & embers!", formula: "C(x,y) = [Q/(π u σ_y σ_z)] exp(−y²/2σ_y²) exp(−H²/2σ_z²)" },
        { id: "anaerobic-biodigester", tier: "ms", title: "Biodigester Methane Yield", icon: "♻️", prompt: "Tune digester temperature (mesophilic vs thermophilic) and C:N ratio to maximize CH₄!", formula: "C₆H₁₂O₆ → 3 CH₄ + 3 CO₂  (Target C:N ≈ 25:1)" },
      ],
    },
    {
      id: "u6-coupled-resilience",
      level: "phd",
      course: "Coupled Transport, Epidemics & Resilience",
      title: "Unit 6 · Membranes, Koopman SAR, ECLSS & Grids",
      shortTitle: "Unit 6 · Coupled",
      icon: "🕸️",
      script: "units/u6-coupled-resilience.js",
      chapters: [
        { id: "vapor-membrane-transfer", tier: "ms", title: "Breathable Membrane Flux", icon: "🧥", prompt: "Balance MVTR vapor diffusion vs hydrostatic rain head across ePTFE microporous layers!", formula: "J_v = −D_eff ∂C/∂x | ΔP_entry = −2γ cosθ / r_pore" },
        { id: "koopman-sar-sweep", tier: "ms", title: "Koopman Multi-Agent SAR", icon: "🚁", prompt: "Allocate 3 search teams across terrain sectors to maximize global probability of detection!", formula: "max Σ p_i(1 − e^{−k_i E_i}) s.t. Σ E_i = E_tot" },
        { id: "eclss-sabatier-co2", tier: "ms", title: "ECLSS Sabatier Loop", icon: "🛸", prompt: "Tune crew size, Bosch/Sabatier H₂ recovery, and electrolysis to close the O₂–H₂O loop!", formula: "CO₂ + 4 H₂ → CH₄ + 2 H₂O | 2 H₂O → 2 H₂ + O₂" },
        { id: "camp-sir-quarantine", tier: "ms", title: "Camp SIR & Quarantine", icon: "🏥", prompt: "Adjust sanitation R₀ and quarantine isolation rate γ_q to flatten a waterborne outbreak!", formula: "R_eff = β S / (γ + γ_q) < 1" },
        { id: "igloo-arch-snowload", tier: "phd", title: "Igloo Catenary Arch Stress", icon: "❄️", prompt: "Shape snow-dome height/span ratio and wall thickness to keep snowpack compression safe!", formula: "y(x) = a cosh(x/a) | σ_c = w R / (2 t) < σ_yield" },
        { id: "mof-atmospheric-water", tier: "phd", title: "MOF Desert Air Harvesting", icon: "🏜️", prompt: "Cycle night RH capture and daytime solar desorption on a MOF-801 isotherm!", formula: "Δq = q(RH_night, T_cool) − q(RH_day, T_solar)" },
        { id: "tsunami-wave-shoaling", tier: "phd", title: "Tsunami Wave Shoaling", icon: "🌊", prompt: "Watch deep-ocean wavelength shrink and Green's Law amplitude surge as depth drops!", formula: "c = √(gh),  H₂/H₁ = (h₁/h₂)^{1/4}" },
        { id: "grid-resilience-percolation", tier: "phd", title: "Grid Resilience Percolation", icon: "🔗", prompt: "Click nodes/links to test camp microgrid & pipe network giant-component percolation p_c!", formula: "p > p_c ⇒ Giant Connected Component Survives" },
      ],
    },
    {
      id: "u7-phd-frontiers",
      level: "phd",
      course: "Doctoral Resilience & Inference Frontiers",
      title: "Unit 7 · Stochastic PDEs, Ecology, GEV & Biosphere",
      shortTitle: "Unit 7 · PhD",
      icon: "🔬",
      script: "units/u7-phd-frontiers.js",
      chapters: [
        { id: "bayesian-sar", tier: "phd", title: "Bayesian Search Theory", icon: "🗺️", prompt: "Select a terrain sector and allocate search hours or drone thermal sweeps to update POA.", formula: "P(S_i|¬D_j) = P(S_i)(1 − δ_ij POD_j) / (1 − P(S_j)POD_j)" },
        { id: "heatwave-stochastic-pde", tier: "phd", title: "Heat-Wave Survivability PDE", icon: "🔥", prompt: "Run the coupled humidity-radiation-metabolism 2D PDE canvas across shaded vs urban blocks!", formula: "∂T_core/∂t = D∇²T + (M − E_max(T_w, v))/C_b" },
        { id: "ir-stealth-emissivity", tier: "phd", title: "IR Emissivity & Stealth", icon: "📡", prompt: "Tune mylar shelter emissivity ε and air gap to drop radiant thermal signature P = εσT⁴!", formula: "M_bb = ε σ T⁴ (W/m²),  λ_peak = 2898 / T" },
        { id: "lotka-volterra-foraging", tier: "phd", title: "Foraging Lotka-Volterra", icon: "🦌", prompt: "Drag initial predator-prey state on the phase portrait to avoid ecological harvest collapse!", formula: "ẋ = rx(1−x/K) − αxy,  ẏ = βxy − δy" },
        { id: "commons-watershed-game", tier: "phd", title: "Watershed Commons Game", icon: "💧", prompt: "Adjust upstream extraction vs cooperative quota to compare Nash tragedy vs Pareto optimum!", formula: "U_i = a q_i − c(Σ q_j)²  (q_Nash > q_Pareto)" },
        { id: "extreme-value-flood-drought", tier: "phd", title: "Non-Stationary GEV Floods", icon: "⛈️", prompt: "Shift climate location trend μ(t) and shape ξ to see 100-year flood return levels shrink!", formula: "F(x) = exp(−[1 + ξ(x−μ(t))/σ]^{−1/ξ})" },
        { id: "electro-osmotic-remediation", tier: "phd", title: "Electro-Osmotic Soil Clean", icon: "⚡", prompt: "Drag DC field gradient E across clay soil to drive Helmholtz-Smoluchowski toxin flushing!", formula: "v_eo = −(ε ζ / η) E" },
        { id: "biosphere-o2-co2-sink", tier: "phd", title: "Biosphere-2 O₂/CO₂ Sink", icon: "🌐", prompt: "Simulate closed-dome respiration vs concrete carbonation O₂ sequestration over 500 days!", formula: "dO₂/dt = P_photo − R_soil − k_concrete [CO₂]" },
      ],
    },
    {
      id: "u8-extra-expeditions",
      level: "phd",
      course: "Extra Material · Historical Expeditions & Challenge Labs",
      title: "Unit 8 · Extra Material: Endurance, Apollo 13 & Frontiers",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-expeditions.js",
      chapters: [
        { id: "shackleton-weddell-nav", tier: "3-6", isExtra: true, title: "Case Study: Shackleton's James Caird", icon: "⛵", prompt: "Steer the lifeboat across Southern Ocean swells and sight noon sun for South Georgia!", formula: "φ = 90° − h_noon + δ_sun" },
        { id: "apollo13-lioh-scrubber", tier: "7-12", isExtra: true, title: "Case Study: Apollo 13 CO₂ Adapter", icon: "🚀", prompt: "Tape plastic, hose, and cardboard to fit square CM canisters onto round LM CO₂ ports!", formula: "2 LiOH + CO₂ → Li₂CO₃ + H₂O" },
        { id: "thai-cave-dive-budget", tier: "hs", isExtra: true, title: "Case Study: Tham Luang Cave Dive", icon: "🤿", prompt: "Balance diver trim buoyancy, tank pressure bar, and O₂ consumption through flooded sumps!", formula: "t_air = (P_tank · V_cyl) / (RMV · (1 + d/10))" },
        { id: "challenge-72h-ice-storm", tier: "hs", isExtra: true, title: "Challenge: 72h Freezing Rainstorm", icon: "🏆", prompt: "Survive 72 hours with limited dry fuel, tarp, and rations without core temp dropping <35.5°C!", formula: "Survive 72h: T_core ≥ 35.5°C ∧ Hydration ≥ 70%" },
        { id: "everest-death-zone-o2", tier: "ug", isExtra: true, title: "Case Study: Everest Death-Zone O₂", icon: "🏔️", prompt: "Optimize bottled O₂ flow L/min at 8848 m so arterial SpO₂ stays safe until summit & back!", formula: "F_IO₂,eff ≈ 0.21 + (Q_O₂ / V̇_E) · 0.79" },
        { id: "polynesian-star-swell", tier: "ms", isExtra: true, title: "Case Study: Polynesian Wayfinding", icon: "⭐", prompt: "Read the star compass and island-refracted ocean swell interference to steer the waʻa!", formula: "θ_swell,refract = arcsin((c₂/c₁) sin θ₁)" },
        { id: "atacama-fog-harp", tier: "ms", isExtra: true, title: "Frontier: Atacama Fog-Harp", icon: "🌫️", prompt: "Tune vertical harp wire spacing vs mesh clogging to maximize Stokes droplet capture!", formula: "η_capture = Stk² / (Stk + 0.7)²" },
        { id: "radiation-shielding-decay", tier: "phd", isExtra: true, title: "Case Study: Radiation Shielding", icon: "☢️", prompt: "Move behind lead/concrete half-value layers and step distance r to obey 1/r² decay!", formula: "D(r, x) = D₀ (r₀/r)² · 2^{−x / HVL} · e^{−λt}" },
        { id: "mcmurdo-whiteout-dr", tier: "phd", isExtra: true, title: "Frontier: McMurdo Whiteout DR", icon: "🧭", prompt: "Fuse sastrugi wind-ridge heading, wheel odometry, and cross-track drift without GPS!", formula: "x_{k+1} = x_k + v_k Δt cos(ψ_k) + w_drift" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "survival",
    title: "Wilderness Camp",
    icon: "🏕️",
    subtitle: "68 interactive labs from cozy camp layers to thermoregulation PDEs & Bayesian SAR.",
    help: "Drag handles, build filters, navigate by stars, and explore 68 outdoor survival labs from ages 3–6 up to PhD modeling. Open 'The bigger idea' any time for equations.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
