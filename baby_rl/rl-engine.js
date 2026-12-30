/* Pure zero-DOM Reinforcement Learning engine: PRNG, GridEnv, 7 BFS-verified Random Tasks & 6 Solvers. */
((global) => {
  const TILES = {
    EMPTY: 0,
    WALL: 1,
    GOAL: 2,
    TREAT: 3,
    HAZARD: 4,
    ICE: 5,
    SWITCH: 6,
    DOOR: 7,
    CRATE: 8,
    PAD: 9,
    BEACON_A: 10,
    BEACON_B: 11,
    BERRY: 12,
  };

  // Actions: 0=Up, 1=Right, 2=Down, 3=Left
  const DIRS = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const ARROWS = ["↑", "→", "↓", "←"];

  const TASK_TYPES = [
    "treat-dash",
    "fetch-return",
    "star-collector",
    "switch-gate",
    "patrol-dance",
    "slippery-island",
    "tidy-room",
  ];

  function mulberry32(seed) {
    let a = (Number(seed) || 1) >>> 0;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRng(rngOrSeed) {
    if (typeof rngOrSeed === "function") return rngOrSeed;
    if (typeof rngOrSeed === "number") return mulberry32(rngOrSeed);
    return Math.random;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function randInt(rng, lo, hi) {
    return lo + Math.floor(rng() * (hi - lo + 1));
  }

  class GridEnv {
    constructor(opts = {}) {
      this.cols = opts.cols || 5;
      this.rows = opts.rows || 5;
      this.numCells = this.cols * this.rows;
      this.tiles = Int8Array.from(
        opts.tiles || new Array(this.numCells).fill(TILES.EMPTY),
      );
      this.taskType = opts.taskType || "treat-dash";
      this.start = opts.start != null ? opts.start : 0;
      this.goal = opts.goal != null ? opts.goal : this.numCells - 1;
      this.goalReward = opts.goalReward ?? 12;
      this.berryReward = opts.berryReward ?? 3;
      this.treatReward = opts.treatReward ?? 4;
      this.stepPenalty = opts.stepPenalty ?? -0.05;
      this.hazardPenalty = opts.hazardPenalty ?? -5;
      this.slipProb = opts.slipProb ?? 0.2;
      this.respawningTreat = Boolean(opts.respawningTreat);
      this.potentialShaping = Boolean(opts.potentialShaping);
      this.shapingGamma = opts.shapingGamma ?? 0.9;
      this.terminalOnHazard = Boolean(opts.terminalOnHazard);
      this.crateStart = opts.crateStart ?? -1;
      this.padCell = opts.padCell ?? -1;
      this.starCells = [];
      this.starIndexMap = new Int8Array(this.numCells).fill(-1);
      this.switchCell = -1;
      this.doorCell = -1;
      this.beaconA = -1;
      this.beaconB = -1;
      this.fetchBallCell = -1;
      this._reindex();
    }

    _reindex() {
      this.starCells = [];
      this.starIndexMap.fill(-1);
      this.switchCell = -1;
      this.doorCell = -1;
      this.beaconA = -1;
      this.beaconB = -1;
      this.fetchBallCell = -1;
      for (let i = 0; i < this.numCells; i++) {
        const t = this.tiles[i];
        if (t === TILES.TREAT) {
          if (this.taskType === "fetch-return" && this.fetchBallCell === -1) {
            this.fetchBallCell = i;
          } else {
            this.starIndexMap[i] = this.starCells.length;
            this.starCells.push(i);
          }
        } else if (t === TILES.SWITCH) this.switchCell = i;
        else if (t === TILES.DOOR) this.doorCell = i;
        else if (t === TILES.BEACON_A) this.beaconA = i;
        else if (t === TILES.BEACON_B) this.beaconB = i;
        else if (t === TILES.PAD && this.padCell < 0) this.padCell = i;
      }
      if (this.taskType === "tidy-room") {
        this.numPhases = this.numCells;
      } else if (this.taskType === "star-collector" && this.starCells.length > 0) {
        this.numPhases = 1 << Math.min(4, this.starCells.length);
      } else if (
        this.taskType === "fetch-return" ||
        this.taskType === "switch-gate" ||
        this.taskType === "patrol-dance"
      ) {
        this.numPhases = 2;
      } else if (this.taskType === "reward-hack" && this.starCells.length > 0) {
        this.numPhases = 1 << Math.min(4, this.starCells.length);
      } else {
        this.numPhases = 1;
      }
      this.numStates = this.numCells * this.numPhases;
    }

    idx(x, y) {
      return y * this.cols + x;
    }

    xy(cell) {
      return [cell % this.cols, Math.floor(cell / this.cols)];
    }

    manhattan(c1, c2) {
      const [x1, y1] = this.xy(c1);
      const [x2, y2] = this.xy(c2);
      return Math.abs(x1 - x2) + Math.abs(y1 - y2);
    }

    encode(cell, phase = 0) {
      return cell + phase * this.numCells;
    }

    decode(state) {
      const cell = state % this.numCells;
      const phase = Math.floor(state / this.numCells);
      return [cell, phase];
    }

    initialState() {
      if (this.taskType === "tidy-room") {
        return this.encode(this.start, Math.max(0, this.crateStart));
      }
      return this.encode(this.start, 0);
    }

    isBlocked(cell, phase = 0) {
      const t = this.tiles[cell];
      if (t === TILES.WALL) return true;
      if (this.taskType === "switch-gate" && t === TILES.DOOR && phase === 0) {
        return true;
      }
      return false;
    }

    _moveCell(cell, action, phase = 0) {
      const [x, y] = this.xy(cell);
      const [dx, dy] = DIRS[action];
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= this.cols || ny < 0 || ny >= this.rows) return cell;
      const next = this.idx(nx, ny);
      if (this.isBlocked(next, phase)) return cell;
      return next;
    }

    _applyCellStep(cell, phase, action) {
      if (this.taskType === "tidy-room") {
        const crate = phase;
        const [x, y] = this.xy(cell);
        const [dx, dy] = DIRS[action];
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= this.cols || ny < 0 || ny >= this.rows) {
          return { nextState: this.encode(cell, crate), reward: this.stepPenalty - 0.1, done: false };
        }
        const nextCell = this.idx(nx, ny);
        if (this.tiles[nextCell] === TILES.WALL) {
          return { nextState: this.encode(cell, crate), reward: this.stepPenalty - 0.1, done: false };
        }
        if (nextCell === crate) {
          const cx = nx + dx;
          const cy = ny + dy;
          if (cx < 0 || cx >= this.cols || cy < 0 || cy >= this.rows) {
            return { nextState: this.encode(cell, crate), reward: this.stepPenalty - 0.15, done: false };
          }
          const nextCrate = this.idx(cx, cy);
          if (this.tiles[nextCrate] === TILES.WALL) {
            return { nextState: this.encode(cell, crate), reward: this.stepPenalty - 0.15, done: false };
          }
          const maxD = this.cols + this.rows;
          const oldPhi = maxD - this.manhattan(crate, this.padCell);
          const newPhi = maxD - this.manhattan(nextCrate, this.padCell);
          const shaping = 0.85 * (this.shapingGamma * newPhi - oldPhi);
          const done = nextCrate === this.padCell;
          // Detect irreversible Sokoban deadlock (crate blocked on two perpendicular sides)
          let deadlock = false;
          if (!done) {
            const blocked = (px, py) =>
              px < 0 || px >= this.cols || py < 0 || py >= this.rows || this.tiles[this.idx(px, py)] === TILES.WALL;
            const up = blocked(cx, cy - 1);
            const dn = blocked(cx, cy + 1);
            const lf = blocked(cx - 1, cy);
            const rt = blocked(cx + 1, cy);
            if ((up || dn) && (lf || rt)) deadlock = true;
          }
          const reward =
            this.stepPenalty +
            shaping +
            (done ? this.goalReward : deadlock ? -2.5 : 0);
          return { nextState: this.encode(nextCell, nextCrate), reward, done: done || deadlock, goalReached: done };
        }
        // Small gentle nudge toward the crate so agent learns to approach it
        const maxD = this.cols + this.rows;
        const oldAgentPhi = 0.15 * (maxD - this.manhattan(cell, crate));
        const newAgentPhi = 0.15 * (maxD - this.manhattan(nextCell, crate));
        return {
          nextState: this.encode(nextCell, crate),
          reward: this.stepPenalty + (this.shapingGamma * newAgentPhi - oldAgentPhi),
          done: false,
        };
      }

      const nextCell = this._moveCell(cell, action, phase);
      const tile = this.tiles[nextCell];
      let nextPhase = phase;
      let reward = this.stepPenalty;
      let done = false;

      if (nextCell === cell) {
        reward -= 0.05; // light bump penalty
      }

      if (this.potentialShaping && this.goal >= 0) {
        const maxD = this.cols + this.rows;
        const oldPhi = maxD - this.manhattan(cell, this.goal);
        const newPhi = maxD - this.manhattan(nextCell, this.goal);
        reward += 0.35 * (this.shapingGamma * newPhi - oldPhi);
      }

      if (tile === TILES.HAZARD) {
        reward += this.hazardPenalty;
        if (this.terminalOnHazard) {
          return { nextState: this.encode(this.start, phase), reward, done: false, fell: true };
        }
      }

      if (this.taskType === "fetch-return") {
        if (phase === 0 && nextCell === this.fetchBallCell) {
          nextPhase = 1;
          reward += this.treatReward;
        } else if (phase === 1 && nextCell === this.goal) {
          reward += this.goalReward;
          done = true;
        }
      } else if (this.taskType === "star-collector") {
        const starIdx = this.starIndexMap[nextCell];
        if (starIdx >= 0 && starIdx < 4 && !(phase & (1 << starIdx))) {
          nextPhase = phase | (1 << starIdx);
          reward += this.treatReward;
          const allMask = (1 << Math.min(4, this.starCells.length)) - 1;
          if (nextPhase === allMask) {
            reward += this.goalReward;
            done = true;
          }
        }
      } else if (this.taskType === "switch-gate") {
        if (phase === 0 && tile === TILES.SWITCH) {
          nextPhase = 1;
          reward += this.treatReward;
        } else if (nextCell === this.goal || tile === TILES.GOAL) {
          reward += this.goalReward;
          done = true;
        }
      } else if (this.taskType === "patrol-dance") {
        if (phase === 0 && tile === TILES.BEACON_A) {
          nextPhase = 1;
          reward += 5;
        } else if (phase === 1 && tile === TILES.BEACON_B) {
          nextPhase = 0;
          reward += 5;
        }
      } else if (this.taskType === "reward-hack") {
        if (tile === TILES.TREAT) {
          if (this.respawningTreat) {
            reward += 1.0;
          } else {
            const starIdx = this.starIndexMap[nextCell];
            if (starIdx >= 0 && starIdx < 4 && !(phase & (1 << starIdx))) {
              nextPhase = phase | (1 << starIdx);
              reward += 1.0;
            }
          }
        }
        if (nextCell === this.goal || tile === TILES.GOAL) {
          reward += this.goalReward;
          done = true;
        }
      } else {
        // Default sandbox / treat-dash / mdp-discount / slippery-island / cliff
        if (tile === TILES.TREAT) {
          reward += this.treatReward;
          if (nextCell === this.goal) done = true;
        } else if (tile === TILES.BERRY) {
          reward += this.berryReward;
          done = true;
        } else if (nextCell === this.goal || tile === TILES.GOAL) {
          reward += this.goalReward;
          done = true;
        }
      }

      return { nextState: this.encode(nextCell, nextPhase), reward, done };
    }

    transitions(state, action) {
      const [cell, phase] = this.decode(state);
      const tile = this.tiles[cell];
      const useSlip = this.slipProb > 0 && (tile === TILES.ICE || this.forceSlipEverywhere);
      if (!useSlip) {
        const res = this._applyCellStep(cell, phase, action);
        return [{ ...res, prob: 1 }];
      }
      const leftA = (action + 3) % 4;
      const rightA = (action + 1) % 4;
      const halfSlip = this.slipProb / 2;
      return [
        { ...this._applyCellStep(cell, phase, action), prob: 1 - this.slipProb },
        { ...this._applyCellStep(cell, phase, leftA), prob: halfSlip },
        { ...this._applyCellStep(cell, phase, rightA), prob: halfSlip },
      ];
    }

    step(state, action, rng = Math.random) {
      const dist = this.transitions(state, action);
      if (dist.length === 1) return dist[0];
      const u = rng();
      let acc = 0;
      for (const item of dist) {
        acc += item.prob;
        if (u <= acc) return item;
      }
      return dist[dist.length - 1];
    }
  }

  // BFS reachability helper
  function bfsPath(cols, rows, tiles, start, target, blockedFn = null) {
    const num = cols * rows;
    const prev = new Int16Array(num).fill(-1);
    const seen = new Uint8Array(num);
    const queue = [start];
    seen[start] = 1;
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      if (cur === target) {
        const path = [];
        let p = cur;
        while (p !== -1) {
          path.push(p);
          p = prev[p];
        }
        return path.reverse();
      }
      const cx = cur % cols;
      const cy = Math.floor(cur / cols);
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        const nc = ny * cols + nx;
        if (seen[nc]) continue;
        if (blockedFn ? blockedFn(nc) : tiles[nc] === TILES.WALL || tiles[nc] === TILES.HAZARD) {
          continue;
        }
        seen[nc] = 1;
        prev[nc] = cur;
        queue.push(nc);
      }
    }
    return null;
  }

  // Push-state BFS over (agentCell, crateCell) for Mini-Sokoban Tidy Room
  function pushStateBfs(cols, rows, tiles, agentStart, crateStart, padCell) {
    const num = cols * rows;
    const total = num * num;
    const seen = new Uint8Array(total);
    const queue = [[agentStart, crateStart, 0]];
    seen[agentStart + crateStart * num] = 1;
    let head = 0;
    while (head < queue.length) {
      const [ag, cr, d] = queue[head++];
      if (cr === padCell) return d;
      if (d > 26) continue;
      const ax = ag % cols;
      const ay = Math.floor(ag / cols);
      for (const [dx, dy] of DIRS) {
        const nx = ax + dx;
        const ny = ay + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        const nag = ny * cols + nx;
        if (tiles[nag] === TILES.WALL) continue;
        let ncr = cr;
        if (nag === cr) {
          const cx = nx + dx;
          const cy = ny + dy;
          if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) continue;
          const cand = cy * cols + cx;
          if (tiles[cand] === TILES.WALL) continue;
          ncr = cand;
        }
        const key = nag + ncr * num;
        if (!seen[key]) {
          seen[key] = 1;
          queue.push([nag, ncr, d + 1]);
        }
      }
    }
    return -1;
  }

  function pickEmptyCells(rng, total, usedSet, count) {
    const pool = [];
    for (let i = 0; i < total; i++) {
      if (!usedSet.has(i)) pool.push(i);
    }
    const picked = [];
    for (let k = 0; k < count && pool.length > 0; k++) {
      const idx = Math.floor(rng() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
  }

  function generateRandomTask(rngInput = Math.random, taskTypeInput = null) {
    const rng = makeRng(rngInput);
    const taskType =
      taskTypeInput && TASK_TYPES.includes(taskTypeInput)
        ? taskTypeInput
        : TASK_TYPES[Math.floor(rng() * TASK_TYPES.length)];

    if (taskType === "tidy-room") {
      const cols = 5;
      const rows = 4;
      const num = cols * rows;
      for (let attempt = 0; attempt < 60; attempt++) {
        const tiles = new Array(num).fill(TILES.EMPTY);
        const start = randInt(rng, 0, num - 1);
        const used = new Set([start]);
        // Keep crate off outer corners/edges when possible so pushing is fun & solvable
        const inner = [];
        for (let y = 1; y < rows - 1; y++) {
          for (let x = 1; x < cols - 1; x++) {
            const c = y * cols + x;
            if (!used.has(c)) inner.push(c);
          }
        }
        const crateStart = inner[Math.floor(rng() * inner.length)];
        used.add(crateStart);
        const [padCell] = pickEmptyCells(rng, num, used, 1);
        used.add(padCell);
        const walls = pickEmptyCells(rng, num, used, randInt(rng, 2, 3));
        for (const w of walls) tiles[w] = TILES.WALL;
        tiles[padCell] = TILES.PAD;
        const steps = pushStateBfs(cols, rows, tiles, start, crateStart, padCell);
        if (steps >= 2 && steps <= 12) {
          return new GridEnv({
            cols,
            rows,
            tiles,
            start,
            goal: padCell,
            crateStart,
            padCell,
            taskType,
            goalReward: 15,
            stepPenalty: -0.05,
          });
        }
      }
      // Deterministic verified fallback
      const tiles = new Array(20).fill(TILES.EMPTY);
      tiles[2] = TILES.WALL;
      tiles[12] = TILES.WALL;
      tiles[14] = TILES.PAD;
      return new GridEnv({
        cols: 5,
        rows: 4,
        tiles,
        start: 5,
        goal: 14,
        crateStart: 7,
        padCell: 14,
        taskType,
        goalReward: 15,
      });
    }

    if (taskType === "slippery-island") {
      const cols = 6;
      const rows = 5;
      const num = cols * rows;
      for (let attempt = 0; attempt < 60; attempt++) {
        const tiles = new Array(num).fill(TILES.EMPTY);
        const start = randInt(rng, 0, rows - 1) * cols;
        const goal = randInt(rng, 0, rows - 1) * cols + (cols - 1);
        const used = new Set([start, goal]);
        const ices = pickEmptyCells(rng, num, used, randInt(rng, 6, 9));
        ices.forEach((c) => {
          tiles[c] = TILES.ICE;
          used.add(c);
        });
        const puddles = pickEmptyCells(rng, num, used, randInt(rng, 3, 5));
        puddles.forEach((c) => {
          tiles[c] = TILES.HAZARD;
          used.add(c);
        });
        const walls = pickEmptyCells(rng, num, used, randInt(rng, 2, 3));
        walls.forEach((c) => {
          tiles[c] = TILES.WALL;
          used.add(c);
        });
        tiles[goal] = TILES.GOAL;
        if (bfsPath(cols, rows, tiles, start, goal)) {
          return new GridEnv({
            cols,
            rows,
            tiles,
            start,
            goal,
            taskType,
            slipProb: 0.2,
            hazardPenalty: -6,
            potentialShaping: true,
          });
        }
      }
      const tiles = new Array(30).fill(TILES.EMPTY);
      for (const c of [7, 8, 13, 14, 19, 20]) tiles[c] = TILES.ICE;
      tiles[15] = TILES.HAZARD;
      tiles[22] = TILES.HAZARD;
      tiles[29] = TILES.GOAL;
      return new GridEnv({ cols: 6, rows: 5, tiles, start: 0, goal: 29, taskType, slipProb: 0.2, potentialShaping: true });
    }

    const cols = 5;
    const rows = 5;
    const num = cols * rows;

    for (let attempt = 0; attempt < 60; attempt++) {
      const tiles = new Array(num).fill(TILES.EMPTY);
      const start = randInt(rng, 0, num - 1);
      const used = new Set([start]);

      if (taskType === "treat-dash") {
        const [goal] = pickEmptyCells(rng, num, used, 1);
        used.add(goal);
        if (Math.abs((start % cols) - (goal % cols)) + Math.abs(Math.floor(start / cols) - Math.floor(goal / cols)) < 3) continue;
        const walls = pickEmptyCells(rng, num, used, randInt(rng, 3, 5));
        walls.forEach((c) => {
          tiles[c] = TILES.WALL;
          used.add(c);
        });
        const puddles = pickEmptyCells(rng, num, used, randInt(rng, 1, 3));
        puddles.forEach((c) => {
          tiles[c] = TILES.HAZARD;
          used.add(c);
        });
        tiles[goal] = TILES.GOAL;
        if (bfsPath(cols, rows, tiles, start, goal)) {
          return new GridEnv({ cols, rows, tiles, start, goal, taskType });
        }
      } else if (taskType === "fetch-return") {
        const [ball] = pickEmptyCells(rng, num, used, 1);
        used.add(ball);
        const home = start;
        const walls = pickEmptyCells(rng, num, used, randInt(rng, 3, 5));
        walls.forEach((c) => {
          tiles[c] = TILES.WALL;
          used.add(c);
        });
        const puddles = pickEmptyCells(rng, num, used, randInt(rng, 1, 2));
        puddles.forEach((c) => {
          tiles[c] = TILES.HAZARD;
          used.add(c);
        });
        tiles[ball] = TILES.TREAT;
        tiles[home] = TILES.GOAL;
        if (
          bfsPath(cols, rows, tiles, start, ball) &&
          bfsPath(cols, rows, tiles, ball, home)
        ) {
          return new GridEnv({ cols, rows, tiles, start, goal: home, taskType });
        }
      } else if (taskType === "star-collector") {
        const starCount = randInt(rng, 2, 3);
        const stars = pickEmptyCells(rng, num, used, starCount);
        stars.forEach((c) => {
          tiles[c] = TILES.TREAT;
          used.add(c);
        });
        const walls = pickEmptyCells(rng, num, used, randInt(rng, 3, 4));
        walls.forEach((c) => {
          tiles[c] = TILES.WALL;
          used.add(c);
        });
        const puddles = pickEmptyCells(rng, num, used, randInt(rng, 1, 2));
        puddles.forEach((c) => {
          tiles[c] = TILES.HAZARD;
          used.add(c);
        });
        if (stars.every((s) => bfsPath(cols, rows, tiles, start, s))) {
          return new GridEnv({ cols, rows, tiles, start, goal: stars[0], taskType });
        }
      } else if (taskType === "switch-gate") {
        const [goal, sw, door] = pickEmptyCells(rng, num, used, 3);
        used.add(goal);
        used.add(sw);
        used.add(door);
        const walls = pickEmptyCells(rng, num, used, randInt(rng, 3, 5));
        walls.forEach((c) => {
          tiles[c] = TILES.WALL;
          used.add(c);
        });
        tiles[sw] = TILES.SWITCH;
        tiles[door] = TILES.DOOR;
        tiles[goal] = TILES.GOAL;
        const reachSwitch = bfsPath(
          cols,
          rows,
          tiles,
          start,
          sw,
          (c) => tiles[c] === TILES.WALL || tiles[c] === TILES.DOOR,
        );
        const reachGoal = bfsPath(
          cols,
          rows,
          tiles,
          sw,
          goal,
          (c) => tiles[c] === TILES.WALL,
        );
        if (reachSwitch && reachGoal) {
          return new GridEnv({ cols, rows, tiles, start, goal, taskType });
        }
      } else if (taskType === "patrol-dance") {
        const [beaconA, beaconB] = pickEmptyCells(rng, num, used, 2);
        used.add(beaconA);
        used.add(beaconB);
        const walls = pickEmptyCells(rng, num, used, randInt(rng, 3, 4));
        walls.forEach((c) => {
          tiles[c] = TILES.WALL;
          used.add(c);
        });
        tiles[beaconA] = TILES.BEACON_A;
        tiles[beaconB] = TILES.BEACON_B;
        if (
          bfsPath(cols, rows, tiles, start, beaconA) &&
          bfsPath(cols, rows, tiles, beaconA, beaconB)
        ) {
          return new GridEnv({ cols, rows, tiles, start, goal: beaconB, taskType });
        }
      }
    }

    // Verified fallback for any of the 5x5 tasks
    const fallbackTiles = new Array(25).fill(TILES.EMPTY);
    fallbackTiles[6] = TILES.WALL;
    fallbackTiles[16] = TILES.WALL;
    if (taskType === "fetch-return") {
      fallbackTiles[24] = TILES.TREAT;
      fallbackTiles[0] = TILES.GOAL;
      return new GridEnv({ cols: 5, rows: 5, tiles: fallbackTiles, start: 0, goal: 0, taskType });
    }
    if (taskType === "star-collector") {
      fallbackTiles[4] = TILES.TREAT;
      fallbackTiles[20] = TILES.TREAT;
      fallbackTiles[24] = TILES.TREAT;
      return new GridEnv({ cols: 5, rows: 5, tiles: fallbackTiles, start: 0, goal: 24, taskType });
    }
    if (taskType === "switch-gate") {
      fallbackTiles[4] = TILES.SWITCH;
      fallbackTiles[19] = TILES.DOOR;
      fallbackTiles[24] = TILES.GOAL;
      return new GridEnv({ cols: 5, rows: 5, tiles: fallbackTiles, start: 0, goal: 24, taskType });
    }
    if (taskType === "patrol-dance") {
      fallbackTiles[4] = TILES.BEACON_A;
      fallbackTiles[24] = TILES.BEACON_B;
      return new GridEnv({ cols: 5, rows: 5, tiles: fallbackTiles, start: 0, goal: 24, taskType });
    }
    fallbackTiles[24] = TILES.GOAL;
    return new GridEnv({ cols: 5, rows: 5, tiles: fallbackTiles, start: 0, goal: 24, taskType: "treat-dash" });
  }

  // 1. BanditSolver: epsilon-greedy, UCB1, Thompson Sampling
  function sampleNormal(rng) {
    let u = 0;
    let v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  function sampleGamma(alpha, rng) {
    if (alpha < 1) {
      return sampleGamma(alpha + 1, rng) * Math.pow(Math.max(1e-12, rng()), 1 / alpha);
    }
    const d = alpha - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    while (true) {
      let x = sampleNormal(rng);
      let v = 1 + c * x;
      if (v <= 0) continue;
      v = v * v * v;
      const u = rng();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }

  function sampleBeta(a, b, rng) {
    const x = sampleGamma(a, rng);
    const y = sampleGamma(b, rng);
    return x + y > 0 ? x / (x + y) : 0.5;
  }

  class BanditSolver {
    constructor(probs = [0.25, 0.45, 0.78, 0.55], rngInput = Math.random) {
      this.probs = probs.slice();
      this.k = this.probs.length;
      this.rng = makeRng(rngInput);
      this.reset();
    }

    reset(probs = null) {
      if (probs) {
        this.probs = probs.slice();
        this.k = this.probs.length;
      }
      this.counts = new Int32Array(this.k);
      this.wins = new Int32Array(this.k);
      this.means = new Float64Array(this.k);
      this.t = 0;
      this.totalReward = 0;
      this.totalRegret = 0;
      this.optimalProb = Math.max(...this.probs);
      this.optimalArm = this.probs.indexOf(this.optimalProb);
    }

    selectArm(strategy = "ucb1", param = 0.15) {
      if (strategy === "ucb1") {
        for (let i = 0; i < this.k; i++) {
          if (this.counts[i] === 0) return i;
        }
        const lnT = Math.log(Math.max(1, this.t));
        const c = param || 1.414;
        let best = 0;
        let bestScore = -Infinity;
        for (let i = 0; i < this.k; i++) {
          const score = this.means[i] + c * Math.sqrt((2 * lnT) / this.counts[i]);
          if (score > bestScore) {
            bestScore = score;
            best = i;
          }
        }
        return best;
      }
      if (strategy === "thompson") {
        let best = 0;
        let bestSample = -Infinity;
        for (let i = 0; i < this.k; i++) {
          const a = this.wins[i] + 1;
          const b = this.counts[i] - this.wins[i] + 1;
          const sample = sampleBeta(a, b, this.rng);
          if (sample > bestSample) {
            bestSample = sample;
            best = i;
          }
        }
        return best;
      }
      // epsilon-greedy
      const eps = param ?? 0.15;
      if (this.rng() < eps) {
        return Math.floor(this.rng() * this.k);
      }
      let best = 0;
      let bestMean = -Infinity;
      for (let i = 0; i < this.k; i++) {
        if (this.means[i] > bestMean) {
          bestMean = this.means[i];
          best = i;
        }
      }
      return best;
    }

    ucbScore(arm, c = 1.414) {
      if (this.counts[arm] === 0) return Infinity;
      return this.means[arm] + c * Math.sqrt((2 * Math.log(Math.max(1, this.t))) / this.counts[arm]);
    }

    pull(arm) {
      const reward = this.rng() < this.probs[arm] ? 1 : 0;
      this.t++;
      this.counts[arm]++;
      this.wins[arm] += reward;
      this.means[arm] += (reward - this.means[arm]) / this.counts[arm];
      this.totalReward += reward;
      this.totalRegret += Math.max(0, this.optimalProb - this.probs[arm]);
      return { arm, reward, mean: this.means[arm], regret: this.totalRegret };
    }
  }

  // 2. DynamicProgramming: Value Iteration & Policy Iteration
  const DynamicProgramming = {
    isTerminalCell(env, state) {
      const [cell] = env.decode(state);
      const t = env.tiles[cell];
      return cell === env.goal || t === TILES.GOAL || t === TILES.BERRY;
    },

    backupCell(env, V, state, gamma = 0.9) {
      const [cell] = env.decode(state);
      if (env.tiles[cell] === TILES.WALL || this.isTerminalCell(env, state)) {
        return { bestVal: 0, bestAct: 0 };
      }
      let bestVal = -Infinity;
      let bestAct = 0;
      for (let a = 0; a < 4; a++) {
        const trans = env.transitions(state, a);
        let q = 0;
        for (const tr of trans) {
          const cont = tr.done ? 0 : V[tr.nextState];
          q += tr.prob * (tr.reward + gamma * cont);
        }
        if (q > bestVal + 1e-9) {
          bestVal = q;
          bestAct = a;
        }
      }
      return { bestVal, bestAct };
    },

    valueIterationStep(env, V, gamma = 0.9) {
      const nextV = new Float64Array(env.numStates);
      const pi = new Uint8Array(env.numStates);
      let maxDelta = 0;
      for (let s = 0; s < env.numStates; s++) {
        const { bestVal, bestAct } = this.backupCell(env, V, s, gamma);
        nextV[s] = bestVal;
        pi[s] = bestAct;
        maxDelta = Math.max(maxDelta, Math.abs(nextV[s] - V[s]));
      }
      return { V: nextV, pi, maxDelta };
    },

    policyIterationStep(env, pi, V, gamma = 0.9) {
      const evalV = new Float64Array(V);
      let maxDelta = 0;
      // Iterative policy evaluation (15 sweeps)
      for (let k = 0; k < 15; k++) {
        let sweepDelta = 0;
        for (let s = 0; s < env.numStates; s++) {
          const [cell] = env.decode(s);
          if (env.tiles[cell] === TILES.WALL || this.isTerminalCell(env, s)) continue;
          const a = pi[s];
          const trans = env.transitions(s, a);
          let q = 0;
          for (const tr of trans) {
            q += tr.prob * (tr.reward + gamma * (tr.done ? 0 : evalV[tr.nextState]));
          }
          sweepDelta = Math.max(sweepDelta, Math.abs(q - evalV[s]));
          evalV[s] = q;
        }
        maxDelta = Math.max(maxDelta, sweepDelta);
        if (sweepDelta < 1e-4) break;
      }
      // Policy improvement
      const nextPi = new Uint8Array(env.numStates);
      let policyStable = true;
      for (let s = 0; s < env.numStates; s++) {
        const { bestAct } = this.backupCell(env, evalV, s, gamma);
        nextPi[s] = bestAct;
        if (bestAct !== pi[s]) policyStable = false;
      }
      return { V: evalV, pi: nextPi, policyStable, maxDelta };
    },

    solveValueIteration(env, gamma = 0.9, maxIters = 100, tol = 1e-4) {
      let V = new Float64Array(env.numStates);
      let pi = new Uint8Array(env.numStates);
      let iters = 0;
      let maxDelta = 0;
      for (let i = 0; i < maxIters; i++) {
        const res = this.valueIterationStep(env, V, gamma);
        V = res.V;
        pi = res.pi;
        maxDelta = res.maxDelta;
        iters = i + 1;
        if (maxDelta < tol) break;
      }
      return { V, pi, iters, maxDelta };
    },
  };

  // 3. TabularTD: Q-Learning, SARSA, Q(lambda), Dyna-Q, Count-Based Curiosity
  class TabularTD {
    constructor(env, opts = {}) {
      this.env = env;
      this.rng = makeRng(opts.rng);
      this.algo = opts.algo || "q-learning";
      this.alpha = opts.alpha ?? 0.3;
      this.gamma = opts.gamma ?? 0.92;
      this.lambda = opts.lambda ?? 0.8;
      this.epsilonStart = opts.epsilonStart ?? 0.6;
      this.epsilonEnd = opts.epsilonEnd ?? 0.08;
      this.fixedEpsilon = opts.fixedEpsilon ?? null;
      this.epsilon = this.fixedEpsilon ?? this.epsilonStart;
      this.dynaSteps = opts.dynaSteps ?? 0;
      this.curiosityBeta = opts.curiosityBeta ?? 0;
      this.maxSteps = opts.maxSteps ?? 60;
      this.reset();
    }

    reset(newEnv = null) {
      if (newEnv) this.env = newEnv;
      const nSA = this.env.numStates * 4;
      this.Q = new Float64Array(nSA);
      if (this.curiosityBeta > 0) {
        const qInit = this.curiosityBeta / Math.max(0.05, 1 - this.gamma);
        this.Q.fill(qInit);
      }
      this.E = new Float64Array(nSA);
      this.N = new Int32Array(this.env.numStates);
      this.visitedCells = new Uint8Array(this.env.numCells);
      this.model = new Map();
      this.modelKeys = [];
      this.episodes = 0;
      this.totalSteps = 0;
      this.recentReturns = [];
      this.epsilon = this.fixedEpsilon ?? this.epsilonStart;
      this.startEpisode();
    }

    invalidateMapEdit(changedCells = []) {
      const cells = new Set(changedCells);
      for (const c of changedCells) {
        const [x, y] = this.env.xy(c);
        for (const [dx, dy] of DIRS) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < this.env.cols && ny >= 0 && ny < this.env.rows) {
            cells.add(this.env.idx(nx, ny));
          }
        }
      }
      for (let p = 0; p < this.env.numPhases; p++) {
        for (const c of cells) {
          const s = this.env.encode(c, p);
          for (let a = 0; a < 4; a++) {
            this.Q[s * 4 + a] = 0;
            this.E[s * 4 + a] = 0;
          }
        }
      }
      this.model.clear();
      this.modelKeys = [];
      if (this.fixedEpsilon == null) {
        this.epsilon = Math.max(this.epsilon, 0.35);
      }
    }

    startEpisode() {
      this.state = this.env.initialState();
      this.E.fill(0);
      this.epSteps = 0;
      this.epReturn = 0;
      this.epAction = this.chooseAction(this.state, this.epsilon);
      const [cell] = this.env.decode(this.state);
      this.visitedCells[cell] = 1;
      this.N[this.state]++;
    }

    bestAction(state) {
      const base = state * 4;
      let bestA = 0;
      let bestQ = -Infinity;
      const ties = [];
      for (let a = 0; a < 4; a++) {
        const q = this.Q[base + a];
        if (q > bestQ + 1e-9) {
          bestQ = q;
          ties.length = 0;
          ties.push(a);
        } else if (Math.abs(q - bestQ) <= 1e-9) {
          ties.push(a);
        }
      }
      bestA = ties.length > 1 ? ties[Math.floor(this.rng() * ties.length)] : ties[0] ?? 0;
      return bestA;
    }

    maxQ(state) {
      const base = state * 4;
      return Math.max(this.Q[base], this.Q[base + 1], this.Q[base + 2], this.Q[base + 3]);
    }

    chooseAction(state, eps = this.epsilon) {
      if (this.rng() < eps) {
        return { action: Math.floor(this.rng() * 4), explored: true };
      }
      return { action: this.bestAction(state), explored: false };
    }

    step(opts = {}) {
      const curState = this.state;
      const pick =
        this.algo === "sarsa"
          ? this.epAction
          : this.chooseAction(curState, this.epsilon);
      const a = pick.action;
      const tr = this.env.step(curState, a, this.rng);
      const nextState = tr.nextState;
      const done = Boolean(tr.done) || this.epSteps + 1 >= this.maxSteps;
      const goalReached = tr.goalReached !== undefined ? Boolean(tr.goalReached) : Boolean(tr.done);

      const [ncell] = this.env.decode(nextState);
      this.visitedCells[ncell] = 1;
      this.N[nextState]++;
      this.totalSteps++;
      this.epSteps++;
      this.epReturn += tr.reward;

      const intrinsic =
        this.curiosityBeta > 0 ? this.curiosityBeta / Math.sqrt(this.N[nextState] + 1) : 0;
      const rTotal = tr.reward + intrinsic;

      const nextPick = this.chooseAction(nextState, this.epsilon);
      let target = rTotal;
      if (!goalReached) {
        const bootstrap =
          this.algo === "sarsa" ? this.Q[nextState * 4 + nextPick.action] : this.maxQ(nextState);
        target += this.gamma * bootstrap;
      }
      const sa = curState * 4 + a;
      const tdError = target - this.Q[sa];

      if (this.algo === "q-lambda") {
        // Replacing traces (Watkins's Q(lambda))
        this.E[sa] = 1;
        const isGreedyNext =
          this.Q[nextState * 4 + nextPick.action] >= this.maxQ(nextState) - 1e-9;
        const nSA = this.Q.length;
        for (let idx = 0; idx < nSA; idx++) {
          if (this.E[idx] > 1e-4) {
            this.Q[idx] += this.alpha * tdError * this.E[idx];
            this.E[idx] = isGreedyNext ? this.E[idx] * this.gamma * this.lambda : 0;
          }
        }
      } else {
        this.Q[sa] += this.alpha * tdError;
      }

      // Dyna-Q model learning & planning
      const replayCount = opts.dynaSteps ?? this.dynaSteps;
      if (replayCount > 0) {
        const mKey = sa;
        if (!this.model.has(mKey)) this.modelKeys.push(mKey);
        this.model.set(mKey, { nextState, reward: rTotal, goalReached });
        for (let k = 0; k < replayCount && this.modelKeys.length > 0; k++) {
          const rk = this.modelKeys[Math.floor(this.rng() * this.modelKeys.length)];
          const sim = this.model.get(rk);
          const simTarget =
            sim.reward + (sim.goalReached ? 0 : this.gamma * this.maxQ(sim.nextState));
          this.Q[rk] += this.alpha * (simTarget - this.Q[rk]);
        }
      }

      this.state = nextState;
      this.epAction = nextPick;

      if (done) {
        this.episodes++;
        this.recentReturns.push(this.epReturn);
        if (this.recentReturns.length > 25) this.recentReturns.shift();
        if (this.fixedEpsilon == null) {
          const decay = Math.max(0.08, this.epsilonEnd);
          this.epsilon = Math.max(decay, this.epsilon * 0.965);
        }
        const finishedReturn = this.epReturn;
        this.startEpisode();
        return {
          prevState: curState,
          action: a,
          nextState,
          reward: tr.reward,
          tdError,
          explored: pick.explored,
          fell: Boolean(tr.fell),
          episodeDone: true,
          goalReached,
          episodeReturn: finishedReturn,
        };
      }

      return {
        prevState: curState,
        action: a,
        nextState,
        reward: tr.reward,
        tdError,
        explored: pick.explored,
        fell: Boolean(tr.fell),
        episodeDone: false,
        goalReached: false,
      };
    }

    trainEpisodes(count = 100, dynaOverride = null) {
      let wins = 0;
      let totalRet = 0;
      let completed = 0;
      const dynaSteps = dynaOverride != null ? dynaOverride : this.dynaSteps;
      while (completed < count) {
        const res = this.step({ dynaSteps });
        if (res.episodeDone) {
          completed++;
          totalRet += res.episodeReturn;
          if (res.goalReached) wins++;
        }
      }
      return {
        episodes: completed,
        wins,
        meanReturn: completed ? totalRet / completed : 0,
      };
    }

    meanRecentReturn() {
      if (!this.recentReturns.length) return 0;
      return this.recentReturns.reduce((a, b) => a + b, 0) / this.recentReturns.length;
    }

    uniqueCellsVisited() {
      let count = 0;
      for (let i = 0; i < this.visitedCells.length; i++) {
        if (this.visitedCells[i]) count++;
      }
      return count;
    }

    rolloutGreedy(maxSteps = 40) {
      let s = this.env.initialState();
      const path = [s];
      const seenCounts = new Map();
      seenCounts.set(s, 1);
      let totalReward = 0;
      let stuck = false;
      let success = false;
      let patrolHits = 0;

      for (let t = 0; t < maxSteps; t++) {
        // Strict argmax without random tie-breaking so Show Off is deterministic
        const base = s * 4;
        let bestA = 0;
        let bestQ = -Infinity;
        for (let a = 0; a < 4; a++) {
          if (this.Q[base + a] > bestQ) {
            bestQ = this.Q[base + a];
            bestA = a;
          }
        }
        const tr = this.env.step(s, bestA, this.rng);
        totalReward += tr.reward;
        s = tr.nextState;
        path.push(s);

        if (this.env.taskType === "patrol-dance" && tr.reward > 2) {
          patrolHits++;
          if (patrolHits >= 2) {
            success = true;
            break;
          }
        }
        if (tr.done) {
          success = tr.goalReached !== undefined ? Boolean(tr.goalReached) : true;
          break;
        }
        const count = (seenCounts.get(s) || 0) + 1;
        seenCounts.set(s, count);
        const hasIce = this.env.slipProb > 0 && this.env.tiles.includes(TILES.ICE);
        const limit = hasIce ? 6 : 2;
        if (count >= limit && this.env.taskType !== "patrol-dance") {
          stuck = true;
          break;
        }
      }
      if (!success && !stuck && this.env.taskType !== "patrol-dance") {
        stuck = true;
      }
      return { success, stuck, steps: path.length - 1, path, totalReward };
    }

    cellValues(phase = 0) {
      const vals = new Float64Array(this.env.numCells);
      for (let c = 0; c < this.env.numCells; c++) {
        vals[c] = this.maxQ(this.env.encode(c, phase));
      }
      return vals;
    }
  }

  // 4. ActorCritic: Softmax Actor + Value Critic baseline + entropy bonus
  class ActorCritic {
    constructor(env, opts = {}) {
      this.env = env;
      this.rng = makeRng(opts.rng);
      this.alphaPi = opts.alphaPi ?? 0.25;
      this.alphaV = opts.alphaV ?? 0.3;
      this.gamma = opts.gamma ?? 0.92;
      this.entropyBeta = opts.entropyBeta ?? 0.04;
      this.maxSteps = opts.maxSteps ?? 50;
      this.reset();
    }

    reset(newEnv = null) {
      if (newEnv) this.env = newEnv;
      this.theta = new Float64Array(this.env.numStates * 4);
      this.V = new Float64Array(this.env.numStates);
      this.episodes = 0;
      this.lastDelta = 0;
      this.state = this.env.initialState();
      this.epSteps = 0;
      this.epReturn = 0;
    }

    probs(state) {
      const base = state * 4;
      const m = Math.max(
        this.theta[base],
        this.theta[base + 1],
        this.theta[base + 2],
        this.theta[base + 3],
      );
      const e0 = Math.exp(clamp(this.theta[base] - m, -12, 12));
      const e1 = Math.exp(clamp(this.theta[base + 1] - m, -12, 12));
      const e2 = Math.exp(clamp(this.theta[base + 2] - m, -12, 12));
      const e3 = Math.exp(clamp(this.theta[base + 3] - m, -12, 12));
      const sum = e0 + e1 + e2 + e3 || 1;
      return [e0 / sum, e1 / sum, e2 / sum, e3 / sum];
    }

    step() {
      const s = this.state;
      const pi = this.probs(s);
      const u = this.rng();
      let a = 3;
      let acc = 0;
      for (let i = 0; i < 4; i++) {
        acc += pi[i];
        if (u <= acc) {
          a = i;
          break;
        }
      }
      const tr = this.env.step(s, a, this.rng);
      const sNext = tr.nextState;
      const goalReached = Boolean(tr.done);
      const done = goalReached || this.epSteps + 1 >= this.maxSteps;
      const delta = tr.reward + (goalReached ? 0 : this.gamma * this.V[sNext]) - this.V[s];
      this.lastDelta = delta;

      // Critic update
      this.V[s] += this.alphaV * delta;

      // Actor update with entropy bonus
      let entropy = 0;
      for (let i = 0; i < 4; i++) {
        if (pi[i] > 1e-8) entropy -= pi[i] * Math.log(pi[i]);
      }
      const base = s * 4;
      for (let i = 0; i < 4; i++) {
        const gradLog = (i === a ? 1 : 0) - pi[i];
        const gradEnt = pi[i] * (-Math.log(Math.max(1e-8, pi[i])) - entropy);
        this.theta[base + i] = clamp(
          this.theta[base + i] + this.alphaPi * (delta * gradLog + this.entropyBeta * gradEnt),
          -8,
          8,
        );
      }

      this.epSteps++;
      this.epReturn += tr.reward;
      this.state = sNext;

      if (done) {
        this.episodes++;
        const ret = this.epReturn;
        this.state = this.env.initialState();
        this.epSteps = 0;
        this.epReturn = 0;
        return { s, a, sNext, reward: tr.reward, delta, pi, episodeDone: true, episodeReturn: ret };
      }
      return { s, a, sNext, reward: tr.reward, delta, pi, episodeDone: false };
    }
  }

  // 5. PPOSolver: 1D hover-pad continuous 3-parameter Gaussian policy
  class PPOSolver {
    constructor(opts = {}) {
      this.rng = makeRng(opts.rng);
      this.epsClip = opts.epsClip ?? 0.2;
      this.sigma = opts.sigma ?? 0.42;
      this.reset();
    }

    reset() {
      // theta = [bias, kp, kd]
      this.theta = [0.0, 0.55, 0.25];
      this.updates = 0;
      this.lastKL = 0;
      this.peakKL = 0;
      this.lastMeanError = 0.8;
      this.lastClipFrac = 0;
      this.lastPoints = [];
      this.x = 0;
      this.v = 0;
      this.t = 0;
    }

    targetAt(t) {
      return 0.65 * Math.sin(t * 0.28);
    }

    meanActionRaw(theta, xErr, v) {
      return theta[0] + theta[1] * xErr + theta[2] * (-v);
    }

    meanAction(theta, xErr, v) {
      return clamp(this.meanActionRaw(theta, xErr, v), -2.5, 2.5);
    }

    logProb(theta, xErr, v, act) {
      const mu = this.meanActionRaw(theta, xErr, v);
      const z = (act - mu) / this.sigma;
      return -0.5 * z * z;
    }

    stepHover(dt = 0.1) {
      const xTarget = this.targetAt(this.t);
      const xErr = xTarget - this.x;
      const acc = this.meanAction(this.theta, xErr, this.v);
      this.v = clamp(this.v * 0.88 + acc * dt * 2.4, -2.5, 2.5);
      this.x = clamp(this.x + this.v * dt, -1.35, 1.35);
      this.t += dt;
      return { x: this.x, v: this.v, target: xTarget, err: Math.abs(xTarget - this.x) };
    }

    trainUpdate(mode = "clip") {
      const batch = [];
      let simX = (this.rng() - 0.5) * 1.2;
      let simV = (this.rng() - 0.5) * 0.5;
      let simT = this.t;
      const N = 24;
      let sumErr = 0;

      for (let i = 0; i < N; i++) {
        const target = this.targetAt(simT);
        const xErr = target - simX;
        const muRaw = this.meanActionRaw(this.theta, xErr, simV);
        const act = muRaw + this.sigma * sampleNormal(this.rng);
        const acc = clamp(act, -2.5, 2.5);
        const oldLogP = this.logProb(this.theta, xErr, simV, act);

        const nextV = clamp(simV * 0.88 + acc * 0.1 * 2.4, -2.5, 2.5);
        const nextX = clamp(simX + nextV * 0.1, -1.35, 1.35);
        const nextErr = Math.abs(this.targetAt(simT + 0.1) - nextX);
        const reward = -nextErr * 2.2 - 0.04 * acc * acc;
        sumErr += nextErr;

        batch.push({ xErr, v: simV, act, oldLogP, reward });
        simX = nextX;
        simV = nextV;
        simT += 0.1;
      }

      // Compute discounted returns & normalized advantages
      const returns = new Float64Array(N);
      let g = 0;
      for (let i = N - 1; i >= 0; i--) {
        g = batch[i].reward + 0.9 * g;
        returns[i] = g;
      }
      const meanR = returns.reduce((a, b) => a + b, 0) / N;
      let varR = 0;
      for (let i = 0; i < N; i++) varR += (returns[i] - meanR) ** 2;
      const stdR = Math.sqrt(varR / N) || 1;
      const adv = Array.from(returns, (r) => clamp((r - meanR) / stdR, -2.5, 2.5));

      const oldTheta = this.theta.slice();
      const lr = mode === "clip" ? 0.08 : 0.22;
      const epochs = 6;
      const invSig2 = 1 / (this.sigma * this.sigma);
      let klSum = 0;
      let clipHits = 0;
      const points = [];

      for (let ep = 0; ep < epochs; ep++) {
        const grad = [0, 0, 0];
        klSum = 0;
        clipHits = 0;
        if (ep === epochs - 1) points.length = 0;

        for (let i = 0; i < N; i++) {
          const item = batch[i];
          const newLogP = this.logProb(this.theta, item.xErr, item.v, item.act);
          const logRatio = clamp(newLogP - item.oldLogP, -2.5, 2.5);
          const ratio = Math.exp(logRatio);
          const A = adv[i];
          const unclipped = ratio * A;
          const clippedRatio = clamp(ratio, 1 - this.epsClip, 1 + this.epsClip);
          const clipped = clippedRatio * A;
          const isClipped =
            mode === "clip" &&
            ((A >= 0 && ratio > 1 + this.epsClip) || (A < 0 && ratio < 1 - this.epsClip));
          if (isClipped) clipHits++;

          klSum += 0.5 * ((this.meanActionRaw(this.theta, item.xErr, item.v) - this.meanActionRaw(oldTheta, item.xErr, item.v)) ** 2) * invSig2;

          if (ep === epochs - 1) {
            points.push({
              r: ratio,
              adv: A,
              lClip: mode === "clip" ? Math.min(unclipped, clipped) : unclipped,
            });
          }

          if (!isClipped) {
            const muRaw = this.meanActionRaw(this.theta, item.xErr, item.v);
            const dLogPi = (item.act - muRaw) * invSig2;
            const weight = ratio * A;
            grad[0] += weight * dLogPi;
            grad[1] += weight * dLogPi * item.xErr;
            grad[2] += weight * dLogPi * (-item.v);
          }
        }

        for (let j = 0; j < 3; j++) {
          this.theta[j] = clamp(this.theta[j] + (lr * grad[j]) / N, -15.0, 15.0);
        }
      }

      this.updates++;
      this.lastKL = klSum / N;
      this.peakKL = Math.max(this.peakKL || 0, this.lastKL);
      this.lastMeanError = sumErr / N;
      this.lastClipFrac = clipHits / N;
      this.lastPoints = points;
      return {
        updates: this.updates,
        kl: this.lastKL,
        meanError: this.lastMeanError,
        clipFrac: this.lastClipFrac,
        theta: this.theta.slice(),
        points: this.lastPoints,
      };
    }
  }

  // 6. BradleyTerryRLHF + Exact Soft Value Iteration (KL-regularized RL)
  class BradleyTerryRLHF {
    constructor() {
      // 5x4 Flower Garden: Start (0,3)=15, Goal star (4,0)=4, Flowers at 6, 7, 11, Hazard at 13
      this.cols = 5;
      this.rows = 4;
      const tiles = new Array(20).fill(TILES.EMPTY);
      tiles[4] = TILES.GOAL;
      tiles[6] = TILES.TREAT; // delicate flower
      tiles[7] = TILES.TREAT; // delicate flower
      tiles[11] = TILES.TREAT; // delicate flower
      tiles[13] = TILES.HAZARD; // muddy puddle
      this.env = new GridEnv({
        cols: 5,
        rows: 4,
        tiles,
        start: 15,
        goal: 4,
        taskType: "rlhf-garden",
      });
      this.flowerCells = new Set([6, 7, 11]);
      this.reset();
    }

    reset() {
      // Interpretable reward weights phi = [goal, step, hazard, flower]
      this.phi = [2.2, -0.06, -1.5, 0.0];
      this.comparisons = 0;
    }

    scoreFeatures(feats, phi = this.phi) {
      let s = 0;
      for (let i = 0; i < 4; i++) s += phi[i] * feats[i];
      return s;
    }

    updatePreference(winnerFeats, loserFeats, eta = 0.65) {
      const diff = winnerFeats.map((w, i) => w - loserFeats[i]);
      const margin = this.scoreFeatures(winnerFeats) - this.scoreFeatures(loserFeats);
      const sig = 1 / (1 + Math.exp(-clamp(margin, -12, 12)));
      const step = eta * (1 - sig);
      for (let i = 0; i < 4; i++) {
        this.phi[i] = clamp(this.phi[i] + step * diff[i], -3.5, 4.0);
      }
      this.comparisons++;
      return { phi: this.phi.slice(), comparisons: this.comparisons, probWinner: sig };
    }

    // Exact Soft Value Iteration: V_beta(s) = beta * log sum_a pi_ref(a|s) * exp(Q_beta(s,a)/beta)
    solveSoftVI(beta = 0.3, iters = 40, gamma = 0.9) {
      const env = this.env;
      const n = env.numCells;
      const b = Math.max(0.04, beta);
      const V = new Float64Array(n);
      const pi = Array.from({ length: n }, () => [0.25, 0.25, 0.25, 0.25]);
      const cellReward = new Float64Array(n);
      for (let c = 0; c < n; c++) {
        let r = this.phi[1]; // step weight
        if (c === env.goal) r += this.phi[0];
        if (env.tiles[c] === TILES.HAZARD) r += this.phi[2];
        if (this.flowerCells.has(c)) r += this.phi[3];
        cellReward[c] = r;
      }

      const Q = Array.from({ length: n }, () => [0, 0, 0, 0]);
      for (let it = 0; it < iters; it++) {
        const nextV = new Float64Array(n);
        for (let c = 0; c < n; c++) {
          if (c === env.goal) {
            nextV[c] = 0;
            continue;
          }
          let maxQ = -Infinity;
          for (let a = 0; a < 4; a++) {
            const nc = env._moveCell(c, a, 0);
            const r = cellReward[nc] + (nc === c ? -0.05 : 0);
            const q = r + (nc === env.goal ? 0 : gamma * V[nc]);
            Q[c][a] = q;
            if (q > maxQ) maxQ = q;
          }
          let sumExp = 0;
          for (let a = 0; a < 4; a++) {
            sumExp += 0.25 * Math.exp(clamp((Q[c][a] - maxQ) / b, -20, 20));
          }
          nextV[c] = maxQ + b * Math.log(Math.max(1e-12, sumExp));
        }
        V.set(nextV);
      }

      let klSum = 0;
      let activeCells = 0;
      for (let c = 0; c < n; c++) {
        if (c === env.goal) continue;
        let maxQ = Math.max(...Q[c]);
        const exps = Q[c].map((q) => 0.25 * Math.exp(clamp((q - maxQ) / b, -20, 20)));
        const z = exps.reduce((a, x) => a + x, 0) || 1;
        for (let a = 0; a < 4; a++) {
          const p = exps[a] / z;
          pi[c][a] = p;
          if (p > 1e-8) klSum += p * Math.log(p / 0.25);
        }
        activeCells++;
      }

      // Trace greedy path under Soft-VI policy
      let cur = env.start;
      const path = [cur];
      const seen = new Set([cur]);
      let flowersTouched = 0;
      for (let t = 0; t < 20; t++) {
        if (cur === env.goal) break;
        let bestA = 0;
        let bestP = -1;
        for (let a = 0; a < 4; a++) {
          if (pi[cur][a] > bestP) {
            bestP = pi[cur][a];
            bestA = a;
          }
        }
        const nc = env._moveCell(cur, bestA, 0);
        cur = nc;
        path.push(cur);
        if (this.flowerCells.has(cur)) flowersTouched++;
        if (seen.has(cur)) break;
        seen.add(cur);
      }

      return {
        V,
        pi,
        cellReward,
        klFromRef: activeCells ? klSum / activeCells : 0,
        path,
        flowersTouched,
        phi: this.phi.slice(),
      };
    }
  }

  const RLEngine = {
    TILES,
    DIRS,
    ARROWS,
    TASK_TYPES,
    mulberry32,
    GridEnv,
    generateRandomTask,
    bfsPath,
    pushStateBfs,
    BanditSolver,
    DynamicProgramming,
    TabularTD,
    ActorCritic,
    PPOSolver,
    BradleyTerryRLHF,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = RLEngine;
  }
  global.RLEngine = RLEngine;
})(typeof window !== "undefined" ? window : globalThis);
