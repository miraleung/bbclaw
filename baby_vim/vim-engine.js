/* Deterministic Vim State Machine & Vim-Golf Engine (Zero eval, pure JS) */
window.VimEngine = (() => {
  const MODES = {
    NORMAL: "NORMAL",
    INSERT: "INSERT",
    VISUAL: "VISUAL",
    VISUAL_LINE: "VISUAL_LINE",
    SEARCH: "SEARCH",
    COMMAND: "COMMAND",
  };

  function isWordChar(ch) {
    return /[A-Za-z0-9_]/.test(ch || "");
  }

  function isSpace(ch) {
    return ch === " " || ch === "\t";
  }

  function charClass(ch) {
    if (!ch) return 0;
    if (isSpace(ch)) return 0;
    if (isWordChar(ch)) return 1;
    return 2;
  }

  function cloneLines(lines) {
    return (Array.isArray(lines) && lines.length ? lines : [""]).map((l) => String(l ?? ""));
  }

  function clampCol(line, col, mode) {
    const len = line.length;
    if (mode === MODES.INSERT) {
      return Math.max(0, Math.min(len, col));
    }
    if (len === 0) return 0;
    return Math.max(0, Math.min(len - 1, col));
  }

  function clampCursor(state) {
    if (!state.lines.length) state.lines = [""];
    state.row = Math.max(0, Math.min(state.lines.length - 1, state.row));
    state.col = clampCol(state.lines[state.row], state.col, state.mode);
  }

  function snapshot(state) {
    return {
      lines: state.lines.slice(),
      row: state.row,
      col: state.col,
    };
  }

  function pushUndo(state) {
    state.undoStack.push(snapshot(state));
    if (state.undoStack.length > 80) state.undoStack.shift();
    state.redoStack.length = 0;
  }

  function createState(spec = {}) {
    const lines = cloneLines(spec.lines || spec.initialLines);
    const startRow = Math.max(0, Math.min(lines.length - 1, spec.startRow ?? spec.cursor?.[0] ?? 0));
    const startCol = clampCol(lines[startRow], spec.startCol ?? spec.cursor?.[1] ?? 0, MODES.NORMAL);
    return {
      lines,
      row: startRow,
      col: startCol,
      mode: MODES.NORMAL,
      pendingCount: "",
      pendingOp: "", // "", "d", "c", "y", "g", "f", "F", "t", "T", "r", ">", "<"
      pendingTextObj: "", // "", "i", "a" (after d/c/y)
      pendingFindOp: "", // "", "f", "F", "t", "T" (after d/c/y)
      visualAnchor: null, // { row, col }
      searchQuery: "",
      commandBuffer: "",
      lastSearch: "",
      lastFind: null, // { op, ch }
      register: { text: "", linewise: false },
      undoStack: [],
      redoStack: [],
      strokes: 0,
      tape: [],
      lastEdit: null, // array of keys for dot-repeat
      recordingEdit: null, // active key list while an atomic edit runs
      statusNote: "Ready",
    };
  }

  function formatKeyToken(key) {
    if (key === "Escape") return "Esc";
    if (key === "Enter") return "⏎";
    if (key === "Backspace") return "⌫";
    if (key === " ") return "␣";
    return key;
  }

  function firstNonBlankCol(line) {
    const m = String(line || "").search(/\S/);
    return m >= 0 ? m : 0;
  }

  function moveWordForward(lines, row, col) {
    let r = row;
    let c = col;
    const line = lines[r];
    if (c < line.length) {
      const cls = charClass(line[c]);
      if (cls !== 0) {
        while (c < line.length && charClass(line[c]) === cls) c++;
      }
      while (c < line.length && charClass(line[c]) === 0) c++;
      if (c < line.length) return { row: r, col: c };
    }
    while (r + 1 < lines.length) {
      r++;
      const nl = lines[r];
      if (!nl.length) return { row: r, col: 0 };
      const idx = nl.search(/\S/);
      if (idx >= 0) return { row: r, col: idx };
    }
    return { row: lines.length - 1, col: Math.max(0, lines[lines.length - 1].length - 1) };
  }

  function moveBigWordForward(lines, row, col) {
    let r = row;
    let c = col;
    const line = lines[r];
    while (c < line.length && !isSpace(line[c])) c++;
    while (c < line.length && isSpace(line[c])) c++;
    if (c < line.length) return { row: r, col: c };
    while (r + 1 < lines.length) {
      r++;
      const nl = lines[r];
      if (!nl.length) return { row: r, col: 0 };
      const idx = nl.search(/\S/);
      if (idx >= 0) return { row: r, col: idx };
    }
    return { row: lines.length - 1, col: Math.max(0, lines[lines.length - 1].length - 1) };
  }

  function moveWordEnd(lines, row, col) {
    let r = row;
    let c = col + 1;
    while (r < lines.length) {
      const line = lines[r];
      while (c < line.length && charClass(line[c]) === 0) c++;
      if (c < line.length) {
        const cls = charClass(line[c]);
        while (c + 1 < line.length && charClass(line[c + 1]) === cls) c++;
        return { row: r, col: c };
      }
      r++;
      c = 0;
    }
    return { row: lines.length - 1, col: Math.max(0, lines[lines.length - 1].length - 1) };
  }

  function moveWordBackward(lines, row, col) {
    let r = row;
    let c = col - 1;
    while (r >= 0) {
      const line = lines[r];
      if (c >= line.length) c = line.length - 1;
      while (c >= 0 && charClass(line[c]) === 0) c--;
      if (c >= 0) {
        const cls = charClass(line[c]);
        while (c - 1 >= 0 && charClass(line[c - 1]) === cls) c--;
        return { row: r, col: c };
      }
      r--;
      if (r >= 0) {
        if (lines[r].length === 0) return { row: r, col: 0 };
        c = lines[r].length - 1;
      }
    }
    return { row: 0, col: 0 };
  }

  function findCharOnLine(line, col, op, ch) {
    if (!ch || !line) return null;
    if (op === "f" || op === "t") {
      const idx = line.indexOf(ch, col + 1);
      if (idx < 0) return null;
      return op === "f" ? idx : Math.max(col, idx - 1);
    }
    if (op === "F" || op === "T") {
      const idx = col > 0 ? line.lastIndexOf(ch, col - 1) : -1;
      if (idx < 0) return null;
      return op === "F" ? idx : Math.min(col, idx + 1);
    }
    return null;
  }

  function findMatchingBracket(lines, row, col) {
    const pairs = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{" };
    const openers = new Set(["(", "[", "{"]);
    const line = lines[row] || "";
    let c = col;
    if (!pairs[line[c]]) {
      for (let i = col; i < line.length; i++) {
        if (pairs[line[i]]) {
          c = i;
          break;
        }
      }
    }
    const ch = line[c];
    const match = pairs[ch];
    if (!match) return null;
    const forward = openers.has(ch);
    let depth = 0;
    if (forward) {
      for (let r = row; r < lines.length; r++) {
        const l = lines[r];
        for (let i = r === row ? c : 0; i < l.length; i++) {
          if (l[i] === ch) depth++;
          else if (l[i] === match) {
            depth--;
            if (depth === 0) return { row: r, col: i };
          }
        }
      }
    } else {
      for (let r = row; r >= 0; r--) {
        const l = lines[r];
        for (let i = r === row ? c : l.length - 1; i >= 0; i--) {
          if (l[i] === ch) depth++;
          else if (l[i] === match) {
            depth--;
            if (depth === 0) return { row: r, col: i };
          }
        }
      }
    }
    return null;
  }

  function computeMotionPos(state, motion, count = 1, extra = "") {
    const { lines } = state;
    let r = state.row;
    let c = state.col;
    const n = Math.max(1, count);

    switch (motion) {
      case "h":
        c = Math.max(0, c - n);
        return { row: r, col: c };
      case "l":
        c = Math.min(Math.max(0, lines[r].length - 1), c + n);
        return { row: r, col: c };
      case "j":
        r = Math.min(lines.length - 1, r + n);
        c = clampCol(lines[r], c, MODES.NORMAL);
        return { row: r, col: c };
      case "k":
        r = Math.max(0, r - n);
        c = clampCol(lines[r], c, MODES.NORMAL);
        return { row: r, col: c };
      case "0":
        return { row: r, col: 0 };
      case "^":
        return { row: r, col: firstNonBlankCol(lines[r]) };
      case "$":
        return { row: r, col: Math.max(0, lines[r].length - 1), toLineEnd: true };
      case "w": {
        let pos = { row: r, col: c };
        for (let i = 0; i < n; i++) pos = moveWordForward(lines, pos.row, pos.col);
        return pos;
      }
      case "W": {
        let pos = { row: r, col: c };
        for (let i = 0; i < n; i++) pos = moveBigWordForward(lines, pos.row, pos.col);
        return pos;
      }
      case "e": {
        let pos = { row: r, col: c };
        for (let i = 0; i < n; i++) pos = moveWordEnd(lines, pos.row, pos.col);
        return pos;
      }
      case "b": {
        let pos = { row: r, col: c };
        for (let i = 0; i < n; i++) pos = moveWordBackward(lines, pos.row, pos.col);
        return pos;
      }
      case "gg": {
        const targetRow = count > 1 ? Math.min(lines.length - 1, n - 1) : 0;
        return { row: targetRow, col: firstNonBlankCol(lines[targetRow]) };
      }
      case "G": {
        const targetRow = count > 1 ? Math.min(lines.length - 1, n - 1) : lines.length - 1;
        return { row: targetRow, col: firstNonBlankCol(lines[targetRow]) };
      }
      case "{": {
        let nr = r;
        for (let k = 0; k < n && nr > 0; k++) {
          nr--;
          while (nr > 0 && lines[nr].trim() === "") nr--;
          while (nr > 0 && lines[nr - 1].trim() !== "") nr--;
        }
        return { row: nr, col: 0 };
      }
      case "}": {
        let nr = r;
        for (let k = 0; k < n && nr < lines.length - 1; k++) {
          nr++;
          while (nr < lines.length - 1 && lines[nr].trim() !== "") nr++;
          while (nr < lines.length - 1 && lines[nr].trim() === "") nr++;
        }
        return { row: nr, col: 0 };
      }
      case "%": {
        const m = findMatchingBracket(lines, r, c);
        return m || { row: r, col: c };
      }
      case "f":
      case "F":
      case "t":
      case "T": {
        let nc = c;
        for (let i = 0; i < n; i++) {
          const found = findCharOnLine(lines[r], nc, motion, extra);
          if (found === null) return { row: r, col: c, missed: true };
          nc = found;
        }
        return { row: r, col: nc };
      }
      default:
        return null;
    }
  }

  function resolveTextObjectRange(line, col, scope, objChar) {
    // scope: 'i' | 'a'
    const len = line.length;
    if (objChar === "w") {
      if (!len) return null;
      let start = col;
      let end = col;
      const cls = charClass(line[col]);
      while (start > 0 && charClass(line[start - 1]) === cls) start--;
      while (end + 1 < len && charClass(line[end + 1]) === cls) end++;
      if (scope === "a") {
        if (end + 1 < len && isSpace(line[end + 1])) {
          while (end + 1 < len && isSpace(line[end + 1])) end++;
        } else if (start > 0 && isSpace(line[start - 1])) {
          while (start > 0 && isSpace(line[start - 1])) start--;
        }
      }
      return { start, end: end + 1 };
    }

    const quoteChars = ['"', "'", "`"];
    if (quoteChars.includes(objChar)) {
      const indices = [];
      for (let i = 0; i < len; i++) if (line[i] === objChar) indices.push(i);
      for (let k = 0; k + 1 < indices.length; k += 2) {
        const lq = indices[k];
        const rq = indices[k + 1];
        if (col <= rq) {
          return scope === "i" ? { start: lq + 1, end: rq } : { start: lq, end: rq + 1 };
        }
      }
      return null;
    }

    const pairMap = {
      "(": ["(", ")"],
      ")": ["(", ")"],
      "[": ["[", "]"],
      "]": ["[", "]"],
      "{": ["{", "}"],
      "}": ["{", "}"],
      "<": ["<", ">"],
      ">": ["<", ">"],
    };
    const pair = pairMap[objChar];
    if (pair) {
      const [openCh, closeCh] = pair;
      let lIdx = -1;
      let depth = 0;
      for (let i = col; i >= 0; i--) {
        if (line[i] === closeCh && i !== col) depth++;
        else if (line[i] === openCh) {
          if (depth === 0) {
            lIdx = i;
            break;
          }
          depth--;
        }
      }
      if (lIdx < 0) {
        // Fallback: look forward on the same line for an opener
        const fwd = line.indexOf(openCh, col);
        if (fwd >= 0) lIdx = fwd;
      }
      if (lIdx < 0) return null;
      depth = 0;
      let rIdx = -1;
      for (let i = lIdx; i < len; i++) {
        if (line[i] === openCh) depth++;
        else if (line[i] === closeCh) {
          depth--;
          if (depth === 0) {
            rIdx = i;
            break;
          }
        }
      }
      if (rIdx < 0) return null;
      return scope === "i" ? { start: lIdx + 1, end: rIdx } : { start: lIdx, end: rIdx + 1 };
    }
    return null;
  }

  function applyCharRangeOp(state, op, startCol, endCol) {
    const line = state.lines[state.row];
    const s = Math.max(0, Math.min(line.length, startCol));
    const e = Math.max(s, Math.min(line.length, endCol));
    const slice = line.slice(s, e);
    state.register = { text: slice, linewise: false };
    if (op === "y") {
      state.col = clampCol(line, s, MODES.NORMAL);
      state.statusNote = `Yanked "${slice}"`;
      return;
    }
    pushUndo(state);
    state.lines[state.row] = line.slice(0, s) + line.slice(e);
    if (op === "c") {
      state.mode = MODES.INSERT;
      state.col = Math.min(s, state.lines[state.row].length);
      state.statusNote = "INSERT mode";
    } else {
      state.col = clampCol(state.lines[state.row], s, MODES.NORMAL);
      state.statusNote = `Deleted "${slice}"`;
    }
  }

  function applyLineRangeOp(state, op, startRow, endRow) {
    const r0 = Math.max(0, Math.min(state.lines.length - 1, Math.min(startRow, endRow)));
    const r1 = Math.max(0, Math.min(state.lines.length - 1, Math.max(startRow, endRow)));
    const removed = state.lines.slice(r0, r1 + 1);
    state.register = { text: removed.join("\n"), linewise: true };
    if (op === "y") {
      state.statusNote = `Yanked ${removed.length} line${removed.length > 1 ? "s" : ""}`;
      return;
    }
    pushUndo(state);
    if (op === "c") {
      state.lines.splice(r0, r1 - r0 + 1, "");
      state.row = r0;
      state.col = 0;
      state.mode = MODES.INSERT;
      state.statusNote = "INSERT mode";
      return;
    }
    state.lines.splice(r0, r1 - r0 + 1);
    if (!state.lines.length) state.lines = [""];
    state.row = Math.min(r0, state.lines.length - 1);
    state.col = firstNonBlankCol(state.lines[state.row]);
    state.statusNote = `Deleted ${removed.length} line${removed.length > 1 ? "s" : ""}`;
  }

  function computeOperatorWordSpan(line, col, op, motion, count) {
    const len = line.length;
    if (len === 0) return { s: 0, e: 0 };
    const n = Math.max(1, count);
    const big = motion === "W";
    const sameToken = (ch, cls) => (big ? !isSpace(ch) : charClass(ch) === cls);

    if (op === "c") {
      // In Vim, `cw` / `cW` behaves like `ce` / `cE` when starting on a non-space character
      let idx = col;
      for (let step = 0; step < n && idx < len; step++) {
        if (isSpace(line[idx])) {
          while (idx < len && isSpace(line[idx])) idx++;
          if (step === 0 && n === 1) break;
        }
        if (idx < len) {
          const cls = charClass(line[idx]);
          while (idx < len && sameToken(line[idx], cls)) idx++;
        }
      }
      return { s: col, e: Math.max(col, Math.min(len, idx)) };
    }

    // `dw` / `dW` / `yw` / `yW`: advance n words staying clamped to current line's end
    let idx = col;
    for (let step = 0; step < n && idx < len; step++) {
      if (!isSpace(line[idx])) {
        const cls = charClass(line[idx]);
        while (idx < len && sameToken(line[idx], cls)) idx++;
      }
      while (idx < len && isSpace(line[idx])) idx++;
    }
    return { s: col, e: Math.max(col, Math.min(len, idx)) };
  }

  function applyOperatorMotion(state, op, motion, count, extra = "") {
    if (motion === op) {
      // dd, yy, cc
      const endRow = Math.min(state.lines.length - 1, state.row + Math.max(1, count) - 1);
      applyLineRangeOp(state, op, state.row, endRow);
      return true;
    }
    if (motion === "j" || motion === "k" || motion === "G" || motion === "gg") {
      const target = computeMotionPos(state, motion, count, extra);
      if (!target) return false;
      applyLineRangeOp(state, op, state.row, target.row);
      return true;
    }
    if (motion === "w" || motion === "W") {
      const line = state.lines[state.row];
      const { s, e } = computeOperatorWordSpan(line, state.col, op, motion, count);
      applyCharRangeOp(state, op, s, e);
      return true;
    }
    const target = computeMotionPos(state, motion, count, extra);
    if (!target || target.missed) return false;
    if (target.row !== state.row) {
      applyLineRangeOp(state, op, state.row, target.row);
      return true;
    }
    const line = state.lines[state.row];
    let s = state.col;
    let e = target.col;
    if (motion === "e" || motion === "f" || motion === "t" || motion === "$") {
      if (e >= s) e = Math.min(line.length, e + 1);
      else s = Math.min(line.length, s + 1);
    }
    const lo = Math.min(s, e);
    const hi = Math.max(s, e);
    applyCharRangeOp(state, op, lo, hi);
    return true;
  }

  function applySearchJump(state, query, backward = false) {
    if (!query) return false;
    const total = state.lines.length;
    const dir = backward ? -1 : 1;
    for (let step = 0; step < total; step++) {
      const r = ((state.row + dir * step) % total + total) % total;
      const line = state.lines[r];
      if (!backward) {
        const startAt = step === 0 ? state.col + 1 : 0;
        const idx = line.indexOf(query, startAt);
        if (idx >= 0) {
          state.row = r;
          state.col = idx;
          state.statusNote = `Found "${query}"`;
          return true;
        }
      } else {
        const endAt = step === 0 ? state.col - 1 : line.length;
        const idx = endAt >= 0 ? line.lastIndexOf(query, endAt) : -1;
        if (idx >= 0) {
          state.row = r;
          state.col = idx;
          state.statusNote = `Found "${query}"`;
          return true;
        }
      }
    }
    // Check wrapping back onto current line
    const curr = state.lines[state.row];
    const wrapIdx = backward ? curr.lastIndexOf(query) : curr.indexOf(query);
    if (wrapIdx >= 0) {
      state.row = state.row;
      state.col = wrapIdx;
      state.statusNote = `Wrapped to "${query}"`;
      return true;
    }
    state.statusNote = `Pattern not found: ${query}`;
    return false;
  }

  function applyExCommand(state, rawCmd) {
    const cmd = String(rawCmd || "").trim();
    if (!cmd) return;
    if (/^\d+$/.test(cmd)) {
      const target = Math.max(1, Math.min(state.lines.length, Number(cmd))) - 1;
      state.row = target;
      state.col = firstNonBlankCol(state.lines[target]);
      state.statusNote = `Line ${target + 1}`;
      return;
    }
    if (cmd === "d") {
      applyLineRangeOp(state, "d", state.row, state.row);
      return;
    }
    const subMatch = cmd.match(/^(%?)s(.)([\s\S]*)$/);
    if (subMatch) {
      const isGlobalLines = subMatch[1] === "%";
      const delim = subMatch[2];
      const parts = subMatch[3].split(delim);
      if (parts.length >= 2) {
        const pat = parts[0];
        const repl = parts[1];
        const flags = parts[2] || "";
        const isAllOnLine = flags.includes("g");
        if (pat) {
          pushUndo(state);
          const rows = isGlobalLines ? state.lines.map((_, i) => i) : [state.row];
          let count = 0;
          for (const r of rows) {
            const line = state.lines[r];
            if (isAllOnLine) {
              const segs = line.split(pat);
              if (segs.length > 1) {
                count += segs.length - 1;
                state.lines[r] = segs.join(repl);
              }
            } else {
              const idx = line.indexOf(pat);
              if (idx >= 0) {
                count++;
                state.lines[r] = line.slice(0, idx) + repl + line.slice(idx + pat.length);
              }
            }
          }
          clampCursor(state);
          state.statusNote = `${count} substitution${count === 1 ? "" : "s"}`;
          return;
        }
      }
    }
    state.statusNote = `:${cmd}`;
  }

  function startRecordingEdit(state, keys) {
    state.recordingEdit = [...keys];
  }

  function finishRecordingEdit(state) {
    if (state.recordingEdit && state.recordingEdit.length) {
      state.lastEdit = state.recordingEdit.slice();
    }
    state.recordingEdit = null;
  }

  function applyKeyInternal(state, rawKey, opts = {}) {
    const key = String(rawKey || "");
    if (!key) return state;

    if (!opts.skipCount) {
      state.strokes++;
      state.tape.push(formatKeyToken(key));
    }

    if (state.recordingEdit && !opts.skipRecord) {
      state.recordingEdit.push(key);
    }

    // -------------------------------------------------------------------------
    // SEARCH mode (/)
    // -------------------------------------------------------------------------
    if (state.mode === MODES.SEARCH) {
      if (key === "Escape") {
        state.mode = MODES.NORMAL;
        state.searchQuery = "";
        state.statusNote = "Search cancelled";
      } else if (key === "Enter") {
        state.mode = MODES.NORMAL;
        state.lastSearch = state.searchQuery;
        applySearchJump(state, state.lastSearch, false);
        state.searchQuery = "";
      } else if (key === "Backspace") {
        state.searchQuery = state.searchQuery.slice(0, -1);
      } else if (key.length === 1) {
        state.searchQuery += key;
      }
      clampCursor(state);
      return state;
    }

    // -------------------------------------------------------------------------
    // COMMAND mode (:)
    // -------------------------------------------------------------------------
    if (state.mode === MODES.COMMAND) {
      if (key === "Escape") {
        state.mode = MODES.NORMAL;
        state.commandBuffer = "";
        state.statusNote = "Command cancelled";
      } else if (key === "Enter") {
        const cmd = state.commandBuffer;
        state.mode = MODES.NORMAL;
        state.commandBuffer = "";
        applyExCommand(state, cmd);
      } else if (key === "Backspace") {
        state.commandBuffer = state.commandBuffer.slice(0, -1);
      } else if (key.length === 1) {
        state.commandBuffer += key;
      }
      clampCursor(state);
      return state;
    }

    // -------------------------------------------------------------------------
    // INSERT mode
    // -------------------------------------------------------------------------
    if (state.mode === MODES.INSERT) {
      if (key === "Escape") {
        state.mode = MODES.NORMAL;
        if (state.col > 0) state.col--;
        clampCursor(state);
        finishRecordingEdit(state);
        state.statusNote = "NORMAL mode";
        return state;
      }
      const line = state.lines[state.row];
      if (key === "Enter") {
        const before = line.slice(0, state.col);
        const after = line.slice(state.col);
        state.lines.splice(state.row, 1, before, after);
        state.row++;
        state.col = 0;
      } else if (key === "Backspace") {
        if (state.col > 0) {
          state.lines[state.row] = line.slice(0, state.col - 1) + line.slice(state.col);
          state.col--;
        } else if (state.row > 0) {
          const prev = state.lines[state.row - 1];
          state.col = prev.length;
          state.lines[state.row - 1] = prev + line;
          state.lines.splice(state.row, 1);
          state.row--;
        }
      } else if (key.length === 1) {
        state.lines[state.row] = line.slice(0, state.col) + key + line.slice(state.col);
        state.col++;
      }
      return state;
    }

    // -------------------------------------------------------------------------
    // VISUAL / VISUAL_LINE mode
    // -------------------------------------------------------------------------
    if (state.mode === MODES.VISUAL || state.mode === MODES.VISUAL_LINE) {
      if (key === "Escape") {
        state.mode = MODES.NORMAL;
        state.visualAnchor = null;
        state.pendingCount = "";
        state.pendingOp = "";
        clampCursor(state);
        state.statusNote = "NORMAL mode";
        return state;
      }
      if (state.mode === MODES.VISUAL && key === "v") {
        state.mode = MODES.NORMAL;
        state.visualAnchor = null;
        state.statusNote = "NORMAL mode";
        return state;
      }
      if (state.mode === MODES.VISUAL_LINE && key === "V") {
        state.mode = MODES.NORMAL;
        state.visualAnchor = null;
        state.statusNote = "NORMAL mode";
        return state;
      }
      if (key === "v" && state.mode === MODES.VISUAL_LINE) {
        state.mode = MODES.VISUAL;
        return state;
      }
      if (key === "V" && state.mode === MODES.VISUAL) {
        state.mode = MODES.VISUAL_LINE;
        return state;
      }

      if (state.pendingOp === "f" || state.pendingOp === "F" || state.pendingOp === "t" || state.pendingOp === "T") {
        const op = state.pendingOp;
        state.pendingOp = "";
        const n = Number(state.pendingCount || "1");
        state.pendingCount = "";
        const pos = computeMotionPos(state, op, n, key);
        if (pos && !pos.missed) {
          state.row = pos.row;
          state.col = pos.col;
          state.lastFind = { op, ch: key };
        }
        return state;
      }

      const anchor = state.visualAnchor || { row: state.row, col: state.col };
      if (["d", "x", "c", "y", ">", "<", "~"].includes(key)) {
        if (state.mode === MODES.VISUAL_LINE || anchor.row !== state.row) {
          const r0 = Math.min(anchor.row, state.row);
          const r1 = Math.max(anchor.row, state.row);
          if (key === ">" || key === "<") {
            pushUndo(state);
            for (let r = r0; r <= r1; r++) {
              if (key === ">") state.lines[r] = "  " + state.lines[r];
              else state.lines[r] = state.lines[r].replace(/^ {1,2}/, "");
            }
            state.mode = MODES.NORMAL;
            state.visualAnchor = null;
            state.row = r0;
            state.col = firstNonBlankCol(state.lines[r0]);
            state.statusNote = key === ">" ? "Indented" : "Outdented";
            return state;
          }
          const op = key === "x" ? "d" : key === "~" ? "y" : key;
          state.mode = MODES.NORMAL;
          state.visualAnchor = null;
          applyLineRangeOp(state, op, r0, r1);
          return state;
        }
        const lo = Math.min(anchor.col, state.col);
        const hi = Math.max(anchor.col, state.col) + 1;
        if (key === "~") {
          pushUndo(state);
          const line = state.lines[state.row];
          const toggled = [...line.slice(lo, hi)]
            .map((ch) => (ch === ch.toLowerCase() ? ch.toUpperCase() : ch.toLowerCase()))
            .join("");
          state.lines[state.row] = line.slice(0, lo) + toggled + line.slice(hi);
          state.mode = MODES.NORMAL;
          state.visualAnchor = null;
          state.col = lo;
          return state;
        }
        const op = key === "x" ? "d" : key;
        state.mode = MODES.NORMAL;
        state.visualAnchor = null;
        applyCharRangeOp(state, op, lo, hi);
        return state;
      }

      // Motions inside Visual mode
      if (/^[1-9]$/.test(key) || (state.pendingCount && /^[0-9]$/.test(key))) {
        state.pendingCount += key;
        return state;
      }
      if (["f", "F", "t", "T"].includes(key)) {
        state.pendingOp = key;
        return state;
      }
      const n = Number(state.pendingCount || "1");
      state.pendingCount = "";
      const pos = computeMotionPos(state, key, n);
      if (pos) {
        state.row = pos.row;
        state.col = pos.col;
      }
      return state;
    }

    // -------------------------------------------------------------------------
    // NORMAL mode
    // -------------------------------------------------------------------------
    if (key === "Escape") {
      state.pendingCount = "";
      state.pendingOp = "";
      state.pendingTextObj = "";
      state.pendingFindOp = "";
      state.statusNote = "NORMAL mode";
      return state;
    }

    // Pending `r<ch>` replace
    if (state.pendingOp === "r") {
      state.pendingOp = "";
      const n = Math.max(1, Number(state.pendingCount || "1"));
      state.pendingCount = "";
      const line = state.lines[state.row];
      if (key.length === 1 && state.col + n <= line.length) {
        pushUndo(state);
        state.lines[state.row] = line.slice(0, state.col) + key.repeat(n) + line.slice(state.col + n);
        state.col = Math.max(state.col, state.col + n - 1);
        state.lastEdit = (n > 1 ? [...String(n)] : []).concat(["r", key]);
        state.statusNote = `Replaced with "${key}"`;
      }
      return state;
    }

    // Pending `f<ch>` / `t<ch>` after operator (`dfx`, `ct"`)
    if (state.pendingFindOp) {
      const fOp = state.pendingFindOp;
      const op = state.pendingOp;
      state.pendingFindOp = "";
      state.pendingOp = "";
      const n = Math.max(1, Number(state.pendingCount || "1"));
      state.pendingCount = "";
      if (key.length === 1) {
        state.lastFind = { op: fOp, ch: key };
        const ok = applyOperatorMotion(state, op, fOp, n, key);
        if (ok && (op === "d" || op === "c")) {
          const seq = (n > 1 ? [...String(n)] : []).concat([op, fOp, key]);
          if (op === "d") state.lastEdit = seq;
          else startRecordingEdit(state, seq);
        }
      }
      return state;
    }

    // Pending `f<ch>` / `F<ch>` / `t<ch>` / `T<ch>` standalone
    if (["f", "F", "t", "T"].includes(state.pendingOp)) {
      const fOp = state.pendingOp;
      state.pendingOp = "";
      const n = Math.max(1, Number(state.pendingCount || "1"));
      state.pendingCount = "";
      if (key.length === 1) {
        state.lastFind = { op: fOp, ch: key };
        const pos = computeMotionPos(state, fOp, n, key);
        if (pos && !pos.missed) {
          state.row = pos.row;
          state.col = pos.col;
          state.statusNote = `${fOp}${key}`;
        } else {
          state.statusNote = `'${key}' not found`;
        }
      }
      return state;
    }

    // Pending `g`
    if (state.pendingOp === "g") {
      state.pendingOp = "";
      const n = Number(state.pendingCount || "1");
      state.pendingCount = "";
      if (key === "g") {
        const pos = computeMotionPos(state, "gg", n);
        state.row = pos.row;
        state.col = pos.col;
        state.statusNote = "Top of file (gg)";
      }
      return state;
    }

    // Pending `>` or `<` indent/dedent
    if (state.pendingOp === ">" || state.pendingOp === "<") {
      const op = state.pendingOp;
      state.pendingOp = "";
      const n = Math.max(1, Number(state.pendingCount || "1"));
      state.pendingCount = "";
      if (key === op) {
        pushUndo(state);
        const r1 = Math.min(state.lines.length - 1, state.row + n - 1);
        for (let r = state.row; r <= r1; r++) {
          if (op === ">") state.lines[r] = "  " + state.lines[r];
          else state.lines[r] = state.lines[r].replace(/^ {1,2}/, "");
        }
        state.col = firstNonBlankCol(state.lines[state.row]);
        state.lastEdit = (n > 1 ? [...String(n)] : []).concat([op, op]);
        state.statusNote = op === ">" ? "Indented" : "Outdented";
      }
      return state;
    }

    // Pending operator + text object (`diw`, `ci"`, `di(`, etc.)
    if (state.pendingOp && state.pendingTextObj) {
      const op = state.pendingOp;
      const scope = state.pendingTextObj;
      state.pendingOp = "";
      state.pendingTextObj = "";
      state.pendingCount = "";
      const range = resolveTextObjectRange(state.lines[state.row], state.col, scope, key);
      if (range) {
        applyCharRangeOp(state, op, range.start, range.end);
        if (op === "d") state.lastEdit = [op, scope, key];
        else if (op === "c") startRecordingEdit(state, [op, scope, key]);
      } else {
        state.statusNote = `No ${scope}${key} found`;
      }
      return state;
    }

    // Pending operator (`d`, `c`, `y`)
    if (state.pendingOp === "d" || state.pendingOp === "c" || state.pendingOp === "y") {
      const op = state.pendingOp;
      if (key === "i" || key === "a") {
        state.pendingTextObj = key;
        return state;
      }
      if (["f", "F", "t", "T"].includes(key)) {
        state.pendingFindOp = key;
        return state;
      }
      if (/^[1-9]$/.test(key) || (state.pendingCount && /^[0-9]$/.test(key))) {
        state.pendingCount += key;
        return state;
      }
      state.pendingOp = "";
      const n = Math.max(1, Number(state.pendingCount || "1"));
      state.pendingCount = "";
      const ok = applyOperatorMotion(state, op, key, n);
      if (ok) {
        const seq = (n > 1 ? [...String(n)] : []).concat([op, key]);
        if (op === "d") state.lastEdit = seq;
        else if (op === "c") startRecordingEdit(state, seq);
      }
      return state;
    }

    // Numeric count prefix (in NORMAL mode)
    if (/^[1-9]$/.test(key) || (state.pendingCount && /^[0-9]$/.test(key))) {
      state.pendingCount += key;
      state.statusNote = `Count: ${state.pendingCount}`;
      return state;
    }

    const count = Math.max(1, Number(state.pendingCount || "1"));
    const hadExplicitCount = state.pendingCount.length > 0;

    // Dot-repeat `.`
    if (key === ".") {
      state.pendingCount = "";
      if (state.lastEdit && state.lastEdit.length) {
        const repeatTimes = hadExplicitCount ? count : 1;
        for (let t = 0; t < repeatTimes; t++) {
          for (const k of state.lastEdit) {
            applyKeyInternal(state, k, { skipCount: true, skipRecord: true });
          }
        }
        state.statusNote = `Repeated (.): ${state.lastEdit.map(formatKeyToken).join("")}`;
      }
      return state;
    }

    // Undo / Redo
    if (key === "u") {
      state.pendingCount = "";
      for (let t = 0; t < count; t++) {
        if (!state.undoStack.length) break;
        state.redoStack.push(snapshot(state));
        const prev = state.undoStack.pop();
        state.lines = prev.lines.slice();
        state.row = prev.row;
        state.col = prev.col;
      }
      clampCursor(state);
      state.statusNote = "Undo";
      return state;
    }
    if (key === "Ctrl+r") {
      state.pendingCount = "";
      if (state.redoStack.length) {
        state.undoStack.push(snapshot(state));
        const next = state.redoStack.pop();
        state.lines = next.lines.slice();
        state.row = next.row;
        state.col = next.col;
        clampCursor(state);
        state.statusNote = "Redo";
      }
      return state;
    }

    // Prefix operators
    if (["d", "c", "y", "g", "f", "F", "t", "T", "r", ">", "<"].includes(key)) {
      state.pendingOp = key;
      state.statusNote = `Operator: ${key}…`;
      return state;
    }

    // Search & Command entry
    if (key === "/") {
      state.pendingCount = "";
      state.mode = MODES.SEARCH;
      state.searchQuery = "";
      state.statusNote = "SEARCH /";
      return state;
    }
    if (key === ":") {
      state.pendingCount = "";
      state.mode = MODES.COMMAND;
      state.commandBuffer = "";
      state.statusNote = "COMMAND :";
      return state;
    }
    if (key === "n" || key === "N") {
      state.pendingCount = "";
      if (state.lastSearch) applySearchJump(state, state.lastSearch, key === "N");
      return state;
    }
    if (key === ";" || key === ",") {
      state.pendingCount = "";
      if (state.lastFind) {
        const flip = { f: "F", F: "f", t: "T", T: "t" };
        const op = key === ";" ? state.lastFind.op : flip[state.lastFind.op];
        const pos = computeMotionPos(state, op, count, state.lastFind.ch);
        if (pos && !pos.missed) {
          state.row = pos.row;
          state.col = pos.col;
        }
      }
      return state;
    }

    // Visual modes
    if (key === "v") {
      state.pendingCount = "";
      state.mode = MODES.VISUAL;
      state.visualAnchor = { row: state.row, col: state.col };
      state.statusNote = "VISUAL mode";
      return state;
    }
    if (key === "V") {
      state.pendingCount = "";
      state.mode = MODES.VISUAL_LINE;
      state.visualAnchor = { row: state.row, col: state.col };
      state.statusNote = "VISUAL LINE mode";
      return state;
    }

    // Insert transitions
    if (["i", "a", "I", "A", "o", "O", "s", "S", "C"].includes(key)) {
      state.pendingCount = "";
      pushUndo(state);
      const line = state.lines[state.row];
      if (key === "i") {
        // cursor stays
      } else if (key === "a") {
        state.col = Math.min(line.length, state.col + (line.length > 0 ? 1 : 0));
      } else if (key === "I") {
        state.col = firstNonBlankCol(line);
      } else if (key === "A") {
        state.col = line.length;
      } else if (key === "o") {
        state.lines.splice(state.row + 1, 0, "");
        state.row++;
        state.col = 0;
      } else if (key === "O") {
        state.lines.splice(state.row, 0, "");
        state.col = 0;
      } else if (key === "s") {
        const end = Math.min(line.length, state.col + count);
        state.register = { text: line.slice(state.col, end), linewise: false };
        state.lines[state.row] = line.slice(0, state.col) + line.slice(end);
      } else if (key === "S") {
        state.register = { text: line, linewise: true };
        state.lines[state.row] = "";
        state.col = 0;
      } else if (key === "C") {
        state.register = { text: line.slice(state.col), linewise: false };
        state.lines[state.row] = line.slice(0, state.col);
      }
      state.mode = MODES.INSERT;
      startRecordingEdit(state, [key]);
      state.statusNote = "INSERT mode";
      return state;
    }

    // Single-stroke Normal edits
    if (key === "x") {
      state.pendingCount = "";
      const line = state.lines[state.row];
      if (line.length > 0) {
        const end = Math.min(line.length, state.col + count);
        applyCharRangeOp(state, "d", state.col, end);
        state.lastEdit = (hadExplicitCount ? [...String(count)] : []).concat(["x"]);
      }
      return state;
    }
    if (key === "X") {
      state.pendingCount = "";
      if (state.col > 0) {
        const start = Math.max(0, state.col - count);
        applyCharRangeOp(state, "d", start, state.col);
        state.lastEdit = (hadExplicitCount ? [...String(count)] : []).concat(["X"]);
      }
      return state;
    }
    if (key === "D") {
      state.pendingCount = "";
      const line = state.lines[state.row];
      applyCharRangeOp(state, "d", state.col, line.length);
      state.lastEdit = ["D"];
      return state;
    }
    if (key === "Y") {
      state.pendingCount = "";
      applyLineRangeOp(state, "y", state.row, state.row);
      return state;
    }
    if (key === "~") {
      state.pendingCount = "";
      const line = state.lines[state.row];
      if (line.length > 0) {
        pushUndo(state);
        const end = Math.min(line.length, state.col + count);
        const toggled = [...line.slice(state.col, end)]
          .map((ch) => (ch === ch.toLowerCase() ? ch.toUpperCase() : ch.toLowerCase()))
          .join("");
        state.lines[state.row] = line.slice(0, state.col) + toggled + line.slice(end);
        state.col = clampCol(state.lines[state.row], end, MODES.NORMAL);
        state.lastEdit = (hadExplicitCount ? [...String(count)] : []).concat(["~"]);
      }
      return state;
    }
    if (key === "J") {
      state.pendingCount = "";
      if (state.row + 1 < state.lines.length) {
        pushUndo(state);
        const joins = Math.min(count, state.lines.length - 1 - state.row);
        for (let k = 0; k < joins; k++) {
          const cur = state.lines[state.row];
          const nxt = state.lines[state.row + 1].replace(/^\s+/, "");
          const joinCol = cur.length;
          state.lines[state.row] = nxt ? cur + (cur && !cur.endsWith(" ") ? " " : "") + nxt : cur;
          state.lines.splice(state.row + 1, 1);
          state.col = Math.min(joinCol, Math.max(0, state.lines[state.row].length - 1));
        }
        state.lastEdit = ["J"];
        state.statusNote = "Joined lines";
      }
      return state;
    }
    if (key === "p" || key === "P") {
      state.pendingCount = "";
      if (!state.register.text && !state.register.linewise) return state;
      pushUndo(state);
      if (state.register.linewise) {
        const regLines = state.register.text.split("\n");
        const insertAt = key === "p" ? state.row + 1 : state.row;
        for (let k = 0; k < count; k++) {
          state.lines.splice(insertAt + k * regLines.length, 0, ...regLines);
        }
        state.row = insertAt;
        state.col = firstNonBlankCol(state.lines[state.row]);
      } else {
        const line = state.lines[state.row];
        const insertCol = key === "p" ? Math.min(line.length, state.col + (line.length > 0 ? 1 : 0)) : state.col;
        const txt = state.register.text.repeat(count);
        state.lines[state.row] = line.slice(0, insertCol) + txt + line.slice(insertCol);
        state.col = Math.max(0, insertCol + txt.length - 1);
      }
      state.lastEdit = [key];
      state.statusNote = key === "p" ? "Pasted after" : "Pasted before";
      return state;
    }

    // Motions
    state.pendingCount = "";
    const pos = computeMotionPos(state, key, hadExplicitCount ? count : 1);
    if (pos) {
      state.row = pos.row;
      state.col = pos.col;
      state.statusNote = `${key} → (${state.row + 1},${state.col + 1})`;
    }
    return state;
  }

  function applyKey(state, key) {
    return applyKeyInternal(state, key, {});
  }

  function runSequence(spec, keys) {
    const st = createState(spec);
    for (const k of keys || []) applyKey(st, k);
    return st;
  }

  function isSolved(state, spec) {
    if (!state || !spec) return false;
    if (Array.isArray(spec.targetLines)) {
      const bufMatch =
        state.lines.length === spec.targetLines.length &&
        state.lines.every((l, i) => l === spec.targetLines[i]);
      if (!bufMatch) return false;
      if (spec.requireNormalAfterEdit && state.mode !== MODES.NORMAL) return false;
      if (spec.targetCursor) {
        return state.row === spec.targetCursor[0] && state.col === spec.targetCursor[1];
      }
      return true;
    }
    if (spec.targetCursor) {
      return state.row === spec.targetCursor[0] && state.col === spec.targetCursor[1];
    }
    return false;
  }

  function scoreGolf(strokes, par) {
    const s = Math.max(0, Number(strokes) || 0);
    const p = Math.max(1, Number(par) || 1);
    if (s <= p - 2) return { tier: "eagle", label: "Eagle", badge: `🦅 Eagle! (${s}/${p})` };
    if (s === p - 1) return { tier: "birdie", label: "Birdie", badge: `🐦 Birdie! (${s}/${p})` };
    if (s === p) return { tier: "par", label: "Par", badge: `⛳ Par! (${s}/${p})` };
    const over = s - p;
    return { tier: "over", label: `Solved (+${over} over par)`, badge: `✓ Solved (+${over} over par)` };
  }

  function computeVisualSelection(state) {
    if (state.mode !== MODES.VISUAL && state.mode !== MODES.VISUAL_LINE) return null;
    const anchor = state.visualAnchor || { row: state.row, col: state.col };
    if (state.mode === MODES.VISUAL_LINE) {
      return {
        linewise: true,
        r0: Math.min(anchor.row, state.row),
        r1: Math.max(anchor.row, state.row),
      };
    }
    const forward =
      anchor.row < state.row || (anchor.row === state.row && anchor.col <= state.col);
    const start = forward ? anchor : { row: state.row, col: state.col };
    const end = forward ? { row: state.row, col: state.col } : anchor;
    return { linewise: false, start, end };
  }

  return {
    MODES,
    createState,
    applyKey,
    runSequence,
    isSolved,
    scoreGolf,
    computeVisualSelection,
  };
})();
