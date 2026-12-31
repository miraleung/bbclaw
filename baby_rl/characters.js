/* 7 original animated SVG buddies in normalized [-20, +20] local frame. */
window.RLCharacters = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  const LIST = [
    { id: "orb", name: "Orbit", kind: "Ball-Droid", treat: "🔋", accent: "#0ea5e9" },
    { id: "explorer", name: "Nova", kind: "Explorer", treat: "⭐", accent: "#f59e0b" },
    { id: "puppy", name: "Mochi", kind: "Puppy", treat: "🦴", accent: "#d97706" },
    { id: "bird", name: "Pip", kind: "Songbird", treat: "🍓", accent: "#14b8a6" },
    { id: "rover", name: "Rovi", kind: "Rover", treat: "💎", accent: "#6366f1" },
    { id: "frog", name: "Hop", kind: "Frog", treat: "🌟", accent: "#22c55e" },
    { id: "cat", name: "Mimi", kind: "Tabby Cat", treat: "🐟", accent: "#f97316" },
  ];

  const BY_ID = Object.fromEntries(LIST.map((c) => [c.id, c]));

  function svgEl(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "text") node.textContent = String(v);
      else node.setAttribute(k, String(v));
    }
    if (parent) parent.append(node);
    return node;
  }

  function reducedMotion() {
    try {
      return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    } catch {
      return false;
    }
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function loadSelected() {
    try {
      const saved = window.BabyApps?.load?.("rlCharacter", "orb");
      return BY_ID[saved] ? saved : "orb";
    } catch {
      return "orb";
    }
  }

  function saveSelected(id) {
    const clean = BY_ID[id] ? id : "orb";
    try {
      window.BabyApps?.save?.("rlCharacter", clean);
    } catch {}
    return clean;
  }

  function buildArt(root, id) {
    const parts = {};
    if (id === "orb") {
      // Original rolling sphere astromech-inspired droid (no trademarked marks)
      const ball = svgEl("g", { class: "rl-orb-ball", transform: "translate(0 5)" }, root);
      svgEl("circle", { cx: 0, cy: 0, r: 12.5, fill: "#f8fafc", stroke: "#1e293b", "stroke-width": 1.6 }, ball);
      parts.orbWheel = svgEl("g", {}, ball);
      svgEl("circle", { cx: 0, cy: 0, r: 7.5, fill: "none", stroke: "#f97316", "stroke-width": 2.4, "stroke-dasharray": "7 5" }, parts.orbWheel);
      svgEl("circle", { cx: 0, cy: 0, r: 2.6, fill: "#0ea5e9" }, parts.orbWheel);
      svgEl("line", { x1: -11, y1: 0, x2: 11, y2: 0, stroke: "#cbd5e1", "stroke-width": 1.2 }, parts.orbWheel);

      parts.head = svgEl("g", { transform: "translate(0 -7)" }, root);
      svgEl("path", { d: "M -9.5 1 A 9.5 9.5 0 0 1 9.5 1 Z", fill: "#e2e8f0", stroke: "#1e293b", "stroke-width": 1.5 }, parts.head);
      svgEl("rect", { x: -8, y: -1.6, width: 16, height: 2.4, rx: 1.2, fill: "#f97316" }, parts.head);
      parts.eye = svgEl("circle", { cx: 0, cy: -4.4, r: 2.8, fill: "#0ea5e9", stroke: "#0f172a", "stroke-width": 1.1 }, parts.head);
      svgEl("circle", { cx: -0.9, cy: -5.3, r: 0.9, fill: "#ffffff" }, parts.head);
      svgEl("line", { x1: -3.5, y1: -8.5, x2: -4.5, y2: -11.5, stroke: "#334155", "stroke-width": 1.3, "stroke-linecap": "round" }, parts.head);
      svgEl("line", { x1: 3, y1: -8.8, x2: 4, y2: -11, stroke: "#334155", "stroke-width": 1.3, "stroke-linecap": "round" }, parts.head);
      parts.antDot = svgEl("circle", { cx: -4.5, cy: -11.8, r: 1.4, fill: "#38bdf8" }, parts.head);
    } else if (id === "explorer") {
      // Friendly kid explorer Nova
      parts.body = svgEl("g", {}, root);
      svgEl("rect", { x: -8, y: 1, width: 5, height: 10, rx: 2.5, fill: "#92400e" }, parts.body); // backpack
      parts.legL = svgEl("rect", { x: -4.5, y: 9, width: 3.4, height: 7, rx: 1.7, fill: "#1e3a8a" }, parts.body);
      parts.legR = svgEl("rect", { x: 1.2, y: 9, width: 3.4, height: 7, rx: 1.7, fill: "#1e3a8a" }, parts.body);
      svgEl("rect", { x: -6, y: 0, width: 12, height: 10.5, rx: 4, fill: "#f59e0b", stroke: "#78350f", "stroke-width": 1.3 }, parts.body);
      svgEl("circle", { cx: 0, cy: 5, r: 2.2, fill: "#fef3c7" }, parts.body);
      parts.armL = svgEl("line", { x1: -6, y1: 2.5, x2: -11, y2: 7, stroke: "#f59e0b", "stroke-width": 3, "stroke-linecap": "round" }, parts.body);
      parts.armR = svgEl("line", { x1: 6, y1: 2.5, x2: 11, y2: 7, stroke: "#f59e0b", "stroke-width": 3, "stroke-linecap": "round" }, parts.body);
      parts.head = svgEl("g", { transform: "translate(0 -7)" }, parts.body);
      svgEl("circle", { cx: 0, cy: 0, r: 7.5, fill: "#fed7aa", stroke: "#7c2d12", "stroke-width": 1.3 }, parts.head);
      svgEl("path", { d: "M -7.5 -1 A 7.5 7.5 0 0 1 7.5 -1 L 8 -4.5 Q 0 -9 -8 -4.5 Z", fill: "#0ea5e9", stroke: "#0369a1", "stroke-width": 1.1 }, parts.head);
      svgEl("circle", { cx: -2.4, cy: 0.4, r: 1.2, fill: "#0f172a" }, parts.head);
      svgEl("circle", { cx: 2.4, cy: 0.4, r: 1.2, fill: "#0f172a" }, parts.head);
      svgEl("path", { d: "M -2.2 3.2 Q 0 5 2.2 3.2", fill: "none", stroke: "#7c2d12", "stroke-width": 1.2, "stroke-linecap": "round" }, parts.head);
    } else if (id === "puppy") {
      // Golden puppy Mochi
      parts.body = svgEl("g", {}, root);
      parts.tail = svgEl("path", { d: "M -9 4 Q -15 -2 -14 -7", fill: "none", stroke: "#d97706", "stroke-width": 3.4, "stroke-linecap": "round" }, parts.body);
      svgEl("ellipse", { cx: -1, cy: 5.5, rx: 10, ry: 7.5, fill: "#fbbf24", stroke: "#92400e", "stroke-width": 1.4 }, parts.body);
      svgEl("rect", { x: -7, y: 10, width: 3.4, height: 6, rx: 1.6, fill: "#f59e0b" }, parts.body);
      svgEl("rect", { x: 2.5, y: 10, width: 3.4, height: 6, rx: 1.6, fill: "#f59e0b" }, parts.body);
      parts.head = svgEl("g", { transform: "translate(3 -5)" }, parts.body);
      parts.earL = svgEl("ellipse", { cx: -6.5, cy: 0, rx: 2.8, ry: 5.6, transform: "rotate(18 -6.5 0)", fill: "#b45309" }, parts.head);
      parts.earR = svgEl("ellipse", { cx: 6.5, cy: 0, rx: 2.8, ry: 5.6, transform: "rotate(-18 6.5 0)", fill: "#b45309" }, parts.head);
      svgEl("circle", { cx: 0, cy: 0, r: 7.2, fill: "#fde68a", stroke: "#92400e", "stroke-width": 1.3 }, parts.head);
      svgEl("circle", { cx: -2.6, cy: -1, r: 2.4, fill: "#b45309", opacity: 0.45 }, parts.head);
      svgEl("circle", { cx: -2.4, cy: -1, r: 1.2, fill: "#0f172a" }, parts.head);
      svgEl("circle", { cx: 2.4, cy: -1, r: 1.2, fill: "#0f172a" }, parts.head);
      svgEl("ellipse", { cx: 0, cy: 2, rx: 2, ry: 1.4, fill: "#0f172a" }, parts.head);
      svgEl("path", { d: "M -2 4.2 Q 0 5.6 2 4.2", fill: "none", stroke: "#92400e", "stroke-width": 1.1, "stroke-linecap": "round" }, parts.head);
    } else if (id === "bird") {
      // Songbird Pip
      parts.body = svgEl("g", {}, root);
      parts.wingL = svgEl("path", { d: "M -7 0 Q -17 -5 -14 4 Q -9 6 -5 3 Z", fill: "#0d9488", stroke: "#134e4a", "stroke-width": 1.2 }, parts.body);
      parts.wingR = svgEl("path", { d: "M 7 0 Q 17 -5 14 4 Q 9 6 5 3 Z", fill: "#0d9488", stroke: "#134e4a", "stroke-width": 1.2 }, parts.body);
      svgEl("ellipse", { cx: 0, cy: 1.5, rx: 9.5, ry: 10.5, fill: "#2dd4bf", stroke: "#115e59", "stroke-width": 1.4 }, parts.body);
      svgEl("ellipse", { cx: 0, cy: 4.5, rx: 6, ry: 5.8, fill: "#fef3c7" }, parts.body);
      svgEl("path", { d: "M -1.5 -9 Q 0 -15 3.5 -11.5 Q 1 -8.5 -1.5 -9 Z", fill: "#f97316" }, parts.body); // crest
      svgEl("circle", { cx: -3.2, cy: -3.5, r: 1.4, fill: "#0f172a" }, parts.body);
      svgEl("circle", { cx: 3.2, cy: -3.5, r: 1.4, fill: "#0f172a" }, parts.body);
      svgEl("polygon", { points: "-2.5,-0.8 2.5,-0.8 0,3.2", fill: "#f59e0b", stroke: "#b45309", "stroke-width": 0.9 }, parts.body);
      svgEl("line", { x1: -3, y1: 12, x2: -3, y2: 16, stroke: "#d97706", "stroke-width": 1.7, "stroke-linecap": "round" }, parts.body);
      svgEl("line", { x1: 3, y1: 12, x2: 3, y2: 16, stroke: "#d97706", "stroke-width": 1.7, "stroke-linecap": "round" }, parts.body);
    } else if (id === "rover") {
      // 6-wheel rover Rovi
      parts.body = svgEl("g", {}, root);
      parts.mast = svgEl("g", { transform: "translate(3 -6)" }, parts.body);
      svgEl("line", { x1: 0, y1: 6, x2: 0, y2: -3, stroke: "#475569", "stroke-width": 2.4 }, parts.mast);
      svgEl("rect", { x: -5.5, y: -8, width: 11, height: 5.5, rx: 2, fill: "#e2e8f0", stroke: "#1e293b", "stroke-width": 1.2 }, parts.mast);
      svgEl("circle", { cx: -2.2, cy: -5.2, r: 1.5, fill: "#0ea5e9" }, parts.mast);
      svgEl("circle", { cx: 2.2, cy: -5.2, r: 1.5, fill: "#0ea5e9" }, parts.mast);

      svgEl("rect", { x: -12, y: 0, width: 24, height: 9, rx: 3.5, fill: "#6366f1", stroke: "#312e81", "stroke-width": 1.4 }, parts.body);
      svgEl("rect", { x: -9, y: -2, width: 10, height: 3.2, rx: 1, fill: "#38bdf8", stroke: "#1e3a8a", "stroke-width": 0.9 }, parts.body);
      parts.led = svgEl("circle", { cx: 7.5, cy: 4.5, r: 2.1, fill: "#4ade80" }, parts.body);

      parts.wheels = [];
      for (const wx of [-9, 0, 9]) {
        const wg = svgEl("g", { transform: `translate(${wx} 11.5)` }, parts.body);
        svgEl("circle", { cx: 0, cy: 0, r: 3.8, fill: "#1e293b", stroke: "#94a3b8", "stroke-width": 1.1 }, wg);
        svgEl("line", { x1: -2.5, y1: 0, x2: 2.5, y2: 0, stroke: "#cbd5e1", "stroke-width": 1 }, wg);
        svgEl("line", { x1: 0, y1: -2.5, x2: 0, y2: 2.5, stroke: "#cbd5e1", "stroke-width": 1 }, wg);
        parts.wheels.push(wg);
      }
    } else if (id === "frog") {
      // Frog Hop
      parts.body = svgEl("g", {}, root);
      svgEl("ellipse", { cx: -8, cy: 9, rx: 4.5, ry: 3, fill: "#16a34a", stroke: "#14532d", "stroke-width": 1.2 }, parts.body);
      svgEl("ellipse", { cx: 8, cy: 9, rx: 4.5, ry: 3, fill: "#16a34a", stroke: "#14532d", "stroke-width": 1.2 }, parts.body);
      svgEl("ellipse", { cx: 0, cy: 3.5, rx: 11, ry: 8.5, fill: "#4ade80", stroke: "#166534", "stroke-width": 1.4 }, parts.body);
      svgEl("ellipse", { cx: 0, cy: 6, rx: 7.2, ry: 4.8, fill: "#dcfce7" }, parts.body);
      svgEl("circle", { cx: -5, cy: -6, r: 4, fill: "#4ade80", stroke: "#166534", "stroke-width": 1.3 }, parts.body);
      svgEl("circle", { cx: 5, cy: -6, r: 4, fill: "#4ade80", stroke: "#166534", "stroke-width": 1.3 }, parts.body);
      svgEl("circle", { cx: -5, cy: -6.2, r: 2.2, fill: "#ffffff" }, parts.body);
      svgEl("circle", { cx: 5, cy: -6.2, r: 2.2, fill: "#ffffff" }, parts.body);
      svgEl("circle", { cx: -4.7, cy: -6.2, r: 1.1, fill: "#0f172a" }, parts.body);
      svgEl("circle", { cx: 5.3, cy: -6.2, r: 1.1, fill: "#0f172a" }, parts.body);
      svgEl("path", { d: "M -5.5 0 Q 0 3.5 5.5 0", fill: "none", stroke: "#14532d", "stroke-width": 1.4, "stroke-linecap": "round" }, parts.body);
      parts.tongue = svgEl("path", { d: "M 0 1.5 Q 8 1.5 14 -2", fill: "none", stroke: "#fb7185", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0 }, parts.body);
    } else {
      // Tabby Cat Mimi
      parts.body = svgEl("g", {}, root);
      parts.tail = svgEl("path", { d: "M -8 7 Q -16 2 -14 -7", fill: "none", stroke: "#f97316", "stroke-width": 3.2, "stroke-linecap": "round" }, parts.body);
      svgEl("ellipse", { cx: 0, cy: 5.5, rx: 9.5, ry: 7.5, fill: "#fb923c", stroke: "#9a3412", "stroke-width": 1.3 }, parts.body);
      svgEl("rect", { x: -6, y: 10.5, width: 3.2, height: 5.5, rx: 1.5, fill: "#fed7aa" }, parts.body);
      svgEl("rect", { x: 2.8, y: 10.5, width: 3.2, height: 5.5, rx: 1.5, fill: "#fed7aa" }, parts.body);
      parts.head = svgEl("g", { transform: "translate(1 -5.5)" }, parts.body);
      svgEl("polygon", { points: "-7,-2 -8.5,-10 -2,-5.5", fill: "#ea580c", stroke: "#9a3412", "stroke-width": 1.1 }, parts.head);
      svgEl("polygon", { points: "7,-2 8.5,-10 2,-5.5", fill: "#ea580c", stroke: "#9a3412", "stroke-width": 1.1 }, parts.head);
      svgEl("circle", { cx: 0, cy: 0, r: 7.4, fill: "#fdba74", stroke: "#9a3412", "stroke-width": 1.3 }, parts.head);
      svgEl("line", { x1: 0, y1: -6.8, x2: 0, y2: -3.5, stroke: "#c2410c", "stroke-width": 1.4, "stroke-linecap": "round" }, parts.head);
      svgEl("circle", { cx: -2.6, cy: -0.5, r: 1.3, fill: "#0f172a" }, parts.head);
      svgEl("circle", { cx: 2.6, cy: -0.5, r: 1.3, fill: "#0f172a" }, parts.head);
      svgEl("polygon", { points: "-1.3,1.8 1.3,1.8 0,3.2", fill: "#f43f5e" }, parts.head);
      svgEl("line", { x1: -4.5, y1: 1.8, x2: -9.5, y2: 1.2, stroke: "#9a3412", "stroke-width": 0.9 }, parts.head);
      svgEl("line", { x1: 4.5, y1: 1.8, x2: 9.5, y2: 1.2, stroke: "#9a3412", "stroke-width": 0.9 }, parts.head);
    }

    // Shared mood badge (?, ★, !) with high-contrast backing pill kept strictly inside [-18, +18]
    parts.badgeBg = svgEl(
      "circle",
      {
        cx: 11,
        cy: -15.5,
        r: 6.2,
        fill: "#ffffff",
        stroke: "#0f172a",
        "stroke-width": 1.1,
        opacity: 0,
      },
      root,
    );
    parts.badge = svgEl(
      "text",
      {
        x: 11,
        y: -12.2,
        "text-anchor": "middle",
        "font-size": 9.5,
        "font-weight": 900,
        fill: "#0f172a",
        opacity: 0,
        text: "?",
      },
      root,
    );
    return parts;
  }

  function create(svgParent, initialId = "orb") {
    let currentId = BY_ID[initialId] ? initialId : "orb";
    const group = svgEl("g", { class: "rl-char", "data-char": currentId }, svgParent);
    let parts = buildArt(group, currentId);
    let wheelAngle = 0;
    let lastX = null;
    let lastY = null;

    function setCharacter(nextId) {
      const clean = BY_ID[nextId] ? nextId : "orb";
      if (clean === currentId) return;
      currentId = clean;
      group.setAttribute("data-char", currentId);
      group.replaceChildren();
      parts = buildArt(group, currentId);
    }

    function update({
      x = 320,
      y = 200,
      vx = 0,
      vy = 0,
      facing = 0,
      t = 0,
      mood = "idle",
      valueHint = 0,
      scale = 1,
    } = {}) {
      const rm = reducedMotion();
      const s = clamp(Number(scale) || 1, 0.5, 1.45);
      // Clamp character envelope inside [28, 612] x [28, 372]
      const margin = 19 * s;
      const cx = clamp(Number(x) || 320, 28 + margin, 612 - margin);
      const cyBase = clamp(Number(y) || 200, 28 + margin, 372 - margin);

      const dx = lastX == null ? vx * 0.016 : cx - lastX;
      const dy = lastY == null ? vy * 0.016 : cyBase - lastY;
      lastX = cx;
      lastY = cyBase;
      const distMoved = Math.hypot(dx, dy);

      const bob = rm ? 0 : Math.sin(t * 5.2) * (mood === "celebrate" ? 3.2 : 1.3);
      const hopOffset = mood === "happy" || mood === "celebrate" ? -Math.abs(Math.sin(t * 9)) * (rm ? 1 : 4.5) : 0;
      const cy = clamp(cyBase + bob + hopOffset, 28 + margin, 372 - margin);

      let sx = s;
      let sy = s;
      if (currentId === "frog" && !rm && (distMoved > 0.25 || mood === "happy")) {
        const stretch = 1 + 0.08 * Math.sin(t * 14);
        sx = s / Math.sqrt(stretch);
        sy = s * stretch;
      }
      group.setAttribute("transform", `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);

      if (currentId === "orb") {
        wheelAngle += (dx + distMoved * 0.3) * 14;
        parts.orbWheel?.setAttribute("transform", `rotate(${(wheelAngle % 360).toFixed(1)})`);
        const tilt = rm ? 0 : clamp(vx * 0.09, -12, 12);
        parts.head?.setAttribute("transform", `translate(0 -7) rotate(${tilt.toFixed(1)})`);
        const eyeColor =
          mood === "explore" ? "#06b6d4" : mood === "happy" || mood === "celebrate" ? "#facc15" : mood === "oops" ? "#ef4444" : "#0ea5e9";
        parts.eye?.setAttribute("fill", eyeColor);
        parts.antDot?.setAttribute("fill", mood === "explore" ? "#38bdf8" : "#f59e0b");
      } else if (currentId === "explorer") {
        const swing = rm ? 0 : Math.sin(t * 10) * Math.min(28, distMoved * 10 + (mood === "move" ? 16 : 2));
        parts.legL?.setAttribute("transform", `rotate(${swing.toFixed(1)} -3 9)`);
        parts.legR?.setAttribute("transform", `rotate(${(-swing).toFixed(1)} 3 9)`);
        const armRaise = mood === "happy" || mood === "celebrate" ? -65 : -swing * 0.6;
        parts.armL?.setAttribute("transform", `rotate(${armRaise.toFixed(1)} -6 2.5)`);
        parts.armR?.setAttribute("transform", `rotate(${(-armRaise).toFixed(1)} 6 2.5)`);
      } else if (currentId === "puppy") {
        const wagFreq = 7 + clamp(Number(valueHint) || 0, 0, 1.5) * 12;
        const wag = rm ? 0 : Math.sin(t * wagFreq) * 24;
        parts.tail?.setAttribute("transform", `rotate(${wag.toFixed(1)} -9 4)`);
        const earTilt = mood === "explore" ? 12 : 0;
        parts.head?.setAttribute("transform", `translate(3 -5) rotate(${earTilt})`);
      } else if (currentId === "bird") {
        const flap = rm ? 0 : Math.sin(t * 14) * (mood === "celebrate" ? 26 : 16);
        parts.wingL?.setAttribute("transform", `rotate(${flap.toFixed(1)} -6 0)`);
        parts.wingR?.setAttribute("transform", `rotate(${(-flap).toFixed(1)} 6 0)`);
        const bodyTilt = clamp(vx * 0.08, -12, 12);
        parts.body?.setAttribute("transform", `rotate(${bodyTilt.toFixed(1)})`);
      } else if (currentId === "rover") {
        wheelAngle += (dx + distMoved * 0.4) * 18;
        parts.wheels?.forEach((wg, idx) => {
          const wx = [-9, 0, 9][idx];
          wg.setAttribute("transform", `translate(${wx} 11.5) rotate(${(wheelAngle % 360).toFixed(1)})`);
        });
        const pan = clamp(Math.cos(facing) * 4, -4, 4);
        parts.mast?.setAttribute("transform", `translate(${(3 + pan).toFixed(1)} -6)`);
        const led = mood === "explore" ? "#a855f7" : mood === "oops" ? "#ef4444" : "#22c55e";
        parts.led?.setAttribute("fill", led);
      } else if (currentId === "frog") {
        parts.tongue?.setAttribute("opacity", mood === "happy" ? "1" : "0");
      } else if (currentId === "cat") {
        const swish = rm ? 0 : Math.sin(t * 5.5) * 18;
        parts.tail?.setAttribute("transform", `rotate(${swish.toFixed(1)} -8 7)`);
        const crouch = mood === "explore" ? "translate(0 1.5) scale(1.04 0.94)" : "";
        parts.body?.setAttribute("transform", crouch);
      }

      if (parts.badge) {
        if (mood === "explore") {
          parts.badgeBg?.setAttribute("opacity", "0.96");
          parts.badge.setAttribute("opacity", "1");
          parts.badge.setAttribute("fill", "#4338ca");
          parts.badge.textContent = "?";
        } else if (mood === "happy" || mood === "celebrate") {
          parts.badgeBg?.setAttribute("opacity", "0.96");
          parts.badge.setAttribute("opacity", "1");
          parts.badge.setAttribute("fill", "#92400e");
          parts.badge.textContent = "★";
        } else if (mood === "oops") {
          parts.badgeBg?.setAttribute("opacity", "0.96");
          parts.badge.setAttribute("opacity", "1");
          parts.badge.setAttribute("fill", "#b91c1c");
          parts.badge.textContent = "!";
        } else {
          parts.badgeBg?.setAttribute("opacity", "0");
          parts.badge.setAttribute("opacity", "0");
        }
      }
    }

    update({ x: 320, y: 200, t: 0, mood: "idle" });
    return {
      group,
      setCharacter,
      getId: () => currentId,
      update,
    };
  }

  function portraitSvg(id = "orb") {
    const clean = BY_ID[id] ? id : "orb";
    const svg = svgEl("svg", {
      viewBox: "-21 -21 42 42",
      width: 28,
      height: 28,
      "aria-hidden": "true",
    });
    const g = svgEl("g", {}, svg);
    buildArt(g, clean);
    return svg;
  }

  return {
    LIST,
    BY_ID,
    loadSelected,
    saveSelected,
    create,
    portraitSvg,
    reducedMotion,
  };
})();
