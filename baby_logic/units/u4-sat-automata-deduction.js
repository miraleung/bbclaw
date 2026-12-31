/* Unit 4 (Undergraduate): Quine-McCluskey, DPLL SAT, 2-SAT, FSMs, LTL, Fitch & BDDs (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLogicKit;
  const { Algo, clamp, wrapCtx, addReadout, ctrlRow, callout, svgBtn, drawWire } = K;

  // 4.1: Quine-McCluskey Prime Implicants
  function mountQuineMcCluskeyPrimes(ctx) {
    // 3-var minterms 0..7
    const minterms = new Set([0, 1, 2, 5, 6, 7]);
    let stage = 0; // 0: group by popcount, 1: 1-cube merges, 2: prime implicants

    const svg = ctx.svg("Quine-McCluskey prime implicant table", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    const bin3 = (n) => n.toString(2).padStart(3, "0");
    const popcount = (s) => s.split("").filter((c) => c === "1").length;

    function computeQM() {
      const list = [...minterms].sort((a, b) => a - b);
      let cur = list.map((m) => ({ bits: bin3(m), cover: [m], used: false }));
      const cols = [cur];
      const primes = [];

      while (cur.length) {
        const nextMap = new Map();
        const next = [];
        for (let i = 0; i < cur.length; i++) {
          for (let j = i + 1; j < cur.length; j++) {
            const a = cur[i].bits;
            const b = cur[j].bits;
            let diff = 0;
            let pos = -1;
            for (let k = 0; k < 3; k++) {
              if (a[k] !== b[k]) {
                diff++;
                pos = k;
              }
            }
            if (diff === 1) {
              cur[i].used = true;
              cur[j].used = true;
              const merged = a.slice(0, pos) + "-" + a.slice(pos + 1);
              if (!nextMap.has(merged)) {
                const item = { bits: merged, cover: [...new Set([...cur[i].cover, ...cur[j].cover])].sort((x, y) => x - y), used: false };
                nextMap.set(merged, item);
                next.push(item);
              }
            }
          }
        }
        for (const item of cur) if (!item.used) primes.push(item);
        if (!next.length) break;
        cols.push(next);
        cur = next;
      }
      return { cols, primes };
    }

    function termStr(bits) {
      const names = ["A", "B", "C"];
      const out = [];
      for (let i = 0; i < 3; i++) {
        if (bits[i] === "1") out.push(names[i]);
        else if (bits[i] === "0") out.push("¬" + names[i]);
      }
      return out.join("") || "1";
    }

    function render() {
      layer.replaceChildren();
      // Top row: toggle minterms m0..m7
      for (let m = 0; m < 8; m++) {
        const on = minterms.has(m);
        svgBtn(ctx, layer, 22 + m * 76, 16, 68, 60, `m${m}`, () => {
          if (on && minterms.size > 1) minterms.delete(m);
          else minterms.add(m);
          ctx.sfx.pop();
          render();
        }, { sub: bin3(m), active: on });
      }

      const qm = computeQM();
      const maxCols = Math.min(3, qm.cols.length);
      for (let c = 0; c < maxCols; c++) {
        const x = 24 + c * 144;
        const activeCol = c <= stage;
        ctx.shape(layer, "rect", { x, y: 88, width: 132, height: 222, rx: 14, fill: activeCol ? "var(--l-card)" : "var(--l-panel)", stroke: activeCol ? "var(--l-on)" : "var(--l-line)", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: x + 66, y: 110, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--l-ink)" }, `${c}-Cube Col`);
        if (activeCol) {
          qm.cols[c].slice(0, 7).forEach((item, idx) => {
            const yy = 132 + idx * 25;
            const mark = item.used ? "✓" : "★";
            ctx.shape(layer, "text", { x: x + 12, y: yy, "font-size": 12, "font-weight": 800, fill: item.used ? "var(--l-muted)" : "var(--l-on-ink)" }, `${item.bits} (${item.cover.join(",")}) ${mark}`);
          });
        }
      }

      // Prime implicants box
      ctx.shape(layer, "rect", { x: 458, y: 88, width: 162, height: 222, rx: 14, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 539, y: 110, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--l-on-ink)" }, "Prime Implicants");
      qm.primes.slice(0, 7).forEach((p, i) => {
        ctx.shape(layer, "text", { x: 472, y: 136 + i * 25, "font-size": 12.5, "font-weight": 800, fill: "var(--l-ink)" }, `★ ${termStr(p.bits)} [${p.bits}]`);
      });

      const sop = qm.primes.map((p) => termStr(p.bits)).join(" ∨ ") || "0";
      callout(ctx, layer, 320, 352, `SOP from Primes: ${sop}`, { fontSize: 14 });
      ctx.status(`Step ${stage + 1}/3: Found ${qm.primes.length} prime implicant(s).`, "good");
      addReadout(ctx, [
        ["Minterms", String(minterms.size)],
        ["Prime Implicants", String(qm.primes.length), "var(--l-on-ink)"],
        ["Stage", ["0-Cubes", "1-Cube Merges", "All Primes"][stage]],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "1. Group"], ["1", "2. Merge"], ["2", "3. Primes"]], "0", (v) => {
        stage = Number(v);
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Next Merge Step", () => { stage = (stage + 1) % 3; ctx.sfx.whoosh(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 4.2: DPLL SAT Backtracking (uses StemEngines.algo.dpllSatTrace)
  function mountDpllSatBacktracking(ctx) {
    const benchmarks = [
      { name: "SAT (Unit Prop)", clauses: [[1, 2], [-1, 3], [-2, -3], [1]], vars: 3 },
      { name: "Branch & Backtrack", clauses: [[1, 2], [-1, 2], [1, -2], [-2, 3]], vars: 3 },
      { name: "UNSAT Conflict", clauses: [[1, 2], [1, -2], [-1, 2], [-1, -2]], vars: 2 },
    ];
    let bIdx = 0;
    let stepIdx = 0;
    let frames = [];

    const svg = ctx.svg("DPLL SAT backtracking tracer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function rebuild() {
      const bm = benchmarks[bIdx];
      frames = Algo.dpllSatTrace ? Algo.dpllSatTrace(bm.clauses, bm.vars) : [{ assign: {}, note: "Ready" }];
      stepIdx = clamp(stepIdx, 0, frames.length - 1);
    }

    function fmtLit(l) {
      return l > 0 ? `x${l}` : `¬x${Math.abs(l)}`;
    }

    function render() {
      layer.replaceChildren();
      const bm = benchmarks[bIdx];
      const f = frames[stepIdx] || { assign: {}, note: "Ready" };

      callout(ctx, layer, 320, 34, f.note || "DPLL Step", {
        fontSize: 14,
        bg: f.solved ? "var(--l-on-soft)" : f.conflict ? "var(--l-coral-soft)" : "var(--l-panel)",
        color: f.solved ? "var(--l-on-ink)" : f.conflict ? "var(--l-coral-ink)" : "var(--l-ink)",
      });

      // Clauses grid
      bm.clauses.forEach((cl, i) => {
        const x = 36 + (i % 2) * 290;
        const y = 74 + Math.floor(i / 2) * 70;
        let sat = false;
        let falsified = true;
        for (const l of cl) {
          const val = f.assign?.[Math.abs(l)];
          if (val === undefined) falsified = false;
          else if ((l > 0 && val) || (l < 0 && !val)) sat = true;
        }
        const conflict = !sat && falsified;
        ctx.shape(layer, "rect", {
          x,
          y,
          width: 274,
          height: 56,
          rx: 14,
          fill: sat ? "var(--l-on-soft)" : conflict ? "var(--l-coral-soft)" : "var(--l-card)",
          stroke: sat ? "var(--l-on)" : conflict ? "var(--l-coral)" : "var(--l-line)",
          "stroke-width": 2.2,
        });
        ctx.shape(layer, "text", { x: x + 137, y: y + 34, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-ink)" }, `C${i + 1}: (${cl.map(fmtLit).join(" ∨ ")})  ${sat ? "✓" : conflict ? "✕" : "?"}`);
      });

      // Variable assignments
      for (let v = 1; v <= bm.vars; v++) {
        const val = f.assign?.[v];
        const x = 84 + (v - 1) * 168;
        ctx.shape(layer, "rect", {
          x,
          y: 236,
          width: 144,
          height: 76,
          rx: 16,
          fill: val === true ? "var(--l-on-soft)" : val === false ? "var(--l-amber-soft)" : "var(--l-panel)",
          stroke: val === undefined ? "var(--l-line)" : "var(--l-axis)",
          "stroke-width": 2.2,
        });
        ctx.shape(layer, "text", { x: x + 72, y: 268, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-ink)" }, `Var x${v}`);
        ctx.shape(layer, "text", { x: x + 72, y: 294, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: val === undefined ? "var(--l-muted)" : "var(--l-ink)" }, val === undefined ? "Unassigned" : val ? "TRUE" : "FALSE");
      }

      svgBtn(ctx, layer, 170, 324, 300, 60, stepIdx < frames.length - 1 ? "Step DPLL Forward ▶" : "↺ Restart Trace", () => {
        stepIdx = stepIdx < frames.length - 1 ? stepIdx + 1 : 0;
        ctx.sfx.pop();
        render();
      }, { active: true });

      ctx.status(`Step ${stepIdx + 1}/${frames.length}: ${f.note}`, f.solved ? "good" : f.conflict ? "warn" : "");
      addReadout(ctx, [
        ["Step", `${stepIdx + 1} / ${frames.length}`],
        ["Verdict", f.solved ? "SAT!" : f.conflict ? "CONFLICT" : "Searching…"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "Unit Prop"], ["1", "Backtrack"], ["2", "UNSAT"]], "0", (v) => {
        bIdx = Number(v);
        stepIdx = 0;
        rebuild();
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("◀ Back", () => { stepIdx = Math.max(0, stepIdx - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("Step ▶", () => { stepIdx = Math.min(frames.length - 1, stepIdx + 1); ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺ Reset", () => { stepIdx = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    rebuild();
    render();
  }

  // 4.3: 2-SAT Implication Graph & SCCs
  function mountTwoSatImplicationScc(ctx) {
    // 2 variables x1, x2 -> 4 literals: 0:x1, 1:¬x1, 2:x2, 3:¬x2
    const activeClauses = [true, true, true, false];
    const allClauses = [
      { label: "(x₁ ∨ x₂)", a: 0, b: 2 },
      { label: "(¬x₁ ∨ x₂)", a: 1, b: 2 },
      { label: "(x₁ ∨ ¬x₂)", a: 0, b: 3 },
      { label: "(¬x₁ ∨ ¬x₂)", a: 1, b: 3 },
    ];
    const negOf = (u) => u ^ 1;
    const nodes = [
      { id: 0, name: "x₁", x: 180, y: 110 },
      { id: 1, name: "¬x₁", x: 460, y: 110 },
      { id: 2, name: "x₂", x: 180, y: 270 },
      { id: 3, name: "¬x₂", x: 460, y: 270 },
    ];

    const svg = ctx.svg("2-SAT implication graph and SCC detector", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function findSCCs(edges) {
      const adj = [[], [], [], []];
      for (const [u, v] of edges) adj[u].push(v);
      let idx = 0;
      const indices = [-1, -1, -1, -1];
      const low = [0, 0, 0, 0];
      const onStack = [false, false, false, false];
      const stack = [];
      const sccs = [];
      function strong(v) {
        indices[v] = low[v] = idx++;
        stack.push(v);
        onStack[v] = true;
        for (const w of adj[v]) {
          if (indices[w] === -1) {
            strong(w);
            low[v] = Math.min(low[v], low[w]);
          } else if (onStack[w]) {
            low[v] = Math.min(low[v], indices[w]);
          }
        }
        if (low[v] === indices[v]) {
          const comp = [];
          while (true) {
            const w = stack.pop();
            onStack[w] = false;
            comp.push(w);
            if (w === v) break;
          }
          sccs.push(comp);
        }
      }
      for (let v = 0; v < 4; v++) if (indices[v] === -1) strong(v);
      return sccs;
    }

    function render() {
      layer.replaceChildren();
      const edges = [];
      allClauses.forEach((c, i) => {
        if (!activeClauses[i]) return;
        edges.push([negOf(c.a), c.b]);
        edges.push([negOf(c.b), c.a]);
      });

      const sccs = findSCCs(edges);
      const compOf = {};
      sccs.forEach((c, idx) => c.forEach((u) => (compOf[u] = idx)));
      const clash1 = compOf[0] === compOf[1];
      const clash2 = compOf[2] === compOf[3];
      const sat = !clash1 && !clash2;

      const defs = ctx.shape(layer, "defs", {});
      const mk = ctx.shape(defs, "marker", { id: "sat-arr", viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" });
      ctx.shape(mk, "path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "var(--l-sky)" });

      // Clause toggle pills along top
      allClauses.forEach((c, i) => {
        svgBtn(ctx, layer, 28 + i * 150, 14, 138, 60, c.label, () => {
          activeClauses[i] = !activeClauses[i];
          ctx.sfx.pop();
          render();
        }, { active: activeClauses[i] });
      });

      for (const [u, v] of edges) {
        const nu = nodes[u];
        const nv = nodes[v];
        const dx = nv.x - nu.x;
        const dy = nv.y - nu.y;
        const len = Math.hypot(dx, dy) || 1;
        const x1 = nu.x + (dx / len) * 32;
        const y1 = nu.y + (dy / len) * 32;
        const x2 = nv.x - (dx / len) * 36;
        const y2 = nv.y - (dy / len) * 36;
        ctx.shape(layer, "line", { x1, y1, x2, y2, stroke: "var(--l-sky)", "stroke-width": 2.4, "marker-end": "url(#sat-arr)" });
      }

      for (const n of nodes) {
        const inClash = (n.id < 2 && clash1) || (n.id >= 2 && clash2);
        ctx.shape(layer, "circle", {
          cx: n.x,
          cy: n.y,
          r: 29,
          fill: inClash ? "var(--l-coral-soft)" : "var(--l-on-soft)",
          stroke: inClash ? "var(--l-coral)" : "var(--l-on)",
          "stroke-width": 2.8,
        });
        ctx.shape(layer, "text", { x: n.x, y: n.y + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--l-ink)" }, n.name);
      }

      callout(ctx, layer, 320, 354, sat ? "SATISFIABLE! Every x and ¬x lie in separate SCCs." : "UNSAT! A literal and its negation share one SCC cycle!", {
        fontSize: 13.5,
        bg: sat ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: sat ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.status(sat ? "2-SAT is SAT! Follow SCCs in reverse topological order." : "UNSAT! Cycle traps x and ¬x in the same strongly connected component.", sat ? "good" : "warn");
      addReadout(ctx, [
        ["Active Clauses", String(activeClauses.filter(Boolean).length)],
        ["SCC Count", String(sccs.length)],
        ["2-SAT Verdict", sat ? "SAT" : "UNSAT", sat ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Make UNSAT (All 4)", () => { activeClauses.fill(true); ctx.sfx.whoosh(); render(); }),
      ctx.btn("Make SAT (3 Clauses)", () => { activeClauses.splice(0, 4, true, true, true, false); ctx.sfx.win(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 4.4: Moore & Mealy Finite-State Machine (101 detector)
  function mountMooreMealyFsm(ctx) {
    let mode = "MOORE";
    let state = "S0";
    const history = [];

    const states = [
      { id: "S0", x: 112, y: 185, label: "S0 (Start)", mooreOut: 0 },
      { id: "S1", x: 266, y: 185, label: "S1 (Got 1)", mooreOut: 0 },
      { id: "S2", x: 420, y: 185, label: "S2 (Got 10)", mooreOut: 0 },
      { id: "S3", x: 544, y: 185, label: "S3 (101!)", mooreOut: 1 },
    ];

    const svg = ctx.svg("Moore vs Mealy finite state machine", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function stepBit(bit) {
      let out = 0;
      if (state === "S0") state = bit === 1 ? "S1" : "S0";
      else if (state === "S1") state = bit === 0 ? "S2" : "S1";
      else if (state === "S2") {
        if (bit === 1) {
          if (mode === "MEALY") out = 1;
          state = "S3";
        } else {
          state = "S0";
        }
      } else if (state === "S3") {
        state = bit === 1 ? "S1" : "S2";
      }
      if (mode === "MOORE") out = state === "S3" ? 1 : 0;
      history.push({ bit, out, state });
      if (history.length > 10) history.shift();
      if (out) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 36, mode === "MOORE" ? "Moore FSM: Output depends ONLY on current state (S3 ⇒ 1)" : "Mealy FSM: Output fires immediately on edge (S2 + '1' ⇒ 1)", { fontSize: 13 });

      for (let i = 0; i < states.length - 1; i++) {
        drawWire(ctx, layer, `M ${states[i].x + 38} 185 L ${states[i + 1].x - 38} 185`, state === states[i + 1].id, 3.5);
      }

      for (const st of states) {
        const cur = state === st.id;
        ctx.shape(layer, "circle", {
          cx: st.x,
          cy: st.y,
          r: 38,
          fill: st.id === "S3" && cur ? "var(--l-on-soft)" : cur ? "var(--l-sky-soft)" : "var(--l-card)",
          stroke: cur ? "var(--l-on)" : "var(--l-line)",
          "stroke-width": cur ? 3.4 : 2,
        });
        ctx.shape(layer, "text", { x: st.x, y: st.y - 2, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-ink)" }, st.id);
        ctx.shape(layer, "text", { x: st.x, y: st.y + 17, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--l-muted)" }, mode === "MOORE" ? `out=${st.mooreOut}` : st.id === "S2" ? "on 1→1" : "on →0");
      }

      svgBtn(ctx, layer, 136, 260, 168, 62, "Feed Bit '0'", () => stepBit(0), { sub: "Input 0" });
      svgBtn(ctx, layer, 336, 260, 168, 62, "Feed Bit '1'", () => stepBit(1), { sub: "Input 1", active: true });

      const tape = history.map((h) => `${h.bit}(${h.out})`).join(" ") || "Feed 1 → 0 → 1 to detect!";
      callout(ctx, layer, 320, 358, `Stream [bit(out)]: ${tape}`, { fontSize: 12.5 });

      const lastOut = history.length ? history[history.length - 1].out : 0;
      ctx.status(lastOut ? "Sequence 101 detected! Output = 1!" : `In state ${state}. Feed bits 1, 0, 1!`, lastOut ? "good" : "");
      addReadout(ctx, [
        ["Machine", mode],
        ["Current State", state],
        ["Last Output", String(lastOut), lastOut ? "var(--l-on-ink)" : "var(--l-muted)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["MOORE", "Moore (State)"], ["MEALY", "Mealy (Edge)"]], "MOORE", (v) => {
        mode = v;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Feed 0", () => stepBit(0)),
      ctx.btn("Feed 1", () => stepBit(1), { primary: true }),
      ctx.btn("Reset FSM", () => { state = "S0"; history.length = 0; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 4.5: Linear Temporal Logic (LTL □, ◇, ○, U)
  function mountLtlTemporalTimeline(ctx) {
    const p = [1, 1, 0, 1, 1, 1];
    const q = [0, 0, 1, 0, 0, 1];
    let op = "GLOBALLY";

    const svg = ctx.svg("Linear temporal logic timeline", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function evalAt(t) {
      if (op === "GLOBALLY") return p.slice(t).every(Boolean); // □p
      if (op === "EVENTUALLY") return p.slice(t).some(Boolean); // ◇p
      if (op === "NEXT") return t + 1 < p.length ? Boolean(p[t + 1]) : false; // ○p
      // p U q
      for (let k = t; k < q.length; k++) {
        if (q[k]) return true;
        if (!p[k]) return false;
      }
      return false;
    }

    function render() {
      layer.replaceChildren();
      const labels = { GLOBALLY: "□p (Always p)", EVENTUALLY: "◇p (Eventually p)", NEXT: "○p (Next state p)", UNTIL: "p U q (p holds until q)" };
      callout(ctx, layer, 320, 36, `Evaluating at t₀: ${labels[op]}`, { fontSize: 15 });

      for (let t = 0; t < 6; t++) {
        const x = 32 + t * 98;
        const sat = evalAt(t);
        ctx.shape(layer, "rect", {
          x,
          y: 74,
          width: 88,
          height: 50,
          rx: 12,
          fill: sat ? "var(--l-on-soft)" : "var(--l-coral-soft)",
          stroke: sat ? "var(--l-on)" : "var(--l-coral)",
          "stroke-width": 2,
        });
        ctx.shape(layer, "text", { x: x + 44, y: 104, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-ink)" }, `t${t}: ${sat ? "✓" : "✕"}`);

        svgBtn(ctx, layer, x, 148, 88, 66, `p(t${t})`, () => { p[t] ^= 1; ctx.sfx.pop(); render(); }, { sub: p[t] ? "1" : "0", active: Boolean(p[t]) });
        svgBtn(ctx, layer, x, 232, 88, 66, `q(t${t})`, () => { q[t] ^= 1; ctx.sfx.pop(); render(); }, { sub: q[t] ? "1" : "0", active: Boolean(q[t]) });
      }

      const holdsAt0 = evalAt(0);
      callout(ctx, layer, 320, 344, holdsAt0 ? `t₀ ⊨ ${labels[op]}  (TRUE)` : `t₀ ⊭ ${labels[op]}  (FALSE)`, {
        fontSize: 15,
        bg: holdsAt0 ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: holdsAt0 ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.status(`At t₀: ${labels[op]} is ${holdsAt0 ? "TRUE" : "FALSE"}. Tap states t₀..t₅!`, holdsAt0 ? "good" : "warn");
      addReadout(ctx, [
        ["Formula", labels[op]],
        ["At t₀", holdsAt0 ? "SATISFIED" : "VIOLATED", holdsAt0 ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["GLOBALLY", "□p"], ["EVENTUALLY", "◇p"], ["NEXT", "○p"], ["UNTIL", "p U q"]], "GLOBALLY", (v) => {
        op = v;
        render();
      }),
    );
    render();
  }

  // 4.6: Natural Deduction & Fitch Boxes
  function mountFitchNaturalDeduction(ctx) {
    let step = 1;
    const steps = [
      { line: "1. P ∧ Q", rule: "Assumption (Box)", depth: 0 },
      { line: "2. P", rule: "∧Elim (1)", depth: 0 },
      { line: "3. Q", rule: "∧Elim (1)", depth: 0 },
      { line: "4. Q ∧ P", rule: "∧Intro (3, 2)", depth: 0 },
      { line: "5. (P ∧ Q) → (Q ∧ P)", rule: "→Intro (1–4)", depth: 0, boxEnd: true },
    ];

    const svg = ctx.svg("Fitch natural deduction subproof box", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 22, step < steps.length ? "Tap the Fitch Box or any line to apply the next rule!" : "Q.E.D.! Tap any line to inspect or restart!", {
        fontSize: 13.5,
        bg: step === steps.length ? "var(--l-on-soft)" : "var(--l-panel)",
        color: step === steps.length ? "var(--l-on-ink)" : "var(--l-ink)",
      });

      // Interactive Subproof box covering lines 1..4
      const boxRect = ctx.shape(layer, "rect", {
        x: 56,
        y: 44,
        width: 528,
        height: 254,
        rx: 14,
        fill: "var(--l-sky-soft)",
        opacity: 0.45,
        stroke: "var(--l-sky)",
        "stroke-width": 2.2,
      });
      K.makeClickable(
        boxRect,
        () => {
          step = step < steps.length ? step + 1 : 1;
          if (step === steps.length) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        },
        "Fitch subproof box: click to apply next deduction rule",
      );
      ctx.shape(layer, "line", { x1: 56, y1: 112, x2: 584, y2: 112, stroke: "var(--l-sky)", "stroke-width": 2, "pointer-events": "none" });

      for (let i = 0; i < step; i++) {
        const s = steps[i];
        const y = i === 4 ? 310 : 50 + i * 62;
        const bx = s.boxEnd ? 48 : 72;
        const bw = s.boxEnd ? 544 : 496;
        svgBtn(ctx, layer, bx, y, bw, 59, "", () => {
          step = i + 1 === step && step < steps.length ? step + 1 : i + 1;
          if (step === steps.length) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }, {
          active: i === step - 1,
          fill: i === step - 1 ? "var(--l-on-soft)" : "var(--l-card)",
          stroke: i === step - 1 ? "var(--l-on)" : "var(--l-line)",
          ariaLabel: `Proof line ${s.line} by ${s.rule}`,
        });
        ctx.shape(layer, "text", { x: bx + 18, y: y + 34, "font-size": 15, "font-weight": 900, fill: "var(--l-ink)", "pointer-events": "none" }, s.line);
        ctx.shape(layer, "text", { x: bx + bw - 18, y: y + 34, "text-anchor": "end", "font-size": 13.5, "font-weight": 800, fill: "var(--l-on-ink)", "pointer-events": "none" }, s.rule);
      }

      ctx.status(step === steps.length ? "Q.E.D.! Discharged assumption box via →Intro!" : `Step ${step}/${steps.length}: ${steps[step - 1].rule}`, step === steps.length ? "good" : "");
      addReadout(ctx, [
        ["Lines", `${step} / ${steps.length}`],
        ["Latest Rule", steps[step - 1].rule],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("◀ Undo", () => { step = Math.max(1, step - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("Step Rule ▶", () => { step = Math.min(steps.length, step + 1); ctx.sfx.win(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 4.7: Herbrand Universe & Compactness
  function mountHerbrandCompactness(ctx) {
    let depth = 1;
    let unsatSlice = false;

    const svg = ctx.svg("Herbrand universe and compactness explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function termsAt(d) {
      let t = "c";
      const out = [t];
      for (let i = 1; i <= d; i++) {
        t = `f(${t})`;
        out.push(t);
      }
      return out;
    }

    function render() {
      layer.replaceChildren();
      const terms = termsAt(depth);
      callout(ctx, layer, 320, 34, "Herbrand Base for constant c & unary function f(x)", { fontSize: 14 });

      terms.forEach((t, i) => {
        const y = 78 + i * 54;
        const clash = unsatSlice && i === terms.length - 1;
        ctx.shape(layer, "rect", {
          x: 54,
          y,
          width: 532,
          height: 44,
          rx: 12,
          fill: clash ? "var(--l-coral-soft)" : "var(--l-on-soft)",
          stroke: clash ? "var(--l-coral)" : "var(--l-on)",
          "stroke-width": 2,
        });
        ctx.shape(layer, "text", { x: 84, y: y + 27, "font-size": 14.5, "font-weight": 900, fill: "var(--l-ink)" }, `Level ${i}:  P(${t})`);
        ctx.shape(layer, "text", { x: 560, y: y + 27, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: clash ? "var(--l-coral-ink)" : "var(--l-on-ink)" }, clash ? "Clashes with ¬P(fⁿ(c))!" : "Consistent ground instance");
      });

      svgBtn(ctx, layer, 96, 320, 204, 60, "Expand Term Depth +1", () => {
        depth = depth >= 3 ? 0 : depth + 1;
        ctx.sfx.pop();
        render();
      }, { active: true });
      svgBtn(ctx, layer, 340, 320, 204, 60, unsatSlice ? "Clear ¬P(fⁿ(c))" : "Inject Finite Conflict", () => {
        unsatSlice = !unsatSlice;
        ctx.sfx.whoosh();
        render();
      }, { active: unsatSlice });

      ctx.status(
        unsatSlice
          ? `Compactness! Finite subset at depth ${depth} is already UNSAT!`
          : `Expanded ${terms.length} Herbrand ground terms (depth ${depth}).`,
        unsatSlice ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Term Depth", `k = ${depth}`],
        ["Ground Terms", String(terms.length)],
        ["Compactness", unsatSlice ? "Finite UNSAT!" : "Satisfiable"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Depth +1", () => { depth = depth >= 3 ? 0 : depth + 1; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Toggle Conflict", () => { unsatSlice = !unsatSlice; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 4.8: Horn Clauses & Prolog Unification
  function mountHornPrologUnification(ctx) {
    let queryIdx = 0;
    let step = 1;
    const queries = [
      { q: "?- grand(ada, X).", bind: "X = linus", trace: ["1. Match grand(ada, X) :- parent(ada, Y), parent(Y, X)", "2. Unify parent(ada, Y) with fact parent(ada, grace) ⇒ Y = grace", "3. Unify parent(grace, X) with fact parent(grace, linus) ⇒ X = linus!"] },
      { q: "?- parent(grace, linus).", bind: "true.", trace: ["1. Scan facts for parent(grace, linus)", "2. Exact match with ground Horn unit clause!", "3. SLD derivation succeeds (empty goal □)!"] },
    ];

    const svg = ctx.svg("Horn clause and Prolog unification stepper", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const qu = queries[queryIdx];
      callout(ctx, layer, 320, 34, `KB: parent(ada, grace).  parent(grace, linus).  grand(A,C) :- parent(A,B), parent(B,C).`, { fontSize: 11.5 });
      callout(ctx, layer, 320, 82, `Query: ${qu.q}`, { fontSize: 15.5, bg: "var(--l-sky-soft)", color: "var(--l-sky-ink)" });

      for (let i = 0; i < step; i++) {
        const y = 128 + i * 60;
        ctx.shape(layer, "rect", { x: 44, y, width: 552, height: 48, rx: 12, fill: i === 2 ? "var(--l-on-soft)" : "var(--l-card)", stroke: i === 2 ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: 64, y: y + 29, "font-size": 13, "font-weight": 800, fill: "var(--l-ink)" }, qu.trace[i]);
      }

      svgBtn(ctx, layer, 180, 320, 280, 60, step < 3 ? "Step Unification ▶" : `Result: ${qu.bind} (Restart)`, () => {
        step = step < 3 ? step + 1 : 1;
        if (step === 3) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { active: step === 3 });

      ctx.status(step === 3 ? `Prolog unified: ${qu.bind}` : `Step ${step}/3 in SLD resolution.`, step === 3 ? "good" : "");
      addReadout(ctx, [
        ["SLD Step", `${step} / 3`],
        ["Substitution", step === 3 ? qu.bind : "Unifying…", "var(--l-on-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "?- grand(ada, X)"], ["1", "?- parent(grace, linus)"]], "0", (v) => {
        queryIdx = Number(v);
        step = 1;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Step Resolution ▶", () => { step = step < 3 ? step + 1 : 1; ctx.sfx.win(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 4.9: Ordered BDD Reduction
  function mountOrderedBddReduction(ctx) {
    let reduced = false;
    let goodOrder = true; // x3 -> x1 -> x2 vs x1 -> x2 -> x3 for f = (x1 ∧ x2) ∨ x3
    const assign = { x1: 1, x2: 0, x3: 1 };

    const svg = ctx.svg("Ordered BDD reduction visualizer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function evalF() {
      return (assign.x1 & assign.x2) | assign.x3;
    }

    function render() {
      layer.replaceChildren();
      const out = evalF();
      const nodeCount = reduced ? (goodOrder ? 5 : 6) : 9;
      callout(ctx, layer, 320, 28, `f = (x₁ ∧ x₂) ∨ x₃ = ${out}  |  Tap any decision node to flip its bit!`, { fontSize: 13.5 });

      // Build explicit DAG with hi (1) and lo (0) edges so root-to-leaf path traces accurately
      const tree = reduced
        ? goodOrder
          ? {
              nodes: [
                { id: "r", v: "x3", label: "x₃", x: 320, y: 84, lo: "n1", hi: "t1" },
                { id: "n1", v: "x1", label: "x₁", x: 200, y: 174, lo: "t0", hi: "n2" },
                { id: "n2", v: "x2", label: "x₂", x: 320, y: 254, lo: "t0", hi: "t1" },
                { id: "t0", label: "0", x: 180, y: 344, term: true },
                { id: "t1", label: "1", x: 460, y: 344, term: true },
              ],
            }
          : {
              nodes: [
                { id: "r", v: "x1", label: "x₁", x: 320, y: 84, lo: "n3a", hi: "n2" },
                { id: "n2", v: "x2", label: "x₂", x: 440, y: 168, lo: "n3a", hi: "t1" },
                { id: "n3a", v: "x3", label: "x₃", x: 200, y: 234, lo: "t0", hi: "t1" },
                { id: "t0", label: "0", x: 180, y: 344, term: true },
                { id: "t1", label: "1", x: 460, y: 344, term: true },
              ],
            }
        : {
            nodes: [
              { id: "r", v: "x1", label: "x₁", x: 320, y: 80, lo: "a0", hi: "a1" },
              { id: "a0", v: "x2", label: "x₂", x: 184, y: 158, lo: "b0", hi: "b1" },
              { id: "a1", v: "x2", label: "x₂", x: 456, y: 158, lo: "b2", hi: "b3" },
              { id: "b0", v: "x3", label: "x₃", x: 108, y: 242, lo: "t0", hi: "t1" },
              { id: "b1", v: "x3", label: "x₃", x: 250, y: 242, lo: "t0", hi: "t1" },
              { id: "b2", v: "x3", label: "x₃", x: 390, y: 242, lo: "t0", hi: "t1" },
              { id: "b3", v: "x3", label: "x₃", x: 532, y: 242, lo: "t1", hi: "t1" },
              { id: "t0", label: "0", x: 180, y: 344, term: true },
              { id: "t1", label: "1", x: 460, y: 344, term: true },
            ],
          };

      const byId = new Map(tree.nodes.map((n) => [n.id, n]));
      const activeNodes = new Set();
      const activeEdges = new Set();
      let cur = byId.get("r");
      while (cur) {
        activeNodes.add(cur.id);
        if (cur.term) break;
        const bit = assign[cur.v];
        const nextId = bit ? cur.hi : cur.lo;
        activeEdges.add(`${cur.id}->${nextId}:${bit}`);
        cur = byId.get(nextId);
      }

      for (const n of tree.nodes) {
        if (n.term) continue;
        for (const [bit, tgtId] of [[0, n.lo], [1, n.hi]]) {
          const tgt = byId.get(tgtId);
          if (!tgt) continue;
          const isHot = activeEdges.has(`${n.id}->${tgtId}:${bit}`);
          const offset = bit === 0 ? -5 : 5;
          ctx.shape(layer, "line", {
            x1: n.x + offset,
            y1: n.y + 24,
            x2: tgt.x + offset,
            y2: tgt.y - (tgt.term ? 18 : 24),
            stroke: isHot ? "var(--l-on)" : "var(--l-line)",
            "stroke-width": isHot ? 4.4 : 2,
            "stroke-dasharray": bit === 0 ? "6 4" : null,
          });
        }
      }

      for (const n of tree.nodes) {
        const isHot = activeNodes.has(n.id);
        if (n.term) {
          ctx.shape(layer, "rect", {
            x: n.x - 28,
            y: n.y - 20,
            width: 56,
            height: 40,
            rx: 10,
            fill: isHot ? (n.label === "1" ? "var(--l-on-soft)" : "var(--l-coral-soft)") : "var(--l-panel)",
            stroke: isHot ? "var(--l-on)" : "var(--l-axis)",
            "stroke-width": isHot ? 3 : 2,
          });
          ctx.shape(layer, "text", { x: n.x, y: n.y + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--l-ink)" }, n.label);
        } else {
          const val = assign[n.v];
          const g = svgBtn(ctx, layer, n.x - 30, n.y - 30, 60, 60, `${n.label}=${val}`, () => {
            assign[n.v] ^= 1;
            ctx.sfx.pop();
            render();
          }, {
            rx: 30,
            active: isHot,
            fill: isHot ? "var(--l-sky-soft)" : "var(--l-card)",
            stroke: isHot ? "var(--l-on)" : "var(--l-sky)",
            ink: "var(--l-ink)",
            ariaLabel: `Toggle BDD variable ${n.label} (currently ${val})`,
            pressed: Boolean(val),
          });
          if (!isHot) g.setAttribute("opacity", "0.85");
        }
      }

      ctx.status(
        reduced
          ? `Reduced OBDD (${nodeCount} nodes) · (${assign.x1},${assign.x2},${assign.x3}) → ${out}`
          : `Unreduced tree (9 nodes) · (${assign.x1},${assign.x2},${assign.x3}) → ${out}`,
        "good",
      );
      addReadout(ctx, [
        ["Assignment", `x₁=${assign.x1}, x₂=${assign.x2}, x₃=${assign.x3}`],
        ["f(x)", String(out), "var(--l-on-ink)"],
        ["Nodes", `${tree.nodes.length} (${reduced ? "Reduced" : "Tree"})`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["good", "Order x₃,x₁,x₂"], ["bad", "Order x₁,x₂,x₃"]], "good", (v) => {
        goodOrder = v === "good";
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Reduce / Expand OBDD", () => { reduced = !reduced; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Flip x₁", () => { assign.x1 ^= 1; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip x₃", () => { assign.x3 ^= 1; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  const unit4Chapters = [
    {
      id: "quine-mccluskey-primes",
      tier: "ug",
      icon: "🧩",
      title: "Quine-McCluskey Prime Implicants",
      prompt: "Toggle minterms m₀..m₇ and step Hamming-distance-1 merging to find all prime implicants!",
      speech: {
        en: "Toggle minterms and merge binary strings that differ by one bit to find prime implicants!",
        fr: "Active des mintermes et fusionne les codes différant d'un bit pour trouver les impliquants premiers !",
        zh: "勾选最小项并按海明距离为1逐列合并，提取全部质蕴含项！",
        yue: "揀選最小項再將相差一位嘅編碼逐列合併，搵出全部質蘊含項！",
      },
      biggerIdea: {
        summary: "Quine-McCluskey tabularly generalizes K-maps to any number of variables by grouping minterms by 1-bit count and merging adjacent pairs.",
        formula: "X·Y + X·¬Y = X   (merge pairs differing in 1 bit)",
        note: "Essential prime implicants cover at least one minterm no other prime covers.",
      },
      mount: (ctx) => mountQuineMcCluskeyPrimes(wrapCtx(ctx)),
    },
    {
      id: "dpll-sat-backtracking",
      tier: "ug",
      icon: "🌲",
      title: "DPLL SAT Backtracking",
      prompt: "Step unit propagation, branching, and conflict backtracking across live CNF SAT benchmarks!",
      speech: {
        en: "Step through unit propagation, branching, and conflict backtracking in the DPLL SAT solver!",
        fr: "Avance pas à pas dans la propagation unitaire et le retour sur conflit DPLL !",
        zh: "单步追踪DPLL布尔可满足性求解器的单位传播、分支猜想与冲突回溯！",
        yue: "逐步行過DPLL可滿足性求解器嘅單位傳播、分支同衝突回溯！",
      },
      biggerIdea: {
        summary: "DPLL accelerates brute-force SAT search by immediately forcing unit clauses (clauses with 1 unassigned literal) and backtracking as soon as any clause turns empty.",
        formula: "DPLL(Φ) = UnitPropagate(Φ) → Branch(x=T / x=F)",
        note: "Modern CDCL SAT solvers build directly on DPLL by learning conflict clauses.",
      },
      mount: (ctx) => mountDpllSatBacktracking(wrapCtx(ctx)),
    },
    {
      id: "two-sat-implication-scc",
      tier: "ug",
      icon: "🕸️",
      title: "2-SAT Implication Graph & SCCs",
      prompt: "Toggle 2-SAT clauses (a ∨ b) to build ¬a→b arrows and catch x and ¬x in one SCC!",
      speech: {
        en: "Toggle 2-SAT clauses and watch strongly connected components reveal satisfiability in linear time!",
        fr: "Active des clauses 2-SAT pour voir les composantes fortement connexes détecter les conflits !",
        zh: "增删2-SAT子句构建蕴含图，看看强连通分量如何在O(n+m)线性时间内判定可满足性！",
        yue: "增減2-SAT子句建立蘊含圖，睇下強連通分量點樣線形時間判可滿足性！",
      },
      biggerIdea: {
        summary: "Each clause (a ∨ b) means ¬a → b and ¬b → a. If x and ¬x lie in the same strongly connected component, x ↔ ¬x is forced and the formula is UNSAT!",
        formula: "2-SAT is SAT  ⟺  ∀x, SCC(x) ≠ SCC(¬x)",
        note: "While 3-SAT is NP-complete, 2-SAT runs in linear O(V + E) time via Tarjan's SCC algorithm.",
      },
      mount: (ctx) => mountTwoSatImplicationScc(wrapCtx(ctx)),
    },
    {
      id: "moore-mealy-fsm",
      tier: "ug",
      icon: "🤖",
      title: "Moore & Mealy Machines",
      prompt: "Feed 0 and 1 bits into a 101 sequence detector and compare Moore state vs Mealy edge outputs!",
      speech: {
        en: "Feed bits zero and one to compare Moore state outputs and Mealy transition outputs!",
        fr: "Envoie des bits 0 et 1 pour comparer les automates de Moore et de Mealy !",
        zh: "输入0和1比特流检测序列101，对比摩尔型状态输出与米利型边输出的区别！",
        yue: "輸入0同1位元流檢測101序列，對比Moore狀態輸出同Mealy邊輸出！",
      },
      biggerIdea: {
        summary: "A Moore machine outputs based only on its current state; a Mealy machine outputs immediately on an input transition—reacting one clock cycle sooner!",
        formula: "Moore: y = λ(q)   |   Mealy: y = λ(q, x)",
        note: "Hardware designers balance Mealy speed against Moore glitch isolation.",
      },
      mount: (ctx) => mountMooreMealyFsm(wrapCtx(ctx)),
    },
    {
      id: "ltl-temporal-timeline",
      tier: "ug",
      icon: "⏱️",
      title: "Temporal Logic (LTL □, ◇, ○, U)",
      prompt: "Tap timeline states t₀..t₅ to toggle p and q, and evaluate □p, ◇p, ○p, and p U q!",
      speech: {
        en: "Toggle truths along a timeline to test Always, Eventually, Next, and Until in temporal logic!",
        fr: "Modifie la ligne du temps pour tester Toujours, Finalement, Suivant et Jusqu'à en LTL !",
        zh: "点击时间轴各时刻的p和q真值，实时检验线性时序逻辑□、◇、○和Until！",
        yue: "撳下時間軸各時刻嘅p同q，即時檢驗線性時序邏輯□、◇、○同Until！",
      },
      biggerIdea: {
        summary: "Linear Temporal Logic reasons over infinite execution traces: □p means p holds forever from here; ◇p means p happens now or later; p U q holds p true until q fires.",
        formula: "□p ≡ ¬◇¬p   |   p U q ≡ q ∨ (p ∧ ○(p U q))",
        note: "Aerospace and chip model checkers verify millions of safety properties in LTL.",
      },
      mount: (ctx) => mountLtlTemporalTimeline(wrapCtx(ctx)),
    },
    {
      id: "fitch-natural-deduction",
      tier: "ug",
      icon: "📦",
      title: "Natural Deduction & Fitch Boxes",
      prompt: "Step inside an assumption subproof box to derive (P ∧ Q) → (Q ∧ P) rule by rule!",
      speech: {
        en: "Step through a Fitch assumption box to prove implication with clean introduction and elimination rules!",
        fr: "Avance dans une boîte de déduction naturelle de Fitch règle par règle !",
        zh: "一步步走进费奇假设子证明盒，用合取消去与蕴含引入完成自然演绎证明！",
        yue: "一步步入去Fitch假設子證明盒，用合取消去同蘊含引入完成自然演繹！",
      },
      biggerIdea: {
        summary: "To prove P → Q, open an indented box assuming P, derive Q inside, then close the box to discharge the assumption via →Intro!",
        formula: "[Assume A … Derive B]  ⊢  A → B  (→Intro)",
        note: "Every logical connective has matching Introduction and Elimination rules.",
      },
      mount: (ctx) => mountFitchNaturalDeduction(wrapCtx(ctx)),
    },
    {
      id: "herbrand-compactness",
      tier: "ug",
      icon: "♾️",
      title: "Herbrand Universe & Compactness",
      prompt: "Expand ground Herbrand terms fⁿ(c) and inject a finite conflict to witness Compactness!",
      speech: {
        en: "Expand Herbrand terms level by level and see how compactness traps contradictions in a finite slice!",
        fr: "Déploie l'univers de Herbrand niveau par niveau pour observer le théorème de compacité !",
        zh: "逐层展开埃尔布朗基项，见证紧致性定理如何在有限子集中捕获矛盾！",
        yue: "逐層展開Herbrand基項，見證緊緻性定理點樣喺有限子集捉到矛盾！",
      },
      biggerIdea: {
        summary: "By Gödel's Compactness & Herbrand's theorem, an infinite set of first-order clauses is unsatisfiable if and only if some FINITE ground expansion is already unsatisfiable!",
        formula: "Unsat(Σ) ⟺ ∃ finite Σ₀ ⊆ Σ with Unsat(Σ₀)",
        note: "Compactness proves that non-standard models of arithmetic must exist!",
      },
      mount: (ctx) => mountHerbrandCompactness(wrapCtx(ctx)),
    },
    {
      id: "horn-prolog-unification",
      tier: "ug",
      icon: "🔍",
      title: "Horn Clauses & Prolog Unification",
      prompt: "Switch Prolog queries and step Robinson unification + SLD resolution across Horn rules!",
      speech: {
        en: "Step through Prolog unification and SLD resolution to bind variables from Horn clauses!",
        fr: "Avance dans l'unification Prolog et la résolution SLD sur des clauses de Horn !",
        zh: "单步运行Prolog合一算法与SLD归结，看Horn子句如何推导出变量绑定！",
        yue: "單步運行Prolog合一算法同SLD歸結，睇Horn子句點樣推導出變數綁定！",
      },
      biggerIdea: {
        summary: "A Horn clause has at most one positive literal (head :- body). Unification finds the most general substitution matching a query to a rule head.",
        formula: "H :- B₁, B₂   ≡   H ∨ ¬B₁ ∨ ¬B₂",
        note: "Horn clauses make SLD resolution goal-directed and deterministic enough for programming!",
      },
      mount: (ctx) => mountHornPrologUnification(wrapCtx(ctx)),
    },
    {
      id: "ordered-bdd-reduction",
      tier: "ug",
      icon: "📉",
      title: "Ordered BDD Reduction",
      prompt: "Switch variable orderings and reduce the decision tree to see how OBDDs compress Boolean functions!",
      speech: {
        en: "Compare variable orders and reduce redundant nodes in an Ordered Binary Decision Diagram!",
        fr: "Compare les ordres de variables et réduis un diagramme de décision binaire ordonné !",
        zh: "切换变量顺序并执行节点消除与合并，看看有序二元决策图OBDD如何大幅压缩电路！",
        yue: "切換變數順序再執行消去同合併，睇下OBDD點樣大幅壓縮布林函數！",
      },
      biggerIdea: {
        summary: "Deleting nodes whose low/high children match and merging isomorphic subgraphs yields a canonical, often tiny, Reduced Ordered BDD for a fixed variable order.",
        formula: "f = ¬x·f|_{x=0} ∨ x·f|_{x=1}   (canonical per order)",
        note: "Good variable orderings keep OBDDs polynomial; bad orderings can blow up exponentially!",
      },
      mount: (ctx) => mountOrderedBddReduction(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("logic", "u4-sat-automata-deduction", unit4Chapters);
})();
