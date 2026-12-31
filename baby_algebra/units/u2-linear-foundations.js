/* Unit 2 (Ages 7–12): Integers, Tiles & Linear Equations — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const { clamp, fmt } = C;

  function helpers() {
    return window.AlgebraLab;
  }

  // 1. 7-12: Negative Apples & Zero Pairs (existing)
  function mountZeroPairs(ctx) {
    const H = helpers();
    const svg = ctx.svg("Two-sided algebra mat with positive and negative zero pairs", "0 0 640 400");
    ctx.stage.append(svg);

    let lx = 2;
    let lPos = 3;
    let lNeg = 2;
    let rx = 1;
    let rPos = 5;
    let rNeg = 1;

    const matLayer = ctx.shape(svg, "g", {});
    const tokenLayer = ctx.shape(svg, "g", {});

    function netLeft() {
      return lPos - lNeg;
    }
    function netRight() {
      return rPos - rNeg;
    }

    function cancelPair(side) {
      if (side === "left" && lPos > 0 && lNeg > 0) {
        lPos--;
        lNeg--;
        ctx.sfx.chime();
        ctx.status("✨ Pop! +1 and −1 cancelled to 0 (a zero pair) on the left!", "good");
        render();
      } else if (side === "right" && rPos > 0 && rNeg > 0) {
        rPos--;
        rNeg--;
        ctx.sfx.chime();
        ctx.status("✨ Pop! +1 and −1 cancelled to 0 (a zero pair) on the right!", "good");
        render();
      }
    }

    function renderSide(x0, w, xCount, posCount, negCount, sideName) {
      ctx.shape(matLayer, "rect", {
        x: x0,
        y: 54,
        width: w,
        height: 286,
        rx: 22,
        fill: "var(--surface-lowest)",
        stroke: "var(--line-strong)",
        "stroke-width": 2,
      });
      ctx.shape(
        matLayer,
        "text",
        { x: x0 + w / 2, y: 82, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--muted)" },
        sideName === "left" ? "Left Side" : "Right Side",
      );

      for (let i = 0; i < xCount; i++) {
        const bx = x0 + 36 + i * 64;
        ctx.shape(matLayer, "rect", { x: bx, y: 98, width: 52, height: 46, rx: 12, fill: "#fde9c6", stroke: "#d97706", "stroke-width": 2 });
        ctx.shape(matLayer, "text", { x: bx + 26, y: 128, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#662d04" }, "x");
      }

      const hasZeroPair = posCount > 0 && negCount > 0;
      for (let i = 0; i < posCount; i++) {
        const cx = x0 + 44 + (i % 5) * 44;
        const cy = 178 + Math.floor(i / 5) * 40;
        const g = ctx.shape(tokenLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Positive one token on ${sideName}`,
        });
        ctx.shape(g, "circle", { cx, cy, r: 17, fill: "#116932", stroke: hasZeroPair ? "#fbbf24" : "#fff", "stroke-width": hasZeroPair ? 3 : 2 });
        ctx.shape(g, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#fff", "pointer-events": "none" }, "+1");
        g.addEventListener("click", () => {
          if (hasZeroPair) cancelPair(sideName);
          else {
            ctx.sfx.boing();
            ctx.status("Add a −1 or cancel pairs when both +1 and −1 appear on one side!");
          }
        });
      }

      for (let i = 0; i < negCount; i++) {
        const cx = x0 + 44 + (i % 5) * 44;
        const cy = 264 + Math.floor(i / 5) * 40;
        const g = ctx.shape(tokenLayer, "g", {
          class: "alg-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Negative one token on ${sideName}`,
        });
        ctx.shape(g, "circle", { cx, cy, r: 17, fill: "#5b21b6", stroke: hasZeroPair ? "#fbbf24" : "#fff", "stroke-width": hasZeroPair ? 3 : 2 });
        ctx.shape(g, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#fff", "pointer-events": "none" }, "−1");
        g.addEventListener("click", () => {
          if (hasZeroPair) cancelPair(sideName);
          else {
            ctx.sfx.boing();
            ctx.status("Zero pairs need one +1 and one −1 on the SAME side!");
          }
        });
      }
    }

    function render() {
      matLayer.replaceChildren();
      tokenLayer.replaceChildren();

      renderSide(40, 252, lx, lPos, lNeg, "left");
      renderSide(348, 252, rx, rPos, rNeg, "right");

      ctx.shape(matLayer, "text", { x: 320, y: 210, "text-anchor": "middle", "font-size": 34, "font-weight": 900, fill: "var(--alg-ink-teal)" }, "=");

      const nl = netLeft();
      const nr = netRight();
      const solved = lx === 1 && rx === 0 && lPos === 0 && lNeg === 0 && (rPos === 0 || rNeg === 0);
      if (solved) ctx.sfx.win();

      const fmtSide = (xC, nC) => `${xC ? `${xC}x` : ""}${nC ? (xC ? (nC > 0 ? ` + ${nC}` : ` − ${-nC}`) : String(nC)) : xC ? "" : "0"}`;
      H.addReadout(ctx, [
        ["Equation", `${fmtSide(lx, nl)} = ${fmtSide(rx, nr)}`],
        ["Left Zero Pairs", String(Math.min(lPos, lNeg)), "var(--alg-ink-violet)"],
        ["Right Zero Pairs", String(Math.min(rPos, rNeg)), "var(--alg-ink-violet)"],
        ["Solution x", lx - rx !== 0 ? String((nr - nl) / (lx - rx)) : "—", solved ? "var(--alg-ink-green)" : "var(--alg-ink-blue)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("✨ Pop Zero Pair", () => {
        if (lPos > 0 && lNeg > 0) cancelPair("left");
        else if (rPos > 0 && rNeg > 0) cancelPair("right");
      }, { className: "alg-btn-violet" }),
      ctx.btn("− x Both Sides", () => {
        if (lx > 0 && rx > 0) {
          lx--;
          rx--;
          ctx.sfx.pop();
          render();
        }
      }, { className: "alg-btn-amber" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Add −1 Both", () => {
        lNeg++;
        rNeg++;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-sky" }),
      ctx.btn("🎲 New Puzzle", () => {
        const sol = 1 + Math.floor(Math.random() * 4);
        lx = 2;
        rx = 1;
        lNeg = 1 + Math.floor(Math.random() * 2);
        lPos = lNeg + 1 + Math.floor(Math.random() * 2);
        rNeg = 1;
        rPos = rNeg + (lx - rx) * sol + (lPos - lNeg);
        ctx.sfx.pop();
        ctx.status("Tap matching +1 and −1 tokens to pop zero pairs, then isolate x!");
        render();
      }),
    ]);

    ctx.status("Tap any glowing +1 / −1 zero pair on a side to cancel it to 0!");
    render();
  }

  // 2. 7-12: Inequality Number Line (existing)
  function mountInequalityLine(ctx) {
    const H = helpers();
    const svg = ctx.svg("Inequality number line with open and closed ray", "0 0 640 400");
    ctx.stage.append(svg);

    let bound = 2;
    let isGreater = true;
    let inclusive = false;

    const axisLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const rayLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const cy = 200;
    const step = 34;
    const toX = (v) => ox + v * step;

    const bHandle = ctx.handle(handleLayer, toX(bound), cy, {
      color: "#0f6e56",
      r: 14,
      hitR: 24,
      label: String(bound),
      pulse: true,
      attrs: { "aria-label": "Drag inequality boundary value" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - ox) / step), -6, 6);
          if (next !== bound) {
            bound = next;
            ctx.sfx.tone(260 + (bound + 6) * 25, 0.07);
            render();
          }
        },
      },
    });

    function render() {
      axisLayer.replaceChildren();
      rayLayer.replaceChildren();

      ctx.shape(axisLayer, "line", { x1: 66, y1: cy, x2: 574, y2: cy, stroke: "var(--ink)", "stroke-width": 3 });
      for (let v = -7; v <= 7; v++) {
        const xx = toX(v);
        ctx.shape(axisLayer, "line", { x1: xx, y1: cy - 10, x2: xx, y2: cy + 10, stroke: v === 0 ? "var(--alg-ink-crimson)" : "var(--ink)", "stroke-width": v === 0 ? 3 : 1.5 });
        ctx.shape(axisLayer, "text", { x: xx, y: cy + 32, "text-anchor": "middle", "font-size": 13, "font-weight": v === 0 ? 900 : 700, fill: v === 0 ? "var(--alg-ink-crimson)" : "var(--ink)" }, v);
      }

      const bx = toX(bound);
      const endX = isGreater ? 578 : 62;
      const color = isGreater ? "var(--alg-ink-teal)" : "var(--alg-ink-violet)";

      ctx.shape(rayLayer, "line", { x1: bx, y1: cy, x2: endX, y2: cy, stroke: color, "stroke-width": 10, "stroke-linecap": "round", opacity: 0.72 });
      const dir = isGreater ? 1 : -1;
      ctx.shape(rayLayer, "polygon", { points: `${endX + dir * 12},${cy} ${endX - dir * 8},${cy - 12} ${endX - dir * 8},${cy + 12}`, fill: color });

      ctx.shape(rayLayer, "circle", { cx: bx, cy: cy - 42, r: 10, fill: inclusive ? color : "var(--surface-lowest)", stroke: color, "stroke-width": 3.5 });
      ctx.shape(rayLayer, "text", { x: bx, y: cy - 62, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: color }, inclusive ? "Included (≤ / ≥)" : "Open (< / >)");

      H.moveHandle(bHandle, bx, cy, color);
      const lbl = bHandle.querySelector("text");
      if (lbl) lbl.textContent = String(bound);

      const sym = isGreater ? (inclusive ? "≥" : ">") : (inclusive ? "≤" : "<");
      const interval = isGreater ? `${inclusive ? "[" : "("}${bound}, +∞)` : `(−∞, ${bound}${inclusive ? "]" : ")"}`;

      ctx.status(`Inequality: x ${sym} ${bound}  —  try × (−1) to see why the arrow flips!`);
      H.addReadout(ctx, [
        ["Inequality", `x ${sym} ${bound}`, color],
        ["Interval", interval],
        ["Boundary", inclusive ? `Closed (${bound} included)` : `Open (${bound} excluded)`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("⇄ Flip × (−1)!", () => {
        bound = -bound;
        isGreater = !isGreater;
        ctx.sfx.whoosh();
        render();
      }, { className: "alg-btn-amber" }),
      ctx.btn("○/● Open / Closed", () => {
        inclusive = !inclusive;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-sky" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Swap < ↔ >", () => {
        isGreater = !isGreater;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-mint" }),
    ]);

    render();
  }

  // 3. 7-12: Exponent Laws & Radical Tiles (existing)
  function mountExponentLawsLab(ctx) {
    const H = helpers();
    const svg = ctx.svg("Exponent laws and radical factor tiles workbench", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "prod";
    let base = 2;
    let m = 3;
    let n = 2;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const mX0 = 84;
    const mW = 192;
    const nX0 = 364;
    const nW = 192;
    const trackY = 334;

    const toMx = (val) => mX0 + ((val - 1) / 4) * mW;
    const toNx = (val) => {
      const minN = mode === "root" ? 2 : 1;
      const span = mode === "root" ? 2 : 3;
      return nX0 + ((val - minN) / span) * nW;
    };

    const mHandle = ctx.handle(handleLayer, toMx(m), trackY, {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 24,
      label: "m",
      pulse: true,
      attrs: { "aria-label": "Drag first exponent m" },
      onDrag: {
        onMove: (px) => {
          if (mode === "neg" || mode === "root") return;
          const next = clamp(Math.round(((px - mX0) / mW) * 4) + 1, 1, 5);
          if (next !== m) {
            m = next;
            ctx.sfx.tone(240 + m * 38, 0.06);
            render();
          }
        },
      },
    });

    const nHandle = ctx.handle(handleLayer, toNx(n), trackY, {
      color: "var(--alg-ink-blue)",
      r: 13,
      hitR: 24,
      label: "n",
      attrs: { "aria-label": "Drag second exponent or root index n" },
      onDrag: {
        onMove: (px) => {
          const minN = mode === "root" ? 2 : 1;
          const maxN = 4;
          const span = maxN - minN;
          const next = clamp(Math.round(((px - nX0) / nW) * span) + minN, minN, maxN);
          if (next !== n) {
            n = next;
            ctx.sfx.tone(280 + n * 42, 0.06);
            render();
          }
        },
      },
    });
    for (const [hEl, bgVar] of [[mHandle, "var(--alg-ink-teal)"], [nHandle, "var(--alg-ink-blue)"]]) {
      const core = hEl.querySelector(".stem-handle-core");
      const lbl = hEl.querySelector(".stem-handle-label");
      if (core) core.setAttribute("fill", bgVar);
      if (lbl) lbl.setAttribute("fill", "var(--alg-on-accent)");
    }

    function drawTile(x, y, w, h, label, bg, fg, stroke, crossed = false) {
      ctx.shape(sceneLayer, "rect", { x, y, width: w, height: h, rx: 10, fill: bg, stroke, "stroke-width": 2.2, opacity: crossed ? 0.45 : 1 });
      ctx.shape(sceneLayer, "text", { x: x + w / 2, y: y + h / 2 + 6, "text-anchor": "middle", "font-size": w < 38 ? 14 : 17, "font-weight": 900, fill: fg }, label);
      if (crossed) {
        ctx.shape(sceneLayer, "line", { x1: x + 5, y1: y + h - 5, x2: x + w - 5, y2: y + 5, stroke: "var(--alg-ink-crimson)", "stroke-width": 3, "stroke-linecap": "round" });
      }
    }

    function renderTrack(x0, w, minV, maxV, curVal, title, color, disabled, onPick) {
      ctx.shape(sceneLayer, "line", { x1: x0, y1: trackY, x2: x0 + w, y2: trackY, stroke: disabled ? "var(--alg-line)" : "var(--alg-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(sceneLayer, "text", { x: x0 + w / 2, y: trackY - 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: disabled ? "var(--alg-muted)" : color }, disabled ? `${title} (unused here)` : `${title} = ${curVal}`);
      const span = Math.max(1, maxV - minV);
      for (let v = minV; v <= maxV; v++) {
        const tx = x0 + ((v - minV) / span) * w;
        const g = ctx.shape(clickLayer, "g", {
          class: disabled ? "" : "alg-svg-btn",
          role: disabled ? null : "button",
          tabindex: disabled ? null : 0,
          "aria-label": disabled ? null : `Set ${title} to ${v}`,
        });
        ctx.shape(g, "circle", { cx: tx, cy: trackY, r: 10, fill: v === curVal && !disabled ? color : "var(--alg-panel)", stroke: disabled ? "var(--alg-line)" : color, "stroke-width": 2, opacity: disabled ? 0.45 : 1 });
        ctx.shape(g, "text", { x: tx, y: trackY + 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": v === curVal && !disabled ? 900 : 700, fill: disabled ? "var(--alg-muted)" : v === curVal ? color : "var(--alg-ink)", "pointer-events": "none" }, String(v));
        if (!disabled) g.addEventListener("click", () => onPick(v));
      }
    }

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();
      if (mode === "root" && n < 2) n = 2;

      ctx.shape(sceneLayer, "rect", { x: 36, y: 26, width: 568, height: 264, rx: 20, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      const sup = (k) => String(k).replace(/-/g, "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
      let lawTitle = "";
      let expandedStr = "";
      let valueStr = "";

      if (mode === "prod") {
        const total = m + n;
        const val = Math.pow(base, total);
        lawTitle = `${base}${sup(m)} · ${base}${sup(n)} = ${base}${sup(m)}+${sup(n)} = ${base}${sup(total)} = ${val}`;
        expandedStr = `${Array(m).fill(base).join("×")} · ${Array(n).fill(base).join("×")}`;
        valueStr = String(val);

        const tileW = Math.min(42, Math.floor(460 / Math.max(1, total)) - 12);
        const gap = 12;
        const stepX = tileW + gap;
        const startX = 320 - ((total * stepX - gap) / 2);
        ctx.shape(sceneLayer, "text", { x: 320, y: 112, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--alg-muted)" }, `Merge ${m} mint factors + ${n} sky factors → ${total} factors in all!`);
        for (let i = 0; i < total; i++) {
          const isM = i < m;
          drawTile(startX + i * stepX, 142, tileW, 52, String(base), isM ? "var(--alg-mint-bg)" : "var(--alg-sky-bg)", isM ? "var(--alg-mint-fg)" : "var(--alg-sky-fg)", isM ? "var(--alg-ink-teal)" : "var(--alg-ink-blue)");
          if (i < total - 1) {
            ctx.shape(sceneLayer, "text", { x: startX + i * stepX + tileW + gap / 2, y: 174, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--alg-muted)" }, i === m - 1 ? "·" : "×");
          }
        }
        ctx.shape(sceneLayer, "rect", { x: startX - 4, y: 212, width: m * stepX - gap + 8, height: 24, rx: 8, fill: "var(--alg-mint-bg)" });
        ctx.shape(sceneLayer, "text", { x: startX - 4 + (m * stepX - gap + 8) / 2, y: 229, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `${base}${sup(m)}`);
        ctx.shape(sceneLayer, "rect", { x: startX + m * stepX - 4, y: 212, width: n * stepX - gap + 8, height: 24, rx: 8, fill: "var(--alg-sky-bg)" });
        ctx.shape(sceneLayer, "text", { x: startX + m * stepX - 4 + (n * stepX - gap + 8) / 2, y: 229, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--alg-sky-fg)" }, `${base}${sup(n)}`);
      } else if (mode === "quot") {
        const diff = m - n;
        const cancelCount = Math.min(m, n);
        const val = Math.pow(base, diff);
        lawTitle = diff > 0 ? `${base}${sup(m)} ÷ ${base}${sup(n)} = ${base}${sup(diff)} = ${val}` : diff === 0 ? `${base}${sup(m)} ÷ ${base}${sup(n)} = ${base}⁰ = 1` : `${base}${sup(m)} ÷ ${base}${sup(n)} = 1 / ${base}${sup(-diff)} = 1/${Math.pow(base, -diff)}`;
        expandedStr = `${cancelCount} pairs cancel → ${diff >= 0 ? `${diff} left on top` : `${-diff} left below`}`;
        valueStr = diff >= 0 ? String(val) : `1/${Math.pow(base, -diff)}`;
        const cols = Math.max(m, n);
        const tileW = 46;
        const gap = 10;
        const startX = 320 - ((cols * (tileW + gap) - gap) / 2);
        for (let i = 0; i < m; i++) drawTile(startX + i * (tileW + gap), 104, tileW, 44, String(base), "var(--alg-mint-bg)", "var(--alg-mint-fg)", "var(--alg-ink-teal)", i < cancelCount);
        ctx.shape(sceneLayer, "line", { x1: Math.min(180, startX - 18), y1: 164, x2: Math.max(460, startX + cols * (tileW + gap) + 12), y2: 164, stroke: "var(--alg-ink)", "stroke-width": 3.5, "stroke-linecap": "round" });
        for (let j = 0; j < n; j++) drawTile(startX + j * (tileW + gap), 178, tileW, 44, String(base), "var(--alg-sky-bg)", "var(--alg-sky-fg)", "var(--alg-ink-blue)", j < cancelCount);
        ctx.shape(sceneLayer, "text", { x: 320, y: 256, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: diff === 0 ? "var(--alg-ink-amber)" : "var(--alg-ink-teal)" }, diff === 0 ? `Every factor cancelled! Anything nonzero to the 0 power equals 1.` : `${cancelCount} top-bottom pair${cancelCount > 1 ? "s" : ""} cancel (${base}/${base} = 1).`);
      } else if (mode === "pow") {
        const prod = m * n;
        const val = Math.pow(base, prod);
        lawTitle = `(${base}${sup(m)})${sup(n)} = ${base}${sup(m)}·${sup(n)} = ${base}${sup(prod)} = ${val}`;
        expandedStr = `${n} groups of ${base}${sup(m)} = ${prod} factors`;
        valueStr = val >= 1e7 ? val.toExponential(2) : String(val);
        const trayH = 38;
        const trayGap = 7;
        const totalH = n * trayH + (n - 1) * trayGap;
        const topY = 176 - totalH / 2;
        const tileW = Math.min(44, Math.floor(420 / m) - 8);
        const rowW = m * (tileW + 8) + 12;
        const trayX = 320 - rowW / 2;
        for (let r = 0; r < n; r++) {
          const ry = topY + r * (trayH + trayGap);
          ctx.shape(sceneLayer, "rect", { x: trayX, y: ry, width: rowW, height: trayH, rx: 10, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 1.6 });
          for (let c = 0; c < m; c++) drawTile(trayX + 10 + c * (tileW + 8), ry + 5, tileW, trayH - 10, String(base), "var(--alg-panel)", "var(--alg-ink)", "var(--alg-ink-amber)");
        }
        ctx.shape(sceneLayer, "text", { x: 320, y: 274, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-amber)" }, `${n} rows × ${m} tiles = ${prod} factors of ${base}`);
      } else if (mode === "neg") {
        const denom = Math.pow(base, n);
        lawTitle = `${base}${sup(-n)} = 1 / ${base}${sup(n)} = 1/${denom}`;
        expandedStr = `Flip ${n} time${n > 1 ? "s" : ""} across 1: ÷ ${base}`;
        valueStr = `1/${denom} (${fmt(1 / denom, 4)})`;
        ctx.shape(sceneLayer, "text", { x: 148, y: 146, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--alg-ink-crimson)" }, `${base}${sup(-n)}`);
        ctx.shape(sceneLayer, "text", { x: 148, y: 176, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, `Reciprocal`);
        ctx.shape(sceneLayer, "text", { x: 266, y: 168, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "var(--alg-ink)" }, "=");
        drawTile(410, 102, 52, 42, "1", "var(--alg-amber-bg)", "var(--alg-amber-fg)", "var(--alg-ink-amber)");
        ctx.shape(sceneLayer, "line", { x1: 322, y1: 158, x2: 550, y2: 158, stroke: "var(--alg-ink)", "stroke-width": 3.5, "stroke-linecap": "round" });
        const stepX = 52;
        const startX = 436 - ((n * stepX - 8) / 2);
        for (let i = 0; i < n; i++) drawTile(startX + i * stepX, 174, 44, 44, String(base), "var(--alg-violet-bg)", "var(--alg-violet-fg)", "var(--alg-ink-violet)");
        ctx.shape(sceneLayer, "text", { x: 320, y: 256, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-violet)" }, `Each step down: ${base}² → ${base}¹ → ${base}⁰=1 → ${base}⁻¹=1/${base} → ${base}⁻ⁿ=1/${denom}`);
      } else {
        const rad = Math.pow(base, n);
        lawTitle = `${rad}^(1/${n}) = ${n === 2 ? "√" : `${sup(n)}√`}${rad} = ${base}`;
        expandedStr = `${rad} splits into ${n} equal ×${base} boxes`;
        valueStr = `${base} (since ${base}${sup(n)} = ${rad})`;
        ctx.shape(sceneLayer, "text", { x: 320, y: 112, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--alg-muted)" }, `Split ${rad} into ${n} equal multiplying boxes — 1 box is the ${n}th root!`);
        const boxW = 64;
        const gap = 16;
        const startX = 320 - ((n * (boxW + gap) - gap) / 2);
        for (let i = 0; i < n; i++) {
          drawTile(startX + i * (boxW + gap), 142, boxW, 64, String(base), i === 0 ? "var(--alg-mint-bg)" : "var(--alg-sky-bg)", i === 0 ? "var(--alg-mint-fg)" : "var(--alg-sky-fg)", i === 0 ? "var(--alg-ink-teal)" : "var(--alg-ink-blue)");
          if (i < n - 1) ctx.shape(sceneLayer, "text", { x: startX + i * (boxW + gap) + boxW + gap / 2, y: 180, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--alg-ink)" }, "×");
        }
        ctx.shape(sceneLayer, "text", { x: startX + boxW / 2, y: 234, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `1 of ${n} equal factors = ${base}`);
      }

      ctx.shape(sceneLayer, "rect", { x: 64, y: 40, width: 512, height: 42, rx: 12, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 67, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--alg-ink)" }, lawTitle);

      const mDisabled = mode === "neg" || mode === "root";
      renderTrack(mX0, mW, 1, 5, m, "m", "var(--alg-ink-teal)", mDisabled, (v) => { m = v; ctx.sfx.pop(); render(); });
      renderTrack(nX0, nW, mode === "root" ? 2 : 1, 4, n, mode === "root" ? "root n" : "n", "var(--alg-ink-blue)", false, (v) => { n = v; ctx.sfx.pop(); render(); });

      mHandle.style.display = mDisabled ? "none" : "";
      H.moveHandle(mHandle, toMx(m), trackY);
      H.moveHandle(nHandle, toNx(n), trackY);

      ctx.status(mode === "root" ? `Splitting ${Math.pow(base, n)} into ${n} equal factor boxes gives ${base}!` : `Exponent rule: ${lawTitle}`);
      H.addReadout(ctx, [
        ["Rule", lawTitle],
        ["Factors", expandedStr, "var(--alg-ink-blue)"],
        ["Result", valueStr, "var(--alg-ink-teal)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "prod", label: "aᵐ·aⁿ" },
          { value: "quot", label: "aᵐ÷aⁿ" },
          { value: "pow", label: "(aᵐ)ⁿ" },
          { value: "neg", label: "a⁻ⁿ" },
          { value: "root", label: "a¹/ⁿ" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.chime(); render(); },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "Base 2" },
          { value: "3", label: "Base 3" },
          { value: "5", label: "Base 5" },
        ],
        String(base),
        (v) => { base = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 4. 7-12: Two-Step Pan Balance (ax + b = c with negative constants)
  function mountTwoStepPanBalance(ctx) {
    const H = helpers();
    const svg = ctx.svg("Two-step equation pan balance with inverse operations", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 3;
    let b = -4;
    let targetX = 5;
    let rhs = a * targetX + b; // 11
    let probeX = 2;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 90;
    const trackW = 460;
    const toX = (v) => trackX0 + ((v + 4) / 12) * trackW;

    const xHandle = ctx.handle(handleLayer, toX(probeX), 336, {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Test value of x on the scale" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - trackX0) / trackW) * 12) - 4, -4, 8);
          if (next !== probeX) {
            probeX = next;
            if (a * probeX + b === rhs) ctx.sfx.win();
            else ctx.sfx.tone(240 + (probeX + 4) * 28, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      const leftVal = a * probeX + b;
      const diff = clamp(rhs - leftVal, -8, 8);
      const balanced = leftVal === rhs;
      const angle = balanced ? 0 : diff * 1.8;

      ctx.shape(sceneLayer, "rect", { x: 26, y: 24, width: 588, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Top Equation Banner
      const eqStr = `${a === 1 ? "" : a}x ${b === 0 ? "" : b > 0 ? `+ ${b}` : `− ${-b}`} = ${rhs}`;
      C.callout(ctx, sceneLayer, 320, 52, `Equation: ${eqStr}`, { bg: "var(--alg-panel-alt)", stroke: balanced ? "#15803d" : "var(--alg-line-strong)", fontSize: 15 });

      // Balance beam
      ctx.shape(sceneLayer, "polygon", { points: "320,236 286,282 354,282", fill: "#e5a018" });
      const bg = ctx.shape(sceneLayer, "g", { transform: `rotate(${angle} 320 228)` });
      ctx.shape(bg, "line", { x1: 96, y1: 228, x2: 544, y2: 228, stroke: balanced ? "#0f6e56" : "#dc5434", "stroke-width": 10, "stroke-linecap": "round" });

      ctx.shape(bg, "rect", { x: 64, y: 108, width: 204, height: 112, rx: 16, fill: "var(--alg-sky-bg)", stroke: "#0284c7", "stroke-width": 2.2 });
      ctx.shape(bg, "text", { x: 166, y: 142, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--alg-sky-fg)" }, `${a}·(${probeX}) ${b >= 0 ? `+ ${b}` : `− ${-b}`}`);
      ctx.shape(bg, "text", { x: 166, y: 192, "text-anchor": "middle", "font-size": 30, "font-weight": 900, fill: "var(--alg-sky-fg)" }, String(leftVal));

      ctx.shape(bg, "rect", { x: 372, y: 108, width: 204, height: 112, rx: 16, fill: balanced ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)", stroke: balanced ? "#0f6e56" : "#d97706", "stroke-width": 2.2 });
      ctx.shape(bg, "text", { x: 474, y: 142, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: balanced ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)" }, "Target RHS");
      ctx.shape(bg, "text", { x: 474, y: 192, "text-anchor": "middle", "font-size": 30, "font-weight": 900, fill: balanced ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)" }, String(rhs));

      // Bottom x slider track [-4..8]
      ctx.shape(sceneLayer, "line", { x1: trackX0, y1: 336, x2: trackX0 + trackW, y2: 336, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      for (let v = -4; v <= 8; v += 2) {
        ctx.shape(sceneLayer, "text", { x: toX(v), y: 364, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-muted)" }, String(v));
      }

      H.moveHandle(xHandle, toX(probeX), 336);
      ctx.status(
        balanced
          ? `🌟 Balanced! x = ${probeX} makes both pans equal ${rhs}!`
          : `Use inverse steps (+/− both sides, then ÷) or drag x until left = ${rhs}!`,
        balanced ? "good" : "",
      );
      H.addReadout(ctx, [
        ["Equation", eqStr],
        ["Test x", String(probeX), balanced ? "var(--alg-ink-green)" : "var(--alg-ink-blue)"],
        ["Left vs Right", `${leftVal} vs ${rhs}`, balanced ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Undo Constant (b→0)", () => {
        if (b !== 0) {
          rhs -= b;
          b = 0;
          ctx.sfx.chime();
          render();
        }
      }, { className: "alg-btn-amber" }),
      ctx.btn("Divide Both by a", () => {
        if (b === 0 && a > 1) {
          rhs = rhs / a;
          a = 1;
          ctx.sfx.chime();
          render();
        } else {
          ctx.sfx.boing();
          ctx.status("Undo the constant b first so ax stands alone!", "warn");
        }
      }, { className: "alg-btn-sky" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("🎲 New Two-Step", () => {
        a = 2 + Math.floor(Math.random() * 3);
        targetX = -2 + Math.floor(Math.random() * 8);
        b = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 5));
        rhs = a * targetX + b;
        probeX = 0;
        ctx.sfx.pop();
        render();
      }, { className: "alg-btn-mint" }),
    ]);

    render();
  }

  // 5. 7-12: Distributive Area Tiles a(b + c) = ab + ac
  function mountDistributiveAreaTiles(ctx) {
    const H = helpers();
    const svg = ctx.svg("Distributive property area rectangle tiles", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 3;
    let b = 4;
    let c = 2;

    const tileLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 110;
    const oy = 96;
    const px = 38; // 1 unit = 38px

    const aHandle = ctx.handle(handleLayer, ox, oy + a * px, {
      color: "#d97706",
      r: 12,
      hitR: 25,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag height a" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round((py - oy) / px), 1, 6);
          if (next !== a) { a = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, ox + b * px, oy, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "b",
      attrs: { "aria-label": "Drag split width b" },
      onDrag: {
        onMove: (mx) => {
          const next = clamp(Math.round((mx - ox) / px), 1, 7);
          if (next !== b) { b = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    const cHandle = ctx.handle(handleLayer, ox + (b + c) * px, oy, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "c",
      attrs: { "aria-label": "Drag second width c" },
      onDrag: {
        onMove: (mx) => {
          const next = clamp(Math.round((mx - ox) / px) - b, 1, 5);
          if (next !== c) { c = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      tileLayer.replaceChildren();
      ctx.shape(tileLayer, "rect", { x: 26, y: 24, width: 588, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const wB = b * px;
      const wC = c * px;
      const hA = a * px;

      // Left rectangle a*b
      ctx.shape(tileLayer, "rect", { x: ox, y: oy, width: wB, height: hA, rx: 6, fill: "var(--alg-mint-bg)", stroke: "#0f6e56", "stroke-width": 2.4 });
      // Right rectangle a*c
      ctx.shape(tileLayer, "rect", { x: ox + wB + 6, y: oy, width: wC, height: hA, rx: 6, fill: "var(--alg-sky-bg)", stroke: "#0284c7", "stroke-width": 2.4 });

      // Unit grid lines
      for (let r = 1; r < a; r++) {
        ctx.shape(tileLayer, "line", { x1: ox, y1: oy + r * px, x2: ox + wB, y2: oy + r * px, stroke: "#0f6e56", opacity: 0.35 });
        ctx.shape(tileLayer, "line", { x1: ox + wB + 6, y1: oy + r * px, x2: ox + wB + 6 + wC, y2: oy + r * px, stroke: "#0284c7", opacity: 0.35 });
      }
      for (let col = 1; col < b; col++) {
        ctx.shape(tileLayer, "line", { x1: ox + col * px, y1: oy, x2: ox + col * px, y2: oy + hA, stroke: "#0f6e56", opacity: 0.35 });
      }
      for (let col = 1; col < c; col++) {
        ctx.shape(tileLayer, "line", { x1: ox + wB + 6 + col * px, y1: oy, x2: ox + wB + 6 + col * px, y2: oy + hA, stroke: "#0284c7", opacity: 0.35 });
      }

      ctx.shape(tileLayer, "text", { x: ox + wB / 2, y: oy + hA / 2 + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `${a}×${b} = ${a * b}`);
      ctx.shape(tileLayer, "text", { x: ox + wB + 6 + wC / 2, y: oy + hA / 2 + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--alg-sky-fg)" }, `${a}×${c} = ${a * c}`);

      ctx.shape(tileLayer, "text", { x: ox - 22, y: oy + hA / 2 + 5, "text-anchor": "end", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink-amber)" }, `a=${a}`);
      ctx.shape(tileLayer, "text", { x: ox + wB / 2, y: oy - 22, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `b=${b}`);
      ctx.shape(tileLayer, "text", { x: ox + wB + 6 + wC / 2, y: oy - 22, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-blue)" }, `c=${c}`);

      C.callout(ctx, tileLayer, 320, 350, `${a}(${b} + ${c}) = ${a}·${b} + ${a}·${c} = ${a * b} + ${a * c} = ${a * (b + c)}`, {
        bg: "var(--alg-amber-bg)",
        color: "var(--alg-amber-fg)",
        stroke: "var(--alg-ink-amber)",
        fontSize: 13.5,
      });

      H.moveHandle(aHandle, ox, oy + hA);
      H.moveHandle(bHandle, ox + wB, oy);
      H.moveHandle(cHandle, clamp(ox + wB + 6 + wC, ox + wB + 32, 598), oy);

      ctx.status(`Distributive Law: ${a} × (${b} + ${c}) splits cleanly into ${a * b} + ${a * c} = ${a * (b + c)} tiles!`);
      H.addReadout(ctx, [
        ["Factored", `${a}(${b} + ${c}) = ${a} × ${b + c}`],
        ["Expanded", `${a * b} + ${a * c}`, "var(--alg-ink-teal)"],
        ["Total Area", String(a * (b + c)), "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("3(x + 2) Preset", () => { a = 3; b = 4; c = 2; ctx.sfx.pop(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("5(3 + 4) Preset", () => { a = 5; b = 3; c = 4; ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 6. 7-12: Coordinate Slope Ramps (StemEngines.graph)
  function mountSlopeRampClimber(ctx) {
    const H = helpers();
    G.create(ctx, {
      ariaLabel: "Coordinate slope ramp graph",
      domain: [-5, 5],
      range: [-4, 4],
      axesOpts: { xLabel: "x", yLabel: "y" },
      handles: [
        { id: "p1", x: -1, y: 0, label: "P₁", color: "#0f6e56", pulse: true, step: 0.5, stepY: 0.5 },
        { id: "p2", x: 3, y: 2, label: "P₂", color: "#d97706", step: 0.5, stepY: 0.5 },
      ],
      fns: [
        {
          color: "#0f6e56",
          strokeWidth: 3.5,
          fn: (x, st) => {
            const p1 = st.handles.p1;
            const p2 = st.handles.p2;
            const dx = p2.x - p1.x;
            if (Math.abs(dx) < 1e-4) return NaN;
            const m = (p2.y - p1.y) / dx;
            return p1.y + m * (x - p1.x);
          },
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const p1 = state.handles.p1;
        const p2 = state.handles.p2;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const sx1 = map.toSvgX(p1.x);
        const sy1 = map.toSvgY(p1.y);
        const sx2 = map.toSvgX(p2.x);
        const sy2 = map.toSvgY(p2.y);

        // Rise/Run right triangle
        C.svgEl(ctx, overlayLayer, "line", { x1: sx1, y1: sy1, x2: sx2, y2: sy1, stroke: "#0284c7", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
        C.svgEl(ctx, overlayLayer, "line", { x1: sx2, y1: sy1, x2: sx2, y2: sy2, stroke: "#dc5434", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
        if (Math.abs(dx) > 0.25) {
          C.callout(ctx, overlayLayer, (sx1 + sx2) * 0.5, sy1 + (dy >= 0 ? 16 : -16), `run = ${fmt(dx, 1)}`, { fontSize: 11, stroke: "#0284c7" });
        }
        if (Math.abs(dy) > 0.25) {
          C.callout(ctx, overlayLayer, sx2 + (dx >= 0 ? 44 : -44), (sy1 + sy2) * 0.5, `rise = ${fmt(dy, 1)}`, { fontSize: 11, stroke: "#dc5434" });
        }
      },
      onEval: (st) => {
        const p1 = st.handles.p1;
        const p2 = st.handles.p2;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        if (Math.abs(dx) < 1e-4) {
          return {
            status: "Vertical ramp! Run = 0 makes slope undefined (division by zero).",
            tone: "warn",
            readout: [
              ["Slope m", "Undefined (Δx=0)", "var(--alg-ink-crimson)"],
              ["Equation", `x = ${fmt(p1.x, 1)}`],
            ],
          };
        }
        const m = C.safeDiv(dy, dx, 0);
        const b = p1.y - m * p1.x;
        return {
          status: `Slope m = ${fmt(dy, 1)} / ${fmt(dx, 1)} = ${fmt(m, 2)} · y-intercept b = ${fmt(b, 2)}`,
          tone: "good",
          readout: [
            ["Rise / Run", `${fmt(dy, 1)} / ${fmt(dx, 1)}`],
            ["Slope m", fmt(m, 2), "var(--alg-ink-teal)"],
            ["Line", `y = ${fmt(m, 2)}x ${b >= 0 ? "+" : "−"} ${fmt(Math.abs(b), 2)}`],
          ],
        };
      },
      controls: [
        {
          type: "button",
          label: "Flat (m=0)",
          opts: { className: "alg-btn-sky" },
          onClick: (st) => { st.handles.p1 = { x: -2, y: 1.5 }; st.handles.p2 = { x: 2, y: 1.5 }; },
        },
        {
          type: "button",
          label: "Steep Down",
          opts: { className: "alg-btn-amber" },
          onClick: (st) => { st.handles.p1 = { x: -1, y: 2.5 }; st.handles.p2 = { x: 2, y: -2 }; },
        },
      ],
    });
  }

  // 7. 7-12: Function Machine Composition g(f(x)) vs f(g(x))
  function mountFunctionMachineComposition(ctx) {
    const H = helpers();
    const svg = ctx.svg("Two chained function machines showing order matters", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 3;
    let order = "gf"; // gf: x -> f(+2) -> g(*3) | fg: x -> g(*3) -> f(+2)
    const pipeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const fRule = { name: "f(u) = u + 2", fn: (u) => u + 2, short: "+ 2" };
    const gRule = { name: "g(u) = 3u", fn: (u) => u * 3, short: "× 3" };

    const xX0 = 110;
    const xW = 420;
    const toXx = (v) => xX0 + ((v + 2) / 8) * xW;

    const xHandle = ctx.handle(handleLayer, toXx(x), 332, {
      color: "#0284c7",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input x along track" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - xX0) / xW) * 8) - 2, -2, 6);
          if (next !== x) { x = next; ctx.sfx.tone(240 + (x + 2) * 32, 0.05); render(); }
        },
      },
    });

    function render() {
      pipeLayer.replaceChildren();
      ctx.shape(pipeLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const first = order === "gf" ? fRule : gRule;
      const second = order === "gf" ? gRule : fRule;
      const mid = first.fn(x);
      const out = second.fn(mid);

      // Four boxes: Input -> M1 -> Mid -> M2 -> Output
      const boxes = [
        { x: 46, w: 96, title: "Input x", val: String(x), bg: "var(--alg-sky-bg)", fg: "var(--alg-sky-fg)", stroke: "#0284c7" },
        { x: 168, w: 112, title: order === "gf" ? "Step 1: f" : "Step 1: g", val: first.short, bg: "var(--alg-amber-bg)", fg: "var(--alg-amber-fg)", stroke: "#d97706" },
        { x: 306, w: 80, title: "Middle", val: String(mid), bg: "var(--alg-panel-alt)", fg: "var(--alg-ink)", stroke: "var(--alg-line-strong)" },
        { x: 412, w: 112, title: order === "gf" ? "Step 2: g" : "Step 2: f", val: second.short, bg: "var(--alg-violet-bg)", fg: "var(--alg-violet-fg)", stroke: "#6d28d9" },
      ];

      for (const b of boxes) {
        ctx.shape(pipeLayer, "rect", { x: b.x, y: 102, width: b.w, height: 116, rx: 16, fill: b.bg, stroke: b.stroke, "stroke-width": 2.2 });
        ctx.shape(pipeLayer, "text", { x: b.x + b.w / 2, y: 130, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: b.fg }, b.title);
        ctx.shape(pipeLayer, "text", { x: b.x + b.w / 2, y: 184, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: b.fg }, b.val);
      }

      // Arrows
      for (const ax of [144, 282, 388, 526]) {
        ctx.shape(pipeLayer, "text", { x: ax + 11, y: 166, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--alg-ink)" }, "→");
      }

      // Final Output badge
      ctx.shape(pipeLayer, "rect", { x: 544, y: 102, width: 56, height: 116, rx: 16, fill: "var(--alg-mint-bg)", stroke: "#0f6e56", "stroke-width": 2.4 });
      ctx.shape(pipeLayer, "text", { x: 572, y: 130, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-mint-fg)" }, "Out");
      ctx.shape(pipeLayer, "text", { x: 572, y: 184, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--alg-mint-fg)" }, String(out));

      const altOut = order === "gf" ? fRule.fn(gRule.fn(x)) : gRule.fn(fRule.fn(x));
      C.callout(ctx, pipeLayer, 320, 260, `${order === "gf" ? "g(f(x)) = 3(x + 2)" : "f(g(x)) = 3x + 2"} = ${out}   (swapped order gives ${altOut})`, {
        bg: "var(--alg-panel-alt)",
        stroke: "#6d28d9",
        fontSize: 13,
      });

      ctx.shape(pipeLayer, "line", { x1: xX0, y1: 332, x2: xX0 + xW, y2: 332, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      for (let v = -2; v <= 6; v++) {
        ctx.shape(pipeLayer, "text", { x: toXx(v), y: 360, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-muted)" }, String(v));
      }
      H.moveHandle(xHandle, toXx(x), 332);

      ctx.status(`Order matters! ${order === "gf" ? `g(f(${x})) = ${out}` : `f(g(${x})) = ${out}`} vs ${altOut} the other way!`);
      H.addReadout(ctx, [
        ["Pipeline", order === "gf" ? "g(f(x)) = 3(x + 2)" : "f(g(x)) = 3x + 2"],
        ["Result", String(out), "var(--alg-ink-teal)"],
        ["Reversed Order", String(altOut), "var(--alg-ink-violet)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "gf", label: "g(f(x)): +2 then ×3" },
          { value: "fg", label: "f(g(x)): ×3 then +2" },
        ],
        order,
        (v) => { order = v; ctx.sfx.whoosh(); render(); },
      ),
    ]);

    render();
  }

  // 8. 7-12: Proportional Gear Ratios (y = kx vs y = kx + b)
  function mountProportionalGearRatios(ctx) {
    G.create(ctx, {
      ariaLabel: "Proportional direct variation line y = kx",
      domain: [0, 8],
      range: [0, 12],
      params: { b: 0 },
      axesOpts: { xLabel: "Turns x", yLabel: "Gear Teeth y" },
      handles: [
        { id: "pt", x: 4, y: 6, label: "P", color: "#0f6e56", pulse: true, step: 0.5, stepY: 0.5 },
      ],
      fns: [
        {
          color: "#0f6e56",
          strokeWidth: 3.5,
          fn: (x, st) => {
            const p = st.handles.pt;
            const k = C.safeDiv(p.y - st.params.b, Math.max(0.25, p.x), 1.5);
            return k * x + st.params.b;
          },
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const p = state.handles.pt;
        const k = C.safeDiv(p.y - state.params.b, Math.max(0.25, p.x), 1.5);
        const y1 = k * 1 + state.params.b;
        const ux = map.toSvgX(1);
        const uy = map.toSvgY(clamp(y1, 0, 12));
        C.svgEl(ctx, overlayLayer, "circle", { cx: ux, cy: uy, r: 5.5, fill: "#d97706", stroke: "#fff", "stroke-width": 2 });
        C.callout(ctx, overlayLayer, ux + 54, uy - 16, `x=1 → y=${fmt(y1, 2)}`, { fontSize: 11, stroke: "#d97706" });
      },
      onEval: (st) => {
        const p = st.handles.pt;
        const k = C.safeDiv(p.y - st.params.b, Math.max(0.25, p.x), 1.5);
        const isProp = Math.abs(st.params.b) < 1e-6;
        return {
          status: isProp
            ? `Proportional! Constant ratio y/x = ${fmt(k, 2)} passes straight through (0, 0)!`
            : `Offset +${st.params.b} breaks proportionality: y/x changes at every x!`,
          tone: isProp ? "good" : "warn",
          readout: [
            ["Formula", isProp ? `y = ${fmt(k, 2)}x` : `y = ${fmt(k, 2)}x + ${st.params.b}`],
            ["Unit Rate k", fmt(k, 2), "var(--alg-ink-teal)"],
            ["Ratio y / x", fmt(C.safeDiv(p.y, Math.max(0.25, p.x), 0), 2), isProp ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
          ],
        };
      },
      controls: [
        {
          type: "chips",
          options: [
            { value: "0", label: "Proportional (b=0)" },
            { value: "2", label: "Non-Prop (b=+2)" },
          ],
          get: (st) => String(st.params.b),
          onChange: (v, st) => { st.params.b = Number(v); },
        },
      ],
    });
  }

  // 9. 7-12: Compound & Absolute Value Inequalities |x - c| <= r
  function mountCompoundInequalitiesAbs(ctx) {
    const H = helpers();
    const svg = ctx.svg("Absolute value inequality band on a number line", "0 0 640 400");
    ctx.stage.append(svg);

    let center = 1;
    let radius = 3;
    let insideMode = true; // true: |x - c| <= r, false: |x - c| >= r

    const axisLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const cy = 204;
    const step = 30; // [-8..8] -> [80..560]
    const toX = (v) => ox + v * step;

    const cHandle = ctx.handle(handleLayer, toX(center), cy - 48, {
      color: "#0284c7",
      r: 13,
      hitR: 25,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag center c" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - ox) / step), -5, 5);
          if (next !== center) { center = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    const rHandle = ctx.handle(handleLayer, toX(center + radius), cy, {
      color: "#0f6e56",
      r: 13,
      hitR: 25,
      label: "r",
      attrs: { "aria-label": "Drag radius r" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(Math.abs(px - toX(center)) / step), 1, 5);
          if (next !== radius) { radius = next; ctx.sfx.tone(280 + radius * 36, 0.05); render(); }
        },
      },
    });

    function render() {
      axisLayer.replaceChildren();
      ctx.shape(axisLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const lo = center - radius;
      const hi = center + radius;
      const loX = toX(clamp(lo, -8, 8));
      const hiX = toX(clamp(hi, -8, 8));

      ctx.shape(axisLayer, "line", { x1: 66, y1: cy, x2: 574, y2: cy, stroke: "var(--alg-ink)", "stroke-width": 3 });
      for (let v = -8; v <= 8; v += 2) {
        const vx = toX(v);
        ctx.shape(axisLayer, "line", { x1: vx, y1: cy - 8, x2: vx, y2: cy + 8, stroke: "var(--alg-line-strong)", "stroke-width": 2 });
        ctx.shape(axisLayer, "text", { x: vx, y: cy + 28, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-ink)" }, String(v));
      }

      if (insideMode) {
        ctx.shape(axisLayer, "line", { x1: loX, y1: cy, x2: hiX, y2: cy, stroke: "#0f6e56", "stroke-width": 10, "stroke-linecap": "round", opacity: 0.78 });
      } else {
        ctx.shape(axisLayer, "line", { x1: 64, y1: cy, x2: loX, y2: cy, stroke: "#6d28d9", "stroke-width": 10, "stroke-linecap": "round", opacity: 0.78 });
        ctx.shape(axisLayer, "line", { x1: hiX, y1: cy, x2: 576, y2: cy, stroke: "#6d28d9", "stroke-width": 10, "stroke-linecap": "round", opacity: 0.78 });
      }

      for (const bx of [loX, hiX]) {
        ctx.shape(axisLayer, "circle", { cx: bx, cy, r: 8, fill: insideMode ? "#0f6e56" : "#6d28d9", stroke: "#ffffff", "stroke-width": 2 });
      }
      ctx.shape(axisLayer, "line", { x1: toX(center), y1: cy - 48, x2: toX(center), y2: cy, stroke: "#0284c7", "stroke-dasharray": "4 3", "stroke-width": 2 });

      const cStr = center === 0 ? "x" : center > 0 ? `x − ${center}` : `x + ${-center}`;
      const sym = insideMode ? "≤" : "≥";
      C.callout(ctx, axisLayer, 320, 74, `|${cStr}| ${sym} ${radius}   ⇔   ${insideMode ? `${lo} ≤ x ≤ ${hi} (AND)` : `x ≤ ${lo} OR x ≥ ${hi} (OR)`}`, {
        bg: insideMode ? "var(--alg-mint-bg)" : "var(--alg-violet-bg)",
        color: insideMode ? "var(--alg-mint-fg)" : "var(--alg-violet-fg)",
        stroke: insideMode ? "#0f6e56" : "#6d28d9",
        fontSize: 13.5,
      });

      H.moveHandle(cHandle, toX(center), cy - 48);
      H.moveHandle(rHandle, toX(clamp(hi, -8, 8)), cy);

      ctx.status(insideMode ? `Within distance ${radius} of ${center}: [${lo}, ${hi}]` : `At least ${radius} away from ${center}: (−∞, ${lo}] ∪ [${hi}, ∞)`);
      H.addReadout(ctx, [
        ["Absolute Value", `|${cStr}| ${sym} ${radius}`],
        ["Compound Form", insideMode ? `${lo} ≤ x ≤ ${hi}` : `x ≤ ${lo} or x ≥ ${hi}`, insideMode ? "var(--alg-ink-teal)" : "var(--alg-ink-violet)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "in", label: "≤ Inside (AND)" },
          { value: "out", label: "≥ Outside (OR)" },
        ],
        insideMode ? "in" : "out",
        (v) => { insideMode = v === "in"; ctx.sfx.whoosh(); render(); },
      ),
    ]);

    render();
  }

  const chapters = [
    {
      id: "zero-pairs",
      tier: "7-12",
      icon: "🍎",
      title: "Negative Apples & Zero Pairs",
      prompt: "Tap glowing +1 and −1 pairs to cancel them to zero, then solve for x!",
      speech: {
        en: "Positive one and negative one team up to vanish into zero!",
        fr: "Plus un et moins un s'annulent pour former une paire nulle !",
        zh: "一个正一和一个负一凑成零对，抵消归零！",
        yue: "一個正一同一粒負一拍埋一齊變做零對，抵消變零！",
      },
      biggerIdea: {
        summary: "Integers extend counting below zero. Adding +1 and −1 gives 0, letting you clean up messy two-sided equations step by step.",
        formula: "(+1) + (−1) = 0,   ax + b = cx + d  ⇒  (a − c)x = d − b",
        note: "Look for sides that hold both green +1 and purple −1 tokens.",
      },
      mount: (ctx) => mountZeroPairs(helpers().wrapCtx(ctx)),
    },
    {
      id: "inequality-line",
      tier: "7-12",
      icon: "📏",
      title: "Inequality Number Line",
      prompt: "Slide the boundary dot, toggle open/closed, and flip signs with × (−1)!",
      speech: {
        en: "Multiply both sides by minus one and watch the inequality arrow flip around!",
        fr: "Multiplie par moins un et regarde la flèche de l'inéquation se retourner !",
        zh: "两边同乘以负一，数轴上的箭头立刻掉转方向！",
        yue: "兩邊一齊乘負一，數線上嘅箭咀即刻調轉方向！",
      },
      biggerIdea: {
        summary: "Multiplying by −1 reflects the entire number line across 0, reversing left and right — which is why < always flips into >!",
        formula: "a < b  ⇒  −a > −b",
        note: "Use Open/Closed to switch between strict (<, >) and inclusive (≤, ≥).",
      },
      mount: (ctx) => mountInequalityLine(helpers().wrapCtx(ctx)),
    },
    {
      id: "exponent-laws-lab",
      tier: "7-12",
      icon: "⚡",
      title: "Exponent Laws & Radical Tiles",
      prompt: "Drag m and n (or tap any tick) to watch factor tiles merge, cancel, flip upside-down, or split into equal roots!",
      speech: {
        en: "Watch exponent tiles snap together when multiplying, cancel out when dividing, and flip into fractions for negative powers!",
        fr: "Regarde les tuiles d'exposants se rassembler, s'annuler ou s'inverser en fractions !",
        zh: "拖动指数手柄 m 和 n，看乘方积木合并、相消、翻成分数，还能拆成相等的方根组！",
        yue: "拉動指數手柄 m 同 n，睇住乘方積木合併、相消、反轉變分數，仲可以拆成等份方根！",
      },
      biggerIdea: {
        summary: "Exponents are shorthand for repeated multiplying. When you multiply matching bases, their tile rows join up; when you divide, matching top and bottom tiles cancel straight to 1.",
        formula: "aᵐ·aⁿ = aᵐ⁺ⁿ,   aᵐ÷aⁿ = aᵐ⁻ⁿ,   (aᵐ)ⁿ = aᵐⁿ,   a⁻ⁿ = 1/aⁿ,   (aⁿ)^(1/n) = a",
        note: "Try setting m = n in Quotient mode to watch every tile cancel and prove a⁰ = 1!",
      },
      mount: (ctx) => mountExponentLawsLab(helpers().wrapCtx(ctx)),
    },
    {
      id: "two-step-pan-balance",
      tier: "7-12",
      icon: "⚖️",
      title: "Two-Step Pan Balance",
      prompt: "Undo the constant first, then divide both sides — or drag x until both pans match!",
      speech: {
        en: "Undo addition or subtraction before dividing both sides to isolate x!",
        fr: "Annule d'abord la constante, puis divise les deux côtés pour trouver x !",
        zh: "解两步方程就像拆礼物：先消去常数项，再两边同除以系数！",
        yue: "解兩步方程要跟住相反次序：先消去常數項，再兩邊一齊除以係數！",
      },
      biggerIdea: {
        summary: "To unwrap ax + b = c, peel operations off in reverse order: undo +b first, then divide by a.",
        formula: "ax + b = c  ⇒  ax = c − b  ⇒  x = (c − b) / a",
        note: "Try dividing before undoing b to see why peeling the outer layer first matters.",
      },
      mount: (ctx) => mountTwoStepPanBalance(helpers().wrapCtx(ctx)),
    },
    {
      id: "distributive-area-tiles",
      tier: "7-12",
      icon: "🧱",
      title: "Distributive Area Tiles",
      prompt: "Drag handles a, b, and c to stretch the two-room rectangle and see a(b + c) = ab + ac!",
      speech: {
        en: "Stretch the width and height of two side-by-side rectangles to see the distributive property!",
        fr: "Étire deux rectangles côte à côte pour voir comment la multiplication se distribue !",
        zh: "拖动边长 a、b、c，看一个大长方形拆成两块面积之和，直观理解乘法分配律！",
        yue: "拉動邊長 a、b、c，睇住一個大長方形拆成兩塊面積相加，一眼明乘法分配律！",
      },
      biggerIdea: {
        summary: "Multiplying a sum means filling every room across the width: a groups of (b + c) is the same total area as a·b plus a·c.",
        formula: "a(b + c) = a·b + a·c",
        note: "Notice the height a multiplies BOTH rooms, never just the first one.",
      },
      mount: (ctx) => mountDistributiveAreaTiles(helpers().wrapCtx(ctx)),
    },
    {
      id: "slope-ramp-climber",
      tier: "7-12",
      icon: "📐",
      title: "Coordinate Slope Ramps",
      prompt: "Drag points P₁ and P₂ on the grid to measure rise over run and build y = mx + b!",
      speech: {
        en: "Drag two points on the grid and watch the rise-over-run triangle measure the slope!",
        fr: "Déplace deux points sur la grille pour mesurer la pente entre montée et avance !",
        zh: "在坐标网格上拖动两点，看竖直上升量除以水平前进量如何决定直线斜率！",
        yue: "喺坐標格仔上面拉動兩點，睇下垂直升幅除以水平距離點樣決定斜率！",
      },
      biggerIdea: {
        summary: "Slope measures steepness as the ratio of vertical change (rise) to horizontal change (run), and stays identical anywhere along a straight line.",
        formula: "m = (y₂ − y₁) / (x₂ − x₁),   y = mx + b",
        note: "Line P₁ and P₂ up vertically (Δx = 0) to see why vertical lines have undefined slope.",
      },
      mount: (ctx) => mountSlopeRampClimber(helpers().wrapCtx(ctx)),
    },
    {
      id: "function-machine-composition",
      tier: "7-12",
      icon: "🔗",
      title: "Dual Function Machines",
      prompt: "Drag input x and swap the machine order to discover why g(f(x)) differs from f(g(x))!",
      speech: {
        en: "Send a number through two machines in a row, then swap their order to compare!",
        fr: "Envoie un nombre dans deux machines à la suite et échange leur ordre pour comparer !",
        zh: "把数字依次送进两个函数机器，再交换机器顺序，看看结果为什么不一样！",
        yue: "將數字順序送入兩部函數機，再調轉部機嘅次序，睇下點解結果唔同！",
      },
      biggerIdea: {
        summary: "Function composition feeds one machine's output directly into the next. Unlike addition or multiplication, composition is usually not commutative.",
        formula: "g(f(x)) = 3(x + 2) = 3x + 6  ≠  f(g(x)) = 3x + 2",
        note: "Look for whether any x makes both orders equal (none here because 6 ≠ 2!).",
      },
      mount: (ctx) => mountFunctionMachineComposition(helpers().wrapCtx(ctx)),
    },
    {
      id: "proportional-gear-ratios",
      tier: "7-12",
      icon: "⚙️",
      title: "Ratio & Direct Variation",
      prompt: "Drag point P along the ray and compare proportional y = kx against shifted y = kx + b!",
      speech: {
        en: "Proportional lines always pass through zero so the ratio y divided by x never changes!",
        fr: "Une droite proportionnelle passe toujours par l'origine et garde un rapport constant !",
        zh: "正比例直线一定穿过原点，所以无论拖到哪里，y 与 x 的比值都保持不变！",
        yue: "正比例直線一定穿過原點，所以無論點樣拉動點 P，y 除以 x 嘅比率都唔變！",
      },
      biggerIdea: {
        summary: "Two quantities vary directly when y = kx passes through (0, 0). Adding a flat starting fee b shifts the line up and breaks the constant ratio y/x.",
        formula: "y = k·x  ⇒  y / x = k (constant for all x ≠ 0)",
        note: "Toggle between b = 0 and b = +2 and watch the Ratio y/x readout.",
      },
      mount: (ctx) => mountProportionalGearRatios(helpers().wrapCtx(ctx)),
    },
    {
      id: "compound-inequalities-abs",
      tier: "7-12",
      icon: "🎯",
      title: "Absolute Value Bands",
      prompt: "Drag center c and radius r to explore distance bands |x − c| ≤ r and |x − c| ≥ r!",
      speech: {
        en: "Absolute value measures distance from a center point — stay inside with AND, or outside with OR!",
        fr: "La valeur absolue mesure la distance au centre : dedans avec ET, dehors avec OU !",
        zh: "绝对值表示到中心点 c 的距离：小于等于半径 r 是中间区间，大于等于 r 是两侧射线！",
        yue: "絕對值代表到中心點 c 嘅距離：細過等於半徑 r 係中間區間，大過等於 r 係兩邊射線！",
      },
      biggerIdea: {
        summary: "|x − c| is literally the distance between x and c on the number line. Requiring distance ≤ r traps x inside [c − r, c + r].",
        formula: "|x − c| ≤ r  ⇔  c − r ≤ x ≤ c + r",
        note: "Toggle Inside (AND) and Outside (OR) while dragging c and r.",
      },
      mount: (ctx) => mountCompoundInequalitiesAbs(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("algebra", "u2-linear-foundations", chapters);
})();
