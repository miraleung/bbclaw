/* Parameterized MNA DC/AC/Transient Circuit Solver, Logic/FSM Evaluator & Signal Visualizer. */
(() => {
  const root = (window.StemEngines = window.StemEngines || {});
  const C = root.common;

  // Gauss-Jordan elimination with partial pivoting + 1e-9 conductance regularization
  function solveLinear(AIn, bIn, reg = 1e-9) {
    const n = Array.isArray(bIn) ? bIn.length : 0;
    if (n === 0) return [];
    const M = Array.from({ length: n }, (_, i) => {
      const row = new Array(n + 1).fill(0);
      for (let j = 0; j < n; j++) {
        const v = AIn[i]?.[j];
        row[j] = Number.isFinite(v) ? v : 0;
      }
      row[i] += reg;
      row[n] = Number.isFinite(bIn[i]) ? bIn[i] : 0;
      return row;
    });

    for (let col = 0; col < n; col++) {
      let pivotRow = col;
      let maxAbs = Math.abs(M[col][col]);
      for (let r = col + 1; r < n; r++) {
        const val = Math.abs(M[r][col]);
        if (val > maxAbs) {
          maxAbs = val;
          pivotRow = r;
        }
      }
      if (pivotRow !== col) {
        const tmp = M[col];
        M[col] = M[pivotRow];
        M[pivotRow] = tmp;
      }
      if (Math.abs(M[col][col]) < 1e-12) {
        M[col][col] = M[col][col] >= 0 ? reg : -reg;
      }
      const piv = M[col][col];
      for (let j = col; j <= n; j++) M[col][j] /= piv;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = M[r][col];
        if (factor === 0) continue;
        for (let j = col; j <= n; j++) {
          M[r][j] -= factor * M[col][j];
        }
      }
    }

    return M.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
  }

  function normNodeName(n) {
    if (n === 0 || n === "0" || String(n).toLowerCase() === "gnd") return "0";
    return String(n ?? "0");
  }

  function collectTopology(elements) {
    const nodeIndex = new Map();
    const nodes = [];
    const vsources = [];
    const inductors = [];

    function regNode(raw) {
      const id = normNodeName(raw);
      if (id === "0") return -1;
      if (!nodeIndex.has(id)) {
        nodeIndex.set(id, nodes.length);
        nodes.push(id);
      }
      return nodeIndex.get(id);
    }

    for (const el of elements || []) {
      if (!el) continue;
      regNode(el.n1);
      regNode(el.n2);
      if (el.ctrl1 !== undefined) regNode(el.ctrl1);
      if (el.ctrl2 !== undefined) regNode(el.ctrl2);
      if (el.gate !== undefined) regNode(el.gate);
      if (el.drain !== undefined) regNode(el.drain);
      if (el.source !== undefined) regNode(el.source);
      const t = String(el.type || "").toUpperCase();
      if (t === "V" || t === "E") vsources.push(el);
      if (t === "L") inductors.push(el);
    }
    return { nodeIndex, nodes, vsources, inductors };
  }

  function diodeModel(vd, el) {
    const is = Math.max(1e-15, el.is ?? 1e-12);
    const n = C.clamp(el.n ?? 1.5, 0.5, 4);
    const vt = C.clamp(el.vt ?? 0.02585, 0.01, 0.1); // thermal voltage clamping
    const nVt = n * vt;
    const arg = C.clamp(vd / nVt, -36, 36);
    const expVal = Math.exp(arg);
    const id = is * (expVal - 1);
    const gd = Math.max(1e-9, (is / nVt) * expVal);
    const ieq = id - gd * vd;
    return { id, gd, ieq };
  }

  function mosfetModel(vgs, vds, el) {
    const vth = el.vth ?? 1.2;
    const k = Math.max(1e-6, el.k ?? 2e-3);
    const lambda = C.clamp(el.lambda ?? 0.02, 0, 0.2);
    const sign = vds >= 0 ? 1 : -1;
    const vdsEff = Math.abs(vds);
    const vgsEff = sign > 0 ? vgs : vgs - vds;
    const vov = vgsEff - vth;
    let id = 0;
    let gds = 1e-8;
    let gm = 0;
    if (vov > 0) {
      if (vdsEff < vov) {
        id = k * (vov * vdsEff - 0.5 * vdsEff * vdsEff) * (1 + lambda * vdsEff);
        gds = Math.max(1e-8, k * (vov - vdsEff));
        gm = k * vdsEff;
      } else {
        id = 0.5 * k * vov * vov * (1 + lambda * vdsEff);
        gds = Math.max(1e-8, 0.5 * k * vov * vov * lambda);
        gm = k * vov * (1 + lambda * vdsEff);
      }
    }
    id *= sign;
    gm *= sign;
    return { id, gds, gm, ieq: id - gds * vds - gm * vgs };
  }

  function solveDC(netlist) {
    const elements = Array.isArray(netlist) ? netlist : netlist?.elements || [];
    const { nodeIndex, nodes, vsources, inductors } = collectTopology(elements);
    const nNodes = nodes.length;
    const nAux = vsources.length + inductors.length;
    const dim = nNodes + nAux;
    if (dim === 0) return { nodes: { "0": 0 }, currents: {}, iterations: 0 };

    const hasNonlinear = elements.some((e) => {
      const t = String(e?.type || "").toUpperCase();
      return t === "D" || t === "M";
    });
    const maxIter = hasNonlinear ? 36 : 1;
    let x = new Array(dim).fill(0);

    const getIdx = (n) => {
      const id = normNodeName(n);
      return id === "0" ? -1 : nodeIndex.get(id) ?? -1;
    };

    let iter = 0;
    for (; iter < maxIter; iter++) {
      const A = Array.from({ length: dim }, () => new Array(dim).fill(0));
      const b = new Array(dim).fill(0);
      let vIdx = 0;
      let lIdx = 0;

      for (const el of elements) {
        if (!el) continue;
        const t = String(el.type || "").toUpperCase();
        const i1 = getIdx(el.n1 ?? el.drain);
        const i2 = getIdx(el.n2 ?? el.source);

        if (t === "R") {
          const r = Math.max(1e-6, Math.abs(el.value ?? el.r ?? 1000));
          const g = 1 / r;
          if (i1 >= 0) A[i1][i1] += g;
          if (i2 >= 0) A[i2][i2] += g;
          if (i1 >= 0 && i2 >= 0) {
            A[i1][i2] -= g;
            A[i2][i1] -= g;
          }
        } else if (t === "C") {
          // Open circuit in DC with tiny leakage for numeric stability
          const g = 1e-9;
          if (i1 >= 0) A[i1][i1] += g;
          if (i2 >= 0) A[i2][i2] += g;
          if (i1 >= 0 && i2 >= 0) {
            A[i1][i2] -= g;
            A[i2][i1] -= g;
          }
        } else if (t === "I") {
          const cur = Number.isFinite(el.value) ? el.value : 0;
          if (i1 >= 0) b[i1] -= cur;
          if (i2 >= 0) b[i2] += cur;
        } else if (t === "V") {
          const k = nNodes + vIdx++;
          const val = Number.isFinite(el.value) ? el.value : 0;
          if (i1 >= 0) {
            A[i1][k] += 1;
            A[k][i1] += 1;
          }
          if (i2 >= 0) {
            A[i2][k] -= 1;
            A[k][i2] -= 1;
          }
          b[k] += val;
        } else if (t === "L") {
          // Short circuit in DC
          const k = nNodes + vsources.length + lIdx++;
          if (i1 >= 0) {
            A[i1][k] += 1;
            A[k][i1] += 1;
          }
          if (i2 >= 0) {
            A[i2][k] -= 1;
            A[k][i2] -= 1;
          }
        } else if (t === "G") {
          const gm = Number.isFinite(el.value) ? el.value : 0;
          const ic1 = getIdx(el.ctrl1);
          const ic2 = getIdx(el.ctrl2);
          if (i1 >= 0 && ic1 >= 0) A[i1][ic1] += gm;
          if (i1 >= 0 && ic2 >= 0) A[i1][ic2] -= gm;
          if (i2 >= 0 && ic1 >= 0) A[i2][ic1] -= gm;
          if (i2 >= 0 && ic2 >= 0) A[i2][ic2] += gm;
        } else if (t === "E") {
          const k = nNodes + vIdx++;
          const gain = Number.isFinite(el.value) ? el.value : 1;
          const ic1 = getIdx(el.ctrl1);
          const ic2 = getIdx(el.ctrl2);
          if (i1 >= 0) {
            A[i1][k] += 1;
            A[k][i1] += 1;
          }
          if (i2 >= 0) {
            A[i2][k] -= 1;
            A[k][i2] -= 1;
          }
          if (ic1 >= 0) A[k][ic1] -= gain;
          if (ic2 >= 0) A[k][ic2] += gain;
        } else if (t === "D") {
          const v1 = i1 >= 0 ? x[i1] : 0;
          const v2 = i2 >= 0 ? x[i2] : 0;
          const vd = C.clamp(v1 - v2, -5, 1.2);
          const { gd, ieq } = diodeModel(vd, el);
          if (i1 >= 0) {
            A[i1][i1] += gd;
            b[i1] -= ieq;
          }
          if (i2 >= 0) {
            A[i2][i2] += gd;
            b[i2] += ieq;
          }
          if (i1 >= 0 && i2 >= 0) {
            A[i1][i2] -= gd;
            A[i2][i1] -= gd;
          }
        } else if (t === "M") {
          const ig = getIdx(el.gate);
          const id = getIdx(el.drain ?? el.n1);
          const isrc = getIdx(el.source ?? el.n2);
          const vg = ig >= 0 ? x[ig] : 0;
          const vd = id >= 0 ? x[id] : 0;
          const vs = isrc >= 0 ? x[isrc] : 0;
          const { gds, gm, ieq } = mosfetModel(vg - vs, vd - vs, el);
          if (id >= 0) {
            A[id][id] += gds;
            if (isrc >= 0) A[id][isrc] -= gds + gm;
            if (ig >= 0) A[id][ig] += gm;
            b[id] -= ieq;
          }
          if (isrc >= 0) {
            A[isrc][isrc] += gds + gm;
            if (id >= 0) A[isrc][id] -= gds;
            if (ig >= 0) A[isrc][ig] -= gm;
            b[isrc] += ieq;
          }
        }
      }

      const nextX = solveLinear(A, b, 1e-9);
      let maxDiff = 0;
      for (let i = 0; i < dim; i++) {
        const diff = Math.abs(nextX[i] - x[i]);
        if (diff > maxDiff) maxDiff = diff;
        x[i] = hasNonlinear ? C.lerp(x[i], nextX[i], 0.75) : nextX[i];
      }
      if (!hasNonlinear || maxDiff < 1e-5) {
        iter++;
        break;
      }
    }

    const nodeVoltages = { "0": 0 };
    nodes.forEach((name, idx) => {
      nodeVoltages[name] = Number.isFinite(x[idx]) ? x[idx] : 0;
    });
    const currents = {};
    vsources.forEach((el, idx) => {
      const label = el.id || `V${idx + 1}`;
      currents[label] = Number.isFinite(x[nNodes + idx]) ? x[nNodes + idx] : 0;
    });
    return { nodes: nodeVoltages, currents, iterations: iter };
  }

  function solveAC(netlist, freqHz = 1000) {
    const elements = Array.isArray(netlist) ? netlist : netlist?.elements || [];
    const { nodeIndex, nodes, vsources } = collectTopology(elements);
    const omega = 2 * Math.PI * Math.max(0, Number.isFinite(freqHz) ? freqHz : 1000);
    const nNodes = nodes.length;
    const nAux = vsources.length;
    const half = nNodes + nAux;
    const dim = half * 2;
    if (dim === 0) return { nodes: { "0": { re: 0, im: 0, mag: 0, phaseDeg: 0 } } };

    // Real-block complex system: [G, -B; B, G] * [vr; vi] = [ir; ii]
    const A = Array.from({ length: dim }, () => new Array(dim).fill(0));
    const b = new Array(dim).fill(0);

    const getIdx = (n) => {
      const id = normNodeName(n);
      return id === "0" ? -1 : nodeIndex.get(id) ?? -1;
    };

    const stampY = (i1, i2, g, bSus) => {
      if (i1 >= 0) {
        A[i1][i1] += g;
        A[i1 + half][i1 + half] += g;
        A[i1][i1 + half] -= bSus;
        A[i1 + half][i1] += bSus;
      }
      if (i2 >= 0) {
        A[i2][i2] += g;
        A[i2 + half][i2 + half] += g;
        A[i2][i2 + half] -= bSus;
        A[i2 + half][i2] += bSus;
      }
      if (i1 >= 0 && i2 >= 0) {
        A[i1][i2] -= g;
        A[i2][i1] -= g;
        A[i1 + half][i2 + half] -= g;
        A[i2 + half][i1 + half] -= g;
        A[i1][i2 + half] += bSus;
        A[i2][i1 + half] += bSus;
        A[i1 + half][i2] -= bSus;
        A[i2 + half][i1] -= bSus;
      }
    };

    let vIdx = 0;
    for (const el of elements) {
      if (!el) continue;
      const t = String(el.type || "").toUpperCase();
      const i1 = getIdx(el.n1);
      const i2 = getIdx(el.n2);
      if (t === "R") {
        stampY(i1, i2, 1 / Math.max(1e-6, Math.abs(el.value ?? 1000)), 0);
      } else if (t === "C") {
        const cap = Math.max(0, el.value ?? 1e-6);
        stampY(i1, i2, 1e-9, omega * cap);
      } else if (t === "L") {
        const ind = Math.max(1e-9, el.value ?? 1e-3);
        const denom = Math.max(1e-6, omega * ind);
        stampY(i1, i2, 1e-9, -1 / denom);
      } else if (t === "I") {
        const re = el.acRe ?? el.value ?? 0;
        const im = el.acIm ?? 0;
        if (i1 >= 0) {
          b[i1] -= re;
          b[i1 + half] -= im;
        }
        if (i2 >= 0) {
          b[i2] += re;
          b[i2 + half] += im;
        }
      } else if (t === "V") {
        const k = nNodes + vIdx++;
        const re = el.acRe ?? el.value ?? 0;
        const im = el.acIm ?? 0;
        if (i1 >= 0) {
          A[i1][k] += 1;
          A[k][i1] += 1;
          A[i1 + half][k + half] += 1;
          A[k + half][i1 + half] += 1;
        }
        if (i2 >= 0) {
          A[i2][k] -= 1;
          A[k][i2] -= 1;
          A[i2 + half][k + half] -= 1;
          A[k + half][i2 + half] -= 1;
        }
        b[k] += re;
        b[k + half] += im;
      }
    }

    const sol = solveLinear(A, b, 1e-9);
    const outNodes = { "0": { re: 0, im: 0, mag: 0, phaseDeg: 0 } };
    nodes.forEach((name, idx) => {
      const re = sol[idx];
      const im = sol[idx + half];
      outNodes[name] = {
        re,
        im,
        mag: Math.hypot(re, im),
        phaseDeg: (Math.atan2(im, re) * 180) / Math.PI,
      };
    });
    return { nodes: outNodes, freqHz };
  }

  function stepTransient(netlist, state = {}, dt = 1e-4) {
    const h = C.clamp(dt, 1e-6, 0.1);
    const elements = Array.isArray(netlist) ? netlist : netlist?.elements || [];
    const prevNodes = state.nodes || { "0": 0 };
    const prevL = state.inductorCurrents || {};
    const companion = [];

    elements.forEach((el, idx) => {
      if (!el) return;
      const t = String(el.type || "").toUpperCase();
      const n1 = normNodeName(el.n1);
      const n2 = normNodeName(el.n2);
      const vPrev = (prevNodes[n1] ?? 0) - (prevNodes[n2] ?? 0);
      if (t === "C") {
        const cap = Math.max(1e-12, el.value ?? 1e-6);
        const rEq = h / cap;
        const iEq = (cap / h) * vPrev;
        companion.push({ type: "R", n1, n2, value: rEq });
        companion.push({ type: "I", n1: n2, n2: n1, value: iEq });
      } else if (t === "L") {
        const ind = Math.max(1e-9, el.value ?? 1e-3);
        const id = el.id || `L${idx}`;
        const iPrev = prevL[id] ?? 0;
        const rEq = ind / h;
        companion.push({ type: "R", n1, n2, value: rEq });
        companion.push({ type: "I", n1, n2, value: iPrev });
      } else {
        companion.push(el);
      }
    });

    const dc = solveDC(companion);
    const nextL = { ...prevL };
    elements.forEach((el, idx) => {
      if (String(el?.type || "").toUpperCase() === "L") {
        const id = el.id || `L${idx}`;
        const n1 = normNodeName(el.n1);
        const n2 = normNodeName(el.n2);
        const vNow = (dc.nodes[n1] ?? 0) - (dc.nodes[n2] ?? 0);
        const ind = Math.max(1e-9, el.value ?? 1e-3);
        nextL[id] = (nextL[id] ?? 0) + (h / ind) * vNow;
      }
    });

    return {
      time: (state.time || 0) + h,
      nodes: dc.nodes,
      currents: dc.currents,
      inductorCurrents: nextL,
    };
  }

  // Logic Gates & Sequential FSMs
  const GATES = {
    AND: (a, b) => Boolean(a && b),
    OR: (a, b) => Boolean(a || b),
    XOR: (a, b) => Boolean(a) !== Boolean(b),
    NAND: (a, b) => !(a && b),
    NOR: (a, b) => !(a || b),
    XNOR: (a, b) => Boolean(a) === Boolean(b),
    NOT: (a) => !a,
    BUF: (a) => Boolean(a),
  };

  function evalGate(gate = "AND", a = false, b = false, invert = false) {
    const fn = GATES[String(gate).toUpperCase()] || GATES.AND;
    const raw = fn(Boolean(a), Boolean(b));
    return invert ? !raw : raw;
  }

  // Compact 4-row tbody tr truth table builder (supports baby_logic Ch.0 contract)
  function buildTruthTable(ctx, container, opts = {}) {
    if (!container) return null;
    const gate = String(opts.gate || "AND").toUpperCase();
    const invert = Boolean(opts.invert);
    const activeA = Boolean(opts.a);
    const activeB = Boolean(opts.b);
    const outLabel = opts.outputLabel || "Light";
    const onText = opts.onText || "1 · on";
    const offText = opts.offText || "0 · off";

    const table = C.makeEl(ctx, "table", { class: "truth-table logic-truth-table" }, [
      C.makeEl(ctx, "caption", {
        text: gate + (invert ? " + NOT" : "") + " truth table",
      }),
      C.makeEl(ctx, "thead", {}, [
        C.makeEl(
          ctx,
          "tr",
          {},
          ["A", "B", outLabel].map((text) => C.makeEl(ctx, "th", { text, scope: "col" })),
        ),
      ]),
    ]);
    const tbody = C.makeEl(ctx, "tbody");
    for (const aa of [false, true]) {
      for (const bb of [false, true]) {
        const res = evalGate(gate, aa, bb, invert);
        const isCurrent = aa === activeA && (gate === "NOT" || gate === "BUF" ? true : bb === activeB);
        tbody.append(
          C.makeEl(
            ctx,
            "tr",
            { class: isCurrent ? "active" : "" },
            [aa, bb, res].map((v) => C.makeEl(ctx, "td", { text: v ? onText : offText })),
          ),
        );
      }
    }
    table.append(tbody);
    container.replaceChildren(table);
    return table;
  }

  function createFSM(spec = {}) {
    const states = spec.states || ["S0", "S1", "S2", "S3"];
    const initial = spec.initial || states[0];
    const transitions = spec.transitions || {};
    const outputs = spec.outputs || {};
    return {
      states,
      current: initial,
      transitions,
      outputs,
      history: [{ state: initial, input: null, output: outputs[initial] ?? initial }],
    };
  }

  function stepFSM(fsm, input) {
    if (!fsm) return fsm;
    const table = fsm.transitions[fsm.current] || {};
    const next = table[String(input)] ?? fsm.current;
    fsm.current = next;
    const output = fsm.outputs[next] ?? next;
    fsm.history.push({ state: next, input, output });
    if (fsm.history.length > 32) fsm.history.shift();
    return { state: next, output };
  }

  // Signal processing: Radix-2 FFT, Bode, Nyquist, Smith Chart
  function fftRadix2(reInput, imInput) {
    const srcLen = Array.isArray(reInput) ? reInput.length : 0;
    let N = 1;
    while (N < Math.max(2, srcLen)) N <<= 1;
    N = Math.min(N, 512);
    const re = new Array(N).fill(0);
    const im = new Array(N).fill(0);
    for (let i = 0; i < Math.min(srcLen, N); i++) {
      re[i] = Number.isFinite(reInput[i]) ? reInput[i] : 0;
      im[i] = Array.isArray(imInput) && Number.isFinite(imInput[i]) ? imInput[i] : 0;
    }

    // Bit-reversal permutation
    let j = 0;
    for (let i = 0; i < N; i++) {
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
      let m = N >> 1;
      while (m >= 1 && j >= m) {
        j -= m;
        m >>= 1;
      }
      j += m;
    }

    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1;
      const step = (-2 * Math.PI) / size;
      for (let i = 0; i < N; i += size) {
        for (let k = 0; k < half; k++) {
          const ang = k * step;
          const wr = Math.cos(ang);
          const wi = Math.sin(ang);
          const tr = wr * re[i + k + half] - wi * im[i + k + half];
          const ti = wr * im[i + k + half] + wi * re[i + k + half];
          re[i + k + half] = re[i + k] - tr;
          im[i + k + half] = im[i + k] - ti;
          re[i + k] += tr;
          im[i + k] += ti;
        }
      }
    }

    const mag = re.map((r, idx) => Math.hypot(r, im[idx]) / N);
    const phaseDeg = re.map((r, idx) => (Math.atan2(im[idx], r) * 180) / Math.PI);
    return { re, im, mag, phaseDeg, N };
  }

  function bodeResponse(transferFn, freqs) {
    const out = [];
    for (const f of freqs || []) {
      const res = transferFn(f);
      const re = Number.isFinite(res?.re) ? res.re : 0;
      const im = Number.isFinite(res?.im) ? res.im : 0;
      const mag = Math.max(1e-6, Math.hypot(re, im));
      const magDb = 20 * Math.log10(mag);
      const phaseDeg = (Math.atan2(im, re) * 180) / Math.PI;
      out.push({ f, re, im, mag, magDb, phaseDeg });
    }
    return out;
  }

  function nyquistPoints(transferFn, freqs) {
    return (freqs || []).map((f) => {
      const res = transferFn(f);
      return {
        f,
        re: Number.isFinite(res?.re) ? res.re : 0,
        im: Number.isFinite(res?.im) ? res.im : 0,
      };
    });
  }

  function smithGamma(z, z0 = 50) {
    const r = Math.max(0, Number.isFinite(z?.re) ? z.re : Number.isFinite(z) ? z : 50);
    const x = Number.isFinite(z?.im) ? z.im : 0;
    const z0Safe = Math.max(1e-3, z0);
    // Gamma = (Z - Z0) / (Z + Z0)
    const numR = r - z0Safe;
    const numI = x;
    const denR = r + z0Safe;
    const denI = x;
    const den2 = Math.max(1e-9, denR * denR + denI * denI);
    const gre = (numR * denR + numI * denI) / den2;
    const gim = (numI * denR - numR * denI) / den2;
    const mag = C.clamp(Math.hypot(gre, gim), 0, 1);
    const vswr = mag >= 0.999 ? 999 : (1 + mag) / (1 - mag);
    return { re: gre, im: gim, mag, vswr };
  }

  function createSignalView(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || "Signal analyzer", "0 0 640 400");
    ctx.stage.append(svg);

    const state = {
      mode: config.mode || "bode", // "bode" | "fft" | "nyquist" | "smith"
      probeT: config.probeT ?? 0.5,
      zLoad: { re: config.rLoad ?? 50, im: config.xLoad ?? 25 },
      params: { ...(config.params || {}) },
    };

    const layer = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const handleCache = new Map();

    function render() {
      layer.replaceChildren();
      const activeHandles = new Set();

      if (state.mode === "smith") {
        const cx = 320;
        const cy = 200;
        const R = 162;
        C.svgEl(ctx, layer, "circle", {
          cx,
          cy,
          r: R,
          fill: "var(--surface-lowest, var(--surface))",
          stroke: "var(--line-strong, var(--ink))",
          "stroke-width": 2,
        });
        C.svgEl(ctx, layer, "line", { x1: cx - R, y1: cy, x2: cx + R, y2: cy, stroke: "var(--line)", "stroke-width": 1.2 });
        // Constant resistance circles r = 0.5, 1, 2
        for (const rNorm of [0.5, 1, 2]) {
          const rad = R / (1 + rNorm);
          const centerX = cx + (rNorm / (1 + rNorm)) * R;
          C.svgEl(ctx, layer, "circle", {
            cx: C.fmt(centerX, 1),
            cy,
            r: C.fmt(rad, 1),
            fill: "none",
            stroke: "var(--line)",
            "stroke-width": 1.1,
          });
        }
        const gamma = smithGamma(state.zLoad, config.z0 || 50);
        const px = cx + gamma.re * R;
        const py = cy - gamma.im * R;
        C.svgEl(ctx, layer, "circle", {
          cx,
          cy,
          r: C.fmt(gamma.mag * R, 1),
          fill: "none",
          stroke: "var(--sky, #0284C7)",
          "stroke-width": 1.5,
          "stroke-dasharray": "4 4",
        });
        C.svgEl(ctx, layer, "line", { x1: cx, y1: cy, x2: C.fmt(px, 1), y2: C.fmt(py, 1), stroke: "var(--accent)", "stroke-width": 2.4 });
        activeHandles.add("smith-z");
        C.syncHandle(ctx, handleLayer, handleCache, "smith-z", px, py, {
          color: "var(--accent)",
          r: 11,
          hitR: 24,
          label: "Z",
          onDrag: (nx, ny) => {
            let gr = (nx - cx) / R;
            let gi = (cy - ny) / R;
            const m = Math.hypot(gr, gi);
            if (m > 0.94) {
              gr = (gr / m) * 0.94;
              gi = (gi / m) * 0.94;
            }
            // Z = Z0 * (1 + G) / (1 - G)
            const z0 = config.z0 || 50;
            const dr = Math.max(1e-3, (1 - gr) * (1 - gr) + gi * gi);
            state.zLoad.re = C.clamp((z0 * (1 - gr * gr - gi * gi)) / dr, 0, 500);
            state.zLoad.im = C.clamp((z0 * 2 * gi) / dr, -400, 400);
            render();
          },
        });
        C.pruneHandles(handleCache, activeHandles);
        ctx.status?.(`Smith Chart · |Γ|=${C.fmt(gamma.mag, 2)} · VSWR=${C.fmt(gamma.vswr, 2)}`);
        C.readout(ctx, [
          ["Load Z", `${C.fmt(state.zLoad.re, 1)} ${state.zLoad.im >= 0 ? "+" : "−"} j${C.fmt(Math.abs(state.zLoad.im), 1)} Ω`],
          ["Reflection |Γ|", C.fmt(gamma.mag, 3)],
          ["VSWR", C.fmt(gamma.vswr, 2)],
        ]);
        return;
      }

      if (state.mode === "nyquist") {
        const map = C.axes(
          ctx,
          layer,
          { x: 56, y: 24, w: 540, h: 336 },
          { x: [-1.5, 1.5], y: [-1.2, 1.2] },
          { xLabel: "Re(H)", yLabel: "Im(H)" },
        );
        const tf =
          config.transferFn ||
          ((f) => {
            const w = f / (config.fc || 1000);
            const d = 1 + w * w;
            return { re: 1 / d, im: -w / d };
          });
        const freqs = [];
        for (let i = 0; i <= 80; i++) freqs.push(10 * Math.pow(10, (i / 80) * 4));
        const pts = nyquistPoints(tf, freqs);
        const d = pts
          .map((p, i) => `${i === 0 ? "M" : "L"}${C.fmt(map.clampSvgX(map.toSvgX(p.re)), 1)},${C.fmt(map.clampSvgY(map.toSvgY(p.im)), 1)}`)
          .join(" ");
        C.svgEl(ctx, layer, "path", { d, fill: "none", stroke: "var(--accent)", "stroke-width": 2.8 });
        const idx = C.clamp(Math.round(state.probeT * (pts.length - 1)), 0, pts.length - 1);
        const cur = pts[idx];
        const sx = map.clampSvgX(map.toSvgX(cur.re));
        const sy = map.clampSvgY(map.toSvgY(cur.im));
        activeHandles.add("nyquist-w");
        C.syncHandle(ctx, handleLayer, handleCache, "nyquist-w", sx, sy, {
          color: "var(--coral, #DC5434)",
          r: 10,
          hitR: 24,
          label: "ω",
          onDrag: (nx) => {
            state.probeT = C.clamp(C.safeDiv(nx - map.rect.x, map.rect.w, 0.5), 0, 1);
            render();
          },
        });
        C.pruneHandles(handleCache, activeHandles);
        ctx.status?.(`Nyquist Locus · f=${C.fmt(cur.f, 0)} Hz`);
        C.readout(ctx, [
          ["Frequency", C.fmt(cur.f, 1) + " Hz"],
          ["Re(H) / Im(H)", `${C.fmt(cur.re, 3)} / ${C.fmt(cur.im, 3)}`],
        ]);
        return;
      }

      if (state.mode === "fft") {
        const samples = typeof config.samples === "function" ? config.samples(state) : config.samples || Array.from({ length: 64 }, (_, i) => Math.sin((2 * Math.PI * 5 * i) / 64) + 0.45 * Math.sin((2 * Math.PI * 13 * i) / 64));
        const spec = fftRadix2(samples);
        const halfN = Math.max(2, spec.N >> 1);
        const map = C.axes(
          ctx,
          layer,
          { x: 56, y: 24, w: 540, h: 336 },
          { x: [0, halfN], y: [0, 1] },
          { xLabel: "Bin k", yLabel: "|X[k]|" },
        );
        const barW = Math.max(3, (map.rect.w / halfN) * 0.72);
        const mags = new Array(halfN);
        let peakBin = -1;
        let peakVal = 0;
        for (let k = 0; k < halfN; k++) {
          const m = C.clamp(spec.mag[k] * 2, 0, 1);
          mags[k] = m;
          if (m > peakVal) {
            peakVal = m;
            peakBin = k;
          }
        }
        for (let k = 0; k < halfN; k++) {
          const m = mags[k];
          const bx = map.toSvgX(k + 0.5) - barW * 0.5;
          const by = map.toSvgY(m);
          const by0 = map.toSvgY(0);
          C.svgEl(ctx, layer, "rect", {
            x: C.fmt(C.clamp(bx, map.rect.x, map.rect.x + map.rect.w - barW), 1),
            y: C.fmt(by, 1),
            width: C.fmt(barW, 1),
            height: C.fmt(Math.max(1, by0 - by), 1),
            rx: 2,
            fill: peakVal > 1e-6 && k === peakBin ? "var(--coral, #DC5434)" : "var(--accent)",
            opacity: 0.85,
          });
        }
        C.pruneHandles(handleCache, activeHandles);
        ctx.status?.(`FFT Spectrum (${spec.N}-pt) · Peak Bin k=${Math.max(0, peakBin)}`);
        C.readout(ctx, [
          ["FFT Size", String(spec.N)],
          ["Peak Bin", `k = ${Math.max(0, peakBin)}`],
          ["Peak Mag", C.fmt(peakVal, 3)],
        ]);
        return;
      }

      // Default: Bode Magnitude Plot (log10 f)
      const xDom = Array.isArray(config.xDomain) ? config.xDomain : [1, 5];
      const yDom = Array.isArray(config.yDomain) ? config.yDomain : [-40, 6];
      const map = C.axes(
        ctx,
        layer,
        { x: 56, y: 24, w: 540, h: 336 },
        { x: xDom, y: yDom },
        { xLabel: "log₁₀(f)", yLabel: "dB" },
      );
      const tf =
        config.transferFn ||
        ((f) => {
          const w = f / (config.fc || 1000);
          const d = 1 + w * w;
          return { re: 1 / d, im: -w / d };
        });
      const freqs = [];
      for (let i = 0; i <= 80; i++) freqs.push(Math.pow(10, C.lerp(xDom[0], xDom[1], i / 80)));
      const resp = bodeResponse(tf, freqs);
      const d = resp
        .map((p, i) => {
          const lf = Math.log10(Math.max(1e-3, p.f));
          const db = C.clamp(p.magDb, yDom[0], yDom[1]);
          return `${i === 0 ? "M" : "L"}${C.fmt(map.toSvgX(lf), 1)},${C.fmt(map.toSvgY(db), 1)}`;
        })
        .join(" ");
      C.svgEl(ctx, layer, "path", { d, fill: "none", stroke: "var(--accent)", "stroke-width": 3 });
      const idx = C.clamp(Math.round(state.probeT * (resp.length - 1)), 0, resp.length - 1);
      const pt = resp[idx];
      const sx = map.toSvgX(Math.log10(Math.max(1e-3, pt.f)));
      const sy = map.toSvgY(C.clamp(pt.magDb, yDom[0], yDom[1]));
      activeHandles.add("bode-f");
      C.syncHandle(ctx, handleLayer, handleCache, "bode-f", sx, sy, {
        color: "var(--sky, #0284C7)",
        r: 11,
        hitR: 24,
        label: "f",
        onDrag: (nx) => {
          state.probeT = C.clamp(C.safeDiv(nx - map.rect.x, map.rect.w, 0.5), 0, 1);
          render();
        },
      });
      C.pruneHandles(handleCache, activeHandles);
      ctx.status?.(`Bode · f=${C.fmt(pt.f, 0)} Hz · ${C.fmt(pt.magDb, 1)} dB (${C.fmt(pt.phaseDeg, 0)}°)`);
      C.readout(ctx, [
        ["Frequency", C.fmt(pt.f, 0) + " Hz"],
        ["Magnitude", C.fmt(pt.magDb, 2) + " dB"],
        ["Phase", C.fmt(pt.phaseDeg, 1) + "°"],
      ]);
    }

    if (config.allowModeSwitch && ctx.chipGroup) {
      ctx.controls.append(
        ctx.chipGroup(
          [
            { value: "bode", label: "Bode" },
            { value: "fft", label: "FFT" },
            { value: "nyquist", label: "Nyquist" },
            { value: "smith", label: "Smith" },
          ],
          state.mode,
          (m) => {
            state.mode = m;
            render();
          },
        ),
      );
    }
    render();
    return { svg, render, getState: () => state, destroy: () => svg.remove() };
  }

  root.circuits = {
    solveLinear,
    solveDC,
    solveAC,
    stepTransient,
    evalGate,
    buildTruthTable,
    createFSM,
    stepFSM,
    fftRadix2,
    bodeResponse,
    nyquistPoints,
    smithGamma,
    createSignalView,
  };
})();
