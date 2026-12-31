(() => {
  const S = window.StemStudio;

  function playWin(ctx) {
    if (ctx.sfx?.win) ctx.sfx.win();
    else ctx.sfx?.pop?.();
  }

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "#0f172a", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function setReadout(ctx, rows) {
    ctx.readout.replaceChildren(
      ...rows.map(([label, val]) =>
        ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          ctx.E("span", { class: "stem-readout-val", text: val }),
        ]),
      ),
    );
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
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

  // 1. 3-6: Rule of 3s Priority Triage
  function mountRuleOfThrees(ctx) {
    const svg = ctx.svg("Rule of 3s survival priority board", "0 0 640 400");
    ctx.stage.append(svg);

    const scenarios = {
      blizzard: {
        label: "❄️ Blizzard",
        bg: "#e0f2fe",
        accent: "#0284c7",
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
        accent: "#d97706",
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
      { id: "air", icon: "🌬️", label: "Air", timer: "3 min", color: "#0284c7", x: 64, y: 322 },
      { id: "shelter", icon: "⛺", label: "Shelter", timer: "3 hr", color: "#16a34a", x: 184, y: 322 },
      { id: "water", icon: "💧", label: "Water", timer: "3 day", color: "#2563eb", x: 304, y: 322 },
      { id: "fire", icon: "🔥", label: "Fire", timer: "Heat", color: "#ea580c", x: 424, y: 322 },
      { id: "food", icon: "🍲", label: "Food", timer: "3 wk", color: "#9333ea", x: 544, y: 322 },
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
      fill: "#475569",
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
        });
        ctx.shape(g, "rect", {
          x: box.x,
          y: box.y,
          width: box.w,
          height: box.h,
          rx: 16,
          fill: card ? "#ffffff" : "rgba(255,255,255,0.68)",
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
            fill: "#64748b",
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
      setReadout(ctx, [
        ["Scenario", sc.label],
        ["Slots Filled", `${filled} / 4`],
        ["Priority Match", `${correct} / 4`],
        ["Rule of 3s", "3m Air · 3h Shelter · 3d Water · 3w Food"],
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

  // 2. 3-6: Water Filter & Boiling
  function mountWaterPurify(ctx) {
    const svg = ctx.svg("Water filter and boiling pot stage", "0 0 640 400");
    ctx.stage.append(svg);

    const layersMeta = [
      { id: "cloth", label: "Cloth", color: "#f8fafc", stroke: "#94a3b8", icon: "⬜" },
      { id: "charcoal", label: "Charcoal", color: "#334155", stroke: "#0f172a", icon: "⬛" },
      { id: "fine", label: "Fine Sand", color: "#fde68a", stroke: "#d97706", icon: "🔸" },
      { id: "gravel", label: "Gravel", color: "#cbd5e1", stroke: "#64748b", icon: "🔘" },
    ];

    let bottleSlots = [null, null, null, null]; // index 0 = bottom neck, 3 = top mouth
    let turbidity = 100; // 100 muddy -> 5 clear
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
            : `Filtered (${count}/4 layers). Tip: Cloth at neck -> Charcoal -> Sand -> Gravel at top!`,
          orderScore === 4 ? "good" : "warn",
        );
      }
      render();
    }

    function render() {
      // Bottle filter (left x=40..172) + stage clickable material trays (x=188..304)
      bottleGroup.replaceChildren();
      ctx.shape(bottleGroup, "text", { x: 106, y: 38, "text-anchor": "middle", "font-size": 15, "font-weight": 800, text: "1. Bottle Filter" });
      ctx.shape(bottleGroup, "path", {
        d: "M 42 56 L 170 56 L 170 210 L 126 250 L 126 272 L 86 272 L 86 250 L 42 210 Z",
        fill: "#ffffff",
        stroke: "#0284c7",
        "stroke-width": 3,
      });
      // Draw 4 layer slots from bottom (0) to top (3)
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

      // Stage clickable material trays
      ctx.shape(bottleGroup, "text", { x: 246, y: 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0369a1", text: "Tap Material:" });
      layersMeta.forEach((m, idx) => {
        const ty = 64 + idx * 54;
        const used = bottleSlots.includes(m.id);
        const tg = ctx.shape(bottleGroup, "g", {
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

      // Catch cup under bottle (clickable to pour!)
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

      // Pot & Fire (right x=335..520)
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

      // Fire / Sun below pot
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

      // Microbes & bubbles inside pot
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

      // Thermometer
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
        fill: microbes === 0 && turbidity <= 25 ? "#16a34a" : "#b45309",
        text: microbes === 0 ? "✅ Safe!" : `${microbes} germs`,
      });

      setReadout(ctx, [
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

    layersMeta.forEach((m) => {
      ctx.controls.append(ctx.btn(`${m.icon} + ${m.label}`, () => addLayer(m.id)));
    });
    ctx.controls.append(
      ctx.btn("💧 Pour Muddy Water", pourWater, { primary: true }),
      ctx.btn("🔥 Heat / Lift Pot", () => {
        potOnFire = !potOnFire;
        ctx.sfx.pop();
        render();
      }),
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
    );
    render();
  }

  // 3. 7-12: Shelter Building & Ground Insulation
  function mountShelterLoft(ctx) {
    const svg = ctx.svg("Wilderness shelter loft and heat loss lab", "0 0 640 400");
    ctx.stage.append(svg);

    let hasRidgepole = true;
    let hasTarp = false;
    let padDepth = 2; // 0, 8, 18 cm
    let pitchDeg = 35; // 20..65
    let windSpeed = 28; // km/h
    let tick = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 2 });
    const weatherLayer = ctx.shape(svg, "g", {});
    const groundLayer = ctx.shape(svg, "g", {});
    const shelterLayer = ctx.shape(svg, "g", {});

    // Draggable roof pitch handle
    const handlePos = () => {
      const rad = (pitchDeg * Math.PI) / 180;
      return { x: 280, y: 295 - Math.tan(rad) * 140 };
    };
    const p0 = handlePos();
    const pitchHandle = ctx.handle(svg, p0.x, p0.y, {
      color: "#0284c7",
      r: 13,
      label: "⛰",
      pulse: true,
      onDrag: (x, y) => {
        const dy = clamp(295 - y, 50, 210);
        pitchDeg = Math.round(clamp((Math.atan2(dy, 140) * 180) / Math.PI, 20, 62));
        render();
      },
    });

    function computeThermal() {
      const condLoss = Math.round(120 / (1 + padDepth * 0.38)); // W
      const tarpFactor = hasTarp ? (pitchDeg >= 35 && pitchDeg <= 55 ? 0.18 : 0.38) : 1.0;
      const convLoss = Math.round(windSpeed * 4.2 * tarpFactor);
      const totalLoss = condLoss + convLoss;
      const rainShed = hasTarp && pitchDeg >= 32 ? "Sheds Rain ✅" : hasTarp ? "Water Pools ⚠️" : "Exposed 🌧️";
      return { condLoss, convLoss, totalLoss, rainShed };
    }

    function render() {
      const pos = handlePos();
      pitchHandle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", pos.x);
        c.setAttribute("cy", pos.y);
      });
      pitchHandle.querySelector("text")?.setAttribute("x", pos.x);
      pitchHandle.querySelector("text")?.setAttribute("y", pos.y + 5);

      weatherLayer.replaceChildren();
      for (let i = 0; i < 6; i++) {
        const wx = 30 + ((tick * 16 + i * 95) % 580);
        const wy = 46 + (i % 3) * 32;
        ctx.shape(weatherLayer, "path", {
          d: `M ${wx} ${wy} L ${wx + 34} ${wy}`,
          stroke: "#0284c7",
          "stroke-width": 2.5,
          "stroke-linecap": "round",
          opacity: 0.55,
        });
        const rx = 60 + ((i * 88 + tick * 7) % 520);
        const ry = 35 + ((tick * 24 + i * 50) % 240);
        ctx.shape(weatherLayer, "line", {
          x1: rx,
          y1: ry,
          x2: rx - 7,
          y2: ry + 14,
          stroke: "#38bdf8",
          "stroke-width": 2,
          opacity: 0.65,
        });
      }

      groundLayer.replaceChildren();
      ctx.shape(groundLayer, "rect", { x: 10, y: 295, width: 620, height: 95, rx: 14, fill: "#78350f" });
      ctx.shape(groundLayer, "text", { x: 320, y: 374, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#fde68a", text: "Cold Damp Ground (Conduction Drain)" });

      // Dry leaf/pine pad
      if (padDepth > 0) {
        ctx.shape(groundLayer, "rect", {
          x: 185,
          y: 295 - padDepth * 1.4,
          width: 190,
          height: padDepth * 1.4,
          rx: 8,
          fill: "#ca8a04",
          stroke: "#fde047",
          "stroke-width": 2,
        });
      }

      shelterLayer.replaceChildren();
      // Hiker sleeping pad
      ctx.shape(shelterLayer, "ellipse", { cx: 280, cy: 282 - padDepth * 1.4, rx: 46, ry: 12, fill: "#ef4444" });
      ctx.shape(shelterLayer, "circle", { cx: 230, cy: 277 - padDepth * 1.4, r: 12, fill: "#fed7aa", stroke: "#7c2d12", "stroke-width": 2 });

      // Ridgepole & Tarp
      if (hasRidgepole) {
        ctx.shape(shelterLayer, "line", { x1: 150, y1: 295, x2: pos.x, y2: pos.y, stroke: "#92400e", "stroke-width": 8, "stroke-linecap": "round" });
        ctx.shape(shelterLayer, "line", { x1: 410, y1: 295, x2: pos.x, y2: pos.y, stroke: "#92400e", "stroke-width": 8, "stroke-linecap": "round" });
      }
      if (hasTarp) {
        ctx.shape(shelterLayer, "polygon", {
          points: `145,295 ${pos.x},${pos.y} 415,295`,
          fill: "rgba(22, 163, 74, 0.34)",
          stroke: "#15803d",
          "stroke-width": 5,
        });
      }

      // Heat loss bars on right
      const { condLoss, convLoss, totalLoss, rainShed } = computeThermal();
      ctx.shape(shelterLayer, "rect", { x: 455, y: 55, width: 155, height: 170, rx: 14, fill: "rgba(255,255,255,0.92)", stroke: "#cbd5e1", "stroke-width": 2 });
      ctx.shape(shelterLayer, "text", { x: 532, y: 78, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Heat Loss (Watts)" });
      ctx.shape(shelterLayer, "text", { x: 468, y: 105, "font-size": 12, "font-weight": 700, text: `Ground: ${condLoss} W` });
      ctx.shape(shelterLayer, "rect", { x: 468, y: 112, width: clamp(condLoss, 8, 128), height: 14, rx: 7, fill: "#ea580c" });
      ctx.shape(shelterLayer, "text", { x: 468, y: 148, "font-size": 12, "font-weight": 700, text: `Wind: ${convLoss} W` });
      ctx.shape(shelterLayer, "rect", { x: 468, y: 155, width: clamp(convLoss, 8, 128), height: 14, rx: 7, fill: "#0284c7" });
      ctx.shape(shelterLayer, "text", {
        x: 532,
        y: 205,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 800,
        fill: totalLoss < 60 ? "#16a34a" : "#dc2626",
        text: totalLoss < 60 ? "✅ Warm Shelter!" : `Total: ${totalLoss} W`,
      });

      setReadout(ctx, [
        ["Roof Pitch", `${pitchDeg}° (${rainShed})`],
        ["Ground Pad", `${padDepth} cm dry loft`],
        ["Conduction Loss", `${condLoss} W`],
        ["Convection Loss", `${convLoss} W`],
      ]);

      if (hasTarp && padDepth >= 16 && pitchDeg >= 35 && pitchDeg <= 55) {
        ctx.status("Low ground conduction + windbreak shed! Warm dry shelter ready.", "good");
      } else {
        ctx.status("Drag peak handle for 40°–50° roof pitch & add thick dry ground loft.");
      }
    }

    const timer = setInterval(() => {
      tick++;
      render();
    }, 110);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.btn("⛺ Toggle Windbreak Tarp", () => {
        hasTarp = !hasTarp;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🍂 Ground Pad: Thin / Thick", () => {
        padDepth = padDepth === 0 ? 8 : padDepth === 8 ? 18 : 0;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("💨 Wind: 14 / 28 / 48 km/h", () => {
        windSpeed = windSpeed === 14 ? 28 : windSpeed === 28 ? 48 : 14;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 4. 7-12: Safe Fire Triangle & Extinguish
  function mountFireTriangle(ctx) {
    const svg = ctx.svg("Fire triangle and safe extinguish lab", "0 0 640 400");
    ctx.stage.append(svg);

    let cleared = false;
    let tinder = false;
    let kindling = false;
    let logs = false;
    let airGap = true;
    let lit = false;
    let doused = false;
    let stirred = false;
    let feltCold = false;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#fefce8", stroke: "#ca8a04", "stroke-width": 2 });
    const triLayer = ctx.shape(svg, "g", {});
    const pitLayer = ctx.shape(svg, "g", {});

    function clearRingAction() {
      cleared = true;
      ctx.sfx.pop();
      ctx.status("Mineral soil ring cleared! Now stack Tinder & Kindling.");
      render();
    }
    function stackFuelAction() {
      if (!cleared) return ctx.status("Clear a rock ring away from dry grass first!", "warn");
      tinder = true;
      kindling = true;
      logs = true;
      ctx.sfx.pop();
      ctx.status("Teepee fuel stack ready! Strike a spark to ignite.");
      render();
    }
    function toggleAirGapAction() {
      airGap = !airGap;
      if (!airGap && lit) {
        lit = false;
        ctx.status("No oxygen! Fire smothered.", "warn");
      }
      ctx.sfx.pop();
      render();
    }
    function strikeSparkAction() {
      if (!cleared || !tinder || !kindling) return ctx.status("Clear ring and stack tinder + kindling first!", "warn");
      if (!airGap) return ctx.status("Wood packed too tight — open the air gap for oxygen!", "warn");
      lit = true;
      doused = false;
      stirred = false;
      feltCold = false;
      playWin(ctx);
      ctx.status("Fire lit! Now practice safe Douse -> Stir -> Feel Cold.", "good");
      render();
    }
    function douseAction() {
      if (!lit) return ctx.status("Light the fire first before dousing.", "warn");
      lit = false;
      doused = true;
      ctx.sfx.pop();
      ctx.status("Water poured! Now stir ashes to expose hidden embers.");
      render();
    }
    function stirColdAction() {
      if (!doused) return ctx.status("Douse flames with water first!", "warn");
      stirred = true;
      feltCold = true;
      playWin(ctx);
      ctx.status("Dead out and cold to the touch! Campfire safe.", "good");
      render();
    }
    function resetFireAction() {
      cleared = false;
      tinder = false;
      kindling = false;
      logs = false;
      airGap = true;
      lit = false;
      doused = false;
      stirred = false;
      feltCold = false;
      ctx.sfx.pop();
      ctx.status("Reset! Tap the grass ring on stage to clear a safe pit.");
      render();
    }

    function render() {
      triLayer.replaceChildren();
      // Fire triangle on left
      const hasFuel = tinder && kindling;
      const hasOxygen = airGap;
      const hasHeat = lit;
      ctx.shape(triLayer, "polygon", {
        points: "145,74 58,230 232,230",
        fill: lit ? "rgba(251, 146, 60, 0.28)" : "rgba(226, 232, 240, 0.5)",
        stroke: lit ? "#ea580c" : "#64748b",
        "stroke-width": 4,
      });
      ctx.shape(triLayer, "text", { x: 145, y: 56, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: hasHeat ? "#dc2626" : "#475569", text: `⚡ Heat ${hasHeat ? "✅" : "○"}` });
      ctx.shape(triLayer, "text", { x: 75, y: 256, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: hasFuel ? "#15803d" : "#475569", text: `🌲 Fuel ${hasFuel ? "✅" : "○"}` });
      ctx.shape(triLayer, "text", { x: 215, y: 256, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: hasOxygen ? "#0284c7" : "#dc2626", text: `🌬️ O₂ ${hasOxygen ? "✅" : "Smothered"}` });

      // Stage clickable quick-action tiles below triangle
      const stageActions = [
        { label: "⚡ Spark", x: 35, y: 288, w: 94, fill: "#fef3c7", stroke: "#d97706", fn: strikeSparkAction },
        { label: "🌬️ Air Gap", x: 139, y: 288, w: 102, fill: airGap ? "#e0f2fe" : "#fee2e2", stroke: "#0284c7", fn: toggleAirGapAction },
        { label: "💧 Douse", x: 35, y: 336, w: 94, fill: "#dbeafe", stroke: "#2563eb", fn: douseAction },
        { label: "🔄 Stir Cold", x: 139, y: 336, w: 102, fill: "#dcfce7", stroke: "#16a34a", fn: stirColdAction },
      ];
      stageActions.forEach((act) => {
        const g = ctx.shape(triLayer, "g", { style: "cursor:pointer", onclick: act.fn });
        ctx.shape(g, "rect", { x: act.x, y: act.y, width: act.w, height: 38, rx: 10, fill: act.fill, stroke: act.stroke, "stroke-width": 2 });
        ctx.shape(g, "text", { x: act.x + act.w / 2, y: act.y + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: act.label });
      });

      // Campfire ring on right (clickable directly on stage!)
      pitLayer.replaceChildren();
      const cx = 435, cy = 225;
      const pitG = ctx.shape(pitLayer, "g", {
        style: "cursor:pointer",
        onclick: () => {
          if (!cleared) clearRingAction();
          else if (!tinder) stackFuelAction();
          else if (!lit && !doused) strikeSparkAction();
          else if (lit) douseAction();
          else if (doused && !stirred) stirColdAction();
        },
      });
      ctx.shape(pitG, "circle", { cx, cy, r: 108, fill: cleared ? "#e7e5e4" : "#bbf7d0", stroke: cleared ? "#78716c" : "#16a34a", "stroke-width": 3 });
      if (!cleared) {
        ctx.shape(pitG, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "Tap to Clear Safe Ring!" });
      } else {
        for (let a = 0; a < 12; a++) {
          const ang = (a * Math.PI * 2) / 12;
          ctx.shape(pitG, "circle", {
            cx: cx + Math.cos(ang) * 98,
            cy: cy + Math.sin(ang) * 98,
            r: 14,
            fill: "#78716c",
            stroke: "#44403c",
            "stroke-width": 2,
          });
        }
        if (!tinder) {
          ctx.shape(pitG, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, text: "Tap Pit to Stack Fuel 🌲" });
        }
        if (tinder) ctx.shape(pitG, "ellipse", { cx, cy: cy + 16, rx: 38, ry: 16, fill: "#d97706" });
        if (kindling) {
          ctx.shape(pitG, "line", { x1: cx - 44, y1: cy + 18, x2: cx + 10, y2: cy - 30, stroke: "#92400e", "stroke-width": 6, "stroke-linecap": "round" });
          ctx.shape(pitG, "line", { x1: cx + 44, y1: cy + 18, x2: cx - 10, y2: cy - 30, stroke: "#92400e", "stroke-width": 6, "stroke-linecap": "round" });
        }
        if (logs) {
          ctx.shape(pitG, "line", { x1: cx - 55, y1: cy + 28, x2: cx + 55, y2: cy + 28, stroke: "#451a03", "stroke-width": 12, "stroke-linecap": "round" });
          if (!airGap) ctx.shape(pitG, "rect", { x: cx - 45, y: cy - 10, width: 90, height: 34, rx: 8, fill: "#451a03", opacity: 0.9 });
        }
        if (lit) {
          ctx.shape(pitG, "text", { x: cx, y: cy - 12, "text-anchor": "middle", "font-size": 58, text: "🔥" });
        } else if (doused && !stirred) {
          ctx.shape(pitG, "circle", { cx: cx + 12, cy: cy + 10, r: 8, fill: "#ef4444" });
          ctx.shape(pitG, "text", { x: cx, y: cy - 32, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#dc2626", text: "Hidden ember glowing! Stir ashes!" });
        } else if (feltCold) {
          ctx.shape(pitG, "text", { x: cx, y: cy - 20, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#16a34a", text: "✅ Dead Out & Cold!" });
        }
      }

      setReadout(ctx, [
        ["Cleared Ring", cleared ? "Yes ✅" : "No"],
        ["Fuel Stack", [tinder && "Tinder", kindling && "Kindling", logs && "Logs"].filter(Boolean).join(" + ") || "Empty"],
        ["Oxygen Gap", airGap ? "Open 🌬️" : "Smothered ⚠️"],
        ["Fire State", lit ? "Burning 🔥" : feltCold ? "Cold & Safe ✅" : "Ready"],
      ]);
    }

    ctx.controls.append(
      ctx.btn("1. Clear Ring", clearRingAction),
      ctx.btn("2. Stack Tinder+Kindling", stackFuelAction),
      ctx.btn("🌬️ Air Gap", toggleAirGapAction),
      ctx.btn("⚡ Strike Spark", strikeSparkAction, { primary: true }),
      ctx.btn("💧 Douse", douseAction),
      ctx.btn("🔄 Stir & Feel Cold", stirColdAction),
      ctx.btn("↺ Reset", resetFireAction),
    );
    render();
  }

  // 5. HS: Interactive Knot Tying & Lashing
  function mountKnotTying(ctx) {
    const svg = ctx.svg("Interactive knot tying waypoint board", "0 0 640 400");
    ctx.stage.append(svg);

    const knots = {
      bowline: {
        name: "Bowline (Rescue Loop)",
        pts: [
          { x: 165, y: 310, label: "1. Make Loop" },
          { x: 255, y: 155, label: "2. Up Rabbit Hole" },
          { x: 375, y: 120, label: "3. Round Tree" },
          { x: 265, y: 215, label: "4. Down Hole" },
        ],
        anchor: { x: 155, y: 70 },
        summary: "Creates a non-slip rescue loop that never jams under heavy load.",
      },
      square: {
        name: "Square (Reef) Knot",
        pts: [
          { x: 205, y: 210, label: "1. Right Over Left" },
          { x: 315, y: 130, label: "2. Tuck Under" },
          { x: 420, y: 210, label: "3. Left Over Right" },
          { x: 315, y: 270, label: "4. Cinch Flat" },
        ],
        anchor: { x: 105, y: 210 },
        summary: "Joins two equal-diameter ropes symmetrically.",
      },
      clove: {
        name: "Clove Hitch",
        pts: [
          { x: 215, y: 135, label: "1. Wrap Post" },
          { x: 415, y: 165, label: "2. Cross Diagonal" },
          { x: 215, y: 220, label: "3. Second Wrap" },
          { x: 350, y: 245, label: "4. Tuck Under X" },
        ],
        anchor: { x: 120, y: 175 },
        summary: "Binds a rope fast to a tent pole or spar under tension.",
      },
    };

    let knotKey = "bowline";
    let step = 0; // 0..4 waypoints hit
    let pullLoad = 0; // 0..150 kgf
    let dragPt = null;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f8fafc", stroke: "#64748b", "stroke-width": 2 });
    const bgGroup = ctx.shape(svg, "g", {});
    const ropeLayer = ctx.shape(svg, "g", {});
    const wpLayer = ctx.shape(svg, "g", {});

    const k0 = knots[knotKey];
    const ropeHandle = ctx.handle(svg, k0.anchor.x, k0.anchor.y, {
      color: "#ea580c",
      r: 14,
      label: "➰",
      pulse: true,
      onDrag: (x, y) => {
        dragPt = { x: clamp(x, 30, 610), y: clamp(y, 30, 370) };
        const spec = knots[knotKey];
        if (step < spec.pts.length) {
          const target = spec.pts[step];
          if (dist(dragPt.x, dragPt.y, target.x, target.y) < 34) {
            step++;
            ctx.sfx.pop();
            if (step === spec.pts.length) {
              playWin(ctx);
              ctx.status(`${spec.name} tied! Now run the Pull-Load Test!`, "good");
            } else {
              ctx.status(`Step ${step}/${spec.pts.length}: Next guide -> ${spec.pts[step].label}`);
            }
          }
        }
        render();
      },
    });

    function render() {
      const spec = knots[knotKey];
      const curHandlePos =
        dragPt ||
        (step === 0 ? spec.anchor : spec.pts[Math.min(step - 1, spec.pts.length - 1)]);
      ropeHandle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", curHandlePos.x);
        c.setAttribute("cy", curHandlePos.y);
      });
      ropeHandle.querySelector("text")?.setAttribute("x", curHandlePos.x);
      ropeHandle.querySelector("text")?.setAttribute("y", curHandlePos.y + 5);

      bgGroup.replaceChildren();
      if (knotKey === "clove") {
        ctx.shape(bgGroup, "rect", { x: 280, y: 55, width: 64, height: 290, rx: 14, fill: "#a16207", stroke: "#713f12", "stroke-width": 3 });
      } else {
        ctx.shape(bgGroup, "circle", { cx: 255, cy: 175, r: 42, fill: "none", stroke: "#cbd5e1", "stroke-width": 8, "stroke-dasharray": "8 6" });
      }
      ctx.shape(bgGroup, "text", { x: 320, y: 40, "text-anchor": "middle", "font-size": 16, "font-weight": 800, text: spec.name });

      ropeLayer.replaceChildren();
      const pathPts = [spec.anchor, ...spec.pts.slice(0, step)];
      if (dragPt) pathPts.push(dragPt);
      if (pathPts.length >= 2) {
        let d = `M ${pathPts[0].x} ${pathPts[0].y}`;
        for (let i = 1; i < pathPts.length; i++) {
          const prev = pathPts[i - 1];
          const curr = pathPts[i];
          const mx = (prev.x + curr.x) / 2;
          d += ` Q ${mx} ${prev.y - 22} ${curr.x} ${curr.y}`;
        }
        ctx.shape(ropeLayer, "path", {
          d,
          fill: "none",
          stroke: pullLoad > 0 && step < spec.pts.length ? "#dc2626" : "#ea580c",
          "stroke-width": 10,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
        ctx.shape(ropeLayer, "path", {
          d,
          fill: "none",
          stroke: "#fed7aa",
          "stroke-width": 3,
          "stroke-dasharray": "7 9",
          "stroke-linecap": "round",
        });
      }

      wpLayer.replaceChildren();
      spec.pts.forEach((pt, idx) => {
        const done = idx < step;
        const isNext = idx === step;
        const g = ctx.shape(wpLayer, "g", {
          style: "cursor:pointer",
          onclick: () => {
            if (idx === step) {
              step++;
              dragPt = null;
              ctx.sfx.pop();
              if (step === spec.pts.length) ctx.status(`${spec.name} tied! Run Pull-Load Test!`, "good");
              render();
            }
          },
        });
        ctx.shape(g, "circle", {
          cx: pt.x,
          cy: pt.y,
          r: 22,
          fill: done ? "#dcfce7" : isNext ? "#fef3c7" : "#f1f5f9",
          stroke: done ? "#16a34a" : isNext ? "#d97706" : "#94a3b8",
          "stroke-width": isNext ? 3.5 : 2,
        });
        ctx.shape(g, "text", {
          x: pt.x,
          y: pt.y + 5,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          text: done ? "✓" : String(idx + 1),
        });
        ctx.shape(g, "text", {
          x: pt.x,
          y: idx === 1 ? pt.y - 30 : pt.y + 38,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          text: pt.label,
        });
      });

      const tied = step === spec.pts.length;
      setReadout(ctx, [
        ["Knot", spec.name],
        ["Waypoints", `${step} / ${spec.pts.length}`],
        ["Load Applied", `${pullLoad} kgf`],
        ["Integrity", pullLoad === 0 ? (tied ? "Ready" : "Incomplete") : tied ? "Holds 100% ✅" : "Slipped! ⚠️"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["bowline", "Bowline"],
          ["square", "Square Knot"],
          ["clove", "Clove Hitch"],
        ],
        knotKey,
        (val) => {
          knotKey = val;
          step = 0;
          pullLoad = 0;
          dragPt = null;
          render();
        },
      ),
      ctx.btn("🏋️ Pull-Load Test (150 kgf)", () => {
        pullLoad = 150;
        const tied = step === knots[knotKey].pts.length;
        ctx.sfx.pop();
        ctx.status(
          tied
            ? `${knots[knotKey].name} holds 150 kgf without slipping!`
            : "Incomplete knot slipped under load! Route all 4 waypoints.",
          tied ? "good" : "danger",
        );
        render();
      }, { primary: true }),
      ctx.btn("↺ Untie", () => {
        step = 0;
        pullLoad = 0;
        dragPt = null;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 6. HS: Compass, Triangulation & Polaris Navigation
  function mountCompassNav(ctx) {
    const svg = ctx.svg("Compass triangulation and Polaris star navigation", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "compass"; // "compass" | "polaris"
    let bezelDeg = 0; // 0..359
    let bearing1 = null; // to Pine Peak (true ~38 deg from camp)
    let bearing2 = null; // to Eagle Crag (true ~305 deg from camp)
    let polarisFound = false;
    let skyCursor = { x: 255, y: 180 };

    const camp = { x: 250, y: 290 };
    const peak1 = { x: 380, y: 95, name: "⛰️ Pine Peak", trueDeg: 35 };
    const peak2 = { x: 95, y: 135, name: "⛰️ Eagle Crag", trueDeg: 315 };

    const sceneLayer = ctx.shape(svg, "g", {});
    const dialCenter = { x: 525, y: 205 };

    const bezelHandle = ctx.handle(svg, dialCenter.x, dialCenter.y - 72, {
      color: "#dc2626",
      r: 12,
      label: "N",
      pulse: true,
      onDrag: (x, y) => {
        if (mode === "compass") {
          const ang = (Math.atan2(x - dialCenter.x, dialCenter.y - y) * 180) / Math.PI;
          bezelDeg = (Math.round(ang) + 360) % 360;
        } else {
          skyCursor = { x: clamp(x, 40, 600), y: clamp(y, 35, 365) };
          if (dist(skyCursor.x, skyCursor.y, 455, 75) < 34) {
            if (!polarisFound) {
              polarisFound = true;
              playWin(ctx);
              ctx.status("Polaris North Star locked! 5× pointer distance from Merak→Dubhe.", "good");
            }
          }
        }
        render();
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      if (mode === "compass") {
        const hRad = (bezelDeg * Math.PI) / 180;
        const hx = dialCenter.x + Math.sin(hRad) * 72;
        const hy = dialCenter.y - Math.cos(hRad) * 72;
        bezelHandle.querySelectorAll("circle").forEach((c) => {
          c.setAttribute("cx", hx);
          c.setAttribute("cy", hy);
        });
        bezelHandle.querySelector("text")?.setAttribute("x", hx);
        bezelHandle.querySelector("text")?.setAttribute("y", hy + 5);

        ctx.shape(sceneLayer, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#ecfdf5", stroke: "#059669", "stroke-width": 2 });
        // Topo contour lines
        [75, 115, 155].forEach((r) => {
          ctx.shape(sceneLayer, "ellipse", { cx: peak1.x, cy: peak1.y + 10, rx: r * 0.7, ry: r * 0.45, fill: "none", stroke: "#a7f3d0", "stroke-width": 1.5 });
          ctx.shape(sceneLayer, "ellipse", { cx: peak2.x, cy: peak2.y + 10, rx: r * 0.65, ry: r * 0.42, fill: "none", stroke: "#a7f3d0", "stroke-width": 1.5 });
        });
        ctx.shape(sceneLayer, "text", { x: peak1.x, y: peak1.y, "text-anchor": "middle", "font-size": 24, text: "⛰️" });
        ctx.shape(sceneLayer, "text", { x: peak1.x, y: peak1.y + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Pine Peak (${peak1.trueDeg}°)` });
        ctx.shape(sceneLayer, "text", { x: peak2.x, y: peak2.y, "text-anchor": "middle", "font-size": 24, text: "⛰️" });
        ctx.shape(sceneLayer, "text", { x: peak2.x, y: peak2.y + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Eagle Crag (${peak2.trueDeg}°)` });

        // Sighted LOP lines
        if (bearing1 !== null) {
          const r1 = (bearing1 * Math.PI) / 180;
          ctx.shape(sceneLayer, "line", {
            x1: peak1.x,
            y1: peak1.y,
            x2: peak1.x - Math.sin(r1) * 320,
            y2: peak1.y + Math.cos(r1) * 320,
            stroke: "#0284c7",
            "stroke-width": 2.5,
            "stroke-dasharray": "6 4",
          });
        }
        if (bearing2 !== null) {
          const r2 = (bearing2 * Math.PI) / 180;
          ctx.shape(sceneLayer, "line", {
            x1: peak2.x,
            y1: peak2.y,
            x2: peak2.x - Math.sin(r2) * 320,
            y2: peak2.y + Math.cos(r2) * 320,
            stroke: "#7c3aed",
            "stroke-width": 2.5,
            "stroke-dasharray": "6 4",
          });
        }
        if (bearing1 !== null && bearing2 !== null) {
          ctx.shape(sceneLayer, "circle", { cx: camp.x, cy: camp.y, r: 10, fill: "#ef4444", stroke: "#ffffff", "stroke-width": 2.5 });
          ctx.shape(sceneLayer, "text", { x: camp.x, y: camp.y + 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#dc2626", text: "📍 Triangulated Camp!" });
        }

        // Compass dial
        ctx.shape(sceneLayer, "circle", { cx: dialCenter.x, cy: dialCenter.y, r: 72, fill: "#ffffff", stroke: "#334155", "stroke-width": 4 });
        const redInShed = bezelDeg <= 12 || bezelDeg >= 348;
        // Orienting shed outline rotated with bezel
        ctx.shape(sceneLayer, "path", {
          d: `M ${dialCenter.x} ${dialCenter.y - 44} L ${dialCenter.x - 10} ${dialCenter.y - 18} L ${dialCenter.x + 10} ${dialCenter.y - 18} Z`,
          fill: "none",
          stroke: redInShed ? "#16a34a" : "#dc2626",
          "stroke-width": 3,
          transform: `rotate(${bezelDeg} ${dialCenter.x} ${dialCenter.y})`,
        });
        // Magnetic North needle (always points true/mag north up)
        ctx.shape(sceneLayer, "polygon", {
          points: `${dialCenter.x},${dialCenter.y - 40} ${dialCenter.x - 6},${dialCenter.y} ${dialCenter.x + 6},${dialCenter.y}`,
          fill: "#dc2626",
        });
        ctx.shape(sceneLayer, "polygon", {
          points: `${dialCenter.x},${dialCenter.y + 40} ${dialCenter.x - 6},${dialCenter.y} ${dialCenter.x + 6},${dialCenter.y}`,
          fill: "#94a3b8",
        });
        ctx.shape(sceneLayer, "text", {
          x: dialCenter.x,
          y: dialCenter.y + 102,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: redInShed ? "#16a34a" : "#0f172a",
          text: redInShed ? "Red in the Shed! (0°)" : `Bezel: ${bezelDeg}°`,
        });

        setReadout(ctx, [
          ["Compass Bezel", `${bezelDeg}°`],
          ["Pine Peak LOP", bearing1 !== null ? `${bearing1}°` : "Not sighted"],
          ["Eagle Crag LOP", bearing2 !== null ? `${bearing2}°` : "Not sighted"],
          ["Position Fix", bearing1 !== null && bearing2 !== null ? "Triangulated ✅" : "Sight 2 peaks"],
        ]);
      } else {
        // Polaris night sky
        bezelHandle.querySelectorAll("circle").forEach((c) => {
          c.setAttribute("cx", skyCursor.x);
          c.setAttribute("cy", skyCursor.y);
        });
        bezelHandle.querySelector("text")?.setAttribute("x", skyCursor.x);
        bezelHandle.querySelector("text")?.setAttribute("y", skyCursor.y + 5);

        ctx.shape(sceneLayer, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });
        // Big Dipper: handle (0..3) + bowl (3..6), Merak=dipper[5] (215,315), Dubhe=dipper[6] (255,275)
        // Pointer vector Merak->Dubhe = (40, -40); 5x from Dubhe lands exactly at Polaris (455, 75)
        const dipper = [
          [75, 255],
          [115, 245],
          [155, 255],
          [190, 272],
          [178, 312],
          [215, 315],
          [255, 275],
        ];
        for (let i = 0; i < dipper.length - 1; i++) {
          ctx.shape(sceneLayer, "line", { x1: dipper[i][0], y1: dipper[i][1], x2: dipper[i + 1][0], y2: dipper[i + 1][1], stroke: "#38bdf8", "stroke-width": 2, opacity: 0.7 });
        }
        ctx.shape(sceneLayer, "line", { x1: dipper[3][0], y1: dipper[3][1], x2: dipper[6][0], y2: dipper[6][1], stroke: "#38bdf8", "stroke-width": 2, opacity: 0.7 });
        dipper.forEach(([sx, sy]) => ctx.shape(sceneLayer, "circle", { cx: sx, cy: sy, r: 4.5, fill: "#fef08a" }));
        ctx.shape(sceneLayer, "text", { x: 175, y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "#93c5fd", text: "Big Dipper · Pointer Stars (Merak → Dubhe)" });

        // Polaris target at exact 5x collinear point (455, 75)
        ctx.shape(sceneLayer, "circle", { cx: 455, cy: 75, r: polarisFound ? 14 : 9, fill: polarisFound ? "#fbbf24" : "#e2e8f0" });
        ctx.shape(sceneLayer, "text", { x: 455, y: 50, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "#fde047", text: polarisFound ? "⭐ Polaris · True North (000°)" : "⭐ Find North Star" });

        // Sighting ray from Merak through Dubhe to cursor handle
        ctx.shape(sceneLayer, "line", { x1: 215, y1: 315, x2: 255, y2: 275, stroke: "#38bdf8", "stroke-width": 2.5, opacity: 0.9 });
        ctx.shape(sceneLayer, "line", { x1: 255, y1: 275, x2: skyCursor.x, y2: skyCursor.y, stroke: "#facc15", "stroke-width": 2.5, "stroke-dasharray": "7 5" });
        setReadout(ctx, [
          ["Mode", "Night Sky · Polaris"],
          ["Pointer Rule", "5× bowl edge distance"],
          ["True North", polarisFound ? "000° Locked ✅" : "Drag ray to Polaris"],
        ]);
      }
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["compass", "🧭 Peak Triangulation"],
          ["polaris", "⭐ Polaris Night Sky"],
        ],
        mode,
        (val) => {
          mode = val;
          render();
        },
      ),
      ctx.btn("⛰️ Sight Pine Peak", () => {
        mode = "compass";
        bearing1 = peak1.trueDeg;
        bezelDeg = peak1.trueDeg;
        ctx.sfx.pop();
        ctx.status(`Pine Peak sighted at ${peak1.trueDeg}°! Now sight Eagle Crag.`);
        render();
      }),
      ctx.btn("⛰️ Sight Eagle Crag", () => {
        mode = "compass";
        bearing2 = peak2.trueDeg;
        bezelDeg = peak2.trueDeg;
        playWin(ctx);
        ctx.status("Both bearings intersect at your exact camp coordinates!", "good");
        render();
      }),
    );
    render();
  }

  // 7. UG: Wilderness First Aid & Hypothermia
  function mountFirstAid(ctx) {
    const svg = ctx.svg("Wilderness first aid and hypothermia treatment stage", "0 0 640 400");
    ctx.stage.append(svg);

    const cases = {
      wound: {
        title: "Fracture & Deep Trail Scrape",
        steps: [
          { id: "irrigate", label: "1. Irrigate Wound (Clean Water)", icon: "💧" },
          { id: "dress", label: "2. Apply Sterile Dressing", icon: "⬜" },
          { id: "splint", label: "3. Pad & Splint Above/Below Joint", icon: "📏" },
          { id: "pulse", label: "4. Check Distal Pulse & Warmth", icon: "❤️" },
        ],
      },
      hypo: {
        title: "Moderate Hypothermia Rescue",
        steps: [
          { id: "shelter", label: "1. Move Out of Wind + Pad Ground", icon: "⛺" },
          { id: "strip", label: "2. Remove Wet Clothes", icon: "👕" },
          { id: "wrap", label: "3. Dry Wool + Vapor Wrap", icon: "🧣" },
          { id: "sip", label: "4. Warm Sweet Drink (Alert Only)", icon: "🍲" },
        ],
      },
    };

    let caseKey = "wound";
    let stepDone = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#fff1f2", stroke: "#e11d48", "stroke-width": 2 });
    const artLayer = ctx.shape(svg, "g", {});

    function render() {
      const spec = cases[caseKey];
      artLayer.replaceChildren();
      ctx.shape(artLayer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 17, "font-weight": 800, text: `➕ ${spec.title}` });

      // Visual patient / limb diagram
      ctx.shape(artLayer, "rect", { x: 55, y: 66, width: 530, height: 185, rx: 18, fill: "#ffffff", stroke: "#fda4af", "stroke-width": 2 });
      if (caseKey === "wound") {
        // Forearm + scrape + splint layers
        ctx.shape(artLayer, "rect", { x: 120, y: 132, width: 320, height: 52, rx: 24, fill: "#fed7aa", stroke: "#c2410c", "stroke-width": 2.5 });
        ctx.shape(artLayer, "ellipse", { cx: 245, cy: 158, rx: 26, ry: 12, fill: stepDone >= 1 ? "#fecaca" : "#991b1b" });
        if (stepDone >= 2) {
          ctx.shape(artLayer, "rect", { x: 210, y: 135, width: 70, height: 46, rx: 8, fill: "#f8fafc", stroke: "#0284c7", "stroke-width": 2.5 });
        }
        if (stepDone >= 3) {
          ctx.shape(artLayer, "rect", { x: 135, y: 186, width: 295, height: 16, rx: 6, fill: "#0d7a5f" });
          ctx.shape(artLayer, "text", { x: 282, y: 218, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0d7a5f", text: "Padded Splint Immobilizing Joint" });
        }
        if (stepDone >= 4) {
          ctx.shape(artLayer, "text", { x: 475, y: 166, "font-size": 28, text: "❤️" });
          ctx.shape(artLayer, "text", { x: 515, y: 164, "font-size": 13, "font-weight": 800, fill: "#16a34a", text: "Pulse OK" });
        }
      } else {
        // Hiker hypothermia cocoon
        if (stepDone >= 1) {
          ctx.shape(artLayer, "rect", { x: 120, y: 212, width: 380, height: 18, rx: 8, fill: "#ca8a04" });
        }
        ctx.shape(artLayer, "ellipse", {
          cx: 310,
          cy: 168,
          rx: 130,
          ry: 38,
          fill: stepDone >= 3 ? "#dc2626" : stepDone >= 2 ? "#fdba74" : "#38bdf8",
          stroke: "#334155",
          "stroke-width": 3,
        });
        ctx.shape(artLayer, "circle", { cx: 175, cy: 158, r: 22, fill: "#fed7aa", stroke: "#7c2d12", "stroke-width": 2.5 });
        ctx.shape(artLayer, "text", {
          x: 310,
          y: 174,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: "#ffffff",
          text: stepDone === 0 ? "Wet & Shivering (33.5°C)" : stepDone === 4 ? "Warm Core Stabilized (36.2°C) ✅" : "Rewarming Safely...",
        });
      }

      // Checklist progress boxes at bottom
      spec.steps.forEach((st, idx) => {
        const bx = 42 + idx * 144;
        const done = idx < stepDone;
        const next = idx === stepDone;
        ctx.shape(artLayer, "rect", {
          x: bx,
          y: 274,
          width: 132,
          height: 92,
          rx: 14,
          fill: done ? "#dcfce7" : next ? "#fef3c7" : "#f1f5f9",
          stroke: done ? "#16a34a" : next ? "#d97706" : "#cbd5e1",
          "stroke-width": next ? 3 : 2,
          style: "cursor:pointer",
          onclick: () => attemptStep(idx),
        });
        ctx.shape(artLayer, "text", { x: bx + 66, y: 312, "text-anchor": "middle", "font-size": 26, text: done ? "✅" : st.icon });
        ctx.shape(artLayer, "text", { x: bx + 66, y: 342, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, text: st.label.slice(3, 20) });
      });

      setReadout(ctx, [
        ["Protocol", spec.title],
        ["Completed", `${stepDone} / 4 steps`],
        ["Next Care", stepDone < 4 ? spec.steps[stepDone].label : "Complete ✅"],
      ]);
    }

    function attemptStep(idx) {
      if (idx === stepDone) {
        stepDone++;
        ctx.sfx.pop();
        if (stepDone === 4) {
          playWin(ctx);
          ctx.status("All 4 care steps completed in safe clinical order!", "good");
        } else {
          ctx.status(`Good! Next: ${cases[caseKey].steps[stepDone].label}`);
        }
      } else if (idx > stepDone) {
        ctx.status(`Wait — complete "${cases[caseKey].steps[stepDone].label}" first!`, "warn");
      }
      render();
    }

    function buildControls() {
      ctx.controls.replaceChildren();
      ctx.controls.append(
        ctx.chipGroup(
          [
            ["wound", "➕ Wound & Splint"],
            ["hypo", "❄️ Hypothermia"],
          ],
          caseKey,
          (val) => {
            caseKey = val;
            stepDone = 0;
            buildControls();
            render();
          },
        ),
        ...cases[caseKey].steps.map((st, idx) => ctx.btn(st.icon + " " + st.label, () => attemptStep(idx))),
        ctx.btn("↺ Reset", () => {
          stepDone = 0;
          ctx.sfx.pop();
          render();
        }),
      );
    }

    buildControls();
    render();
  }

  // 8. UG: Emergency Signaling (Mirror, Whistle, SOS)
  function mountEmergencySignal(ctx) {
    const svg = ctx.svg("Emergency signaling mirror whistle and SOS lab", "0 0 640 400");
    ctx.stage.append(svg);

    let planeX = 80;
    let planeDir = 1;
    let aim = { x: 240, y: 95 };
    let flashLock = 0;
    let sosPlaced = [false, false, false];
    let whistleTaps = [];
    let whistleDone = false;
    let waveTick = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 10, y: 235, width: 620, height: 155, rx: 14, fill: "#dcfce7" });
    ctx.shape(svg, "circle", { cx: 565, cy: 58, r: 28, fill: "#fde047" });
    ctx.shape(svg, "text", { x: 565, y: 67, "text-anchor": "middle", "font-size": 28, text: "☀️" });

    const skyLayer = ctx.shape(svg, "g", {});
    const groundLayer = ctx.shape(svg, "g", {});

    const aimHandle = ctx.handle(svg, aim.x, aim.y, {
      color: "#f59e0b",
      r: 14,
      label: "✦",
      pulse: true,
      onDrag: (x, y) => {
        aim = { x: clamp(x, 40, 600), y: clamp(y, 35, 220) };
        render();
      },
    });

    function triggerWhistle() {
      const now = Date.now();
      playWhistleTone(2800, 0.2);
      waveTick = 6;
      whistleTaps = whistleTaps.filter((t) => now - t < 4500);
      whistleTaps.push(now);
      if (whistleTaps.length >= 3) {
        whistleDone = true;
        playWin(ctx);
        ctx.status("3-Blast International Distress Whistle Signal sent!", "good");
      } else {
        ctx.status(`Whistle blast ${whistleTaps.length}/3 — tap 3 times cleanly!`);
      }
      render();
    }

    function render() {
      aimHandle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", aim.x);
        c.setAttribute("cy", aim.y);
      });
      aimHandle.querySelector("text")?.setAttribute("x", aim.x);
      aimHandle.querySelector("text")?.setAttribute("y", aim.y + 5);

      skyLayer.replaceChildren();
      // Sun -> Mirror -> Aim beam
      ctx.shape(skyLayer, "line", { x1: 565, y1: 58, x2: 110, y2: 315, stroke: "#fef08a", "stroke-width": 4, opacity: 0.7 });
      ctx.shape(skyLayer, "line", { x1: 110, y1: 315, x2: aim.x, y2: aim.y, stroke: "#facc15", "stroke-width": 6, opacity: 0.75 });
      ctx.shape(skyLayer, "rect", { x: 88, y: 298, width: 44, height: 30, rx: 6, fill: "#e2e8f0", stroke: "#475569", "stroke-width": 3 });

      // Moving plane
      const hitPlane = dist(aim.x, aim.y, planeX, 82) < 42;
      ctx.shape(skyLayer, "text", { x: planeX, y: 92, "text-anchor": "middle", "font-size": 36, text: "✈️" });
      if (hitPlane) {
        ctx.shape(skyLayer, "circle", { cx: planeX, cy: 82, r: 28, fill: "rgba(250, 204, 21, 0.45)", stroke: "#ca8a04", "stroke-width": 2.5 });
      }
      if (waveTick > 0) {
        ctx.shape(skyLayer, "circle", { cx: 110, cy: 310, r: 24 + (6 - waveTick) * 18, fill: "none", stroke: "#0ea5e9", "stroke-width": 3, opacity: waveTick / 6 });
      }

      groundLayer.replaceChildren();
      ["S", "O", "S"].forEach((letter, idx) => {
        const bx = 250 + idx * 102;
        const on = sosPlaced[idx];
        ctx.shape(groundLayer, "rect", {
          x: bx,
          y: 266,
          width: 82,
          height: 82,
          rx: 14,
          fill: on ? "#f97316" : "rgba(255,255,255,0.65)",
          stroke: on ? "#7c2d12" : "#64748b",
          "stroke-width": 3,
          "stroke-dasharray": on ? "none" : "6 4",
          style: "cursor:pointer",
          onclick: () => {
            sosPlaced[idx] = !sosPlaced[idx];
            ctx.sfx.pop();
            render();
          },
        });
        ctx.shape(groundLayer, "text", {
          x: bx + 41,
          y: 324,
          "text-anchor": "middle",
          "font-size": 44,
          "font-weight": 900,
          fill: on ? "#ffffff" : "#64748b",
          text: letter,
        });
      });

      const sosDone = sosPlaced.every(Boolean);
      setReadout(ctx, [
        ["Mirror Flash Lock", `${Math.min(100, flashLock)}%`],
        ["Whistle Cadence", whistleDone ? "3-Blast SOS ✅" : `${whistleTaps.length} / 3 blasts`],
        ["Ground SOS", sosDone ? "High Contrast ✅" : `${sosPlaced.filter(Boolean).length} / 3 letters`],
      ]);
    }

    const timer = setInterval(() => {
      planeX += planeDir * 5.2;
      if (planeX > 560) planeDir = -1;
      if (planeX < 80) planeDir = 1;
      if (dist(aim.x, aim.y, planeX, 82) < 42) {
        flashLock = Math.min(100, flashLock + 8);
        if (flashLock === 100) ctx.status("Pilot spotted your heliograph mirror flash!", "good");
      }
      if (waveTick > 0) waveTick--;
      render();
    }, 90);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.btn("📣 Whistle Blast (Tap 3×)", triggerWhistle, { primary: true }),
      ctx.btn("⛺ Lay SOS Markers", () => {
        sosPlaced = [true, true, true];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Reset Signals", () => {
        flashLock = 0;
        whistleTaps = [];
        whistleDone = false;
        sosPlaced = [false, false, false];
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 9. MS: Weather Hazards (Flash Flood & Lightning)
  function mountWeatherHazards(ctx) {
    const svg = ctx.svg("Weather hazards barometer and terrain positioning lab", "0 0 640 400");
    ctx.stage.append(svg);

    let hikerX = 505; // start near dry wash!
    let posture = "standing"; // "standing" | "crouch"
    let stormTick = 0;
    let simulated = false;

    const zones = [
      { id: "summit", name: "Exposed Summit Ridge", xMin: 20, xMax: 165, y: 120, hazard: "Direct Lightning Strike ⚡" },
      { id: "tree", name: "Tall Lone Tree", xMin: 165, xMax: 280, y: 215, hazard: "Side-Flash & Ground Current ⚡" },
      { id: "mid", name: "Low Mid-Slope Woods", xMin: 280, xMax: 430, y: 255, hazard: "Safe Zone ✅" },
      { id: "wash", name: "Dry Canyon Wash", xMin: 430, xMax: 615, y: 318, hazard: "Flash Flood Surge 🌊" },
    ];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#cbd5e1", stroke: "#475569", "stroke-width": 2 });
    const skyLayer = ctx.shape(svg, "g", {});
    const terrainLayer = ctx.shape(svg, "g", {});

    function terrainY(x) {
      if (x < 165) return 115 + ((x - 20) / 145) * 95;
      if (x < 290) return 210 + ((x - 165) / 125) * 40;
      if (x < 430) return 250 + ((x - 290) / 140) * 65;
      return 315;
    }

    const hikerHandle = ctx.handle(svg, hikerX, terrainY(hikerX), {
      color: "#0d7a5f",
      r: 15,
      label: "⛺",
      pulse: true,
      onDrag: (x) => {
        hikerX = clamp(x, 45, 585);
        simulated = false;
        render();
      },
    });

    function activeZone() {
      return zones.find((z) => hikerX >= z.xMin && hikerX <= z.xMax) || zones[2];
    }

    function render() {
      const hy = terrainY(hikerX);
      hikerHandle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", hikerX);
        c.setAttribute("cy", hy - 14);
      });
      const lbl = hikerHandle.querySelector("text");
      if (lbl) {
        lbl.setAttribute("x", hikerX);
        lbl.setAttribute("y", hy - 9);
        lbl.textContent = posture === "crouch" ? "🛡️" : "⛺";
      }

      skyLayer.replaceChildren();
      // Anvil cloud & upstream rain
      ctx.shape(skyLayer, "path", {
        d: "M 95 64 Q 145 18 250 32 Q 360 15 495 36 Q 585 45 550 88 L 110 88 Z",
        fill: "#475569",
      });
      // Barometer gauge top right
      ctx.shape(skyLayer, "rect", { x: 448, y: 18, width: 172, height: 68, rx: 12, fill: "rgba(255,255,255,0.92)", stroke: "#334155", "stroke-width": 2 });
      ctx.shape(skyLayer, "text", { x: 534, y: 39, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "Barometer: 989 hPa ⬇" });
      ctx.shape(skyLayer, "text", { x: 534, y: 58, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#dc2626", text: "-4.5 hPa/hr (Storm!)" });
      ctx.shape(skyLayer, "text", { x: 534, y: 76, "text-anchor": "middle", "font-size": 11, "font-weight": 700, text: "Upstream Canyon Rain" });

      if (simulated) {
        ctx.shape(skyLayer, "path", { d: "M 105 88 L 90 112 L 104 114 L 88 140", fill: "none", stroke: "#facc15", "stroke-width": 4.5 });
        ctx.shape(skyLayer, "path", { d: "M 225 88 L 220 135 L 232 138 L 222 175", fill: "none", stroke: "#facc15", "stroke-width": 4.5 });
      }

      terrainLayer.replaceChildren();
      ctx.shape(terrainLayer, "polygon", {
        points: "10,390 10,115 165,210 290,250 430,315 630,315 630,390",
        fill: "#65a30d",
        stroke: "#365314",
        "stroke-width": 3,
      });
      // Lone tall tree
      ctx.shape(terrainLayer, "rect", { x: 218, y: 170, width: 10, height: 55, fill: "#78350f" });
      ctx.shape(terrainLayer, "text", { x: 223, y: 175, "text-anchor": "middle", "font-size": 44, text: "🌲" });
      // Safe mid-slope small scrub
      ctx.shape(terrainLayer, "text", { x: 350, y: 266, "text-anchor": "middle", "font-size": 24, text: "🌱" });
      // Flash flood surge in dry wash
      ctx.shape(terrainLayer, "rect", {
        x: 432,
        y: simulated ? 286 : 312,
        width: 196,
        height: simulated ? 32 : 8,
        rx: 6,
        fill: simulated ? "#0284c7" : "#a8a29e",
      });
      zones.forEach((z) => {
        ctx.shape(terrainLayer, "text", {
          x: (z.xMin + z.xMax) / 2,
          y: 368,
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "#ffffff",
          text: z.name.split(" ")[0],
        });
      });

      const z = activeZone();
      const safe = z.id === "mid" && posture === "crouch";
      setReadout(ctx, [
        ["Barometer", "989 hPa (Rapid Drop)"],
        ["Selected Site", z.name],
        ["Posture", posture === "crouch" ? "⚡ Lightning Crouch" : "Standing / Tent"],
        ["Risk Assessment", z.id === "mid" ? (safe ? "Minimal Risk ✅" : "Low Terrain — Crouch!") : z.hazard],
      ]);
    }

    ctx.controls.append(
      ctx.btn("⚡ Toggle Lightning Crouch", () => {
        posture = posture === "crouch" ? "standing" : "crouch";
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("⛈️ Simulate Storm", () => {
        simulated = true;
        const z = activeZone();
        const ok = z.id === "mid" && posture === "crouch";
        if (ok) {
          playWin(ctx);
          ctx.status("Safe mid-slope + lightning crouch avoided flood & strike!", "good");
        } else {
          ctx.status(`Hazard at ${z.name}: ${z.hazard}! Move to Mid-Slope & Crouch.`, "danger");
        }
        render();
      }, { primary: true }),
    );
    render();
  }

  // 10. MS: Hydration, Electrolytes & Caloric Budget
  function mountRationBudget(ctx) {
    const svg = ctx.svg("Hydration electrolytes and caloric budget simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let env = "desert"; // "desert" | "alpine"
    let waterPerDay = 2.0; // L/day out of 6.0 L
    let elecPerDay = 2; // tabs/day out of 6
    let kcalPerDay = 1500; // kcal/day out of 4500
    let pace = "steady"; // "rest" | "steady" | "forced"

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#fefce8", stroke: "#ca8a04", "stroke-width": 2 });
    const artLayer = ctx.shape(svg, "g", {});

    function simulate3Days() {
      const sweatRate =
        (env === "desert" ? 2.4 : 1.4) * (pace === "forced" ? 1.55 : pace === "steady" ? 1.0 : 0.6);
      const energyNeed =
        (env === "alpine" ? 3100 : 2400) * (pace === "forced" ? 1.35 : pace === "steady" ? 1.0 : 0.72);
      const totalWaterUsed = waterPerDay * 3;
      const totalElecUsed = elecPerDay * 3;
      const totalKcalUsed = kcalPerDay * 3;

      const overLimit = totalWaterUsed > 6.0 || totalElecUsed > 6 || totalKcalUsed > 4500;
      const hydrationPct = Math.round(clamp((waterPerDay / sweatRate) * 100, 30, 125));
      // Hyponatremia if drinking lots of water with too few electrolytes
      const sodiumMmol = Math.round(clamp(140 + (elecPerDay - waterPerDay * 0.85) * 4.2, 124, 152));
      const kcalBalance = Math.round(kcalPerDay - energyNeed);

      let stateMsg = "Balanced 3-Day Ration ✅";
      let tone = "good";
      if (overLimit) {
        stateMsg = "Exceeds Pack Supply! Reduce daily allotment.";
        tone = "danger";
      } else if (sodiumMmol < 135) {
        stateMsg = "Hyponatremia Risk (Low Na+)! Add electrolytes or pace down.";
        tone = "danger";
      } else if (hydrationPct < 75) {
        stateMsg = "Dehydration Risk! Slow pace or increase water.";
        tone = "warn";
      } else if (kcalBalance < -1200) {
        stateMsg = "Severe Caloric Deficit! Slow pace or increase kcal.";
        tone = "warn";
      }
      return {
        sweatRate,
        energyNeed,
        totalWaterUsed,
        totalElecUsed,
        totalKcalUsed,
        hydrationPct,
        sodiumMmol,
        kcalBalance,
        stateMsg,
        tone,
      };
    }

    function drawGauge(x, y, label, pct, color, valText) {
      ctx.shape(artLayer, "rect", { x, y, width: 170, height: 112, rx: 14, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 2 });
      ctx.shape(artLayer, "text", { x: x + 85, y: y + 26, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, text: label });
      ctx.shape(artLayer, "rect", { x: x + 16, y: y + 48, width: 138, height: 18, rx: 9, fill: "#e2e8f0" });
      ctx.shape(artLayer, "rect", { x: x + 16, y: y + 48, width: clamp(pct * 1.38, 6, 138), height: 18, rx: 9, fill: color });
      ctx.shape(artLayer, "text", { x: x + 85, y: y + 92, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: color, text: valText });
    }

    function render() {
      const sim = simulate3Days();
      artLayer.replaceChildren();
      ctx.shape(artLayer, "text", {
        x: 320,
        y: 44,
        "text-anchor": "middle",
        "font-size": 17,
        "font-weight": 800,
        text: `${env === "desert" ? "☀️ Desert" : "❄️ Alpine"} · Pack: 6.0L Water · 6 Na+ Tabs · 4500 kcal`,
      });

      drawGauge(42, 74, "💧 Hydration", sim.hydrationPct, sim.hydrationPct >= 78 ? "#0284c7" : "#dc2626", `${sim.hydrationPct}% (${sim.totalWaterUsed.toFixed(1)}/6L)`);
      drawGauge(235, 74, "⚡ Serum Na+", ((sim.sodiumMmol - 122) / 30) * 100, sim.sodiumMmol >= 135 && sim.sodiumMmol <= 146 ? "#16a34a" : "#dc2626", `${sim.sodiumMmol} mmol/L`);
      drawGauge(428, 74, "🥪 Energy", clamp((kcalPerDay / sim.energyNeed) * 100, 10, 100), sim.kcalBalance >= -1100 ? "#d97706" : "#dc2626", `${kcalPerDay} / ${Math.round(sim.energyNeed)} kcal`);

      // Interactive visual bottles/tabs/bars on bottom
      ctx.shape(artLayer, "rect", { x: 42, y: 215, width: 556, height: 150, rx: 16, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 2 });
      ctx.shape(artLayer, "text", {
        x: 320,
        y: 252,
        "text-anchor": "middle",
        "font-size": 15.5,
        "font-weight": 800,
        fill: sim.tone === "good" ? "#16a34a" : sim.tone === "warn" ? "#d97706" : "#dc2626",
        text: sim.stateMsg,
      });
      ctx.shape(artLayer, "text", {
        x: 320,
        y: 288,
        "text-anchor": "middle",
        "font-size": 13.5,
        "font-weight": 700,
        text: `Daily Budget: ${waterPerDay.toFixed(1)} L Water · ${elecPerDay} Na+ Tabs · ${kcalPerDay} kcal · Pace: ${pace.toUpperCase()}`,
      });
      ctx.shape(artLayer, "text", {
        x: 320,
        y: 322,
        "text-anchor": "middle",
        "font-size": 12.5,
        fill: "#475569",
        text: `Sweat loss: ${sim.sweatRate.toFixed(1)} L/day · 3-Day Pack Total: ${sim.totalWaterUsed.toFixed(1)}L, ${sim.totalElecUsed} tabs, ${sim.totalKcalUsed} kcal`,
      });

      ctx.status(sim.stateMsg, sim.tone);
      setReadout(ctx, [
        ["Water / Day", `${waterPerDay.toFixed(1)} L (${sim.totalWaterUsed.toFixed(1)}/6L)`],
        ["Serum Na+", `${sim.sodiumMmol} mmol/L`],
        ["Caloric Net", `${sim.kcalBalance >= 0 ? "+" : ""}${sim.kcalBalance} kcal/d`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["desert", "☀️ Desert"],
          ["alpine", "❄️ Alpine"],
        ],
        env,
        (v) => {
          env = v;
          render();
        },
      ),
      ctx.chipGroup(
        [
          ["rest", "Rest"],
          ["steady", "Steady"],
          ["forced", "Forced"],
        ],
        pace,
        (v) => {
          pace = v;
          render();
        },
      ),
      ctx.btn("💧 Water ±", () => {
        waterPerDay = waterPerDay >= 2.5 ? 1.0 : Number((waterPerDay + 0.5).toFixed(1));
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("⚡ Na+ Tabs ±", () => {
        elecPerDay = (elecPerDay + 1) % 4;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🥪 Food kcal ±", () => {
        kcalPerDay = kcalPerDay >= 2000 ? 1000 : kcalPerDay + 500;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 11. PhD: Bayesian Search-and-Rescue (SAR)
  function mountBayesianSAR(ctx) {
    const svg = ctx.svg("Bayesian search and rescue posterior map", "0 0 640 400");
    ctx.stage.append(svg);

    const sectorDefs = [
      { id: 0, name: "A · North Ridge", k: 0.72, prior: 0.40, x: 25, y: 55, w: 285, h: 150 },
      { id: 1, name: "B · Creek Bed", k: 0.45, prior: 0.30, x: 330, y: 55, w: 285, h: 150 },
      { id: 2, name: "C · Pine Forest", k: 0.28, prior: 0.20, x: 25, y: 222, w: 285, h: 150 },
      { id: 3, name: "D · Old Trail", k: 0.88, prior: 0.10, x: 330, y: 222, w: 285, h: 150 },
    ];

    let poa = sectorDefs.map((s) => s.prior);
    let efforts = [0, 0, 0, 0];
    let selectedSector = 0;
    let totalHours = 0;
    let posTotal = 0;
    let found = false;
    let trueSector = 1; // Creek Bed

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f0fdf4", stroke: "#15803d", "stroke-width": 2 });
    const mapLayer = ctx.shape(svg, "g", {});

    function podFor(idx, hrs) {
      return 1 - Math.exp(-sectorDefs[idx].k * hrs);
    }

    function dispatchSweep(hours) {
      if (found) return;
      const j = selectedSector;
      const pod = podFor(j, hours);
      efforts[j] += hours;
      totalHours += hours;

      // Probabilistic or guaranteed find once cumulative effort in trueSector is strong
      const cumPod = podFor(j, efforts[j]);
      if (j === trueSector && (cumPod > 0.72 || Math.random() < pod)) {
        found = true;
        posTotal = 1;
        playWin(ctx);
        ctx.status(`Hiker located in ${sectorDefs[j].name} after ${totalHours} team-hours!`, "good");
        render();
        return;
      }

      // Bayesian posterior update given negative detection in sector j
      const denom = 1 - poa[j] * pod;
      posTotal = 1 - (1 - posTotal) * denom;
      poa = poa.map((p, i) => (i === j ? (p * (1 - pod)) / denom : p / denom));
      ctx.sfx.pop();
      ctx.status(`Negative sweep in ${sectorDefs[j].name} (POD ${(pod * 100).toFixed(0)}%). Posterior shifted!`);
      render();
    }

    function render() {
      mapLayer.replaceChildren();
      ctx.shape(mapLayer, "text", {
        x: 320,
        y: 38,
        "text-anchor": "middle",
        "font-size": 16,
        "font-weight": 800,
        text: "Tap Sector -> Dispatch Team -> Bayesian Posterior Update",
      });

      sectorDefs.forEach((sec, idx) => {
        const p = poa[idx];
        const isSel = idx === selectedSector;
        const fillAlpha = clamp(0.12 + p * 0.75, 0.1, 0.85);
        const g = ctx.shape(mapLayer, "g", {
          style: "cursor:pointer",
          onclick: () => {
            selectedSector = idx;
            ctx.sfx.pop();
            render();
          },
        });
        ctx.shape(g, "rect", {
          x: sec.x,
          y: sec.y,
          width: sec.w,
          height: sec.h,
          rx: 16,
          fill: found && idx === trueSector ? "#bbf7d0" : `rgba(234, 88, 12, ${fillAlpha.toFixed(2)})`,
          stroke: isSel ? "#0f172a" : "#64748b",
          "stroke-width": isSel ? 4 : 2,
        });
        ctx.shape(g, "text", { x: sec.x + 16, y: sec.y + 30, "font-size": 15, "font-weight": 800, text: sec.name });
        ctx.shape(g, "text", {
          x: sec.x + 16,
          y: sec.y + 68,
          "font-size": 28,
          "font-weight": 900,
          text: found && idx === trueSector ? "🏕️ FOUND!" : `POA ${(p * 100).toFixed(1)}%`,
        });
        ctx.shape(g, "text", {
          x: sec.x + 16,
          y: sec.y + 102,
          "font-size": 13,
          "font-weight": 700,
          text: `Visibility k=${sec.k} · Effort: ${efforts[idx]} hr`,
        });
        ctx.shape(g, "text", {
          x: sec.x + 16,
          y: sec.y + 126,
          "font-size": 12.5,
          "font-weight": 700,
          fill: "#1e293b",
          text: `Next 2h POD: ${(podFor(idx, 2) * 100).toFixed(0)}%`,
        });
      });

      const bestIdx = poa.indexOf(Math.max(...poa));
      setReadout(ctx, [
        ["Selected Sector", sectorDefs[selectedSector].name],
        ["Highest Posterior", `${sectorDefs[bestIdx].name} (${(poa[bestIdx] * 100).toFixed(1)}%)`],
        ["Cumulative POS", `${(posTotal * 100).toFixed(1)}%`],
        ["Total Team Hours", `${totalHours} hr`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("🔍 Search 1 hr", () => dispatchSweep(1)),
      ctx.btn("🔎 Search 2 hr", () => dispatchSweep(2), { primary: true }),
      ctx.btn("↺ New SAR Mission", () => {
        poa = sectorDefs.map((s) => s.prior);
        efforts = [0, 0, 0, 0];
        totalHours = 0;
        posTotal = 0;
        found = false;
        trueSector = Math.floor(Math.random() * 4);
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 12. PhD: Thermoregulation & Exposure Modeling
  function mountThermoregulation(ctx) {
    const svg = ctx.svg("Thermoregulation ODE and wind chill curve", "0 0 640 400");
    ctx.stage.append(svg);

    let fabric = "wool"; // "wool" (2.1 clo) | "cotton" (0.25 clo wet)
    let windKmh = 25;
    let ambC = -5;
    let activity = "rest"; // "rest" (90W) | "walk" (240W)

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f8fafc", stroke: "#0284c7", "stroke-width": 2 });
    const plotLayer = ctx.shape(svg, "g", {});

    function simulateODE() {
      const cloBase = fabric === "wool" ? 2.1 : 0.25;
      const cloEff = cloBase / (1 + windKmh * 0.012);
      const R_total = cloEff * 0.155 + 0.08 / (1 + Math.sqrt(windKmh) * 0.18); // m2*K/W
      const area = 1.85; // m2
      const C_body = 240000; // J/K (70 kg * 3470 J/kgK)
      const M_base = activity === "walk" ? 240 : 90;

      const pts = [];
      let T = 37.0;
      const dt = 60; // 1 min steps for 360 min (6 hrs)
      let hypoMin = null;
      let criticalMin = null;

      for (let m = 0; m <= 360; m += 1) {
        if (m % 5 === 0) pts.push({ tMin: m, T });
        if (hypoMin === null && T < 35.0) hypoMin = m;
        if (criticalMin === null && T < 30.0) criticalMin = m;

        // Shivering thermogenesis peaks at 34.5C (+220W), exhausts below 31C
        let M_shiv = 0;
        if (T < 36.6 && T > 30.5) {
          M_shiv = 220 * Math.exp(-Math.pow((T - 34.5) / 1.8, 2));
        }
        const Q_loss = (area * (T - ambC)) / R_total;
        const dT = ((M_base + M_shiv - Q_loss) / C_body) * dt;
        T = clamp(T + dT, 24.0, 38.2);
      }
      const wc =
        windKmh >= 5 && ambC <= 10
          ? 13.12 + 0.6215 * ambC - 11.37 * Math.pow(windKmh, 0.16) + 0.3965 * ambC * Math.pow(windKmh, 0.16)
          : ambC;
      return { pts, finalT: T, hypoMin, criticalMin, wc, cloEff };
    }

    function render() {
      const sim = simulateODE();
      plotLayer.replaceChildren();

      ctx.shape(plotLayer, "text", {
        x: 320,
        y: 38,
        "text-anchor": "middle",
        "font-size": 14,
        "font-weight": 800,
        text: `Core Temperature ODE (6h · T_amb ${ambC}°C · Wind ${windKmh} km/h)`,
      });

      // Plot axes x=75..595, y=64..320 (T=38 down to 26)
      const x0 = 75, y0 = 64, w = 520, h = 256;
      ctx.shape(plotLayer, "rect", { x: x0, y: y0, width: w, height: h, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 2 });

      // Danger shading < 35C and < 30C
      const y35 = y0 + ((38 - 35) / 12) * h;
      const y30 = y0 + ((38 - 30) / 12) * h;
      ctx.shape(plotLayer, "rect", { x: x0, y: y35, width: w, height: y30 - y35, fill: "rgba(245, 158, 11, 0.14)" });
      ctx.shape(plotLayer, "rect", { x: x0, y: y30, width: w, height: y0 + h - y30, fill: "rgba(220, 38, 38, 0.14)" });

      [38, 35, 32, 30, 26].forEach((temp) => {
        const yy = y0 + ((38 - temp) / 12) * h;
        ctx.shape(plotLayer, "line", { x1: x0, y1: yy, x2: x0 + w, y2: yy, stroke: "#e2e8f0", "stroke-width": 1 });
        ctx.shape(plotLayer, "text", { x: x0 - 8, y: yy + 4, "text-anchor": "end", "font-size": 12, "font-weight": 700, text: `${temp}°C` });
      });
      [0, 1, 2, 3, 4, 5, 6].forEach((hr) => {
        const xx = x0 + (hr / 6) * w;
        ctx.shape(plotLayer, "text", { x: xx, y: y0 + h + 20, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text: `${hr}h` });
      });

      const d = sim.pts
        .map((pt, i) => {
          const px = x0 + (pt.tMin / 360) * w;
          const py = y0 + ((38 - pt.T) / 12) * h;
          return `${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`;
        })
        .join(" ");
      ctx.shape(plotLayer, "path", {
        d,
        fill: "none",
        stroke: sim.finalT >= 35 ? "#16a34a" : sim.finalT >= 30 ? "#d97706" : "#dc2626",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      ctx.shape(plotLayer, "text", { x: x0 + 12, y: y35 - 6, "font-size": 11.5, "font-weight": 800, fill: "#b45309", text: "35°C Mild Hypothermia" });
      ctx.shape(plotLayer, "text", { x: x0 + 12, y: y30 - 6, "font-size": 11.5, "font-weight": 800, fill: "#b91c1c", text: "30°C Critical (Shivering Fails)" });

      ctx.status(
        sim.hypoMin !== null
          ? `Hypothermia (<35°C) at ${sim.hypoMin} min! Upgrade to Dry Wool or reduce wind.`
          : sim.finalT < 35.5
            ? `Core temp cooled to ${sim.finalT.toFixed(1)}°C at 6h — stay active or shelter.`
            : `Dry insulation preserves core temp (${sim.finalT.toFixed(1)}°C at 6h).`,
        sim.finalT >= 35.5 ? "good" : sim.finalT >= 30 ? "warn" : "danger",
      );

      setReadout(ctx, [
        ["Insulation", `${fabric === "wool" ? "Dry Wool" : "Wet Cotton"} (${sim.cloEff.toFixed(2)} clo)`],
        ["Wind Chill", `${sim.wc.toFixed(1)} °C`],
        ["6-Hr Core T", `${sim.finalT.toFixed(1)} °C`],
        ["<35°C Time", sim.hypoMin !== null ? `${sim.hypoMin} min` : "Safe (>6 hr)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["wool", "🧣 Dry Wool"],
          ["cotton", "💧 Wet Cotton"],
        ],
        fabric,
        (v) => {
          fabric = v;
          render();
        },
      ),
      ctx.chipGroup(
        [
          ["rest", "Rest (90W)"],
          ["walk", "Brisk (240W)"],
        ],
        activity,
        (v) => {
          activity = v;
          render();
        },
      ),
      ctx.btn("💨 Wind: 5 / 25 / 45 km/h", () => {
        windKmh = windKmh === 5 ? 25 : windKmh === 25 ? 45 : 5;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🌡️ Air: +5 / -5 / -15°C", () => {
        ambC = ambC === 5 ? -5 : ambC === -5 ? -15 : 5;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  const chapters = [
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
        summary:
          "Survival triage ranks threats by how fast they harm the body: airway/oxygen (~3 min), extreme cold/heat shelter (~3 hr), hydration (~3 days), and food (~3 weeks).",
        formula: "Priority = argmin(Time-to-Critical-Failure)",
        note: "Smoke shifts Air to #1 immediately; a blizzard elevates windproof shelter and heat far above food.",
      },
      mount: mountRuleOfThrees,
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
        summary:
          "Sand, gravel, and charcoal strain suspended sediment and absorb chemicals, while heat above 65°C pasteurizes and 100°C boiling kills pathogens.",
        formula: "Filtration (Turbidity ↓) + Pasteurization (T ≥ 65°C / 100°C Boil)",
        note: "Never rely on clear appearance alone—microbes are invisible and still require heat or UV/chemical treatment.",
      },
      mount: mountWaterPurify,
    },
    {
      id: "shelter-loft",
      tier: "7-12",
      icon: "⛺",
      title: "Shelter & Loft",
      prompt: "Drag the roof peak and add dry ground padding to stop heat loss.",
      speech: {
        en: "A dry leaf pad stops the cold ground, and a sloped tarp blocks wind and rain.",
        fr: "Un matelas de feuilles isole du sol froid et la bâche coupe le vent.",
        zh: "干燥的树叶垫隔绝地面寒气，倾斜的遮雨布挡风挡雨。",
        yue: "乾樹葉墊隔開凍地，斜篷布可以擋風擋雨。",
      },
      biggerIdea: {
        summary:
          "Trapped dead air is a great thermal insulator. Ground conduction drains body heat far faster than air unless you build thick dry loft underneath.",
        formula: "Q_cond = k·A·ΔT / d   |   Q_conv = h(v_wind)·A·ΔT",
        note: "Roof angles around 40°–50° shed rain cleanly without catching excessive wind load.",
      },
      mount: mountShelterLoft,
    },
    {
      id: "fire-triangle",
      tier: "7-12",
      icon: "🔥",
      title: "Fire Triangle",
      prompt: "Clear a ring, balance fuel + air gap, spark it, then douse & stir cold.",
      speech: {
        en: "Fire needs fuel, oxygen, and heat. Always douse and stir ashes until cold.",
        fr: "Le feu demande combustible, oxygène et chaleur. Éteins et remue jusqu'au froid.",
        zh: "燃烧需要燃料、氧气和热量。熄火一定要浇水搅凉。",
        yue: "生火需要燃料、氧氣同熱力。熄火一定要淋水攪凍。",
      },
      biggerIdea: {
        summary:
          "Combustion stops whenever any side of the Fire Triangle (Fuel, Oxygen, Heat) is removed. Safe extinguishing removes heat with water and exposes hidden embers by stirring.",
        formula: "Combustion ⟺ Fuel ∧ O₂ ∧ Heat(T ≥ T_ignition)",
        note: "Always feel ashes with the back of your hand from a safe distance before leaving camp.",
      },
      mount: mountFireTriangle,
    },
    {
      id: "knot-tying",
      tier: "hs",
      icon: "➰",
      title: "Knot Tying Lab",
      prompt: "Drag the rope end through waypoints 1 → 4, then pull-test 150 kgf.",
      speech: {
        en: "Tie a strong bowline loop through each step and test the load.",
        fr: "Fais un nœud de chaise étape par étape et teste la charge.",
        zh: "按步骤系好布林结并测试承重拉力。",
        yue: "跟住步驟綁好稱人結，再測試拉力。",
      },
      biggerIdea: {
        summary:
          "Knots convert tension into capstan friction across rope crossings. A Bowline forms a secure loop that won't slip or jam even after heavy rescue loading.",
        formula: "T_hold = T_tail · exp(μ · θ_wrap)",
        note: "Over-under crossing geometry determines whether friction locks cleanly or spills under cyclic load.",
      },
      mount: mountKnotTying,
    },
    {
      id: "compass-nav",
      tier: "hs",
      icon: "🧭",
      title: "Compass & Polaris",
      prompt: "Sight two mountain peaks to triangulate camp, or locate Polaris.",
      speech: {
        en: "Put red in the shed, sight two peaks, or follow the Big Dipper to Polaris.",
        fr: "Mets le rouge dans la cabane, vise deux sommets ou cherche l'Étoile Polaire.",
        zh: "红针入框测双峰交会，或在夜空用北斗星找北极星。",
        yue: "紅針對正框測雙峰交匯，或者夜晚搵北極星。",
      },
      biggerIdea: {
        summary:
          "Intersecting two known Lines of Position (LOPs) from distinct landmarks fixes your 2D map coordinates. At night, extending 5× the Big Dipper bowl edge locates True North.",
        formula: "p = p₁ + t₁·u(θ₁) = p₂ + t₂·u(θ₂)",
        note: "Choose landmarks separated by ~60°–120° so intersection error stays small.",
      },
      mount: mountCompassNav,
    },
    {
      id: "first-aid",
      tier: "ug",
      icon: "➕",
      title: "First Aid & Hypothermia",
      prompt: "Follow the safe clinical care order for wounds, splints, and hypothermia.",
      speech: {
        en: "Clean the wound, splint above and below the joint, and insulate gently.",
        fr: "Nettoie la plaie, pose une attelle sur les articulations et isole au sec.",
        zh: "先冲洗伤口再跨关节固定，失温时脱湿衣保暖。",
        yue: "先沖洗傷口再跨關節固定，失溫時換乾衫保暖。",
      },
      biggerIdea: {
        summary:
          "Irrigating debris prevents infection; splinting both adjacent joints stops fracture motion; dry insulation + vapor barriers prevent cold afterdrop in hypothermia.",
        formula: "Splint Span = Joint_proximal + Fracture + Joint_distal",
        note: "Never rub frostbitten tissue or give fluids to an unresponsive hypothermia patient.",
      },
      mount: mountFirstAid,
    },
    {
      id: "emergency-signal",
      tier: "ug",
      icon: "📣",
      title: "Rescue Signaling",
      prompt: "Aim the mirror dot onto the plane, tap 3 whistle blasts, and set SOS.",
      speech: {
        en: "Flash the mirror at the airplane, blow three whistle blasts, and build SOS.",
        fr: "Envoie l'éclat du miroir vers l'avion, siffle trois coups et trace SOS.",
        zh: "用反光镜瞄准飞机，吹三声哨子，摆出求救标志。",
        yue: "用反光鏡射向飛機，吹三聲哨子，擺出求救標誌。",
      },
      biggerIdea: {
        summary:
          "A heliograph mirror reflects ~7 million candela over 30 km. Three uniform signals (whistle blasts, fires, or high-contrast ground letters) mark international distress.",
        formula: "θ_reflect = θ_incident   |   Distress = 3 × Signal",
        note: "Clearings with strong figure-ground contrast maximize aerial search detection.",
      },
      mount: mountEmergencySignal,
    },
    {
      id: "weather-hazards",
      tier: "ms",
      icon: "⛈️",
      title: "Weather Hazards",
      prompt: "Read the falling barometer and move camp away from wash and ridge.",
      speech: {
        en: "Watch the falling barometer! Stay out of dry canyons and high ridges.",
        fr: "Surveille le baromètre en baisse. Évite les ravins secs et les crêtes.",
        zh: "注意气压骤降！远离干涸河谷与暴露山脊。",
        yue: "留意氣壓急跌！遠離乾涸河谷同高地山脊。",
      },
      biggerIdea: {
        summary:
          "Rapid pressure drops (>3 hPa/hr) and anvil cumulonimbus clouds signal severe convection: flash floods strike dry canyons from distant rain, while ridges attract lightning.",
        formula: "ΔP/Δt < -3 hPa/hr  ⇒  Evacuate Wash & Ridge",
        note: "Lightning crouch on an insulated pad minimizes step-potential current across the body.",
      },
      mount: mountWeatherHazards,
    },
    {
      id: "ration-budget",
      tier: "ms",
      icon: "🥪",
      title: "Ration & Electrolyte",
      prompt: "Balance 3 days of water, sodium tabs, and calories for your pace.",
      speech: {
        en: "Balance water, salt tablets, and food energy across three trail days.",
        fr: "Équilibre eau, électrolytes et calories sur trois jours de marche.",
        zh: "合理分配三天的饮水、电解质盐片和食物热量。",
        yue: "合理分配三日嘅飲水、電解質同食物熱量。",
      },
      biggerIdea: {
        summary:
          "Heavy sweating depletes both water and sodium. Drinking large volumes of plain water without electrolytes dilutes serum Na+ (<135 mmol/L), risking dangerous hyponatremia.",
        formula: "[Na⁺]_serum ≈ Na_total / TBW   (Target: 135–145 mmol/L)",
        note: "Lowering exertion pace during peak desert heat sharply cuts water requirement.",
      },
      mount: mountRationBudget,
    },
    {
      id: "bayesian-sar",
      tier: "phd",
      icon: "🗺️",
      title: "Bayesian Search Theory",
      prompt: "Select a terrain sector and allocate search hours to update POA.",
      speech: {
        en: "Search high-probability sectors and watch Bayes' theorem update the map.",
        fr: "Explore les zones probables et observe la mise à jour bayésienne.",
        zh: "分配搜救时间，观察贝叶斯定理如何实时更新概率地图。",
        yue: "分配搜救時間，觀察貝葉斯定理點樣更新概率地圖。",
      },
      biggerIdea: {
        summary:
          "Koopman search theory models detection probability POD = 1 - exp(-k·E). A negative sweep lowers that sector's posterior POA and boosts unsearched sectors.",
        formula: "P(S_i | ¬D_j) = P(S_i)(1 - δ_ij·POD_j) / (1 - P(S_j)·POD_j)",
        note: "Optimal allocation maximizes marginal POS gain per team-hour: k_i · POA_i · exp(-k_i·E_i).",
      },
      mount: mountBayesianSAR,
    },
    {
      id: "thermoregulation",
      tier: "phd",
      icon: "🌡️",
      title: "Thermoregulation ODE",
      prompt: "Compare dry wool vs wet cotton clo insulation under wind chill.",
      speech: {
        en: "Simulate core body temperature across wet cotton, dry wool, and wind chill.",
        fr: "Simule la température centrale selon l'isolation sèche ou mouillée et le vent.",
        zh: "模拟湿棉衣、干羊毛与风寒效应下的核心体温微分方程曲线。",
        yue: "模擬濕棉衫、乾羊毛同風寒效應下嘅核心體溫曲線。",
      },
      biggerIdea: {
        summary:
          "Human core temperature follows an energy-balance ODE combining basal metabolism and shivering thermogenesis against convective/conductive heat loss through clo insulation.",
        formula: "C_b · dT_c/dt = M_base + M_shiver(T_c) - A·(T_c - T_a) / R_total(clo, v)",
        note: "Wet cotton collapses thermal resistance (~0.25 clo) and accelerates evaporative cooling.",
      },
      mount: mountThermoregulation,
    },
  ];

  S.create({
    id: "survival",
    title: "Wilderness Camp",
    icon: "🏕️",
    subtitle: "Filter water, tie knots, navigate, and stay warm.",
    help: "Filter muddy water, tie rescue knots, read the stars, and keep warm across 12 outdoor challenges from ages 3–6 up to PhD modeling. Drag handles, tap slots, and open 'The bigger idea' any time for formulas and deeper principles.",
    chapters: chapters.map((ch) => ({
      ...ch,
      mount: (ctx) => ch.mount(wrapCtx(ctx)),
    })),
  });
})();
