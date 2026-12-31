/* Unit 5 (Undergraduate Abstract Algebra I): Groups, Rings & Field Extensions — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp, fmt } = C;

  function helpers() {
    return window.AlgebraLab;
  }

  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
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
    return { g: oldR, x: oldS, y: oldT };
  }

  // 1. UG: Dihedral Group D_4 Symmetry Square (existing)
  function mountDihedralD4(ctx) {
    const H = helpers();
    const svg = ctx.svg("Dihedral group D4 square symmetry and Cayley table", "0 0 640 400");
    ctx.stage.append(svg);

    const names = ["e", "r", "r²", "r³", "H", "V", "D", "D′"];
    const base = [1, 2, 3, 4];
    const ops = [
      (p) => [p[0], p[1], p[2], p[3]],
      (p) => [p[3], p[0], p[1], p[2]],
      (p) => [p[2], p[3], p[0], p[1]],
      (p) => [p[1], p[2], p[3], p[0]],
      (p) => [p[3], p[2], p[1], p[0]],
      (p) => [p[1], p[0], p[3], p[2]],
      (p) => [p[0], p[3], p[2], p[1]],
      (p) => [p[2], p[1], p[0], p[3]],
    ];

    function compose(g, h) {
      const target = ops[g](ops[h](base));
      return ops.findIndex((fn) => {
        const res = fn(base);
        return res.every((v, i) => v === target[i]);
      });
    }

    let current = 0;
    let lastOp = 0;

    const tileLayer = ctx.shape(svg, "g", {});
    const tableLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function applyOp(opIdx) {
      lastOp = opIdx;
      current = compose(opIdx, current);
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      tileLayer.replaceChildren();
      tableLayer.replaceChildren();

      const corners = ops[current](base);
      const colors = ["#0b5d48", "#035c8d", "#9a3e06", "#5b21b6"];

      const tx = 158;
      const ty = 200;
      const half = 88;
      ctx.shape(tileLayer, "rect", { x: tx - half, y: ty - half, width: half * 2, height: half * 2, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--ink)", "stroke-width": 3 });

      const coords = [
        [tx - half + 26, ty - half + 26],
        [tx + half - 26, ty - half + 26],
        [tx + half - 26, ty + half - 26],
        [tx - half + 26, ty + half - 26],
      ];
      corners.forEach((val, idx) => {
        const [cx, cy] = coords[idx];
        const g = ctx.shape(tileLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Tap corner ${val} to rotate 90 degrees` });
        ctx.shape(g, "circle", { cx, cy, r: 20, fill: colors[val - 1], stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#fff", "pointer-events": "none" }, val);
        g.addEventListener("click", () => applyOp(1));
      });
      ctx.shape(tileLayer, "text", { x: tx, y: ty + 8, "text-anchor": "middle", "font-size": 24, "font-weight": 900 }, names[current]);
      ctx.shape(tileLayer, "text", { x: tx, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `State: ${names[current]}`);

      const x0 = 304;
      const y0 = 60;
      const cell = 33;
      for (let r = -1; r < 8; r++) {
        for (let c = -1; c < 8; c++) {
          const rx = x0 + (c + 1) * cell;
          const ry = y0 + (r + 1) * cell;
          if (r === -1 && c === -1) {
            ctx.shape(tableLayer, "text", { x: rx + cell / 2, y: ry + 21, "text-anchor": "middle", "font-size": 13, "font-weight": 900 }, "∘");
            continue;
          }
          if (r === -1 || c === -1) {
            const idx = r === -1 ? c : r;
            const hl = (r === -1 && idx === lastOp) || (c === -1 && idx === current);
            ctx.shape(tableLayer, "rect", { x: rx + 1, y: ry + 1, width: cell - 2, height: cell - 2, rx: 6, fill: hl ? "var(--alg-amber-bg)" : "var(--surface-low)" });
            ctx.shape(tableLayer, "text", { x: rx + cell / 2, y: ry + 21, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: hl ? "var(--alg-amber-fg)" : "var(--ink)" }, names[idx]);
            continue;
          }
          const prod = compose(r, c);
          const isMatch = r === lastOp && c === compose(lastOp, current);
          const isRow = r === lastOp;
          ctx.shape(tableLayer, "rect", {
            x: rx + 1,
            y: ry + 1,
            width: cell - 2,
            height: cell - 2,
            rx: 5,
            fill: prod === current && isRow ? "var(--alg-mint-bg)" : isRow ? "var(--alg-sky-bg)" : "var(--surface-lowest)",
            stroke: prod === current && isRow ? "var(--alg-ink-teal)" : "var(--line)",
            "stroke-width": prod === current && isRow ? 2 : 1,
          });
          ctx.shape(tableLayer, "text", { x: rx + cell / 2, y: ry + 21, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: prod === current && isRow ? "var(--alg-mint-fg)" : isRow ? "var(--alg-sky-fg)" : "var(--ink)" }, names[prod]);
        }
      }

      ctx.status(`Applied ${names[lastOp]} → tile symmetry is now ${names[current]} (corners [${corners.join(", ")}])`);
      H.addReadout(ctx, [
        ["Current Element", names[current]],
        ["Corner Order", `[${corners.join(", ")}]`],
        ["Group Order", "|D₄| = 8 (Non-abelian)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("↻ Rotate 90° (r)", () => applyOp(1), { className: "alg-btn-mint" }),
      ctx.btn("↕ Flip H", () => applyOp(4), { className: "alg-btn-amber" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("↔ Flip V", () => applyOp(5), { className: "alg-btn-sky" }),
      ctx.btn("⤢ Flip Diag", () => applyOp(6), { className: "alg-btn-violet" }),
      ctx.btn("Reset e", () => { current = 0; lastOp = 0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2. UG: Cyclic Groups Z_n & Generators
  function mountCyclicGroupsGenerators(ctx) {
    const H = helpers();
    const svg = ctx.svg("Cyclic group Z_n generator star polygon", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 12;
    let gen = 5;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const nodeLayer = ctx.shape(svg, "g", {});

    const cx = 320;
    const cy = 200;
    const R = 140;

    function pos(i) {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
    }

    function render() {
      bgLayer.replaceChildren();
      nodeLayer.replaceChildren();

      ctx.shape(bgLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--alg-line-strong)", "stroke-width": 2 });

      // Generate cyclic subgroup <gen>
      const subgroup = [];
      let cur = 0;
      do {
        subgroup.push(cur);
        cur = (cur + gen) % n;
      } while (cur !== 0 && subgroup.length <= n);

      const order = subgroup.length;
      const isGenerator = order === n;

      // Draw orbit arrows
      for (let idx = 0; idx < subgroup.length; idx++) {
        const u = subgroup[idx];
        const v = (u + gen) % n;
        const [x1, y1] = pos(u);
        const [x2, y2] = pos(v);
        ctx.shape(bgLayer, "line", { x1, y1, x2, y2, stroke: isGenerator ? "#0f6e56" : "#d97706", "stroke-width": 2.6, opacity: 0.72 });
      }

      const subSet = new Set(subgroup);
      for (let i = 0; i < n; i++) {
        const [nx, ny] = pos(i);
        const isSel = i === gen;
        const inSub = subSet.has(i);
        const fill = isSel ? "#9a3e06" : inSub ? "#0b5d48" : "var(--surface-lowest)";
        const ink = isSel || inSub ? "#ffffff" : "var(--alg-ink)";

        const g = ctx.shape(nodeLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Select element ${i} in Z_${n}` });
        ctx.shape(g, "circle", { cx: nx, cy: ny, r: 20, fill, stroke: "var(--alg-line-strong)", "stroke-width": 2 });
        ctx.shape(g, "text", { x: nx, y: ny + 6, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: ink, "pointer-events": "none" }, String(i));
        g.addEventListener("click", () => {
          gen = i;
          if (gcd(gen, n) === 1 && gen !== 0) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        });
      }

      ctx.shape(bgLayer, "text", { x: cx, y: cy - 8, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--alg-ink)" }, `ℤ/${n}ℤ`);
      ctx.shape(bgLayer, "text", { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: isGenerator ? "var(--alg-ink-teal)" : "var(--alg-ink-amber)" }, isGenerator ? `⟨${gen}⟩ = ALL ${n}!` : `|⟨${gen}⟩| = ${order}`);

      ctx.status(
        isGenerator
          ? `🌟 gcd(${gen}, ${n}) = 1 so ${gen} generates the entire cyclic group ℤ_${n}!`
          : `gcd(${gen}, ${n}) = ${gcd(gen, n)}: ⟨${gen}⟩ visits only ${order} = ${n}/${gcd(gen, n)} elements!`,
        isGenerator ? "good" : "",
      );
      H.addReadout(ctx, [
        ["Subgroup ⟨g⟩", `{${subgroup.join(", ")}}`],
        ["Order |⟨g⟩|", `${order} (divides ${n})`, isGenerator ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
        ["Generator?", isGenerator ? "Yes (gcd = 1)" : `No (gcd = ${gcd(gen, n)})`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "6", label: "ℤ₆" },
          { value: "8", label: "ℤ₈" },
          { value: "10", label: "ℤ₁₀" },
          { value: "12", label: "ℤ₁₂" },
        ],
        String(n),
        (v) => { n = Number(v); gen = gen % n; render(); },
      ),
    ]);

    render();
  }

  // 3. UG: Symmetric Group S_3 & Cycle Decomposition
  function mountSymmetricGroupS3(ctx) {
    const H = helpers();
    const svg = ctx.svg("Symmetric group S3 braid and cycle decomposition", "0 0 640 400");
    ctx.stage.append(svg);

    let perm = [0, 1, 2]; // current image of [1,2,3] -> [perm[0]+1, ...]
    let history = [];

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function applySwap(i, j, label) {
      const next = perm.slice();
      [next[i], next[j]] = [next[j], next[i]];
      perm = next;
      history.push(label);
      if (history.length > 6) history.shift();
      ctx.sfx.whoosh();
      render();
    }

    function cycleNotation(p) {
      const seen = [false, false, false];
      const cycles = [];
      let transpositions = 0;
      for (let i = 0; i < 3; i++) {
        if (seen[i]) continue;
        const cyc = [];
        let cur = i;
        while (!seen[cur]) {
          seen[cur] = true;
          cyc.push(cur + 1);
          cur = p[cur];
        }
        if (cyc.length > 1) {
          cycles.push(`(${cyc.join(" ")})`);
          transpositions += cyc.length - 1;
        }
      }
      return { str: cycles.length ? cycles.join("") : "e (identity)", parity: transpositions % 2 === 0 ? "Even (+1)" : "Odd (−1)" };
    }

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      const colors = ["#0b5d48", "#035c8d", "#9a3e06"];
      const xs = [190, 320, 450];
      const topY = 92;
      const botY = 264;

      ctx.shape(sceneLayer, "rect", { x: 40, y: 24, width: 560, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Top inputs 1, 2, 3 -> bottom slots perm[pos]
      for (let slot = 0; slot < 3; slot++) {
        const val = perm[slot]; // strand val landed at slot
        const x1 = xs[val];
        const x2 = xs[slot];
        ctx.shape(sceneLayer, "path", {
          d: `M ${x1} ${topY} C ${x1} ${topY + 75}, ${x2} ${botY - 75}, ${x2} ${botY}`,
          fill: "none",
          stroke: colors[val],
          "stroke-width": 7,
          "stroke-linecap": "round",
          opacity: 0.85,
        });
      }

      for (let i = 0; i < 3; i++) {
        ctx.shape(sceneLayer, "circle", { cx: xs[i], cy: topY, r: 22, fill: colors[i], stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(sceneLayer, "text", { x: xs[i], y: topY + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#fff" }, String(i + 1));

        const bVal = perm[i];
        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Swap slot ${i + 1}` });
        ctx.shape(g, "circle", { cx: xs[i], cy: botY, r: 24, fill: colors[bVal], stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: xs[i], y: botY + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#fff", "pointer-events": "none" }, String(bVal + 1));
        g.addEventListener("click", () => {
          if (i === 0) applySwap(0, 1, "s₁");
          else if (i === 1) applySwap(1, 2, "s₂");
          else applySwap(0, 2, "s₁₃");
        });
      }

      const info = cycleNotation(perm);
      C.callout(ctx, sceneLayer, 320, 334, `Cycle: ${info.str}   ·   Sign: ${info.parity}`, {
        bg: info.parity.startsWith("Even") ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)",
        color: info.parity.startsWith("Even") ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)",
        stroke: info.parity.startsWith("Even") ? "#0f6e56" : "#d97706",
        fontSize: 13.5,
      });

      ctx.status(`Permutation [${perm.map((v) => v + 1).join(", ")}] = ${info.str} (${info.parity})`);
      H.addReadout(ctx, [
        ["Cycle Form", info.str],
        ["Parity / Sign", info.parity, info.parity.startsWith("Even") ? "var(--alg-ink-teal)" : "var(--alg-ink-amber)"],
        ["Recent Swaps", history.length ? history.join(" → ") : "e"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Swap (1 2)", () => applySwap(0, 1, "s₁"), { className: "alg-btn-mint" }),
      ctx.btn("Swap (2 3)", () => applySwap(1, 2, "s₂"), { className: "alg-btn-sky" }),
      ctx.btn("3-Cycle (1 2 3)", () => {
        perm = [perm[1], perm[2], perm[0]];
        history.push("(123)");
        ctx.sfx.chime();
        render();
      }, { className: "alg-btn-violet" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Reset e", () => { perm = [0, 1, 2]; history = []; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4. UG: Cosets & Lagrange's Theorem in Z_12
  function mountLagrangeCosetPartitions(ctx) {
    const H = helpers();
    const svg = ctx.svg("Lagrange coset partition tiles in Z12", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 12;
    let subStep = 3; // subgroup <3> = {0, 3, 6, 9}, or <4>, <2>, <6>
    let selectedG = 1;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    const cosetColors = [
      { bg: "var(--alg-mint-bg)", fg: "var(--alg-mint-fg)", stroke: "var(--alg-ink-teal)" },
      { bg: "var(--alg-sky-bg)", fg: "var(--alg-sky-fg)", stroke: "var(--alg-ink-blue)" },
      { bg: "var(--alg-amber-bg)", fg: "var(--alg-amber-fg)", stroke: "var(--alg-ink-amber)" },
      { bg: "var(--alg-violet-bg)", fg: "var(--alg-violet-fg)", stroke: "var(--alg-ink-violet)" },
      { bg: "var(--alg-rose-bg)", fg: "var(--alg-rose-fg)", stroke: "var(--alg-ink-crimson)" },
      { bg: "var(--alg-panel-alt)", fg: "var(--alg-ink)", stroke: "var(--alg-line-strong)" },
    ];

    function render() {
      gridLayer.replaceChildren();
      clickLayer.replaceChildren();

      const hSize = N / subStep;
      const index = subStep; // |G / H| = subStep

      ctx.shape(gridLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(gridLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, `ℤ₁₂ split into ${index} equal cosets of size |H| = ${hSize}`);

      const selCoset = selectedG % subStep;
      const boxW = Math.min(116, Math.floor(520 / hSize) - 8);
      const rowH = Math.min(54, Math.floor(244 / index) - 6);
      const startX = 320 - (hSize * (boxW + 8) - 8) / 2;

      for (let c = 0; c < index; c++) {
        const pal = cosetColors[c % cosetColors.length];
        const y = 76 + c * (rowH + 6);
        const isSelRow = c === selCoset;

        for (let k = 0; k < hSize; k++) {
          const elem = (c + k * subStep) % N;
          const x = startX + k * (boxW + 8);
          const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Select element ${elem} in coset ${c} + H` });
          ctx.shape(g, "rect", {
            x,
            y,
            width: boxW,
            height: rowH,
            rx: 10,
            fill: pal.bg,
            stroke: elem === selectedG ? "var(--alg-ink)" : pal.stroke,
            "stroke-width": elem === selectedG ? 3.2 : isSelRow ? 2.2 : 1.4,
          });
          ctx.shape(g, "text", { x: x + boxW / 2, y: y + rowH / 2 + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: pal.fg, "pointer-events": "none" }, String(elem));
          g.addEventListener("click", () => {
            selectedG = elem;
            ctx.sfx.pop();
            render();
          });
        }
      }

      const activeCosetElems = Array.from({ length: hSize }, (_, k) => (selCoset + k * subStep) % N);
      C.callout(ctx, gridLayer, 320, 348, `Lagrange: |G| = |H| × [G:H]  ⇒  12 = ${hSize} × ${index}   ·   ${selectedG} + H = {${activeCosetElems.join(", ")}}`, {
        bg: "var(--alg-panel-alt)",
        stroke: cosetColors[selCoset % cosetColors.length].stroke,
        fontSize: 12.5,
      });

      ctx.status(`Every coset g + H holds exactly ${hSize} elements, partitioning all 12 without overlap!`);
      H.addReadout(ctx, [
        ["Subgroup H", `⟨${subStep}⟩ (|H| = ${hSize})`],
        ["Coset Count", `[G : H] = 12 / ${hSize} = ${index}`, "var(--alg-ink-teal)"],
        [`Coset ${selectedG} + H`, `{${activeCosetElems.join(", ")}}`, "var(--alg-ink-violet)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "H=⟨2⟩ (size 6)" },
          { value: "3", label: "H=⟨3⟩ (size 4)" },
          { value: "4", label: "H=⟨4⟩ (size 3)" },
          { value: "6", label: "H=⟨6⟩ (size 2)" },
        ],
        String(subStep),
        (v) => { subStep = Number(v); render(); },
      ),
    ]);

    render();
  }

  // 5. UG: Group Homomorphism & First Isomorphism Theorem
  function mountGroupHomomorphismKernel(ctx) {
    const H = helpers();
    const svg = ctx.svg("Group homomorphism phi from Z12 to Zk", "0 0 640 400");
    ctx.stage.append(svg);

    let k = 4; // target Z_k (k divides 12)
    let picked = 5;

    const lineLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      lineLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(lineLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Left circle: Z_12 centered at (170, 204), R=118
      // Right circle: Z_k centered at (484, 204), R=84
      const lx = 170, ly = 204, lR = 118;
      const rx = 484, ry = 204, rR = 84;

      const lPos = (i) => [lx + lR * Math.cos((i / 12) * Math.PI * 2 - Math.PI / 2), ly + lR * Math.sin((i / 12) * Math.PI * 2 - Math.PI / 2)];
      const rPos = (j) => [rx + rR * Math.cos((j / k) * Math.PI * 2 - Math.PI / 2), ry + rR * Math.sin((j / k) * Math.PI * 2 - Math.PI / 2)];

      const targetClass = picked % k;
      const kernel = [];
      const fiber = [];
      for (let i = 0; i < 12; i++) {
        if (i % k === 0) kernel.push(i);
        if (i % k === targetClass) fiber.push(i);
      }

      // Draw arrows from fiber to targetClass
      const [tx, ty] = rPos(targetClass);
      for (const i of fiber) {
        const [sx, sy] = lPos(i);
        ctx.shape(lineLayer, "line", { x1: sx, y1: sy, x2: tx, y2: ty, stroke: targetClass === 0 ? "#d97706" : "#0f6e56", "stroke-width": 2.4, opacity: 0.72 });
      }

      for (let i = 0; i < 12; i++) {
        const [nx, ny] = lPos(i);
        const inKer = i % k === 0;
        const inFib = i % k === targetClass;
        const fill = i === picked ? "#035c8d" : inKer ? "#9a3e06" : inFib ? "#0b5d48" : "var(--surface-lowest)";
        const ink = i === picked || inKer || inFib ? "#ffffff" : "var(--alg-ink)";

        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Map element ${i} mod ${k}` });
        ctx.shape(g, "circle", { cx: nx, cy: ny, r: 17, fill, stroke: "var(--alg-line-strong)", "stroke-width": 1.8 });
        ctx.shape(g, "text", { x: nx, y: ny + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: ink, "pointer-events": "none" }, String(i));
        g.addEventListener("click", () => { picked = i; ctx.sfx.pop(); render(); });
      }

      for (let j = 0; j < k; j++) {
        const [nx, ny] = rPos(j);
        const isTarget = j === targetClass;
        ctx.shape(lineLayer, "circle", { cx: nx, cy: ny, r: 21, fill: isTarget ? (j === 0 ? "#9a3e06" : "#0b5d48") : "var(--surface-lowest)", stroke: "var(--alg-line-strong)", "stroke-width": 2 });
        ctx.shape(lineLayer, "text", { x: nx, y: ny + 6, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: isTarget ? "#ffffff" : "var(--alg-ink)" }, String(j));
      }

      ctx.shape(lineLayer, "text", { x: lx, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, "Domain ℤ₁₂");
      ctx.shape(lineLayer, "text", { x: rx, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `Image ℤ_${k}`);
      ctx.shape(lineLayer, "text", { x: 328, y: 204, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--alg-ink-blue)" }, "φ →");

      ctx.status(`φ(${picked}) = ${targetClass} · All ${fiber.length} elements in {${fiber.join(",")}} collapse to ${targetClass}!`);
      H.addReadout(ctx, [
        ["Map φ(x)", `x mod ${k}`],
        ["ker(φ)", `{${kernel.join(", ")}} (size ${kernel.length})`, "var(--alg-ink-amber)"],
        ["Quotient", `ℤ₁₂ / ker(φ) ≅ ℤ_${k}`, "var(--alg-ink-teal)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "ℤ₁₂ → ℤ₂" },
          { value: "3", label: "ℤ₁₂ → ℤ₃" },
          { value: "4", label: "ℤ₁₂ → ℤ₄" },
          { value: "6", label: "ℤ₁₂ → ℤ₆" },
        ],
        String(k),
        (v) => { k = Number(v); render(); },
      ),
    ]);

    render();
  }

  // 6. UG: Rings Z/nZ — Units vs Zero Divisors
  function mountUnitsZeroDivisors(ctx) {
    const H = helpers();
    const svg = ctx.svg("Modular ring Z/nZ units and zero divisors", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 10;
    let chosen = 4;

    const ringLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      ringLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(ringLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const g = gcd(chosen, n);
      const isUnit = chosen !== 0 && g === 1;
      let inv = null;
      const zeroPartners = [];
      for (let b = 1; b < n; b++) {
        if ((chosen * b) % n === 1) inv = b;
        if (chosen !== 0 && (chosen * b) % n === 0) zeroPartners.push(b);
      }

      // Draw wheel on left [x: 44..340]
      const cx = 186, cy = 200, R = 122;
      const pos = (i) => [cx + R * Math.cos((i / n) * Math.PI * 2 - Math.PI / 2), cy + R * Math.sin((i / n) * Math.PI * 2 - Math.PI / 2)];

      for (let i = 0; i < n; i++) {
        const [nx, ny] = pos(i);
        const unitI = gcd(i, n) === 1 && i !== 0;
        const isSel = i === chosen;
        const isInv = i === inv;
        const isZeroP = zeroPartners.includes(i);

        const fill = isSel ? "#9a3e06" : isInv ? "#0b5d48" : isZeroP ? "#b91c1c" : unitI ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)";
        const ink = isSel || isInv || isZeroP ? "#ffffff" : unitI ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)";

        const btnG = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Inspect ${i} mod ${n}` });
        ctx.shape(btnG, "circle", { cx: nx, cy: ny, r: 19, fill, stroke: isSel ? "#662d04" : "var(--alg-line-strong)", "stroke-width": isSel ? 3 : 1.6 });
        ctx.shape(btnG, "text", { x: nx, y: ny + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: ink, "pointer-events": "none" }, String(i));
        btnG.addEventListener("click", () => { chosen = i; ctx.sfx.pop(); render(); });
      }

      // Right multiplication map for chosen * k mod n
      ctx.shape(ringLayer, "rect", { x: 356, y: 48, width: 236, height: 304, rx: 16, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(ringLayer, "text", { x: 474, y: 78, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, `Multiples of ${chosen} mod ${n}`);

      for (let k = 0; k < n; k++) {
        const prod = (chosen * k) % n;
        const y = 104 + k * 23;
        ctx.shape(ringLayer, "text", {
          x: 474,
          y,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": prod === 1 || (prod === 0 && k > 0) ? 900 : 700,
          fill: prod === 1 ? "var(--alg-ink-teal)" : prod === 0 && k > 0 ? "var(--alg-ink-crimson)" : "var(--alg-ink)",
        }, `${chosen} × ${k} ≡ ${prod}${prod === 1 ? "  (Unit!)" : prod === 0 && k > 0 ? "  (Zero!)" : ""}`);
      }

      ctx.status(
        chosen === 0
          ? "0 is the additive identity (never invertible)."
          : isUnit
            ? `🌟 ${chosen} is a UNIT in ℤ/${n}ℤ! ${chosen} × ${inv} ≡ 1 (mod ${n})`
            : `⚠️ ${chosen} is a ZERO DIVISOR! ${chosen} × ${zeroPartners[0]} ≡ 0 (mod ${n})`,
        isUnit ? "good" : "warn",
      );
      H.addReadout(ctx, [
        ["Ring", `ℤ/${n}ℤ`],
        ["Element Role", chosen === 0 ? "Zero" : isUnit ? `Unit (${chosen}⁻¹ = ${inv})` : "Zero Divisor", isUnit ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
        ["Euler φ(n)", `${Array.from({ length: n }, (_, i) => i).filter((i) => i > 0 && gcd(i, n) === 1).length} units`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "8", label: "ℤ/8ℤ" },
          { value: "9", label: "ℤ/9ℤ" },
          { value: "10", label: "ℤ/10ℤ" },
          { value: "12", label: "ℤ/12ℤ" },
        ],
        String(n),
        (v) => { n = Number(v); chosen = chosen % n; render(); },
      ),
    ]);

    render();
  }

  // 7. UG: Field Extension Q(sqrt(2))
  function mountFieldExtensionQSqrt2(ctx) {
    const H = helpers();
    const svg = ctx.svg("Field extension Q(sqrt 2) norm and conjugate inverse", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 3;
    let b = 2;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 204;
    const oy = 200;
    const step = 36;
    const toPx = (u, v) => [ox + u * step, oy - v * step];

    const zHandle = ctx.handle(handleLayer, ...toPx(a, b), {
      color: "#0f6e56",
      r: 13,
      hitR: 25,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag (a, b) in Q(sqrt 2)" },
      onDrag: {
        onMove: (px, py) => {
          const na = clamp(Math.round((px - ox) / step), -3, 3);
          const nb = clamp(Math.round((oy - py) / step), -3, 3);
          if (na !== a || nb !== b) {
            a = na;
            b = nb;
            if (Math.abs(a * a - 2 * b * b) === 1) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Left grid a vs b
      ctx.shape(sceneLayer, "rect", { x: 46, y: 48, width: 316, height: 304, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "line", { x1: 60, y1: oy, x2: 348, y2: oy, stroke: "var(--alg-line-strong)" });
      ctx.shape(sceneLayer, "line", { x1: ox, y1: 62, x2: ox, y2: 338, stroke: "var(--alg-line-strong)" });

      // Asymptotes a = ±sqrt(2)*b where N = 0 (only 0,0 in Z!)
      ctx.shape(sceneLayer, "line", { x1: ox - 3 * Math.SQRT2 * step, y1: oy - 3 * step, x2: ox + 3 * Math.SQRT2 * step, y2: oy + 3 * step, stroke: "var(--alg-muted)", "stroke-dasharray": "4 4", opacity: 0.55 });
      ctx.shape(sceneLayer, "line", { x1: ox - 3 * Math.SQRT2 * step, y1: oy + 3 * step, x2: ox + 3 * Math.SQRT2 * step, y2: oy - 3 * step, stroke: "var(--alg-muted)", "stroke-dasharray": "4 4", opacity: 0.55 });

      for (let u = -3; u <= 3; u++) {
        for (let v = -3; v <= 3; v++) {
          const [px, py] = toPx(u, v);
          const isUnit = Math.abs(u * u - 2 * v * v) === 1;
          ctx.shape(sceneLayer, "circle", { cx: px, cy: py, r: isUnit ? 5.5 : 3, fill: isUnit ? "#d97706" : "var(--alg-line-strong)" });
        }
      }

      // Conjugate point (a, -b)
      const [cx, cy] = toPx(a, -b);
      ctx.shape(sceneLayer, "circle", { cx, cy, r: 8, fill: "#5b21b6", stroke: "#fff", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: cx + 14, y: cy + 4, "font-size": 12, "font-weight": 800, fill: "var(--alg-ink-violet)" }, "ᾱ");

      H.moveHandle(zHandle, ...toPx(a, b));

      // Right info panel
      const norm = a * a - 2 * b * b;
      const val = a + b * Math.SQRT2;
      ctx.shape(sceneLayer, "rect", { x: 382, y: 48, width: 212, height: 304, rx: 16, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 488, y: 80, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, `α = ${a} ${b >= 0 ? "+" : "−"} ${Math.abs(b)}√2`);
      ctx.shape(sceneLayer, "text", { x: 488, y: 110, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-violet)" }, `ᾱ = ${a} ${-b >= 0 ? "+" : "−"} ${Math.abs(b)}√2`);
      ctx.shape(sceneLayer, "line", { x1: 404, y1: 132, x2: 572, y2: 132, stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 488, y: 166, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--alg-ink)" }, `Norm N(α) = α·ᾱ`);
      ctx.shape(sceneLayer, "text", { x: 488, y: 196, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: norm === 0 ? "var(--alg-ink-crimson)" : "var(--alg-ink-teal)" }, `${a}² − 2(${b})² = ${norm}`);

      const invStr = norm === 0 ? "Undefined (0)" : `(${a} ${-b >= 0 ? "+" : "−"} ${Math.abs(b)}√2) / ${norm}`;
      ctx.shape(sceneLayer, "text", { x: 488, y: 244, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-muted)" }, "Multiplicative Inverse α⁻¹:");
      ctx.shape(sceneLayer, "text", { x: 488, y: 274, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--alg-ink-blue)" }, invStr);
      ctx.shape(sceneLayer, "text", { x: 488, y: 320, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--alg-ink-amber)" }, Math.abs(norm) === 1 ? "🌟 Pell Unit in ℤ[√2]!" : `≈ ${fmt(val, 4)}`);

      ctx.status(norm === 0 ? "α = 0 has no inverse — every other a + b√2 is invertible via ᾱ / N(α)!" : `Conjugate ᾱ clears √2 from the denominator: α⁻¹ = ${invStr}`);
      H.addReadout(ctx, [
        ["Element α", `${a} ${b >= 0 ? "+" : "−"} ${Math.abs(b)}√2`],
        ["Field Norm", `a² − 2b² = ${norm}`, Math.abs(norm) === 1 ? "var(--alg-ink-amber)" : "var(--alg-ink-teal)"],
        ["Inverse α⁻¹", invStr, "var(--alg-ink-blue)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Unit 1 + √2", () => { a = 1; b = 1; ctx.sfx.win(); render(); }, { className: "alg-btn-amber" }),
      ctx.btn("Unit 3 + 2√2", () => { a = 3; b = 2; ctx.sfx.win(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Element 2 + √2", () => { a = 2; b = 1; ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 8. UG: Quaternion Group Q_8
  function mountQuaternionGroupQ8(ctx) {
    const H = helpers();
    const svg = ctx.svg("Quaternion group Q8 multiplication and basis cycle", "0 0 640 400");
    ctx.stage.append(svg);

    // Elements: 0:"1", 1:"-1", 2:"i", 3:"-i", 4:"j", 5:"-j", 6:"k", 7:"-k"
    const names = ["1", "−1", "i", "−i", "j", "−j", "k", "−k"];
    const baseMult = {
      "1": { "1": "1", "i": "i", "j": "j", "k": "k" },
      "i": { "1": "i", "i": "-1", "j": "k", "k": "-j" },
      "j": { "1": "j", "i": "-k", "j": "-1", "k": "i" },
      "k": { "1": "k", "i": "j", "j": "-i", "k": "-1" },
    };
    function multQ(a, b) {
      const sA = a.startsWith("-") ? -1 : 1;
      const sB = b.startsWith("-") ? -1 : 1;
      const kA = a.replace("-", "");
      const kB = b.replace("-", "");
      const res = baseMult[kA][kB];
      const sR = res.startsWith("-") ? -1 : 1;
      const kR = res.replace("-", "");
      const sign = sA * sB * sR;
      return (sign < 0 ? "-" : "") + kR;
    }

    let stateQ = "i";
    let lastOp = "1";

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function applyLeft(q) {
      lastOp = q;
      stateQ = multQ(q, stateQ);
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Left cycle triangle i -> j -> k (Hamilton circle)
      const tri = [
        { q: "i", x: 186, y: 102, col: "#0b5d48" },
        { q: "j", x: 288, y: 264, col: "#035c8d" },
        { q: "k", x: 84, y: 264, col: "#5b21b6" },
      ];
      ctx.shape(sceneLayer, "circle", { cx: 186, cy: 204, r: 94, fill: "none", stroke: "var(--alg-line-strong)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(sceneLayer, "text", { x: 186, y: 196, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "var(--alg-ink-amber)" }, stateQ.replace("-", "−"));
      ctx.shape(sceneLayer, "text", { x: 186, y: 222, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--alg-muted)" }, "Current State");

      for (const node of tri) {
        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Multiply on left by ${node.q}` });
        ctx.shape(g, "circle", { cx: node.x, cy: node.y, r: 26, fill: node.col, stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: node.x, y: node.y + 7, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "#fff", "pointer-events": "none" }, node.q);
        g.addEventListener("click", () => applyLeft(node.q));
      }

      // Right: all 8 elements grid clickable
      const gridQ = ["1", "-1", "i", "-i", "j", "-j", "k", "-k"];
      ctx.shape(sceneLayer, "text", { x: 472, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, "Tap q to compute q · state");
      gridQ.forEach((q, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = 376 + col * 102;
        const by = 88 + row * 64;
        const isCur = q === stateQ;
        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Left multiply by ${q}` });
        ctx.shape(g, "rect", { x: bx, y: by, width: 90, height: 50, rx: 12, fill: isCur ? "var(--alg-amber-bg)" : "var(--surface-lowest)", stroke: isCur ? "#d97706" : "var(--alg-line-strong)", "stroke-width": isCur ? 2.6 : 1.6 });
        ctx.shape(g, "text", { x: bx + 45, y: by + 31, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: isCur ? "var(--alg-amber-fg)" : "var(--alg-ink)", "pointer-events": "none" }, q.replace("-", "−"));
        g.addEventListener("click", () => applyLeft(q));
      });

      ctx.status(`Applied ${lastOp.replace("-", "−")} on left → state = ${stateQ.replace("-", "−")} (i² = j² = k² = ijk = −1)`);
      H.addReadout(ctx, [
        ["State", stateQ.replace("-", "−"), "var(--alg-ink-amber)"],
        ["Non-Abelian", "ij = k,  ji = −k", "var(--alg-ink-violet)"],
        ["Group Order", "|Q₈| = 8"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("i × j (= k)", () => { stateQ = "j"; applyLeft("i"); }, { className: "alg-btn-mint" }),
      ctx.btn("j × i (= −k)", () => { stateQ = "i"; applyLeft("j"); }, { className: "alg-btn-sky" }),
      ctx.btn("Reset 1", () => { stateQ = "1"; lastOp = "1"; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 9. UG: Euclidean Algorithm & Bézout Ideals
  function mountEuclideanDomainBezout(ctx) {
    const H = helpers();
    const svg = ctx.svg("Euclidean algorithm rectangle tiling and Bezout identity", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 15;
    let b = 9;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 84;
    const oy = 64;
    const scale = 18; // max 22x14 -> [84..480] x [64..316]

    const sizeHandle = ctx.handle(handleLayer, ox + a * scale, oy + b * scale, {
      color: "#d97706",
      r: 13,
      hitR: 25,
      label: "(a,b)",
      pulse: true,
      attrs: { "aria-label": "Drag rectangle corner (a, b)" },
      onDrag: {
        onMove: (px, py) => {
          const na = clamp(Math.round((px - ox) / scale), 2, 22);
          const nb = clamp(Math.round((py - oy) / scale), 2, 14);
          if (na !== a || nb !== b) {
            a = na;
            b = nb;
            if (gcd(a, b) === 1) ctx.sfx.chime();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Tile a x b rectangle greedily with squares!
      let rx = ox, ry = oy;
      let rw = a, rh = b;
      const cols = ["var(--alg-mint-bg)", "var(--alg-sky-bg)", "var(--alg-amber-bg)", "var(--alg-violet-bg)"];
      const strokes = ["#0f6e56", "#0284c7", "#d97706", "#6d28d9"];
      let step = 0;

      while (rw > 0 && rh > 0 && step < 18) {
        const s = Math.min(rw, rh);
        const sPx = s * scale;
        ctx.shape(sceneLayer, "rect", {
          x: rx,
          y: ry,
          width: sPx,
          height: sPx,
          rx: 4,
          fill: cols[step % cols.length],
          stroke: strokes[step % strokes.length],
          "stroke-width": 2,
        });
        if (sPx >= 28) {
          ctx.shape(sceneLayer, "text", { x: rx + sPx / 2, y: ry + sPx / 2 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink)" }, `${s}×${s}`);
        }
        if (rw >= rh) {
          rx += sPx;
          rw -= s;
        } else {
          ry += sPx;
          rh -= s;
        }
        step++;
      }

      const bz = extGcd(a, b);
      C.callout(ctx, sceneLayer, 320, 348, `Bézout Identity: (${a})·(${bz.x}) + (${b})·(${bz.y}) = ${bz.g} = gcd(${a}, ${b})`, {
        bg: bz.g === 1 ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)",
        color: bz.g === 1 ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)",
        stroke: bz.g === 1 ? "#0f6e56" : "#d97706",
        fontSize: 13,
      });

      H.moveHandle(sizeHandle, ox + a * scale, oy + b * scale);

      ctx.status(`Smallest square tile ${bz.g}×${bz.g} measures both ${a} and ${b} — proving (a, b) = (${bz.g}) in ℤ!`);
      H.addReadout(ctx, [
        ["Dimensions", `a = ${a}, b = ${b}`],
        ["gcd(a, b)", String(bz.g), "var(--alg-ink-teal)"],
        ["Bézout Pair (x, y)", `(${bz.x}, ${bz.y})`, "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Coprime (13, 8)", () => { a = 13; b = 8; ctx.sfx.chime(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Common Factor (18, 12)", () => { a = 18; b = 12; ctx.sfx.pop(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "dihedral-d4",
      tier: "ug",
      icon: "💠",
      title: "Dihedral Group D₄ Square",
      prompt: "Rotate and flip the symmetry tile — watch the Cayley table light up!",
      speech: {
        en: "Rotate and flip a square, and discover why order matters in non-abelian symmetry!",
        fr: "Tourne et retourne le carré pour explorer sa table de Cayley non commutative !",
        zh: "旋转和翻转正方形，在凯莱乘法表中发现不可交换的对称群！",
        yue: "旋轉同翻轉正方形，喺凱萊表入面發現次序會影響結果嘅對稱群！",
      },
      biggerIdea: {
        summary: "A square has 8 rigid symmetries (4 rotations + 4 reflections) forming the dihedral group D₄. Notice rotating then flipping differs from flipping then rotating!",
        formula: "r⁴ = e,   H² = e,   H·r = r⁻¹·H",
        note: "Tap any colored corner or use the control buttons to compose symmetries.",
      },
      mount: (ctx) => mountDihedralD4(helpers().wrapCtx(ctx)),
    },
    {
      id: "cyclic-groups-generators",
      tier: "ug",
      icon: "⭐",
      title: "Cyclic Groups & Generators",
      prompt: "Tap any number g on the clock to trace ⟨g⟩ and discover which elements generate all of ℤₙ!",
      speech: {
        en: "Tap a step size on the modular clock and watch whether it visits every hour before returning to zero!",
        fr: "Choisis un pas sur l'horloge modulaire pour voir s'il visite tous les éléments du groupe cyclique !",
        zh: "点击模时钟上的任意元素 g，看它生成的多角星能否遍历整个循环群！",
        yue: "撳模時鐘上任何數字 g，睇下佢跳出嚟嘅多角星可唔可以行勻成個循環群！",
      },
      biggerIdea: {
        summary: "An element g in ℤ/nℤ generates the entire group if and only if gcd(g, n) = 1. Otherwise its orbit closes early into a subgroup of order n / gcd(g, n).",
        formula: "|⟨g⟩| = n / gcd(g, n),   ⟨g⟩ = ℤₙ  ⇔  gcd(g, n) = 1",
        note: "In ℤ₁₂, only {1, 5, 7, 11} draw full 12-point stars.",
      },
      mount: (ctx) => mountCyclicGroupsGenerators(helpers().wrapCtx(ctx)),
    },
    {
      id: "symmetric-group-s3-braids",
      tier: "ug",
      icon: "🪢",
      title: "Symmetric Group S₃ & Parity",
      prompt: "Swap the three strands to build every permutation in S₃ and inspect its cycle sign!",
      speech: {
        en: "Cross the three ribbons with swaps and watch every permutation break into cycles and parity!",
        fr: "Croise les trois rubans par des transpositions et observe la décomposition en cycles !",
        zh: "交换三条彩带的位置构造对称群 S₃ 的元素，并分解成不相交轮换与奇偶性！",
        yue: "交換三條絲帶嘅位置砌出對稱群 S₃，睇清輪換分解同奇偶號！",
      },
      biggerIdea: {
        summary: "Every permutation factors uniquely into disjoint cycles. Every 2-cycle flips parity (+1 ↔ −1), giving the alternating subgroup A₃ of even permutations.",
        formula: "|S₃| = 3! = 6,   sgn(σ) = (−1)^{transpositions}",
        note: "Try composing Swap (1 2) followed by Swap (2 3) to see a 3-cycle appear.",
      },
      mount: (ctx) => mountSymmetricGroupS3(helpers().wrapCtx(ctx)),
    },
    {
      id: "lagrange-coset-partitions",
      tier: "ug",
      icon: "🧱",
      title: "Cosets & Lagrange's Theorem",
      prompt: "Pick a subgroup H ≤ ℤ₁₂ and tap elements to see cosets tile the group in equal rows!",
      speech: {
        en: "Every coset has the exact same size as subgroup H, proving |H| always divides |G|!",
        fr: "Chaque classe à gauche a la même taille que H, ce qui prouve le théorème de Lagrange !",
        zh: "每个陪集都与子群 H 一样大，把群整齐铺满，这就是拉格朗日定理！",
        yue: "每個陪集都同子群 H 一樣大，將成個群整齊鋪滿，證明子群階數一定整除群階數！",
      },
      biggerIdea: {
        summary: "Cosets g + H are either identical or completely disjoint, and each one is in bijection with H itself. Therefore |G| = |H| · [G : H].",
        formula: "|G| = |H| · [G : H]  ⇒  |H| divides |G|",
        note: "Switch between subgroups of size 6, 4, 3, and 2 inside ℤ₁₂.",
      },
      mount: (ctx) => mountLagrangeCosetPartitions(helpers().wrapCtx(ctx)),
    },
    {
      id: "group-homomorphism-kernel",
      tier: "ug",
      icon: "🎯",
      title: "Homomorphisms & Kernel",
      prompt: "Tap any element on ℤ₁₂ to see its coset fiber collapse onto ℤ_k via φ(x) = x mod k!",
      speech: {
        en: "A homomorphism groups every element that maps to zero into the kernel, collapsing fibers cleanly!",
        fr: "Un morphisme rassemble dans son noyau tous les éléments envoyés sur zéro !",
        zh: "群同态把落到单位元的核折叠成一个点，剩下的商群恰好同构于像群！",
        yue: "群同態將去到零嘅元素收埋入核，商群就啱啱好同構於像群！",
      },
      biggerIdea: {
        summary: "The First Isomorphism Theorem says collapsing ker(φ) turns the domain G into an exact mirror image of φ(G).",
        formula: "G / ker(φ) ≅ Im(φ)",
        note: "Watch the orange kernel elements all land on 0 in ℤ_k.",
      },
      mount: (ctx) => mountGroupHomomorphismKernel(helpers().wrapCtx(ctx)),
    },
    {
      id: "rsa-euler-totient-ring",
      tier: "ug",
      icon: "💍",
      title: "Rings ℤ/nℤ: Units & Divisors",
      prompt: "Tap numbers on the modular ring to separate invertible units from zero divisors!",
      speech: {
        en: "In a composite ring like mod ten, some nonzero numbers multiply straight to zero instead of having an inverse!",
        fr: "Dans un anneau comme modulo dix, certains éléments non nuls sont des diviseurs de zéro sans inverse !",
        zh: "在合数模剩余类环中，与模互素的元素构成乘法单位群，其余非零元素则是零因子！",
        yue: "喺合數模剩餘環入面，互質嘅數有乘法逆元，其餘非零數會變成零因子！",
      },
      biggerIdea: {
        summary: "In ℤ/nℤ, an element a has a multiplicative inverse if and only if gcd(a, n) = 1. Otherwise a is a zero divisor with a·b ≡ 0 (mod n) for some b ≠ 0.",
        formula: "U(ℤ/nℤ) = { a ∈ ℤ/nℤ : gcd(a, n) = 1 },   |U(n)| = φ(n)",
        note: "Compare 3 (unit) vs 4 (zero divisor) in ℤ/10ℤ.",
      },
      mount: (ctx) => mountUnitsZeroDivisors(helpers().wrapCtx(ctx)),
    },
    {
      id: "field-extension-q-sqrt2",
      tier: "ug",
      icon: "🔷",
      title: "Field Extension ℚ(√2)",
      prompt: "Drag α = a + b√2 across the grid to inspect its conjugate ᾱ, norm a² − 2b², and exact inverse!",
      speech: {
        en: "Adjoin square root of two to the rationals and use conjugates to divide any nonzero element!",
        fr: "Ajoute racine de deux aux rationnels et utilise le conjugué pour calculer chaque inverse !",
        zh: "把根号二添加到有理数域中，利用共轭与范数求任意非零元素的乘法逆元！",
        yue: "將開方二加入有理數域，用共軛同範數計出每個非零元素嘅乘法逆元！",
      },
      biggerIdea: {
        summary: "Because √2 is irrational, a² − 2b² = 0 only when a = b = 0. Multiplying numerator and denominator by the conjugate a − b√2 turns every nonzero α into a clean element of ℚ(√2).",
        formula: "(a + b√2)⁻¹ = (a − b√2) / (a² − 2b²)",
        note: "Gold dots mark Pell units where |a² − 2b²| = 1, giving integer inverses!",
      },
      mount: (ctx) => mountFieldExtensionQSqrt2(helpers().wrapCtx(ctx)),
    },
    {
      id: "quaternion-group-q8",
      tier: "ug",
      icon: "🌀",
      title: "Quaternion Group Q₈",
      prompt: "Tap i, j, k or any of the 8 quaternions to multiply on the left and test ij = k vs ji = −k!",
      speech: {
        en: "Explore Hamilton's quaternions where i squared, j squared, and k squared all equal minus one!",
        fr: "Explore les quaternions d'Hamilton où i², j² et k² valent tous moins un !",
        zh: "探索哈密顿四元数群 Q₈，体验非交换的 i·j = k 与 j·i = −k！",
        yue: "探索哈密頓四元數群 Q₈，試下 i·j = k 同 j·i = −k 點樣唔可交換！",
      },
      biggerIdea: {
        summary: "Q₈ is a famous non-abelian group of order 8 whose every subgroup is normal. Quaternions power smooth 3D rotations in aerospace and computer graphics.",
        formula: "i² = j² = k² = i·j·k = −1",
        note: "Use the i × j and j × i preset buttons to watch signs flip.",
      },
      mount: (ctx) => mountQuaternionGroupQ8(helpers().wrapCtx(ctx)),
    },
    {
      id: "euclidean-domain-bezout",
      tier: "ug",
      icon: "📐",
      title: "Euclid & Bézout Ideals",
      prompt: "Drag corner (a, b) to tile the rectangle with squares down to gcd(a, b) and find ax + by = gcd!",
      speech: {
        en: "Tile any rectangle with the largest squares that fit, and the tiniest tile gives the greatest common divisor!",
        fr: "Pave le rectangle de carrés successifs pour découvrir le PGCD et les coefficients de Bézout !",
        zh: "用正方形不断铺满矩形，最后留下的最小正方形边长正是最大公因数，还能反推出裴蜀系数！",
        yue: "用正方形不斷鋪滿長方形，最後剩低最細正方形就係最大公因數，仲計得出裴蜀係數！",
      },
      biggerIdea: {
        summary: "In any Euclidean domain (like ℤ or F[x]), repeated division with remainder proves every ideal (a, b) is principal: (a, b) = (gcd(a, b)).",
        formula: "a·x + b·y = gcd(a, b)",
        note: "Try Coprime (13, 8) to watch Fibonacci dimensions step all the way down to 1×1!",
      },
      mount: (ctx) => mountEuclideanDomainBezout(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("algebra", "u5-groups-rings-fields", chapters);
})();
