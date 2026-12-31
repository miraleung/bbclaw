/* Unit 7 · Euclidean Domains, Hensel, FFT & Reed-Solomon (PhD, 8 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.LongDivShared;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, panelBox, makeClickable, gcd, modInv, modPowBig, fmtComplex } = H;

  // 7.1 Original Ch.11: Continued Fractions — preserved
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

      ctx.shape(tileLayer, "rect", { x: 34, y: 34, width: 316, height: 328, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });

      const wRatio = tgt.val;
      const drawW = 264;
      const drawH = Math.min(256, drawW / wRatio);
      const ox = 60;
      const oy = 68 + (256 - drawH) / 2;
      ctx.shape(tileLayer, "rect", { x: ox, y: oy, width: drawW, height: drawH, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2 });

      let rx = ox, ry = oy, rw = drawW, rh = drawH;
      for (let i = 0; i < Math.min(depth, tgt.cf.length); i++) {
        const count = Math.min(tgt.cf[i], 8);
        const col = palette[i % palette.length];
        for (let s = 0; s < count; s++) {
          const side = Math.min(rw, rh);
          if (side < 1.5) break;
          ctx.shape(tileLayer, "rect", { x: rx, y: ry, width: side, height: side, fill: col, stroke: "#0f172a", "stroke-width": 1.1 });
          if (rw >= rh) { rx += side; rw -= side; }
          else { ry += side; rh -= side; }
        }
      }

      ctx.shape(zoomLayer, "rect", { x: 366, y: 34, width: 240, height: 328, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(zoomLayer, "text", { x: 486, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `${tgt.name} ≈ [${tgt.cf.slice(0, depth).join("; ")}]`);
      const midX = 486;
      ctx.shape(zoomLayer, "line", { x1: midX, y1: 76, x2: midX, y2: 336, stroke: "#10b981", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      convs.forEach((c, idx) => {
        const err = c.p / c.q - tgt.val;
        const y = 94 + idx * 38;
        const dx = clamp(Math.sign(err) * Math.min(82, Math.log10(Math.abs(err) * 1e5 + 1) * 16), -82, 82);
        ctx.shape(zoomLayer, "line", { x1: midX, y1: y, x2: midX + dx, y2: y, stroke: err < 0 ? "#0284c7" : "#d97706", "stroke-width": 3 });
        ctx.shape(zoomLayer, "circle", { cx: midX + dx, cy: y, r: 6, fill: err < 0 ? "#0284c7" : "#d97706" });
        ctx.shape(zoomLayer, "text", { x: err < 0 ? midX + 8 : midX - 8, y: y + 4, "text-anchor": err < 0 ? "start" : "end", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `${c.p}/${c.q}`);
      });

      const err = Math.abs(last.p / last.q - tgt.val);
      ctx.status(`Convergent ${last.p}/${last.q} = ${(last.p / last.q).toFixed(6)} · Err=${err.toExponential(1)}`, err < 1e-3 ? "good" : "");
      addReadout(ctx, [
        ["Target α", `${tgt.name} (${tgt.val.toFixed(6)})`],
        ["CF Terms", `[${tgt.cf.slice(0, depth).join("; ")}]`],
        ["Convergent", `${last.p} / ${last.q}`, "var(--ld-mint-ink)"],
        ["|α − p/q|", err.toExponential(2), "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, targets.map((t, idx) => ctx.btn(t.name, () => { tIdx = idx; depth = Math.min(3, t.cf.length); ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Unfold Next aₙ", () => { depth = Math.min(targets[tIdx].cf.length, depth + 1); if (depth === targets[tIdx].cf.length) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺ Depth 1", () => { depth = 1; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 7.2 Original Ch.13: Fermat Cycles, Totient & Toy RSA — preserved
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
    let rsaStage = 0;

    const svg = ctx.svg("Fermat modular power wheel and toy RSA lockbox", "0 0 640 400");
    ctx.stage.append(svg);
    const wheelLayer = ctx.shape(svg, "g", {});
    const rsaLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 98, trackX1 = 330, trackY = 354;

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
          if (next !== m) { m = next; rsaStage = 0; ctx.sfx.pop(); render(); }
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

      ctx.shape(wheelLayer, "rect", { x: 26, y: 26, width: 332, height: 348, rx: 20, fill: "var(--ld-svg-panel)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(wheelLayer, "text", { x: 192, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Fermat Wheel: m^k mod p (p = ${p})`);

      const cx = 192, cy = 176, rad = 92;
      const coords = Array.from({ length: p }, (_, r) => {
        const ang = (r / p) * 2 * Math.PI - Math.PI / 2;
        return [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
      });

      const orbit = [];
      for (let step = 1; step <= k; step++) orbit.push(modPowBig(m, step, p));

      let prevCoord = coords[1];
      for (let i = 0; i < orbit.length; i++) {
        const nextCoord = coords[orbit[i]];
        if (prevCoord[0] !== nextCoord[0] || prevCoord[1] !== nextCoord[1]) {
          ctx.shape(wheelLayer, "line", { x1: prevCoord[0], y1: prevCoord[1], x2: nextCoord[0], y2: nextCoord[1], stroke: "var(--ld-svg-orbit)", "stroke-width": i === orbit.length - 1 ? 3.4 : 2.2, opacity: i === orbit.length - 1 ? 1 : 0.65 });
        }
        prevCoord = nextCoord;
      }

      const currentVal = orbit[orbit.length - 1];
      const fermatSnap = coprimeP && k === p - 1 && currentVal === 1;

      ctx.shape(wheelLayer, "circle", { cx, cy, r: 42, fill: fermatSnap ? "var(--ld-svg-prime-bg)" : "var(--ld-svg-card)", stroke: fermatSnap ? "var(--ld-svg-prime-stroke)" : "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(wheelLayer, "text", { x: cx, y: cy - 4, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: fermatSnap ? "var(--ld-svg-prime-ink)" : "var(--ink)" }, `${m}^${k} mod ${p}`);
      ctx.shape(wheelLayer, "text", { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: fermatSnap ? "var(--ld-svg-prime-ink)" : "var(--ld-svg-accent-ink)" }, `≡ ${currentVal}`);

      coords.forEach(([nx, ny], r) => {
        const isCurrent = r === currentVal;
        const isOne = r === 1;
        const nodeG = ctx.shape(wheelLayer, "g", { class: "ld-clickable" });
        ctx.shape(nodeG, "circle", {
          cx: nx,
          cy: ny,
          r: isCurrent ? 22 : 18,
          fill: isCurrent ? "var(--ld-svg-wheel-active)" : isOne && coprimeP ? "var(--ld-svg-comp-bg)" : "var(--ld-svg-wheel-node)",
          stroke: isCurrent ? "var(--ink)" : isOne ? "var(--ld-svg-comp-stroke)" : "var(--line-strong)",
          "stroke-width": isCurrent ? 2.6 : 1.6,
        });
        ctx.shape(nodeG, "text", { x: nx, y: ny + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: isCurrent ? "var(--ld-svg-wheel-active-ink)" : isOne && coprimeP ? "var(--ld-svg-comp-ink)" : "var(--ink)" }, String(r));
        makeClickable(nodeG, `Set message m to ${r}`, () => {
          const cand = r < 2 ? r + p : r;
          if (cand >= 2 && cand < n) { m = cand; rsaStage = 0; ctx.sfx.pop(); render(); }
        });
      });

      ctx.shape(wheelLayer, "text", { x: 192, y: 312, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: coprimeP ? (fermatSnap ? "var(--ld-svg-prime-ink)" : "var(--muted)") : "var(--ld-svg-warn-ink)" },
        coprimeP ? (fermatSnap ? `✓ Fermat snap! ${m}^${p - 1} ≡ 1 (mod ${p})` : `Step k → ${p - 1} to snap back to 1 (mod ${p})`) : `m=${m} is divisible by p=${p}`);

      ctx.shape(wheelLayer, "text", { x: 38, y: 358, "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `m=${m}`);
      ctx.shape(wheelLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      const hx = trackX0 + ((m - 2) / Math.max(1, n - 3)) * (trackX1 - trackX0);
      moveHandle(mHandle, hx, trackY);

      ctx.shape(rsaLayer, "rect", { x: 370, y: 26, width: 244, height: 348, rx: 20, fill: "var(--ld-svg-panel)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(rsaLayer, "text", { x: 492, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Toy RSA & Totient φ(n)");

      ctx.shape(rsaLayer, "rect", { x: 386, y: 64, width: 212, height: 74, rx: 14, fill: "var(--ld-svg-card)", stroke: "var(--line)", "stroke-width": 1.4 });
      ctx.shape(rsaLayer, "text", { x: 492, y: 86, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ld-svg-sky-ink)" }, `p=${p}, q=${q}  →  n = ${n}`);
      ctx.shape(rsaLayer, "text", { x: 492, y: 106, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ld-svg-violet-ink)" }, `φ(n) = (${p}−1)(${q}−1) = ${phi}`);
      ctx.shape(rsaLayer, "text", { x: 492, y: 126, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, `e=${e}, d=${d} (ed ≡ ${(e * d) % phi} mod ${phi})`);

      const cipher = modPowBig(m, e, n);
      const plain = modPowBig(cipher, d, n);
      const eulerVal = modPowBig(m, phi, n);

      ctx.shape(rsaLayer, "rect", { x: 386, y: 150, width: 212, height: 54, rx: 14, fill: "var(--ld-svg-card)", stroke: "var(--ld-svg-accent-ink)", "stroke-width": 1.8 });
      ctx.shape(rsaLayer, "text", { x: 492, y: 172, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `1. Message m = ${m}`);
      ctx.shape(rsaLayer, "text", { x: 492, y: 192, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--muted)" }, coprimeN ? `m^φ(n) = ${m}^${phi} ≡ ${eulerVal} (mod ${n})` : `gcd(${m}, ${n}) = ${gcd(m, n)} > 1`);

      ctx.shape(rsaLayer, "rect", { x: 386, y: 216, width: 212, height: 58, rx: 14, fill: rsaStage >= 1 ? "var(--ld-svg-comp-bg)" : "var(--ld-svg-card)", stroke: rsaStage >= 1 ? "var(--ld-svg-comp-stroke)" : "var(--line)", "stroke-width": rsaStage >= 1 ? 2 : 1.4 });
      ctx.shape(rsaLayer, "text", { x: 492, y: 239, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: rsaStage >= 1 ? "var(--ld-svg-comp-ink)" : "var(--ink)" }, `2. Encrypt: c = m^e mod n`);
      ctx.shape(rsaLayer, "text", { x: 492, y: 260, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: rsaStage >= 1 ? "var(--ld-svg-comp-ink)" : "var(--muted)" }, rsaStage >= 1 ? `🔒 ${m}^${e} mod ${n} = ${cipher}` : `Tap 🔒 Encrypt to lock`);

      ctx.shape(rsaLayer, "rect", { x: 386, y: 286, width: 212, height: 62, rx: 14, fill: rsaStage >= 2 ? "var(--ld-svg-prime-bg)" : "var(--ld-svg-card)", stroke: rsaStage >= 2 ? "var(--ld-svg-prime-stroke)" : "var(--line)", "stroke-width": rsaStage >= 2 ? 2.2 : 1.4 });
      ctx.shape(rsaLayer, "text", { x: 492, y: 309, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: rsaStage >= 2 ? "var(--ld-svg-prime-ink)" : "var(--ink)" }, `3. Decrypt: c^d mod n`);
      ctx.shape(rsaLayer, "text", { x: 492, y: 332, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: rsaStage >= 2 ? "var(--ld-svg-prime-ink)" : "var(--muted)" }, rsaStage >= 2 ? `🔓 ${cipher}^${d} mod ${n} = ${plain} ✓` : `Tap 🔓 Decrypt to unlock`);

      ctx.status(rsaStage >= 2 ? `🌟 Unlocked! (${m}^${e})^${d} ≡ ${plain} (mod ${n})!` : fermatSnap ? `🌟 Fermat snap: ${m}^${p - 1} ≡ 1 (mod ${p}).` : `Drag m, step k mod ${p}, or test Toy RSA.`, rsaStage >= 2 || fermatSnap ? "good" : "");
      addReadout(ctx, [
        ["Primes (p,q)", `(${p},${q}) · n=${n}, φ=${phi}`],
        [`${m}^${k} mod ${p}`, String(currentVal), "var(--accent)"],
        ["Cipher c", rsaStage >= 1 ? `${cipher} (mod ${n})` : "Ready"],
        ["Recovered", rsaStage >= 2 ? `${plain} (= m)` : "…"],
      ]);
    }

    ctrlRow(ctx, primePairs.map((item, idx) => ctx.btn(`(${item.p}, ${item.q})`, () => { pairIdx = idx; m = clamp(m, 2, item.p * item.q - 1); k = 1; rsaStage = 0; ctx.sfx.pop(); render(); }, { className: idx % 3 === 0 ? "ld-btn-sky" : idx % 3 === 1 ? "ld-btn-amber" : "ld-btn-mint" })));
    ctrlRow(ctx, [
      ctx.btn("Step k →", () => { const { p } = primePairs[pairIdx]; k = k >= p - 1 ? 1 : k + 1; if (k === p - 1 && m % p !== 0) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
      ctx.btn("🔒 Encrypt", () => { rsaStage = 1; ctx.sfx.chime(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("🔓 Decrypt", () => { rsaStage = 2; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("↺", () => { k = 1; rsaStage = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset Fermat and RSA" }),
    ]);

    render();
  }

  // 7.3 Euclidean Domains vs PIDs without Euclidean Norm vs Non-UFDs
  function mountEuclideanVsPid(ctx) {
    const rings = [
      {
        id: "ed",
        name: "ℤ[i]",
        status: "Euclidean Domain (ED)",
        ed: true,
        pid: true,
        ufd: true,
        proof: "Universal side divisor: ±1, ±i cover every residue ≤ ½N(β).",
        example: "α = qβ + r with N(r) ≤ ½N(β) always holds!",
      },
      {
        id: "pid-non-ed",
        name: "ℤ[(1+√−19)/2]",
        status: "PID — NOT Euclidean!",
        ed: false,
        pid: true,
        ufd: true,
        proof: "Only units are ±1! No universal side divisors exist (Motzkin 1949).",
        example: "Yet Dedekind-Hasse criterion holds: ∀ a,b, ∃ x,y with 0 < N(ax−by) < N(b)!",
      },
      {
        id: "non-ufd",
        name: "ℤ[√−5]",
        status: "Domain — NOT UFD/PID!",
        ed: false,
        pid: false,
        ufd: false,
        proof: "6 = 2·3 = (1+√−5)(1−√−5) — two distinct irreducible factorizations!",
        example: "Ideal ⟨2, 1+√−5⟩ is NOT principal (no gcd(2, 1+√−5) exists).",
      },
    ];
    let rIdx = 1;

    const svg = ctx.svg("Ring hierarchy Euclidean domain vs PID vs UFD", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const ring = rings[rIdx];
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15.5, "font-weight": 900, fill: "var(--ink)" }, `Algebraic Ring Hierarchy:  ED  ⊂  PID  ⊂  UFD  ⊂  Integral Domains`);

      // Nested chain boxes on left
      const tiers = [
        { label: "UFD (Unique Factorization)", ok: ring.ufd, x: 42, y: 74, w: 274, h: 274, fill: "var(--ld-sky)" },
        { label: "PID (Principal Ideal)", ok: ring.pid, x: 58, y: 112, w: 242, h: 214, fill: "var(--ld-amber)" },
        { label: "ED (Euclidean)", ok: ring.ed, x: 74, y: 150, w: 210, h: 154, fill: "var(--ld-mint)" },
      ];
      tiers.forEach((t) => {
        ctx.shape(layer, "rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 16, fill: t.ok ? t.fill : "var(--surface)", stroke: t.ok ? "#0f6e56" : "var(--line)", "stroke-width": t.ok ? 2.2 : 1.4, opacity: t.ok ? 0.95 : 0.45 });
        ctx.shape(layer, "text", { x: t.x + t.w / 2, y: t.y + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `${t.ok ? "✓" : "✗"} ${t.label}`);
      });
      ctx.shape(layer, "text", { x: 179, y: 236, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--ink)" }, ring.name);

      // Right explanation card
      ctx.shape(layer, "rect", { x: 330, y: 74, width: 264, height: 274, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 462, y: 106, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: ring.ed ? "var(--ld-mint-ink)" : ring.pid ? "var(--ld-amber-ink)" : "var(--ld-red-ink)" }, ring.status);

      const drawLines = (txt, yStart, col) => {
        const words = txt.split(" ");
        let line = "", y = yStart;
        for (const w of words) {
          if ((line + " " + w).length > 32) {
            ctx.shape(layer, "text", { x: 348, y, "font-size": 12.5, "font-weight": 700, fill: col }, line.trim());
            line = w; y += 20;
          } else line += " " + w;
        }
        if (line.trim()) ctx.shape(layer, "text", { x: 348, y, "font-size": 12.5, "font-weight": 700, fill: col }, line.trim());
      };
      drawLines(ring.proof, 146, "var(--ink)");
      drawLines(ring.example, 240, "var(--ld-blue-ink)");

      ctx.status(`${ring.name}: ${ring.status}`, ring.pid ? "good" : "warn");
      addReadout(ctx, [
        ["Ring", ring.name],
        ["ED?", ring.ed ? "Yes" : "No"],
        ["PID?", ring.pid ? "Yes" : "No"],
        ["UFD?", ring.ufd ? "Yes" : "No"],
      ]);
    }

    ctrlRow(ctx, rings.map((r, i) => ctx.btn(r.name, () => { rIdx = i; ctx.sfx.pop(); render(); }, { className: i === 0 ? "ld-btn-mint" : i === 1 ? "ld-btn-amber" : "ld-btn-sky" })));

    render();
  }

  // 7.4 Hensel Lifting mod p^k
  function mountHenselLifting(ctx) {
    // Lift x^2 - 2 ≡ 0 (mod 7^k) starting from r1 = 3, OR x^2 - 1 ≡ 0 (mod 5^k)
    const cases = [
      { label: "x² − 2 (mod 7^k)", a: 2, p: 7, r1: 3 },
      { label: "x² + 1 (mod 5^k)", a: -1, p: 5, r1: 2 },
      { label: "x² − 7 (mod 3^k)", a: 7, p: 3, r1: 1 },
    ];
    let cIdx = 0;
    let kLevel = 1; // 1..4

    const svg = ctx.svg("Hensel lifting p-adic root tower", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function liftTower(a, p, r1, maxK = 4) {
      let r = ((r1 % p) + p) % p;
      let mod = p;
      const levels = [{ k: 1, mod, r, check: (r * r - a) % mod }];
      for (let k = 2; k <= maxK; k++) {
        const nextMod = mod * p;
        const fVal = r * r - a;
        const derivInv = modInv(2 * r, p);
        const t = ((-Math.trunc(fVal / mod) * derivInv) % p + p) % p;
        r = (r + t * mod) % nextMod;
        mod = nextMod;
        levels.push({ k, mod, r, t, check: ((r * r - a) % mod + mod) % mod });
      }
      return levels;
    }

    function render() {
      layer.replaceChildren();
      const cs = cases[cIdx];
      const levels = liftTower(cs.a, cs.p, cs.r1, 4);
      kLevel = clamp(kLevel, 1, 4);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Hensel Lifting: ${cs.label}  (Newton step mod p^{k+1})`);

      for (let i = 0; i < kLevel; i++) {
        const lv = levels[i];
        const ry = 82 + i * 68;
        const isTop = i === kLevel - 1;
        ctx.shape(layer, "rect", { x: 48, y: ry, width: 544, height: 54, rx: 14, fill: isTop ? "var(--ld-mint)" : "var(--surface)", stroke: isTop ? "#0f6e56" : "var(--line)", "stroke-width": isTop ? 2.4 : 1.4 });
        ctx.shape(layer, "text", { x: 68, y: ry + 23, "font-size": 13.5, "font-weight": 900, fill: isTop ? "var(--ld-mint-ink)" : "var(--ink)" }, `mod ${cs.p}^${lv.k} = ${lv.mod}:   r_${lv.k} = ${lv.r}`);
        ctx.shape(layer, "text", { x: 68, y: ry + 43, "font-size": 12, "font-weight": 700, fill: "var(--muted)" },
          i === 0 ? `Base root mod ${cs.p} with f'(${lv.r}) = ${2 * lv.r} ≢ 0 (mod ${cs.p})` : `Lifted by +${lv.t}·${cs.p}^${i}  →  f(${lv.r}) ≡ ${lv.check} (mod ${lv.mod})`);
      }

      const cur = levels[kLevel - 1];
      ctx.status(`🌟 r_${kLevel} = ${cur.r} solves f(x) ≡ 0 (mod ${cur.mod})!`, "good");
      addReadout(ctx, [
        ["Modulus", `${cs.p}^${kLevel} = ${cur.mod}`],
        ["Root r", `${cur.r}`, "var(--ld-mint-ink)"],
        ["Base p-adic", levels.map((l) => l.t ?? l.r).reverse().join("") + `_${cs.p}`],
      ]);
    }

    ctrlRow(ctx, cases.map((c, i) => ctx.btn(c.label, () => { cIdx = i; kLevel = 1; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Lift +1 Power →", () => { kLevel = Math.min(4, kLevel + 1); if (kLevel === 4) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺ k=1", () => { kLevel = 1; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 7.5 Fast FFT Polynomial Division via Reversal
  function mountFftPolyDivision(ctx) {
    let step = 0; // 0..3

    const svg = ctx.svg("Fast FFT polynomial division via reversal and Newton series inversion", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `A(x) = x³ + 2x² + 3x + 4,   B(x) = x + 1  (deg diff k = 3)`);

      const cards = [
        { k: 1, title: "1. Reverse Polynomials: A_rev(x) = x³A(1/x), B_rev(x) = xB(1/x)", txt: "A_rev(x) = 1 + 2x + 3x² + 4x³,   B_rev(x) = 1 + x  (constant term = 1!)", col: "var(--ld-sky)" },
        { k: 2, title: "2. Invert B_rev(x) mod x³ via Newton: gₙ₊₁ = gₙ(2 − B_rev·gₙ)", txt: "g₀=1 → g₁=1−x (mod x²) → g₂ = 1 − x + x² (mod x³) via 2 FFT mults!", col: "var(--ld-amber)" },
        { k: 3, title: "3. Multiply Q_rev ≡ A_rev · g₂ (mod x³) & Reverse Back!", txt: "Q_rev = 1 + x + 2x² → Q(x) = x² + x + 2,  R = A − B·Q = 2!  Total: O(n log n)", col: "var(--ld-mint)" },
      ];
      cards.forEach((c, idx) => {
        const active = step >= c.k;
        const ry = 80 + idx * 92;
        ctx.shape(layer, "rect", { x: 46, y: ry, width: 548, height: 74, rx: 14, fill: active ? c.col : "var(--surface)", stroke: active ? "#0f6e56" : "var(--line)", "stroke-width": active ? 2.2 : 1.4 });
        ctx.shape(layer, "text", { x: 64, y: ry + 26, "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, c.title);
        ctx.shape(layer, "text", { x: 64, y: ry + 52, "font-size": 13, "font-weight": 900, fill: "var(--ink)" }, active ? c.txt : "Tap Next FFT Step →");
      });

      ctx.status(step >= 3 ? "🌟 O(n log n) poly division: Q(x) = x² + x + 2, R = 2!" : `Step ${step}/3: Reversal turns polynomial division into power-series inversion`, step >= 3 ? "good" : "");
      addReadout(ctx, [
        ["Method", "Reversal + Newton NTT"],
        ["Complexity", "O(n log n) vs O(n²)"],
        ["Quotient", step >= 3 ? "x² + x + 2 (R=2)" : "Stepping…", "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Next FFT Step →", () => { step = Math.min(3, step + 1); if (step === 3) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset FFT steps" }),
    ]);

    render();
  }

  // 7.6 Reed-Solomon Remainder & Syndrome Decoding (over F_7)
  function mountReedSolomonSyndrome(ctx) {
    // Valid codeword C(x) = (x+1)(x-3)(x-2) ≡ x^3 + 3x^2 + x + 6 (mod 7) -> [6, 1, 3, 1, 0, 0]
    const clean = [6, 1, 3, 1, 0, 0]; // c_0..c_5; evalMod7(clean, 3) === 0 and evalMod7(clean, 2) === 0
    let errPos = 3;
    let errVal = 2;
    let decoded = false;

    const svg = ctx.svg("Reed Solomon syndrome decoding over F7", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function evalMod7(arr, x) {
      let sum = 0;
      let pow = 1;
      for (const c of arr) {
        sum = (sum + c * pow) % 7;
        pow = (pow * x) % 7;
      }
      return sum;
    }

    function render() {
      layer.replaceChildren();
      const received = clean.slice();
      received[errPos] = (received[errPos] + errVal) % 7;

      const s1 = evalMod7(received, 3); // R(alpha^1), alpha = 3
      const s2 = evalMod7(received, 2); // R(alpha^2), alpha^2 = 2
      const hasErr = s1 !== 0 || s2 !== 0;

      let foundPos = -1;
      let foundVal = 0;
      let loc = 0;
      const invS1 = s1 !== 0 ? modInv(s1, 7) : null;
      if (invS1 !== null) {
        loc = (s2 * invS1) % 7; // = 3^k mod 7
        if (loc !== 0) {
          for (let k = 0; k < 6; k++) {
            if (modPowBig(3, k, 7) === loc) { foundPos = k; break; }
          }
          if (foundPos >= 0) {
            const invLoc = modInv(loc, 7);
            if (invLoc !== null) foundVal = (s1 * invLoc) % 7;
          }
        }
      }
      const canRepair = hasErr && foundPos >= 0 && foundVal > 0;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, "Reed-Solomon Code over 𝔽₇ (α = 3) · Tap a symbol to inject noise!");

      // Codeword symbols c0..c5
      received.forEach((sym, idx) => {
        const bx = 56 + idx * 88;
        const isErr = canRepair && idx === foundPos && !decoded;
        const shownVal =
          decoded && canRepair && idx === foundPos
            ? (sym - foundVal + 7) % 7
            : sym;
        const g = ctx.shape(layer, "g", {});
        ctx.shape(g, "rect", {
          x: bx,
          y: 78,
          width: 76,
          height: 82,
          rx: 14,
          fill: isErr ? "var(--ld-coral)" : decoded ? "var(--ld-mint)" : "var(--surface)",
          stroke: isErr ? "#dc2626" : decoded ? "#0f6e56" : "var(--line)",
          "stroke-width": isErr || decoded ? 2.4 : 1.5,
        });
        ctx.shape(g, "text", { x: bx + 38, y: 102, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--muted)" }, `pos ${idx}`);
        ctx.shape(g, "text", { x: bx + 38, y: 140, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: isErr ? "var(--ld-red-ink)" : "var(--ink)" }, String(shownVal));
        makeClickable(g, `Inject error at symbol position ${idx}`, () => {
          errPos = idx;
          errVal = (errVal % 6) + 1;
          decoded = false;
          ctx.sfx.boing();
          render();
        });
      });

      // Syndrome box
      ctx.shape(layer, "rect", { x: 56, y: 182, width: 528, height: 168, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 320, y: 212, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        `Syndromes at α=3, α²=2:  S₁ = R(3) = ${s1},  S₂ = R(2) = ${s2}`);
      ctx.shape(layer, "text", { x: 320, y: 248, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-blue-ink)" },
        canRepair ? `Locator: S₂/S₁ = ${s2}·${invS1} ≡ ${loc} = 3^${foundPos}  ⇒  Error at pos ${foundPos}!` : "S₁ = S₂ = 0 → Zero errors!");
      ctx.shape(layer, "text", { x: 320, y: 282, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-amber-ink)" },
        canRepair ? `Magnitude: e = S₁ / 3^${foundPos} ≡ ${foundVal} (mod 7)` : "Codeword matches clean polynomial!");
      ctx.shape(layer, "text", { x: 320, y: 322, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: decoded || !hasErr ? "var(--ld-mint-ink)" : "var(--ld-red-ink)" },
        decoded && canRepair ? `🌟 Repaired pos ${foundPos} by subtracting ${foundVal} mod 7!` : canRepair ? `Tap "Repair Error" to fix pos ${foundPos}!` : "Clean codeword!");

      ctx.status(decoded && canRepair ? `🌟 Repaired pos ${foundPos} (−${foundVal} mod 7)!` : canRepair ? `Syndromes S₁=${s1}, S₂=${s2} pinpointed pos ${foundPos}` : "Clean codeword (S₁=S₂=0)", decoded || !hasErr ? "good" : "warn");
      addReadout(ctx, [
        ["Syndromes", `S₁=${s1}, S₂=${s2} (mod 7)`],
        ["Error Pos", canRepair ? `pos ${foundPos}` : "None", "var(--ld-blue-ink)"],
        ["Error Val", canRepair ? `+${foundVal} mod 7` : "0", "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Inject Noise", () => { errPos = (errPos + 1) % 6; errVal = (errVal % 6) + 1; decoded = false; ctx.sfx.boing(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("Repair Error", () => { decoded = true; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7.7 p-adic Valuation & Ultrametric Remainder Balls
  function mountPadicValuation(ctx) {
    let p = 3;
    let xInt = 18; // x in 1..60

    const svg = ctx.svg("p-adic valuation nested balls", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 136, trackX1 = 576, trackY = 52;

    const xHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#6d28d9",
      r: 14,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag integer x for p-adic valuation" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(1 + ((px - trackX0) / (trackX1 - trackX0)) * 53), 1, 54);
          if (next !== xInt) { xInt = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function vp(n, prime) {
      let c = 0, t = Math.abs(n);
      while (t > 0 && t % prime === 0) { c++; t /= prime; }
      return c;
    }

    function render() {
      layer.replaceChildren();
      const v = vp(xInt, p);
      const norm = Math.pow(p, -v);

      panelBox(ctx, layer, 32, 32, 576, 40, { rx: 14 });
      ctx.shape(layer, "text", { x: 48, y: 57, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `x = ${xInt}`);
      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(xHandle, trackX0 + ((xInt - 1) / 53) * (trackX1 - trackX0), trackY);

      panelBox(ctx, layer, 32, 86, 576, 282, { fill: "var(--ld-svg-panel)" });

      // Nested ultrametric disks centered at 0: |x|_p <= 1, 1/p, 1/p^2, 1/p^3
      const cx = 200, cy = 228;
      const radii = [122, 92, 62, 32];
      radii.forEach((rad, k) => {
        const inside = v >= k;
        ctx.shape(layer, "circle", { cx, cy, r: rad, fill: inside ? "var(--ld-violet)" : "var(--surface)", stroke: inside ? "#6d28d9" : "var(--line)", "stroke-width": inside ? 2.2 : 1.4, opacity: inside ? 0.88 : 0.6 });
        ctx.shape(layer, "text", { x: cx, y: cy - rad + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--ld-violet-ink)" }, `${p}^${k}ℤ`);
      });

      const dotR = v >= 3 ? 0 : radii[v] - 12;
      ctx.shape(layer, "circle", { cx: cx + dotR, cy, r: 9, fill: "#10b981", stroke: "#0f172a", "stroke-width": 1.8 });

      ctx.shape(layer, "rect", { x: 350, y: 112, width: 236, height: 232, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 468, y: 146, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ink)" }, `v_${p}(${xInt}) = ${v}`);
      ctx.shape(layer, "text", { x: 468, y: 184, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--ld-violet-ink)" }, `|${xInt}|_${p} = ${p}^{−${v}} = ${norm.toFixed(4).replace(/\.?0+$/, "")}`);
      ctx.shape(layer, "text", { x: 468, y: 226, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `${xInt} = ${Math.pow(p, v)} × ${xInt / Math.pow(p, v)}`);
      ctx.shape(layer, "text", { x: 468, y: 266, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ld-mint-ink)" }, v >= 2 ? "Deep inside p²ℤ ball (tiny!)" : "Higher p-power = smaller |x|_p!");

      ctx.status(`v_${p}(${xInt}) = ${v}  ⇒  |${xInt}|_${p} = ${p}^{−${v}}`, v >= 2 ? "good" : "");
      addReadout(ctx, [
        ["Prime p", `${p}`],
        ["x", `${xInt}`],
        [`v_${p}(x)`, `${v}`, "var(--ld-violet-ink)"],
        [`|x|_${p}`, `${norm.toFixed(4)}`],
      ]);
    }

    ctrlRow(ctx, [2, 3, 5, 7].map((pr) => ctx.btn(`p = ${pr}`, () => { p = pr; ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" })));
    ctrlRow(ctx, [18, 27, 32, 45].map((xv) => ctx.btn(`x = ${xv}`, () => { xInt = xv; ctx.sfx.win(); render(); }, { className: "ld-btn-sky" })));

    render();
  }

  // 7.8 Cyclotomic Cosets & Minimal Polynomials (x¹⁵ − 1 over 𝔽₂)
  function mountBchMinimalPolys(ctx) {
    const cosets = [
      { id: 0, elems: [0], poly: "x + 1", deg: 1 },
      { id: 1, elems: [1, 2, 4, 8], poly: "x⁴ + x + 1", deg: 4 },
      { id: 3, elems: [3, 6, 12, 9], poly: "x⁴ + x³ + x² + x + 1", deg: 4 },
      { id: 5, elems: [5, 10], poly: "x² + x + 1", deg: 2 },
      { id: 7, elems: [7, 14, 13, 11], poly: "x⁴ + x³ + 1", deg: 4 },
    ];
    let selected = new Set([0, 1]);

    const svg = ctx.svg("Cyclotomic cosets factoring x^15 - 1 over F2", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, "Factoring x¹⁵ − 1 over 𝔽₂ via Cyclotomic Cosets (2·i mod 15)");

      const cx = 196, cy = 208, R = 112;
      for (let i = 0; i < 15; i++) {
        const ang = (i / 15) * Math.PI * 2 - Math.PI / 2;
        const nx = cx + R * Math.cos(ang);
        const ny = cy + R * Math.sin(ang);
        const cOwner = cosets.find((c) => c.elems.includes(i));
        const active = cOwner && selected.has(cOwner.id);
        ctx.shape(layer, "circle", { cx: nx, cy: ny, r: active ? 15 : 12, fill: active ? "#10b981" : "var(--surface)", stroke: active ? "#0f6e56" : "var(--ink)", "stroke-width": active ? 2.2 : 1.3 });
        ctx.shape(layer, "text", { x: nx, y: ny + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: active ? "#0f172a" : "var(--ink)" }, String(i));
      }

      // Right coset selector cards
      let degSum = 0;
      cosets.forEach((c, idx) => {
        const on = selected.has(c.id);
        if (on) degSum += c.deg;
        const ry = 76 + idx * 54;
        const g = ctx.shape(layer, "g", {});
        ctx.shape(g, "rect", { x: 344, y: ry, width: 250, height: 44, rx: 12, fill: on ? "var(--ld-mint)" : "var(--surface)", stroke: on ? "#0f6e56" : "var(--line)", "stroke-width": on ? 2.2 : 1.4 });
        ctx.shape(g, "text", { x: 358, y: ry + 18, "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, `C_${c.id} = {${c.elems.join(",")}}`);
        ctx.shape(g, "text", { x: 358, y: ry + 36, "font-size": 12.5, "font-weight": 900, fill: on ? "var(--ld-mint-ink)" : "var(--ink)" }, `M_${c.id}(x) = ${c.poly}`);
        makeClickable(g, `Toggle cyclotomic coset C_${c.id}`, () => {
          if (selected.has(c.id)) selected.delete(c.id);
          else selected.add(c.id);
          if (selected.size === cosets.length) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        });
      });

      const full = degSum === 15;
      ctx.status(full ? "🌟 Degree sum = 15: all 5 minimal polynomials multiply to x¹⁵ − 1!" : `Generator degree sum = ${degSum}/15 · Tap cosets to build g(x) | x¹⁵−1`, full ? "good" : "");
      addReadout(ctx, [
        ["Selected Cosets", `${selected.size} / 5`],
        ["Generator deg", `${degSum} (of 15)`, full ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Select All (x¹⁵−1)", () => { selected = new Set(cosets.map((c) => c.id)); ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("BCH 2-Err (C₁∪C₃)", () => { selected = new Set([1, 3]); ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
    ]);

    render();
  }

  S.registerUnit("long_division", "u7-algebraic-coding-phd", [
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
        summary: "Continued fractions generalize Euclid's algorithm to real numbers. Truncating after n steps produces convergents pₙ/qₙ that alternate above and below α and beat every rational with smaller denominator!",
        formula: "|α − pₙ/qₙ| < 1 / (qₙ · qₙ₊₁)",
        note: "Look at π = [3; 7, 15, 1, 292]: that huge 292 makes 355/113 astonishingly accurate!",
      },
      mount: (ctx) => mountContinuedFractions(wrapCtx(ctx)),
    },
    {
      id: "fermat-totient-rsa",
      tier: "phd",
      icon: "🔐",
      title: "Fermat, Totient & Toy RSA",
      prompt: "Drag m around the modular power wheel to watch orbits snap to 1 at p−1, then lock and unlock Toy RSA!",
      speech: {
        en: "Spin powers around the prime clock to see Fermat's Little Theorem snap to one, then encrypt and decrypt with toy RSA!",
        fr: "Fais tourner les puissances sur l'horloge première pour voir le petit théorème de Fermat revenir à un, puis chiffre en RSA !",
        zh: "在素数模时钟上步进幂次，看费马小定理在 p 减 1 步跳回 1，再用玩具 RSA 加密和解密！",
        yue: "喺質數模時鐘上面行次方，睇費馬小定理點樣喺 p 減 1 步跳返去 1，再用玩具 RSA 加密同解密！",
      },
      biggerIdea: {
        summary: "Fermat's Little Theorem says multiplying m by itself p−1 times mod prime p always snaps back to 1 (when p ∤ m). Euler extended this to n = pq with totient φ(n) = (p−1)(q−1), letting public key e and private key d undo each other!",
        formula: "m^{p−1} ≡ 1 (mod p)  ·  φ(pq) = (p−1)(q−1)  ·  (m^e)^d ≡ m (mod pq)",
        note: "All modular powers run in BigInt arithmetic so exponents never overflow.",
      },
      mount: (ctx) => mountFermatTotientRsa(wrapCtx(ctx)),
    },
    {
      id: "euclidean-vs-pid-non-ed",
      tier: "phd",
      icon: "🏛️",
      title: "ED vs PID vs Non-UFD Rings",
      prompt: "Compare ℤ[i], ℤ[(1+√−19)/2] (PID not ED!), and ℤ[√−5] (non-unique factorization)!",
      speech: {
        en: "Every Euclidean domain is a principal ideal domain, but some principal ideal domains lack any Euclidean norm!",
        fr: "Tout anneau euclidien est principal, mais certains anneaux principaux n'admettent aucune division euclidienne !",
        zh: "每个欧几里得整环都是主理想整环，但有些主理想整环却找不到任何欧几里得范数！",
        yue: "每個歐幾里得整環都係主理想整環，但係有啲主理想整環搵唔到任何歐幾里得範數！",
      },
      biggerIdea: {
        summary: "Motzkin proved that an integral domain is Euclidean iff it admits a universal side divisor. Because ℤ[(1+√−19)/2] has only units ±1 and no small-norm primes, it cannot be Euclidean — yet satisfies the Dedekind-Hasse PID criterion!",
        formula: "Fields ⊂ Euclidean Domains ⊂ PIDs ⊂ UFDs ⊂ Domains",
        note: "Compare all three canonical rings in algebraic number theory!",
      },
      mount: (ctx) => mountEuclideanVsPid(wrapCtx(ctx)),
    },
    {
      id: "hensel-lifting-padic",
      tier: "phd",
      icon: "⬆️",
      title: "Hensel Lifting mod p^k",
      prompt: "Lift a root mod p upward to mod p², p³, p⁴ using modular derivative division!",
      speech: {
        en: "Just like Newton's method in real numbers, Hensel's lemma lifts a modular root one prime power higher at each step!",
        fr: "Comme Newton sur les réels, le lemme de Hensel relève une racine modulo p à chaque puissance de p !",
        zh: "就像实数域里的牛顿法一样，亨泽尔引理用模导数逆元把同余方程的根逐层提升到模 p 的高次幂！",
        yue: "就好似實數嘅牛頓法一樣，Hensel 引理用模導數逆元將同餘根逐層提升到模 p^k！",
      },
      biggerIdea: {
        summary: "If f(rₖ) ≡ 0 (mod p^k) and f'(rₖ) ≢ 0 (mod p), Taylor expansion f(rₖ + t·p^k) ≡ f(rₖ) + t·p^k·f'(rₖ) (mod p^{k+1}) solves uniquely for t by dividing by f'(rₖ) mod p!",
        formula: "rₖ₊₁ ≡ rₖ − f(rₖ)·(f'(rₖ))⁻¹ (mod p^{k+1})",
        note: "Watch the base-p digits accumulate from right to left!",
      },
      mount: (ctx) => mountHenselLifting(wrapCtx(ctx)),
    },
    {
      id: "fft-poly-division",
      tier: "phd",
      icon: "🌊",
      title: "FFT Polynomial Division",
      prompt: "Reverse polynomials and invert B_rev(x) mod x^k in O(n log n) via Newton + NTT!",
      speech: {
        en: "Reversing polynomial coefficients turns long division into formal power-series inversion via FFT multiplication!",
        fr: "Inverser les coefficients transforme la division polynomiale en inversion de série formelle par FFT !",
        zh: "把多项式系数前后反转后，长除法就转化为用快速傅里叶变换做幂级数求逆！",
        yue: "將多項式係數前後反轉之後，長除法就變咗做用快速傅里葉變換計冪級數求逆！",
      },
      biggerIdea: {
        summary: "Classic polynomial division takes O(n²). By reversing A(x) = B(x)Q(x) + R(x) into A_rev ≡ B_rev·Q_rev (mod x^{deg A−deg B+1}), Newton iteration doubles precision mod x, x², x⁴,… using only FFT convolutions!",
        formula: "Q_rev ≡ A_rev · (B_rev)⁻¹ (mod x^{n−m+1})  in  O(n log n)",
        note: "Step through all 3 stages to recover Q(x) = x² + x + 2!",
      },
      mount: (ctx) => mountFftPolyDivision(wrapCtx(ctx)),
    },
    {
      id: "reed-solomon-syndrome",
      tier: "phd",
      icon: "📡",
      title: "Reed-Solomon Decoding",
      prompt: "Corrupt a codeword over 𝔽₇, compute remainder syndromes, and repair the message!",
      speech: {
        en: "Evaluate the noisy codeword at generator roots to get remainder syndromes that pinpoint and repair errors!",
        fr: "Évalue le mot reçu aux racines génératrices pour obtenir les syndromes et corriger l'erreur !",
        zh: "把带噪码字代入生成多项式的根计算余数伴随式，就能精准定位并修复错误符号！",
        yue: "將有雜訊嘅碼字代入生成多項式嘅根計出餘數伴隨式，就可以精準搵到同修復錯誤符號！",
      },
      biggerIdea: {
        summary: "Every valid Reed-Solomon codeword is a polynomial multiple of g(x) = ∏ (x − αʲ), so R(αʲ) = E(αʲ) depends ONLY on the error! Dividing syndromes S₂/S₁ yields the error locator α^k immediately!",
        formula: "S₁ = e·α^k,  S₂ = e·α^{2k}  ⇒  α^k = S₂/S₁",
        note: "Tap any codeword box to corrupt a symbol, then click Repair Error!",
      },
      mount: (ctx) => mountReedSolomonSyndrome(wrapCtx(ctx)),
    },
    {
      id: "p-adic-valuation-metric",
      tier: "phd",
      icon: "🌌",
      title: "p-adic Valuation & Balls",
      prompt: "Drag rational x and inspect ultrametric p-adic balls |x|_p = p^{−v_p(x)}!",
      speech: {
        en: "In the p-adic metric, numbers divisible by high powers of p are actually close to zero!",
        fr: "Dans la métrique p-adique, plus un entier est divisible par de grandes puissances de p, plus il est proche de zéro !",
        zh: "在 p 进赋范世界里，能被越高的 p 的幂整除的数，离 0 反而越近！",
        yue: "喺 p 進範數世界入面，畀越高次方嘅 p 整除嘅數，離 0 反而越近！",
      },
      biggerIdea: {
        summary: "By Ostrowski's theorem, the only nontrivial norms on ℚ are the usual absolute value and the p-adic norms |x|_p = p^{−v_p(x)}, which obey the strong triangle inequality |x + y|_p ≤ max(|x|_p, |y|_p).",
        formula: "|x|_p = p^{−v_p(x)}   ·   |x + y|_p ≤ max(|x|_p, |y|_p)",
        note: "Try x = 27 (p = 3) or x = 32 (p = 2) to shrink inside the deepest ball!",
      },
      mount: (ctx) => mountPadicValuation(wrapCtx(ctx)),
    },
    {
      id: "bch-minimal-polynomials",
      tier: "phd",
      icon: "🛡️",
      title: "Cyclotomic Minimal Polys",
      prompt: "Group powers mod 15 into cyclotomic cosets to factor x¹⁵ − 1 over 𝔽₂!",
      speech: {
        en: "Orbit exponents by doubling modulo fifteen to partition roots into irreducible minimal polynomials over F2!",
        fr: "Double les exposants modulo quinze pour regrouper les racines en polynômes minimaux irréductibles sur F2 !",
        zh: "把指数模 15 不断乘以 2 分成分圆陪集，就能把 x 的 15 次方减 1 在二元域上完全因式分解！",
        yue: "將指數模 15 不斷乘 2 分成分圓陪集，就可以喺 F2 上面完全分解 x^15 − 1！",
      },
      biggerIdea: {
        summary: "In characteristic 2, Frobenius squaring (α ↦ α²) permutes the roots of every minimal polynomial Mᵢ(x) ∈ 𝔽₂[x]. Thus the orbits of i ↦ 2i (mod 2^m − 1) give the exact irreducible factors of x^{2^m−1} − 1!",
        formula: "x¹⁵ − 1 = M₀·M₁·M₃·M₅·M₇  in  𝔽₂[x]",
        note: "Tap C₁ and C₃ to form a 2-error-correcting BCH(15, 7) generator!",
      },
      mount: (ctx) => mountBchMinimalPolys(wrapCtx(ctx)),
    },
  ]);
})();
