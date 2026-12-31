/* Unit 3 (High School): Tautologies, Normal Forms, K-Maps, Flip-Flops & Proofs (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLogicKit;
  const { clamp, wrapCtx, addReadout, ctrlRow, callout, svgBtn, drawWire, drawGateBox } = K;

  // 3.1: Tautology, Contingency & Contradiction
  function mountTautologySatisfiability(ctx) {
    let formulaIdx = 0;
    const formulas = [
      { label: "(P → Q) ∨ (Q → P)", fn: (p, q) => (!p || q) || (!q || p), kind: "Tautology (⊨ φ)" },
      { label: "P ∧ ¬P", fn: (p, _q) => p && !p, kind: "Contradiction (UNSAT)" },
      { label: "(P ∨ Q) ∧ ¬(P ∧ Q)", fn: (p, q) => (p || q) && !(p && q), kind: "Contingency (SAT)" },
      { label: "((P → Q) ∧ P) → Q", fn: (p, q) => !((!p || q) && p) || q, kind: "Tautology (Modus Ponens)" },
    ];
    let p = true;
    let q = false;

    const svg = ctx.svg("Tautology and satisfiability scanner", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const f = formulas[formulaIdx];
      callout(ctx, layer, 320, 28, `Formula: ${f.label}`, { fontSize: 15.5 });

      const rows = [[false, false], [false, true], [true, false], [true, true]];
      let trueCount = 0;
      rows.forEach(([rp, rq], i) => {
        const val = f.fn(rp, rq);
        if (val) trueCount++;
        const active = rp === p && rq === q;
        const y = 60 + i * 64;
        svgBtn(ctx, layer, 66, y, 508, 58, `P = ${rp ? 1 : 0},  Q = ${rq ? 1 : 0}   ⇒   ${val ? "1 · TRUE" : "0 · FALSE"}`, () => {
          p = rp;
          q = rq;
          ctx.sfx.pop();
          render();
        }, {
          active,
          fill: val ? "var(--l-on-soft)" : "var(--l-coral-soft)",
          stroke: active ? "var(--l-ink)" : val ? "var(--l-on)" : "var(--l-coral)",
          ink: val ? "var(--l-on-ink)" : "var(--l-coral-ink)",
        });
      });

      const verdict = trueCount === 4 ? "TAUTOLOGY (True in ALL 4 worlds)" : trueCount === 0 ? "CONTRADICTION (False in ALL 4 worlds)" : `CONTINGENT (${trueCount}/4 worlds True)`;
      ctx.shape(layer, "rect", {
        x: 66,
        y: 322,
        width: 508,
        height: 54,
        rx: 16,
        fill: trueCount === 4 ? "var(--l-on-soft)" : trueCount === 0 ? "var(--l-coral-soft)" : "var(--l-sky-soft)",
        stroke: trueCount === 4 ? "var(--l-on)" : trueCount === 0 ? "var(--l-coral)" : "var(--l-sky)",
        "stroke-width": 2.2,
      });
      ctx.shape(layer, "text", { x: 320, y: 354, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-ink)" }, verdict);

      ctx.status(verdict, trueCount === 4 ? "good" : trueCount === 0 ? "warn" : "");
      addReadout(ctx, [
        ["Classification", f.kind],
        ["True Rows", `${trueCount} / 4`],
        ["Selected", `${p ? 1 : 0},${q ? 1 : 0} → ${f.fn(p, q) ? 1 : 0}`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "P→Q ∨ Q→P"], ["1", "P ∧ ¬P"], ["2", "P ⊕ Q"], ["3", "Modus Ponens"]], "0", (v) => {
        formulaIdx = Number(v);
        render();
      }),
    );
    render();
  }

  // 3.2: CNF & DNF Normal Forms (3 variables)
  function mountCnfDnfConverter(ctx) {
    const out = [0, 0, 0, 1, 0, 1, 1, 0]; // Majority function initially!
    let view = "BOTH";

    const svg = ctx.svg("CNF and DNF normal form builder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function minterm(a, b, c) {
      return `(${a ? "A" : "¬A"}∧${b ? "B" : "¬B"}∧${c ? "C" : "¬C"})`;
    }
    function maxterm(a, b, c) {
      return `(${a ? "¬A" : "A"}∨${b ? "¬B" : "B"}∨${c ? "¬C" : "C"})`;
    }

    function render() {
      layer.replaceChildren();
      const mins = [];
      const maxs = [];

      for (let i = 0; i < 8; i++) {
        const a = (i >> 2) & 1;
        const b = (i >> 1) & 1;
        const c = i & 1;
        const x = 36 + (i % 4) * 144;
        const y = 32 + Math.floor(i / 4) * 76;
        if (out[i]) mins.push(minterm(a, b, c));
        else maxs.push(maxterm(a, b, c));

        svgBtn(ctx, layer, x, y, 132, 64, `m${i}: ${a}${b}${c}`, () => {
          out[i] ^= 1;
          ctx.sfx.pop();
          render();
        }, {
          sub: out[i] ? "f = 1 (Minterm)" : "f = 0 (Maxterm)",
          active: Boolean(out[i]),
          fill: out[i] ? "var(--l-on-soft)" : "var(--l-panel)",
          stroke: out[i] ? "var(--l-on)" : "var(--l-line)",
          ink: out[i] ? "var(--l-on-ink)" : "var(--l-ink)",
        });
      }

      const dnfText = mins.length ? mins.slice(0, 3).join(" ∨ ") + (mins.length > 3 ? ` ∨ … (+${mins.length - 3})` : "") : "⊥ (0 minterms)";
      const cnfText = maxs.length ? maxs.slice(0, 3).join(" ∧ ") + (maxs.length > 3 ? ` ∧ … (+${maxs.length - 3})` : "") : "⊤ (0 maxterms)";

      if (view !== "CNF") {
        ctx.shape(layer, "rect", { x: 36, y: 196, width: 564, height: 80, rx: 14, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: 54, y: 222, "font-size": 13, "font-weight": 900, fill: "var(--l-on-ink)" }, `DNF (Sum of Products · ${mins.length} minterms):`);
        ctx.shape(layer, "text", { x: 54, y: 252, "font-size": 12.5, "font-weight": 800, fill: "var(--l-ink)" }, dnfText);
      }
      if (view !== "DNF") {
        ctx.shape(layer, "rect", { x: 36, y: 290, width: 564, height: 80, rx: 14, fill: "var(--l-sky-soft)", stroke: "var(--l-sky)", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: 54, y: 316, "font-size": 13, "font-weight": 900, fill: "var(--l-sky-ink)" }, `CNF (Product of Sums · ${maxs.length} maxterms):`);
        ctx.shape(layer, "text", { x: 54, y: 346, "font-size": 12.5, "font-weight": 800, fill: "var(--l-ink)" }, cnfText);
      }

      ctx.status(`DNF uses ${mins.length} 1-rows; CNF uses ${maxs.length} 0-rows (total 8).`, "good");
      addReadout(ctx, [
        ["DNF Minterms", String(mins.length), "var(--l-on-ink)"],
        ["CNF Maxterms", String(maxs.length), "var(--l-sky-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["BOTH", "Both"], ["DNF", "DNF Only"], ["CNF", "CNF Only"]], "BOTH", (v) => {
        view = v;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Majority Preset", () => { out.splice(0, 8, 0, 0, 0, 1, 0, 1, 1, 1); ctx.sfx.pop(); render(); }),
      ctx.btn("3-XOR Preset", () => { out.splice(0, 8, 0, 1, 1, 0, 1, 0, 0, 1); ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 3.3: 4-Variable Karnaugh Map
  function mountKarnaughMap4Var(ctx) {
    // Gray order 00, 01, 11, 10
    const gray = ["00", "01", "11", "10"];
    const kmap = [
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ];

    const svg = ctx.svg("4-variable Karnaugh map", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function findBestGroups() {
      // Detect clean power-of-2 rectangular wraps of 1s for display summary
      const ones = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (kmap[r][c] === 1) ones.push([r, c]);
      if (ones.length === 16) return { expr: "1 (Tautology)", groups: [{ r0: 0, c0: 0, h: 4, w: 4, color: "var(--l-on)" }] };
      if (ones.length === 0) return { expr: "0 (Unsatisfiable)", groups: [] };

      const covered = new Set();
      const chosen = [];
      const candidates = [];
      for (const h of [4, 2, 1]) {
        for (const w of [4, 2, 1]) {
          for (let r0 = 0; r0 < (h === 4 ? 1 : 4); r0++) {
            for (let c0 = 0; c0 < (w === 4 ? 1 : 4); c0++) {
              let ok = true;
              const cells = [];
              for (let dr = 0; dr < h; dr++) {
                for (let dc = 0; dc < w; dc++) {
                  const rr = (r0 + dr) % 4;
                  const cc = (c0 + dc) % 4;
                  if (kmap[rr][cc] !== 1) ok = false;
                  cells.push(`${rr},${cc}`);
                }
              }
              if (ok) candidates.push({ r0, c0, h, w, area: h * w, cells });
            }
          }
        }
      }
      candidates.sort((a, b) => b.area - a.area);
      const colors = ["var(--l-on)", "var(--l-sky)", "var(--l-violet)", "var(--l-amber)"];
      for (const cand of candidates) {
        if (cand.cells.some((k) => !covered.has(k))) {
          cand.cells.forEach((k) => covered.add(k));
          chosen.push({ ...cand, color: colors[chosen.length % colors.length] });
          if (covered.size === ones.length) break;
        }
      }
      const termOf = (g) => {
        const rs = Array.from({ length: g.h }, (_, i) => gray[(g.r0 + i) % 4]);
        const cs = Array.from({ length: g.w }, (_, i) => gray[(g.c0 + i) % 4]);
        let t = "";
        if (rs.every((s) => s[0] === "1")) t += "A";
        else if (rs.every((s) => s[0] === "0")) t += "¬A";
        if (rs.every((s) => s[1] === "1")) t += "B";
        else if (rs.every((s) => s[1] === "0")) t += "¬B";
        if (cs.every((s) => s[0] === "1")) t += "C";
        else if (cs.every((s) => s[0] === "0")) t += "¬C";
        if (cs.every((s) => s[1] === "1")) t += "D";
        else if (cs.every((s) => s[1] === "0")) t += "¬D";
        return t || "1";
      };
      return { expr: chosen.map(termOf).join(" ∨ "), groups: chosen };
    }

    function render() {
      layer.replaceChildren();
      const ox = 152;
      const oy = 62;
      const cw = 84;
      const ch = 64;

      ctx.shape(layer, "text", { x: 84, y: 44, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-ink)" }, "AB \\ CD");
      for (let c = 0; c < 4; c++) {
        ctx.shape(layer, "text", { x: ox + c * cw + cw / 2, y: 44, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-sky-ink)" }, gray[c]);
      }
      for (let r = 0; r < 4; r++) {
        ctx.shape(layer, "text", { x: 98, y: oy + r * ch + 38, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-coral-ink)" }, gray[r]);
        for (let c = 0; c < 4; c++) {
          const val = kmap[r][c];
          svgBtn(ctx, layer, ox + c * cw + 3, oy + r * ch + 3, cw - 6, ch - 6, String(val), () => {
            kmap[r][c] = kmap[r][c] ? 0 : 1;
            ctx.sfx.pop();
            render();
          }, {
            active: val === 1,
            fontSize: 20,
            fill: val === 1 ? "var(--l-on-soft)" : "var(--l-card)",
            stroke: val === 1 ? "var(--l-on)" : "var(--l-line)",
            ink: val === 1 ? "var(--l-on-ink)" : "var(--l-muted)",
          });
        }
      }

      const sol = findBestGroups();
      for (const g of sol.groups) {
        // Draw loop highlights per cell so torus wraps render cleanly inside bounds
        for (let dr = 0; dr < g.h; dr++) {
          for (let dc = 0; dc < g.w; dc++) {
            const rr = (g.r0 + dr) % 4;
            const cc = (g.c0 + dc) % 4;
            ctx.shape(layer, "rect", {
              x: ox + cc * cw + 6,
              y: oy + rr * ch + 6,
              width: cw - 12,
              height: ch - 12,
              rx: 10,
              fill: "none",
              stroke: g.color,
              "stroke-width": 3,
              "stroke-dasharray": "5 3",
              "pointer-events": "none",
            });
          }
        }
      }

      callout(ctx, layer, 320, 356, `Minimal SOP (${sol.groups.length} loop${sol.groups.length === 1 ? "" : "s"}): ${sol.expr}`, { fontSize: 14 });
      ctx.status(`Minimal SOP: ${sol.expr}`, "good");
      addReadout(ctx, [
        ["Active Minterms", String(kmap.flat().filter(Boolean).length)],
        ["Prime Loops", String(sol.groups.length)],
        ["Minimal SOP", sol.expr, "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Corner Wrap", () => {
        const g = [[1,0,0,1],[0,0,0,0],[0,0,0,0],[1,0,0,1]];
        for (let r = 0; r < 4; r++) kmap[r] = g[r];
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("Checkerboard", () => {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) kmap[r][c] = (r + c) % 2;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Clear All", () => {
        for (let r = 0; r < 4; r++) kmap[r].fill(0);
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 3.4: SR Latch & D Flip-Flop
  function mountSrLatchDFlipFlop(ctx) {
    let mode = "D"; // "SR" | "D"
    let s = false;
    let r = false;
    let d = true;
    let q = false;
    let history = [0, 0, 0, 0, 0];

    const svg = ctx.svg("Sequential latch and D flip-flop memory", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function pulseClock() {
      if (mode === "D") q = d;
      history.push(q ? 1 : 0);
      if (history.length > 8) history.shift();
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      layer.replaceChildren();
      const forbidden = mode === "SR" && s && r;
      if (mode === "SR" && !forbidden) {
        if (s && !r) q = true;
        else if (!s && r) q = false;
      }

      if (mode === "SR") {
        svgBtn(ctx, layer, 34, 72, 128, 66, "Set (S)", () => { s = !s; ctx.sfx.pop(); render(); }, { sub: s ? "1 (Set)" : "0", active: s });
        svgBtn(ctx, layer, 34, 184, 128, 66, "Reset (R)", () => { r = !r; ctx.sfx.pop(); render(); }, { sub: r ? "1 (Reset)" : "0", active: r });
        drawWire(ctx, layer, "M 162 105 L 254 105", s, 4.5);
        drawWire(ctx, layer, "M 162 217 L 254 217", r, 4.5);
        drawGateBox(ctx, layer, 304, 105, "NOR", forbidden ? false : !q, 94, 56);
        drawGateBox(ctx, layer, 304, 217, "NOR", forbidden ? false : q, 94, 56);
        // Cross-feedback lines
        drawWire(ctx, layer, "M 358 105 L 386 105 L 386 146 L 236 184 L 236 202 L 254 202", !q, 3.5);
        drawWire(ctx, layer, "M 358 217 L 386 217 L 386 176 L 236 138 L 236 120 L 254 120", q, 3.5);
      } else {
        svgBtn(ctx, layer, 34, 82, 128, 66, "Data (D)", () => { d = !d; ctx.sfx.pop(); render(); }, { sub: d ? "1" : "0", active: d });
        svgBtn(ctx, layer, 34, 178, 128, 66, "Clock ↑CLK", pulseClock, { sub: "Tap to Latch!", active: true });
        drawWire(ctx, layer, "M 162 115 L 256 115", d, 4.5);
        drawWire(ctx, layer, "M 162 211 L 256 211", true, 4);
        ctx.shape(layer, "rect", { x: 256, y: 80, width: 132, height: 162, rx: 18, fill: "var(--l-panel)", stroke: "var(--l-axis)", "stroke-width": 2.6 });
        ctx.shape(layer, "text", { x: 322, y: 152, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--l-ink)" }, "D Flip-Flop");
        ctx.shape(layer, "text", { x: 322, y: 178, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--l-muted)" }, "1-Bit Memory");
      }

      drawWire(ctx, layer, "M 388 160 L 456 160", q, 5);
      ctx.shape(layer, "rect", {
        x: 456,
        y: 100,
        width: 146,
        height: 120,
        rx: 18,
        fill: forbidden ? "var(--l-coral-soft)" : q ? "var(--l-on-soft)" : "var(--l-panel)",
        stroke: forbidden ? "var(--l-coral)" : q ? "var(--l-on)" : "var(--l-line)",
        "stroke-width": 2.8,
      });
      ctx.shape(layer, "text", { x: 529, y: 138, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-muted)" }, "Stored Bit Q");
      ctx.shape(layer, "text", { x: 529, y: 182, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: forbidden ? "var(--l-coral-ink)" : q ? "var(--l-on-ink)" : "var(--l-ink)" }, forbidden ? "X!" : q ? "1" : "0");

      // Waveform bar
      ctx.shape(layer, "rect", { x: 36, y: 286, width: 566, height: 82, rx: 14, fill: "var(--l-card)", stroke: "var(--l-line)", "stroke-width": 1.5 });
      ctx.shape(layer, "text", { x: 52, y: 310, "font-size": 12.5, "font-weight": 800, fill: "var(--l-muted)" }, "Q Memory Trace:");
      history.forEach((bit, idx) => {
        const bx = 176 + idx * 50;
        const by = bit ? 304 : 334;
        ctx.shape(layer, "rect", { x: bx, y: by, width: 42, height: 22, rx: 6, fill: bit ? "var(--l-on)" : "var(--l-off-soft)" });
        ctx.shape(layer, "text", { x: bx + 21, y: by + 16, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: bit ? "#ffffff" : "var(--l-ink)" }, String(bit));
      });

      ctx.status(forbidden ? "Forbidden S=1, R=1! Both NOR outputs collapse to 0!" : `Stored memory bit Q = ${q ? 1 : 0}.`, forbidden ? "warn" : "good");
      addReadout(ctx, [
        ["Mode", mode === "SR" ? "SR NOR Latch" : "D Flip-Flop"],
        ["Stored Q", forbidden ? "Undefined (S=R=1)" : q ? "1 · HIGH" : "0 · LOW"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["D", "D Flip-Flop"], ["SR", "SR Latch"]], "D", (v) => {
        mode = v;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Pulse ↑CLK / Update", pulseClock, { primary: true }),
      ctx.btn("Flip D / S", () => { if (mode === "D") d = !d; else s = !s; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 3.5: 4-Bit Ripple-Carry Adder
  function mountRippleCarryAdder4Bit(ctx) {
    const A = [0, 1, 0, 1]; // MSB..LSB -> 5
    const B = [0, 1, 1, 1]; // MSB..LSB -> 7
    let cin = 0;

    const svg = ctx.svg("4-bit ripple-carry adder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const sums = [0, 0, 0, 0];
      const carries = [0, 0, 0, 0, cin]; // carries[4]=cin .. carries[0]=cout
      for (let i = 3; i >= 0; i--) {
        const c = carries[i + 1];
        sums[i] = A[i] ^ B[i] ^ c;
        carries[i] = (A[i] & B[i]) | (c & (A[i] ^ B[i]));
      }
      const valA = A[0] * 8 + A[1] * 4 + A[2] * 2 + A[3];
      const valB = B[0] * 8 + B[1] * 4 + B[2] * 2 + B[3];
      const total = valA + valB + cin;

      for (let i = 0; i < 4; i++) {
        const x = 86 + i * 126;
        svgBtn(ctx, layer, x, 14, 94, 60, `A${3 - i}`, () => { A[i] ^= 1; ctx.sfx.pop(); render(); }, { sub: String(A[i]), active: Boolean(A[i]) });
        svgBtn(ctx, layer, x, 80, 94, 60, `B${3 - i}`, () => { B[i] ^= 1; ctx.sfx.pop(); render(); }, { sub: String(B[i]), active: Boolean(B[i]) });

        // Full adder box
        ctx.shape(layer, "rect", { x, y: 160, width: 94, height: 68, rx: 14, fill: "var(--l-panel)", stroke: "var(--l-axis)", "stroke-width": 2.2 });
        ctx.shape(layer, "text", { x: x + 47, y: 190, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-ink)" }, `FA ${3 - i}`);
        ctx.shape(layer, "text", { x: x + 47, y: 214, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--l-muted)" }, `Cin=${carries[i + 1]}`);

        // Carry ripple arrow right-to-left
        if (i < 3) {
          drawWire(ctx, layer, `M ${x + 126} 194 L ${x + 94} 194`, Boolean(carries[i + 1]), 4.5);
        }

        // Sum output tile
        ctx.shape(layer, "rect", { x, y: 254, width: 94, height: 54, rx: 12, fill: sums[i] ? "var(--l-on-soft)" : "var(--l-card)", stroke: sums[i] ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: x + 47, y: 287, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: sums[i] ? "var(--l-on-ink)" : "var(--l-muted)" }, `S${3 - i}=${sums[i]}`);
      }

      // Cout badge on left
      ctx.shape(layer, "rect", { x: 14, y: 254, width: 62, height: 54, rx: 12, fill: carries[0] ? "var(--l-amber-soft)" : "var(--l-card)", stroke: carries[0] ? "var(--l-amber)" : "var(--l-line)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 45, y: 287, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: carries[0] ? "var(--l-amber-ink)" : "var(--l-muted)" }, `C4=${carries[0]}`);
      drawWire(ctx, layer, "M 86 194 L 45 194 L 45 254", Boolean(carries[0]), 4.5);

      callout(ctx, layer, 320, 354, `${valA} + ${valB}${cin ? " + 1" : ""} = ${total}  (${carries[0]}${sums.join("")}₂)`, { fontSize: 15.5 });
      ctx.status(`Ripple carries: [${carries.slice(0, 4).join(", ")}] → Sum = ${total}.`, "good");
      addReadout(ctx, [
        ["A + B + Cin", `${valA} + ${valB} + ${cin}`],
        ["5-bit Binary", `${carries[0]}${sums.join("")}₂`],
        ["Decimal", String(total), "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle Cin", () => { cin ^= 1; ctx.sfx.pop(); render(); }),
      ctx.btn("Max Ripple (15 + 1)", () => { A.splice(0, 4, 1, 1, 1, 1); B.splice(0, 4, 0, 0, 0, 1); cin = 0; ctx.sfx.whoosh(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 3.6: Quantifier Order Game (∀x ∃y vs ∃y ∀x)
  function mountQuantifierOrderGame(ctx) {
    // 4x4 relation matrix R(x,y)
    const rel = [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ];

    const svg = ctx.svg("Quantifier order matrix", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const forallExists = rel.every((row) => row.some(Boolean));
      const existsForall = [0, 1, 2, 3].some((c) => rel.every((row) => row[c] === 1));

      const ox = 160;
      const oy = 44;
      const sz = 66;
      for (let c = 0; c < 4; c++) {
        ctx.shape(layer, "text", { x: ox + c * sz + sz / 2, y: 30, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-sky-ink)" }, `y${c + 1}`);
      }
      for (let r = 0; r < 4; r++) {
        ctx.shape(layer, "text", { x: 122, y: oy + r * sz + 38, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-coral-ink)" }, `x${r + 1}`);
        for (let c = 0; c < 4; c++) {
          const on = rel[r][c] === 1;
          svgBtn(ctx, layer, ox + c * sz + 3, oy + r * sz + 3, sz - 6, sz - 6, on ? "♥" : "·", () => {
            rel[r][c] ^= 1;
            ctx.sfx.pop();
            render();
          }, { active: on, fontSize: 18 });
        }
      }

      callout(ctx, layer, 174, 354, `∀x ∃y R(x,y): ${forallExists ? "TRUE" : "FALSE"}`, {
        fontSize: 13.5,
        bg: forallExists ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: forallExists ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });
      callout(ctx, layer, 466, 354, `∃y ∀x R(x,y): ${existsForall ? "TRUE" : "FALSE"}`, {
        fontSize: 13.5,
        bg: existsForall ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: existsForall ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.status(
        forallExists && !existsForall
          ? "Diagonal! Every row x has a y, yet NO single column y fits all x!"
          : existsForall
          ? "Full column found! Both ∃y∀x and ∀x∃y hold."
          : "Tap cells to give every row x at least one heart.",
        forallExists && !existsForall ? "good" : "",
      );
      addReadout(ctx, [
        ["∀x ∃y (Each row ≥1)", forallExists ? "TRUE" : "FALSE", forallExists ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
        ["∃y ∀x (Full col)", existsForall ? "TRUE" : "FALSE", existsForall ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Diagonal (∀∃ ≠ ∃∀)", () => {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) rel[r][c] = r === c ? 1 : 0;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("Full Column (∃∀)", () => {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) rel[r][c] = c === 1 ? 1 : 0;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 3.7: Modus Ponens & Resolution Tree
  function mountModusPonensResolution(ctx) {
    let rule = "RES";
    let step = 0;

    const presets = {
      MP: {
        title: "Modus Ponens:  P,  P → Q  ⊢  Q",
        p1: "P (It is Tuesday)",
        p2: "P → Q (Tuesday ⇒ Gym)",
        res: "Q (Gym class today!)",
      },
      MT: {
        title: "Modus Tollens:  ¬Q,  P → Q  ⊢  ¬P",
        p1: "¬Q (No umbrella wet)",
        p2: "P → Q (Rain ⇒ Wet)",
        res: "¬P (It did NOT rain!)",
      },
      RES: {
        title: "Resolution:  (A ∨ P),  (B ∨ ¬P)  ⊢  (A ∨ B)",
        p1: "A ∨ P",
        p2: "B ∨ ¬P",
        res: "A ∨ B  (P & ¬P cancel!)",
      },
    };

    const svg = ctx.svg("Inference and resolution proof tree", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const pr = presets[rule];
      callout(ctx, layer, 320, 38, pr.title, { fontSize: 15 });

      svgBtn(ctx, layer, 44, 86, 240, 74, "Premise 1", () => { step = 1; ctx.sfx.pop(); render(); }, { sub: pr.p1, active: step >= 1 });
      svgBtn(ctx, layer, 356, 86, 240, 74, "Premise 2", () => { step = 1; ctx.sfx.pop(); render(); }, { sub: pr.p2, active: step >= 1 });

      drawWire(ctx, layer, "M 164 160 L 164 210 L 320 210 L 320 248", step >= 1, 4);
      drawWire(ctx, layer, "M 476 160 L 476 210 L 320 210 L 320 248", step >= 1, 4);

      svgBtn(ctx, layer, 134, 248, 372, 82, step >= 2 ? pr.res : "Tap to Fire Deduction Rule!", () => {
        step = step >= 2 ? 0 : 2;
        ctx.sfx.win();
        render();
      }, {
        sub: step >= 2 ? "Valid Deduction Complete" : "Click to resolve premises",
        active: step >= 2,
        fill: step >= 2 ? "var(--l-on-soft)" : "var(--l-amber-soft)",
        stroke: step >= 2 ? "var(--l-on)" : "var(--l-amber)",
        ink: step >= 2 ? "var(--l-on-ink)" : "var(--l-amber-ink)",
      });

      ctx.status(step >= 2 ? `Derived: ${pr.res}` : "Tap the deduction box to infer the conclusion.", step >= 2 ? "good" : "");
      addReadout(ctx, [
        ["Rule", rule === "MP" ? "Modus Ponens" : rule === "MT" ? "Modus Tollens" : "Resolution"],
        ["State", step >= 2 ? "Derived!" : "Premises Ready"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["RES", "Resolution"], ["MP", "Modus Ponens"], ["MT", "Modus Tollens"]], "RES", (v) => {
        rule = v;
        step = 0;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Step Deduction", () => { step = step >= 2 ? 0 : step + 1; ctx.sfx.win(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 3.8: 2-Bit Digital Comparator
  function mountDigitalComparator2Bit(ctx) {
    let aVal = 2;
    let bVal = 1;

    const svg = ctx.svg("2-bit digital magnitude comparator", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const gt = aVal > bVal;
      const eq = aVal === bVal;
      const lt = aVal < bVal;
      const aBits = [(aVal >> 1) & 1, aVal & 1];
      const bBits = [(bVal >> 1) & 1, bVal & 1];

      svgBtn(ctx, layer, 40, 68, 170, 74, `A = ${aVal} (${aBits.join("")}₂)`, () => { aVal = (aVal + 1) % 4; ctx.sfx.pop(); render(); }, { sub: "Tap to cycle 0..3", active: true });
      svgBtn(ctx, layer, 40, 218, 170, 74, `B = ${bVal} (${bBits.join("")}₂)`, () => { bVal = (bVal + 1) % 4; ctx.sfx.pop(); render(); }, { sub: "Tap to cycle 0..3", active: true });

      drawWire(ctx, layer, "M 210 105 L 280 180", true, 4);
      drawWire(ctx, layer, "M 210 255 L 280 180", true, 4);

      ctx.shape(layer, "rect", { x: 266, y: 112, width: 136, height: 136, rx: 20, fill: "var(--l-panel)", stroke: "var(--l-axis)", "stroke-width": 2.6 });
      ctx.shape(layer, "text", { x: 334, y: 172, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--l-ink)" }, "2-Bit");
      ctx.shape(layer, "text", { x: 334, y: 198, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--l-muted)" }, "Compare");

      const outs = [
        { label: "A > B", on: gt, y: 72 },
        { label: "A = B", on: eq, y: 158 },
        { label: "A < B", on: lt, y: 244 },
      ];
      for (const o of outs) {
        drawWire(ctx, layer, `M 402 180 L 456 ${o.y + 28}`, o.on, 4.5);
        ctx.shape(layer, "rect", { x: 456, y: o.y, width: 146, height: 56, rx: 14, fill: o.on ? "var(--l-on-soft)" : "var(--l-card)", stroke: o.on ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: 529, y: o.y + 34, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: o.on ? "var(--l-on-ink)" : "var(--l-muted)" }, `${o.label}: ${o.on ? 1 : 0}`);
      }

      callout(ctx, layer, 320, 356, `MSB XNOR: (${aBits[0]} ↔ ${bBits[0]}) = ${aBits[0] === bBits[0] ? 1 : 0}   |   LSB XNOR: (${aBits[1]} ↔ ${bBits[1]}) = ${aBits[1] === bBits[1] ? 1 : 0}`, { fontSize: 13 });
      ctx.status(`Comparing ${aVal} vs ${bVal}: ${gt ? "A > B" : eq ? "A = B" : "A < B"}.`, "good");
      addReadout(ctx, [
        ["A / B", `${aVal} (${aBits.join("")}₂) vs ${bVal} (${bBits.join("")}₂)`],
        ["Active Output", gt ? "A > B" : eq ? "A = B" : "A < B", "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Cycle A (+1)", () => { aVal = (aVal + 1) % 4; ctx.sfx.pop(); render(); }),
      ctx.btn("Cycle B (+1)", () => { bVal = (bVal + 1) % 4; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 3.9: 7-Segment BCD Decoder
  function mountSevenSegmentDecoder(ctx) {
    const bits = [0, 1, 0, 1]; // 5
    // Segments a,b,c,d,e,f,g for 0..15
    const segTable = [
      [1,1,1,1,1,1,0], [0,1,1,0,0,0,0], [1,1,0,1,1,0,1], [1,1,1,1,0,0,1],
      [0,1,1,0,0,1,1], [1,0,1,1,0,1,1], [1,0,1,1,1,1,1], [1,1,1,0,0,0,0],
      [1,1,1,1,1,1,1], [1,1,1,1,0,1,1], [1,1,1,0,1,1,1], [0,0,1,1,1,1,1],
      [1,0,0,1,1,1,0], [0,1,1,1,1,0,1], [1,0,0,1,1,1,1], [1,0,0,0,1,1,1],
    ];

    const svg = ctx.svg("7-segment BCD decoder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const val = bits[0] * 8 + bits[1] * 4 + bits[2] * 2 + bits[3];
      const segs = segTable[val];
      const names = ["D (8)", "C (4)", "B (2)", "A (1)"];

      for (let i = 0; i < 4; i++) {
        svgBtn(ctx, layer, 38, 48 + i * 78, 134, 62, names[i], () => {
          bits[i] ^= 1;
          ctx.sfx.pop();
          render();
        }, { sub: String(bits[i]), active: Boolean(bits[i]) });
      }

      // 7-segment display box on right
      ctx.shape(layer, "rect", { x: 256, y: 36, width: 324, height: 326, rx: 24, fill: "#0f172a", stroke: "var(--l-axis)", "stroke-width": 3 });
      const segCoords = [
        { n: "a", x: 358, y: 66, w: 120, h: 20 },
        { n: "b", x: 482, y: 90, w: 20, h: 98 },
        { n: "c", x: 482, y: 208, w: 20, h: 98 },
        { n: "d", x: 358, y: 310, w: 120, h: 20 },
        { n: "e", x: 334, y: 208, w: 20, h: 98 },
        { n: "f", x: 334, y: 90, w: 20, h: 98 },
        { n: "g", x: 358, y: 188, w: 120, h: 20 },
      ];
      segCoords.forEach((sc, idx) => {
        const on = Boolean(segs[idx]);
        ctx.shape(layer, "rect", {
          x: sc.x,
          y: sc.y,
          width: sc.w,
          height: sc.h,
          rx: 8,
          fill: on ? "#4ade80" : "#1e293b",
          stroke: on ? "#86efac" : "#334155",
          "stroke-width": 1.5,
        });
      });

      const hexStr = val.toString(16).toUpperCase();
      ctx.status(`BCD ${bits.join("")}₂ = ${hexStr} → active segments [${"abcdefg".split("").filter((_, i) => segs[i]).join("")}]`, "good");
      addReadout(ctx, [
        ["Input DCBA", bits.join("") + "₂"],
        ["Digit", `${val} (Hex ${hexStr})`, "var(--l-on-ink)"],
        ["Lit Segments", "abcdefg".split("").filter((_, i) => segs[i]).join(" ")],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Next Digit (+1)", () => {
        const v = (bits[0] * 8 + bits[1] * 4 + bits[2] * 2 + bits[3] + 1) % 10;
        bits[0] = (v >> 3) & 1;
        bits[1] = (v >> 2) & 1;
        bits[2] = (v >> 1) & 1;
        bits[3] = v & 1;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Digit 8 (All On)", () => { bits.splice(0, 4, 1, 0, 0, 0); ctx.sfx.win(); render(); }),
    ]);
    render();
  }

  const unit3Chapters = [
    {
      id: "tautology-satisfiability",
      tier: "hs",
      icon: "✅",
      title: "Tautology & Satisfiability",
      prompt: "Scan all 4 truth assignments to classify Tautologies, Contingencies, and Contradictions!",
      speech: {
        en: "Scan every truth assignment to spot tautologies, contingencies, and contradictions!",
        fr: "Parcours toutes les lignes de vérité pour classer tautologies et contradictions !",
        zh: "扫描真值表每一行，区分永真式、可满足式和永假矛盾式！",
        yue: "掃描真值表每一行，分辨永真式、可滿足式同矛盾式！",
      },
      biggerIdea: {
        summary: "A tautology holds in every possible world; a contradiction fails in all of them; a contingency depends on the facts.",
        formula: "⊨ φ (All 1s)  |  SAT (≥1 one)  |  UNSAT (All 0s)",
        note: "Checking validity (⊨ φ) is equivalent to checking that ¬φ is unsatisfiable.",
      },
      mount: (ctx) => mountTautologySatisfiability(wrapCtx(ctx)),
    },
    {
      id: "cnf-dnf-converter",
      tier: "hs",
      icon: "🧱",
      title: "CNF & DNF Normal Forms",
      prompt: "Tap any of the 8 truth rows to build canonical Sum-of-Products DNF and Product-of-Sums CNF!",
      speech: {
        en: "Tap the eight truth table rows to assemble canonical DNF and CNF formulas!",
        fr: "Touche les huit lignes pour construire les formes normales disjonctive et conjonctive !",
        zh: "点一点三变量真值表的八个格，实时生成析取范式DNF和合取范式CNF！",
        yue: "撳下三變數真值表八格，即時砌出析取範式DNF同合取範式CNF！",
      },
      biggerIdea: {
        summary: "DNF ORs together every minterm where f=1; CNF ANDs together every negated maxterm where f=0!",
        formula: "DNF = ⋁_{f(x)=1} m_x   |   CNF = ⋀_{f(x)=0} M_x",
        note: "Every finite Boolean function has both a canonical DNF and a canonical CNF.",
      },
      mount: (ctx) => mountCnfDnfConverter(wrapCtx(ctx)),
    },
    {
      id: "karnaugh-map-4var",
      tier: "hs",
      icon: "🗺️",
      title: "4-Variable Karnaugh Map",
      prompt: "Tap Gray-code cells to wrap power-of-2 loops around edges and read the minimal SOP!",
      speech: {
        en: "Tap cells in the four-variable Karnaugh map to spot power-of-two loops and simplify!",
        fr: "Touche les cases du tableau de Karnaugh pour former des boucles et simplifier !",
        zh: "点选四变量卡诺图方格，用2的幂次圈组并跨边卷绕化简布尔式！",
        yue: "點選四變數卡諾圖方格，用2嘅冪次圈組跨邊簡化布林表達式！",
      },
      biggerIdea: {
        summary: "Karnaugh maps arrange rows and columns in Gray code (00, 01, 11, 10) so neighboring cells—even across opposite edges—differ by 1 bit!",
        formula: "2^k-cell loop eliminates k variables",
        note: "Wrapping top-to-bottom and left-to-right turns the K-map into a torus!",
      },
      mount: (ctx) => mountKarnaughMap4Var(wrapCtx(ctx)),
    },
    {
      id: "sr-latch-d-flipflop",
      tier: "hs",
      icon: "💾",
      title: "SR Latch & D Flip-Flop",
      prompt: "Pulse Set, Reset, or Clock ↑CLK with D to trap 1 bit of memory inside feedback gates!",
      speech: {
        en: "Pulse the clock or set-reset inputs to store and trace a live bit of digital memory!",
        fr: "Envoie une impulsion d'horloge pour mémoriser un bit dans la bascule D !",
        zh: "触发置位、复位或时钟上升沿，把一位二进制记忆锁进反馈触发器！",
        yue: "觸發置位、複位或者時鐘上升沿，將一位記憶鎖入正反器！",
      },
      biggerIdea: {
        summary: "Unlike combinational gates, feeding outputs back into inputs lets a circuit remember past events—forming RAM and CPU registers!",
        formula: "SR: Q⁺ = S ∨ (¬R ∧ Q)   |   D-FF: Q⁺ = D on ↑CLK",
        note: "S = R = 1 is forbidden in an SR latch because both NOR outputs are forced low.",
      },
      mount: (ctx) => mountSrLatchDFlipFlop(wrapCtx(ctx)),
    },
    {
      id: "ripple-carry-adder-4bit",
      tier: "hs",
      icon: "🔢",
      title: "4-Bit Ripple-Carry Adder",
      prompt: "Toggle 4-bit inputs A and B to watch carries ripple step-by-step from bit 0 to bit 3!",
      speech: {
        en: "Toggle four-bit inputs A and B and watch carries ripple from right to left!",
        fr: "Modifie les quatre bits de A et B pour voir la retenue se propager de droite à gauche !",
        zh: "拨动四位二进制数A和B，观察进位信号如何从低位一路串行传递到最高位！",
        yue: "撥動四位二進制數A同B，睇下進位點樣由低位逐級傳到最高位！",
      },
      biggerIdea: {
        summary: "Four full adders chain together: each bit passes its Carry Out into the next bit's Carry In, creating a ripple cascade.",
        formula: "S_i = A_i ⊕ B_i ⊕ C_i,   C_{i+1} = (A_i ∧ B_i) ∨ (C_i ∧ (A_i ⊕ B_i))",
        note: "15 + 1 triggers the worst-case 4-stage carry ripple!",
      },
      mount: (ctx) => mountRippleCarryAdder4Bit(wrapCtx(ctx)),
    },
    {
      id: "quantifier-order-game",
      tier: "hs",
      icon: "🌐",
      title: "Quantifier Order (∀∃ vs ∃∀)",
      prompt: "Tap cells in the 4×4 relation matrix to contrast 'Everyone has a match' vs 'One match for all'!",
      speech: {
        en: "Tap the matrix to see why For All Exists does not imply Exists For All!",
        fr: "Touche la matrice pour voir pourquoi Pour tout Il existe n'implique pas Il existe Pour tout !",
        zh: "点一点关系矩阵格子，亲眼看清“对所有x存在y”与“存在y对所有x”的本质区别！",
        yue: "撳下關係矩陣格，睇清楚「對所有x存在y」同「存在y對所有x」嘅分別！",
      },
      biggerIdea: {
        summary: "In ∀x ∃y R(x,y), each person x can pick a DIFFERENT partner y. In ∃y ∀x R(x,y), one hero y must match everyone!",
        formula: "∃y ∀x R(x,y)  ⊢  ∀x ∃y R(x,y)   (Converse fails on diagonal)",
        note: "Swapping quantifier order is the key subtlety in ε-δ limits and uniform continuity.",
      },
      mount: (ctx) => mountQuantifierOrderGame(wrapCtx(ctx)),
    },
    {
      id: "modus-ponens-resolution",
      tier: "hs",
      icon: "🌳",
      title: "Modus Ponens & Resolution",
      prompt: "Switch deduction rules and fire Modus Ponens, Modus Tollens, or Resolution on live premises!",
      speech: {
        en: "Step Modus Ponens, Modus Tollens, and Resolution to derive valid conclusions from premises!",
        fr: "Applique Modus Ponens, Modus Tollens et la Résolution sur des prémisses !",
        zh: "选择肯定前件、否定后件或归结规则，从前提出发推导出有效结论！",
        yue: "揀肯定前件、否定後件或者歸結規則，由前提推導出有效結論！",
      },
      biggerIdea: {
        summary: "Resolution cancels complementary literals P and ¬P across two clauses—generalizing both Modus Ponens and Modus Tollens into one universal rule!",
        formula: "(A ∨ P),  (B ∨ ¬P)   ⊢   (A ∨ B)",
        note: "Automated theorem provers and SAT solvers rely on repeated Resolution.",
      },
      mount: (ctx) => mountModusPonensResolution(wrapCtx(ctx)),
    },
    {
      id: "digital-comparator-2bit",
      tier: "hs",
      icon: "⚖️",
      title: "2-Bit Digital Comparator",
      prompt: "Tap A and B to cycle 2-bit integers and trace the XNOR & priority gates for A>B, A=B, A<B!",
      speech: {
        en: "Cycle two-bit numbers A and B to trace which comparator output wire turns on!",
        fr: "Fais varier les nombres sur deux bits A et B pour observer les sorties du comparateur !",
        zh: "切换两位二进制数A和B，追踪同或门和比较逻辑如何点亮大于、等于或小于灯！",
        yue: "切換兩位二進制數A同B，追蹤比較器點樣點著大於、等於或者小於燈！",
      },
      biggerIdea: {
        summary: "To compare two binary numbers, check the Most Significant Bit (MSB) first; only when MSB bits match (XNOR = 1) does the Low Bit decide!",
        formula: "(A = B) = (A₁ ↔ B₁) ∧ (A₀ ↔ B₀)",
        note: "Magnitude comparators drive branch instructions (<, =, >) inside every CPU.",
      },
      mount: (ctx) => mountDigitalComparator2Bit(wrapCtx(ctx)),
    },
    {
      id: "seven-segment-decoder",
      tier: "hs",
      icon: "📟",
      title: "7-Segment BCD Decoder",
      prompt: "Toggle binary bits D C B A to light the exact LED bars of a 7-segment digital clock display!",
      speech: {
        en: "Toggle binary bits D, C, B, A to light the seven-segment digital display!",
        fr: "Bascule les bits D, C, B, A pour allumer l'afficheur sept segments !",
        zh: "拨动四位BCD二进制开关，点亮数码管上对应的七段LED灯条！",
        yue: "撥動四位BCD二進制開關，點著數碼管對應嘅七段LED燈條！",
      },
      biggerIdea: {
        summary: "Each of the 7 LED bars (a through g) has its own minimized Boolean function of the 4 input bits D, C, B, A.",
        formula: "seg_k(D,C,B,A) ∈ {0, 1}  for k ∈ {a..g}",
        note: "Inputs 10–15 are often treated as 'don't cares' in BCD K-map minimization, or shown as Hex A–F!",
      },
      mount: (ctx) => mountSevenSegmentDecoder(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("logic", "u3-formal-digital-logic", unit3Chapters);
})();
