/* Deterministic 50+ Exercise Bank Generator, Stepper Bar, and Progress Store.
 * Provides ExerciseKit.createBank(), ExerciseKit.mountStepper(),
 * ExerciseKit.markSolved(), and ExerciseKit.getSolvedSet().
 */
window.ExerciseKit = (() => {
  const PREFIX = "babyApps_exSolved_";

  function hashSeed(seed) {
    const str = String(seed ?? "bbclaw");
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seedInt) {
    let a = (seedInt >>> 0) || 1;
    return function nextRand() {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function tierForIndex(index, total) {
    if (index < Math.min(15, Math.ceil(total * 0.3))) return "foundation";
    if (index < Math.min(35, Math.ceil(total * 0.7))) return "explorer";
    return "mastery";
  }

  function signatureOf(item) {
    if (item == null) return "null";
    if (typeof item !== "object") return String(item);
    if (item.key !== undefined) return String(item.key);
    if (item.signature !== undefined) return String(item.signature);
    if (item.goal !== undefined || item.params !== undefined || item.target !== undefined) {
      return JSON.stringify({
        g: item.goal ?? null,
        p: item.params ?? null,
        t: item.target ?? null,
        v: item.value ?? null,
      });
    }
    try {
      return JSON.stringify(item);
    } catch {
      return String(item);
    }
  }

  function createBank({ seed = "default", count = 50, makeExercise } = {}) {
    const total = Math.max(1, Math.trunc(Number(count) || 50));
    if (typeof makeExercise !== "function") {
      throw new Error("ExerciseKit.createBank requires a makeExercise function.");
    }
    const baseHash = hashSeed(seed);
    const seen = new Set();
    const list = [];

    for (let i = 0; i < total; i++) {
      const tier = tierForIndex(i, total);
      let chosen = null;
      const maxAttempts = i === 0 ? 1 : 32;

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const rng = makeRng(baseHash ^ Math.imul(i + 1, 2654435761) ^ Math.imul(attempt + 1, 1597334677));
        rng.int = (min, max) => {
          const lo = Math.ceil(min);
          const hi = Math.floor(max);
          return lo + Math.floor(rng() * (hi - lo + 1));
        };
        rng.pick = (arr) => arr[Math.floor(rng() * arr.length)];
        const candidate = makeExercise(i, rng, tier, attempt);
        const sig = signatureOf(candidate);
        if (i === 0 || !seen.has(sig)) {
          seen.add(sig);
          chosen = candidate;
          break;
        }
        chosen = candidate;
      }

      if (chosen && typeof chosen === "object" && chosen.index === undefined) {
        chosen.index = i;
      }
      list.push(chosen);
    }

    list.seed = seed;
    list.total = total;
    list.get = (idx) => {
      const norm = ((Math.trunc(Number(idx) || 0) % list.length) + list.length) % list.length;
      return list[norm];
    };
    return list;
  }

  function safeKey(storageKey) {
    return PREFIX + String(storageKey || "default").replace(/[^a-zA-Z0-9_.-]/g, "_");
  }

  function getSolvedSet(storageKey) {
    if (!storageKey) return new Set();
    try {
      const raw = localStorage.getItem(safeKey(storageKey));
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return new Set();
      return new Set(parsed.filter((n) => Number.isInteger(n) && n >= 0));
    } catch {
      return new Set();
    }
  }

  function markSolved(storageKey, index) {
    const idx = Math.trunc(Number(index) || 0);
    if (!storageKey || idx < 0) return new Set();
    const set = getSolvedSet(storageKey);
    set.add(idx);
    try {
      localStorage.setItem(safeKey(storageKey), JSON.stringify([...set].sort((a, b) => a - b)));
    } catch {}
    return set;
  }

  function mountStepper(container, opts = {}) {
    if (!container) return null;
    const total = Math.max(1, Math.trunc(Number(opts.total) || 50));
    const labelPrefix = String(opts.labelPrefix || "Ex");
    const storageKey = opts.storageKey ? String(opts.storageKey) : "";
    const onSelect = typeof opts.onSelect === "function" ? opts.onSelect : () => {};

    let current = Math.max(0, Math.min(total - 1, Math.trunc(Number(opts.current) || 0)));

    container.replaceChildren();

    const bar = document.createElement("div");
    bar.className = "exp-ex-bar stem-ex-bar";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Exercise stepper");

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "exp-ex-btn exp-ex-prev";
    prevBtn.textContent = "◀";
    prevBtn.setAttribute("aria-label", "Previous exercise");

    const pickBtn = document.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = "exp-ex-btn exp-ex-picker-btn";
    pickBtn.setAttribute("aria-haspopup", "dialog");

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "exp-ex-btn exp-ex-next";
    nextBtn.textContent = "▶";
    nextBtn.setAttribute("aria-label", "Next exercise");

    const randBtn = document.createElement("button");
    randBtn.type = "button";
    randBtn.className = "exp-ex-btn exp-ex-rand";
    randBtn.textContent = "🎲";
    randBtn.setAttribute("aria-label", "Random exercise");

    bar.append(prevBtn, pickBtn, nextBtn, randBtn);
    container.append(bar);

    let dialog = null;

    function syncLabel() {
      const solved = getSolvedSet(storageKey);
      const isSolved = solved.has(current);
      pickBtn.replaceChildren();
      const txt = document.createTextNode(`${labelPrefix} ${current + 1} / ${total}`);
      pickBtn.append(txt);
      if (isSolved) {
        const mark = document.createElement("span");
        mark.className = "exp-ex-solved-badge";
        mark.textContent = " ✓";
        mark.setAttribute("aria-hidden", "true");
        pickBtn.append(mark);
      }
      pickBtn.setAttribute(
        "aria-label",
        `Exercise ${current + 1} of ${total}${isSolved ? ", solved" : ""}. Open exercise picker`,
      );
    }

    function choose(idx) {
      const nextIdx = ((Math.trunc(idx) % total) + total) % total;
      current = nextIdx;
      syncLabel();
      onSelect(nextIdx);
    }

    function openPicker() {
      if (!dialog) {
        dialog = document.createElement("dialog");
        dialog.className = "exp-ex-dialog";
        dialog.setAttribute("aria-label", "Choose exercise");

        const head = document.createElement("div");
        head.className = "exp-fs-head";
        const h2 = document.createElement("h2");
        h2.className = "exp-fs-title";
        h2.textContent = `Exercises (1–${total})`;
        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "exp-fs-close";
        closeBtn.textContent = "✕";
        closeBtn.setAttribute("aria-label", "Close exercise picker");
        closeBtn.onclick = () => dialog.close();
        head.append(h2, closeBtn);

        const legend = document.createElement("div");
        legend.className = "exp-ex-legend";
        legend.textContent = "1–15 Foundation · 16–35 Explorer · 36–50 Mastery · ✓ Solved";

        const grid = document.createElement("div");
        grid.className = "exp-ex-grid";

        dialog.append(head, legend, grid);
        dialog.addEventListener("click", (e) => {
          if (e.target === dialog) dialog.close();
        });
        document.body.append(dialog);
      }

      const grid = dialog.querySelector(".exp-ex-grid");
      const solved = getSolvedSet(storageKey);
      grid.replaceChildren();
      for (let i = 0; i < total; i++) {
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "exp-ex-tile" + (solved.has(i) ? " is-solved" : "");
        tile.setAttribute("aria-current", i === current ? "true" : "false");
        tile.setAttribute(
          "aria-label",
          `Exercise ${i + 1}${solved.has(i) ? ", solved" : ""}`,
        );
        tile.textContent = solved.has(i) ? `${i + 1} ✓` : String(i + 1);
        tile.onclick = () => {
          dialog.close();
          choose(i);
        };
        grid.append(tile);
      }
      dialog.showModal();
    }

    prevBtn.onclick = () => choose(current - 1);
    nextBtn.onclick = () => choose(current + 1);
    randBtn.onclick = () => {
      if (total <= 1) return choose(0);
      let nextIdx = Math.floor(Math.random() * total);
      if (nextIdx === current) nextIdx = (current + 1) % total;
      choose(nextIdx);
    };
    pickBtn.onclick = openPicker;

    syncLabel();

    return {
      setCurrent(idx) {
        current = ((Math.trunc(Number(idx) || 0) % total) + total) % total;
        syncLabel();
      },
      refresh: syncLabel,
      destroy() {
        if (dialog) {
          try {
            if (dialog.open) dialog.close();
          } catch {}
          dialog.remove();
          dialog = null;
        }
        bar.remove();
      },
    };
  }

  return { createBank, mountStepper, markSolved, getSolvedSet };
})();
