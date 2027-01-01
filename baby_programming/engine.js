// The editor and project checks execute the same instructions. The generator
// exposes individual blocks and effects so the editor can animate them.
window.RobotEngine = (() => {
  const directions = [1, 8, -1, -8];
  const absolute = new Map([
    ["east", 0],
    ["south", 1],
    ["west", 2],
    ["north", 3],
  ]);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function stateFor(world) {
    return {
      robot: world.start,
      direction: 0,
      stars: new Set(world.stars),
      vars: { score: 0, counter: 0 },
      steps: 0,
      bumps: 0,
    };
  }

  function* run(world, state, event = "start", random = Math.random) {
    let used = 0;
    const walls = new Set(world.walls);
    const starPlaces = new Set(world.stars);
    const { code, goal } = world;

    function ahead() {
      const { robot, direction } = state;
      const next = robot + directions[direction];
      if (
        next < 0 ||
        next >= 64 ||
        (direction === 0 && robot % 8 === 7) ||
        (direction === 2 && robot % 8 === 0) ||
        walls.has(next)
      )
        return -1;
      return next;
    }

    function condition(block) {
      switch (block.condition) {
        case "clear":
          return ahead() !== -1;
        case "blocked":
          return ahead() === -1;
        case "star":
          return starPlaces.has(state.robot);
        case "goal":
          return state.robot === goal;
        case "untilGoal":
          return state.robot !== goal;
        case "score":
          return state.vars.score >= Number(block.value);
        case "counter":
          return state.vars.counter < Number(block.value);
        case "coin":
          return random() < 0.5;
        case "always":
          return true;
        default:
          return false;
      }
    }

    function* execute(blocks, depth = 0) {
      if (depth > 24)
        throw Error("Too many nested function calls. Try a smaller plan.");
      for (const block of blocks) {
        if (++used > 500)
          throw Error(
            "We reached 500 blocks. Check for a loop that never finishes.",
          );
        yield { kind: "block", block };
        const inside = block.children || [],
          deeper = depth + 1;
        switch (block.type) {
          case "repeat":
            for (let i = 0; i < clamp(Number(block.value) || 0, 0, 100); i++)
              yield* execute(inside, deeper);
            break;
          case "while": {
            let turns = 0;
            while (condition(block)) {
              if (++turns > 100)
                throw Error(
                  "This while loop repeated 100 times. Check its condition.",
                );
              yield* execute(inside, deeper);
            }
            break;
          }
          case "if":
            yield* execute(
              condition(block) ? inside : block.otherwise || [],
              deeper,
            );
            break;
          case "call":
            if (!block.fn?.startsWith("fn_") || !code[block.fn])
              throw Error("Add a function and choose it in the Call block.");
            yield* execute(code[block.fn], deeper);
            break;
          case "set":
          case "change": {
            const variable = block.variable === "score" ? "score" : "counter";
            const old = block.type === "change" ? state.vars[variable] : 0;
            state.vars[variable] = clamp(
              old + (Number(block.value) || 0),
              -999,
              999,
            );
            break;
          }
          case "say":
            yield { kind: "say", text: String(block.value) };
            break;
          case "sound":
            yield { kind: "sound" };
            break;
          case "wait":
            yield {
              kind: "wait",
              duration: clamp(Number(block.value) || 0, 0, 3) * 1000,
            };
            break;
          case "right":
          case "left":
            state.direction =
              (state.direction + (block.type === "right" ? 1 : 3)) % 4;
            break;
          default:
            if (block.type === "move" || absolute.has(block.type)) {
              if (absolute.has(block.type))
                state.direction = absolute.get(block.type);
              const next = ahead();
              if (next === -1) {
                state.bumps++;
                yield {
                  kind: "notice",
                  text: "Oops, a wall! Try another way.",
                };
                yield* execute(code.bump, deeper);
              } else {
                state.robot = next;
                state.steps++;
                if (state.stars.delete(next)) {
                  state.vars.score++;
                  yield { kind: "notice", text: "A star! Well done!" };
                  yield* execute(code.star, deeper);
                }
                if (state.robot === goal)
                  yield {
                    kind: "notice",
                    text: "🏁 You made it! Your robot reached the flag!",
                  };
              }
            }
        }
        yield { kind: "frame" };
      }
    }
    yield* execute(code[event] || []);
  }

  function repeatableRandom() {
    let seed = 3;
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function check(world, event = "start") {
    const state = stateFor(world);
    const routineCalls = {};
    let blocks = 0,
      error = "";
    try {
      for (const action of run(world, state, event, repeatableRandom()))
        if (action.kind === "block") {
          blocks++;
          if (
            action.block.type === "call" &&
            action.block.fn?.startsWith("fn_")
          ) {
            const name = action.block.fn;
            routineCalls[name] = (routineCalls[name] || 0) + 1;
          }
        }
    } catch (problem) {
      error = problem.message;
    }
    return { state, blocks, error, routineCalls };
  }

  function summarize(world, event = "start") {
    const res = check(world, event);
    return {
      steps: res.state.steps,
      blocks: res.blocks,
      score: res.state.vars.score,
      counter: res.state.vars.counter,
      bumps: res.state.bumps,
      reachedGoal: res.state.robot === world.goal,
      starsLeft: res.state.stars.size,
      routineCalls: res.routineCalls,
      error: res.error,
    };
  }

  return { stateFor, run, check, summarize, repeatableRandom };
})();
