/* Unit 2 (Ages 7–12): Smart Loops, Python Bridge & Lisp Bubbles (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCodingKit;
  const { Blocks, Py, Lisp, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "scratch-nested-loops",
      tier: "7-12",
      icon: "🔲",
      title: "Nested Loop Grid",
      prompt: "Nest one Repeat block inside another to sweep corners and climb staircases!",
      speech: {
        en: "Place a Repeat block inside another Repeat block to climb a staircase cleanly!",
        fr: "Imbrique un bloc Répéter dans un autre pour monter l'escalier proprement !",
        zh: "把一个重复积木嵌套在另一个重复积木里，轻松走完阶梯路径！",
        yue: "將一個重複積木嵌落另一個重複積木入面，輕鬆行晒成條樓梯路！",
      },
      biggerIdea: {
        summary: "When an outer Repeat runs A times and an inner Repeat runs B times, the inner action runs A × B times total!",
        formula: "Total Steps = Outer × Inner",
        note: "Nested loops sweep 2D grids, staircases, and pixel art.",
      },
      explanation: buildExplanation({
        mode: "scratch",
        title: "Nested Loop Grid",
        paragraphs: [
          "A nested loop puts one loop inside another. Each time the outer loop takes one cycle, the inner loop runs all the way from start to finish.",
          "For a 2-step staircase repeated 2 times, Fox marches forward twice, turns, marches forward twice—multiplying structure without extra code!",
        ],
        formula: "Repeat R { Repeat C { Forward }; Turn }",
        note: "Total inner runs equal R × C.",
        flowSteps: ["Outer R", "Inner C", "R × C"],
        example: "Repeat 2×(2)",
        result: "4 steps",
      }),
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Nested Corner",
              tierLabel: tierLabel(idx),
              cols: 5,
              rows: 5,
              start: [1, 1],
              startDir: 0,
              goal: [3, 3],
              gems: [[3, 1], [3, 3]],
              palette: ["repeat", "forward", "right", "left"],
              defaultRepeat: 2,
              starter: [
                {
                  type: "repeat",
                  count: 1,
                  children: [
                    { type: "repeat", count: 2, children: [{ type: "forward" }] },
                    { type: "right" },
                  ],
                },
              ],
              goalLabel: "Reach (3,3) via corner",
              hint: "Change the outer Repeat from 1× to 2× so Fox walks across AND down!",
            };
          }
          const cols = rng.int(5, 7);
          const rows = rng.int(5, 7);
          const span = rng.int(2, 4);
          const sx = rng.int(0, cols - 1 - span);
          const sy = rng.int(0, rows - 1 - span);
          const turns = rng.pick([2, 3]);
          const turnBlock = rng.pick(["right", "left"]);
          let endPos = [sx + span, sy + span];
          let startDir = 0;
          let gems = [[sx + span, sy]];
          if (turnBlock === "right") {
            startDir = 0;
            endPos = turns === 2 ? [sx + span, sy + span] : [sx, sy + span];
            gems = [[sx + span, sy]];
            if (turns === 3) gems.push([sx + span, sy + span]);
          } else {
            startDir = 1;
            endPos = turns === 2 ? [sx + span, sy + span] : [sx + span, sy];
            gems = [[sx, sy + span]];
            if (turns === 3) gems.push([sx + span, sy + span]);
          }
          const sig = `nest-${cols}x${rows}-${sx},${sy}-s${span}-t${turns}-${turnBlock}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Nested #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [sx, sy],
            startDir,
            goal: endPos,
            gems,
            palette: ["repeat", "forward", "right", "left"],
            defaultRepeat: span,
            starter: [
              {
                type: "repeat",
                count: 1,
                children: [
                  { type: "repeat", count: span, children: [{ type: "forward" }] },
                  { type: turnBlock },
                ],
              },
            ],
            goalLabel: `Repeat ${turns}× (${span} steps)`,
          };
        }),
    },
    {
      id: "scratch-while-clear",
      tier: "7-12",
      icon: "🔄",
      title: "While Clear Explorer",
      prompt: "Use While Clear so Fox walks right up to any wall without bumping!",
      speech: {
        en: "Use While Clear so Fox automatically stops right before any brick wall!",
        fr: "Utilise Tant que libre pour que Renard s'arrête juste devant le mur !",
        zh: "使用“只要前方畅通”积木，让小狐狸走到墙壁前自动停下！",
        yue: "用「只要前面冇阻擋」積木，等狐狸仔行到牆前面自動停低！",
      },
      biggerIdea: {
        summary: "Unlike Repeat N, a While Clear loop doesn't need to know the distance in advance—it checks the wall sensor before every step!",
        formula: "while clear_ahead(): step()",
        note: "Sensor-driven while loops adapt to corridors of any length.",
      },
      explanation: buildExplanation({
        mode: "scratch",
        title: "While Clear Explorer",
        paragraphs: [
          "Sometimes you don't know how many tiles lie ahead before a wall. A While Clear block checks the square in front of Fox before every single step.",
          "As soon as the square ahead holds a brick wall or puddle, the condition becomes false and the loop stops safely without bumping.",
        ],
        formula: "while clear(ahead) → Forward",
        note: "Always ensure the loop moves closer to a wall or goal so it terminates!",
        flowSteps: ["Check Clear", "Move 1", "Wall Stops"],
        example: "while clear",
        result: "Safe Stop",
      }),
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Wall Sensor",
              tierLabel: tierLabel(idx),
              cols: 6,
              rows: 5,
              start: [0, 2],
              startDir: 0,
              goal: [4, 2],
              walls: [[5, 2]],
              gems: [[2, 2], [3, 2]],
              palette: ["whileClear", "forward", "right", "left"],
              starter: [{ type: "whileClear", children: [{ type: "forward" }] }],
              goalLabel: "Stop safely at 🏁",
              hint: "Tap ▶ Run—While Clear stops Fox cleanly right on 🏁 before the wall!",
            };
          }
          const cols = rng.int(6, 8);
          const rows = rng.int(5, 7);
          const dir = rng.pick([0, 1, 2, 3]);
          const dist = rng.int(2, Math.min(cols, rows) - 2);
          const sx = dir === 0 ? rng.int(0, cols - 2 - dist) : dir === 2 ? rng.int(dist + 1, cols - 1) : rng.int(0, cols - 1);
          const sy = dir === 1 ? rng.int(0, rows - 2 - dist) : dir === 3 ? rng.int(dist + 1, rows - 1) : rng.int(0, rows - 1);
          const dx = dir === 0 ? 1 : dir === 2 ? -1 : 0;
          const dy = dir === 1 ? 1 : dir === 3 ? -1 : 0;
          const gx = sx + dx * dist;
          const gy = sy + dy * dist;
          const wx = gx + dx;
          const wy = gy + dy;
          const gemStep = rng.int(1, dist);
          const gems = [[sx + dx * gemStep, sy + dy * gemStep]];
          const sig = `while-${cols}x${rows}-d${dir}-${sx},${sy}-w${wx},${wy}-g${gemStep}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Corridor #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [sx, sy],
            startDir: dir,
            goal: [gx, gy],
            walls: [[wx, wy]],
            gems,
            palette: ["whileClear", "forward", "right", "left"],
            starter: [{ type: "whileClear", children: [] }],
            goalLabel: `Stop before (${wx + 1},${wy + 1})`,
          };
        }),
    },
    {
      id: "py-first-steps",
      tier: "7-12",
      icon: "🐍",
      title: "Blocks Meet Python!",
      prompt: "Tap friendly Python chips move() and turn_right() to guide Snake to the flag!",
      speech: {
        en: "Tap Python command chips like move and turn right to guide Snake to the flag!",
        fr: "Touche les jetons Python comme move et turn right pour guider le Serpent au drapeau !",
        zh: "点击 Python 指令积木芯片，带领小蛇一路走到终点旗帜！",
        yue: "撳一下 Python 指令積木晶片，帶小蛇一路行到終點旗仔！",
      },
      biggerIdea: {
        summary: "Typed Python commands do the exact same actions as Scratch blocks—move() means Forward, and turn_right() means Turn Right!",
        formula: "👣 Forward  ⇄  move()   |   ↪ Turn Right  ⇄  turn_right()",
        note: "Python uses parentheses () to call an action command.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Blocks Meet Python!",
        paragraphs: [
          "Every colorful Scratch block translates directly into a crisp Python line: `Forward` becomes `move()`, and `Turn Right` becomes `turn_right()`.",
          "Tap the Chips palette to snap Python lines onto the screen without memorizing spelling, or switch to Code mode to edit directly!",
        ],
        formula: "move()  ⇄  👣 Forward   |   turn_right()  ⇄  ↪ Right",
        note: "Parentheses `()` tell Python to run the command right now.",
        flowSteps: ["move()", "move()", "move() → 🏁"],
        example: "move()",
        result: "At 🏁!",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "grid",
              stageLabel: "Python Garden",
              cols: 5,
              rows: 5,
              start: [0, 2],
              startDir: 0,
              goal: [3, 2],
              gems: [[1, 2], [2, 2]],
              chips: ["move()", "turn_right()", "turn_left()", "jump()"],
              starterCode: "move()\nmove()",
              solutionCode: "move()\nmove()\nmove()",
              goalLabel: "Reach 🏁 with move()",
              hint: "Tap '+ move()' once more (or edit code), then tap ▶ Run!",
            };
          }
          const cols = rng.int(5, 7);
          const rows = rng.int(5, 6);
          const sx = rng.int(0, 1);
          const sy = rng.int(0, rows - 1);
          const gx = rng.int(sx + 2, cols - 1);
          const gy = idx < 15 ? sy : rng.int(0, rows - 1);
          const dx = gx - sx;
          const dy = gy - sy;
          const gems = [[sx + 1, sy]];
          if (gx > sx + 1) gems.push([gx, sy]);
          const solLines = [];
          for (let i = 0; i < dx; i++) solLines.push("move()");
          if (dy > 0) {
            solLines.push("turn_right()");
            for (let i = 0; i < dy; i++) solLines.push("move()");
          } else if (dy < 0) {
            solLines.push("turn_left()");
            for (let i = 0; i < -dy; i++) solLines.push("move()");
          }
          const sig = `py1-${cols}x${rows}-${sx},${sy}->${gx},${gy}-g${gems.length}`;
          return {
            key: sig,
            stageMode: "grid",
            stageLabel: `Python Path #${idx + 1}`,
            cols,
            rows,
            start: [sx, sy],
            startDir: 0,
            goal: [gx, gy],
            gems,
            chips: ["move()", "turn_right()", "turn_left()", "jump()"],
            starterCode: "move()",
            solutionCode: solLines.join("\n"),
            goalLabel: `Reach (${gx + 1},${gy + 1})`,
          };
        }),
    },
    {
      id: "py-repeat-range",
      tier: "7-12",
      icon: "🔁",
      title: "Python for i in range(n)",
      prompt: "Use Python's range(n) loop to march across the garden and grab every gem!",
      speech: {
        en: "Use Python for i in range of n to repeat move without writing it four times!",
        fr: "Utilise la boucle Python for i in range pour répéter move sans tout récrire !",
        zh: "用 Python 的 range 循环重复移动，收集道路上的全部宝石！",
        yue: "用 Python 嘅 range 迴圈重複行前，收集晒沿路嘅寶石！",
      },
      biggerIdea: {
        summary: "In Python, `for i in range(n):` runs its indented block n times with i counting 0, 1, …, n−1.",
        formula: "range(4) = [0, 1, 2, 3]  (4 steps)",
        note: "Indentation (spaces before move()) tells Python what belongs inside the loop.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Python for i in range(n)",
        paragraphs: [
          "Python writes Repeat blocks using `for i in range(n):` followed by indented lines underneath.",
          "Notice that `range(4)` produces four numbers starting from 0 (`0, 1, 2, 3`), so the body executes exactly 4 times.",
        ],
        formula: "for i in range(n):  →  n iterations (0 .. n−1)",
        note: "Forgot to indent? Python won't include that line inside the loop!",
        flowSteps: ["i = 0", "move()", "i = n - 1"],
        example: "range(4)",
        result: "4 moves",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "grid",
              stageLabel: "Range Loop",
              cols: 6,
              rows: 5,
              start: [0, 2],
              startDir: 0,
              goal: [4, 2],
              gems: [[1, 2], [2, 2], [3, 2]],
              chips: ["for i in range(4):", "  move()", "  turn_right()", "print(i)"],
              starterCode: "for i in range(3):\n  move()",
              solutionCode: "for i in range(4):\n  move()",
              goalLabel: "Reach 🏁 at col 5",
              hint: "Switch to ⌨️ Code (or tap Solution) and change range(3) to range(4)!",
            };
          }
          const cols = rng.int(6, 8);
          const rows = rng.int(5, 7);
          const dir = rng.pick([0, 1, 2, 3]);
          const dist = rng.int(2, Math.min(cols, rows) - 1);
          const sx = dir === 0 ? rng.int(0, cols - 1 - dist) : dir === 2 ? rng.int(dist, cols - 1) : rng.int(0, cols - 1);
          const sy = dir === 1 ? rng.int(0, rows - 1 - dist) : dir === 3 ? rng.int(dist, rows - 1) : rng.int(0, rows - 1);
          const dx = dir === 0 ? 1 : dir === 2 ? -1 : 0;
          const dy = dir === 1 ? 1 : dir === 3 ? -1 : 0;
          const gx = sx + dx * dist;
          const gy = sy + dy * dist;
          const gemStep = rng.int(1, dist);
          const gems = [[sx + dx * gemStep, sy + dy * gemStep]];
          const sig = `pyrange-${cols}x${rows}-d${dir}-${sx},${sy}->${gx},${gy}-g${gemStep}`;
          return {
            key: sig,
            stageMode: "grid",
            stageLabel: `Range #${idx + 1}`,
            cols,
            rows,
            start: [sx, sy],
            startDir: dir,
            goal: [gx, gy],
            gems,
            chips: [`for i in range(${dist}):`, "  move()", "print(i)"],
            starterCode: `for i in range(${Math.max(1, dist - 1)}):\n  move()`,
            solutionCode: `for i in range(${dist}):\n  move()`,
            goalLabel: `Move ${dist} steps`,
          };
        }),
    },
    {
      id: "py-variables-gems",
      tier: "7-12",
      icon: "📦",
      title: "Python Variable Boxes",
      prompt: "Store numbers in variable boxes like score and bonus, then update them step by step!",
      speech: {
        en: "Watch variable boxes update as Python assigns and adds numbers line by line!",
        fr: "Observe les boîtes de variables changer quand Python assigne et additionne !",
        zh: "在 Python 里创建变量盒子并更新数值，看看每一步内存盒子的变化！",
        yue: "喺 Python 入面整好變數盒仔再更新數值，睇下每一步盒仔點變！",
      },
      biggerIdea: {
        summary: "A variable is a labeled box that holds a value. Writing `score = score + 10` reads the old value and stores the new total back in the box!",
        formula: "x = x + delta   ⇔   x += delta",
        note: "Single '=' means assignment (store), not math equality ('==').",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Python Variable Boxes",
        paragraphs: [
          "Every variable in Python works like a labeled box holding one value at a time. Assigning `gems = 3` puts 3 inside the `gems` box.",
          "When you write `total = gems * 5 + bonus`, Python evaluates the right-hand side using current box values, then stores the answer in `total`.",
        ],
        formula: "total = gems * 5 + bonus",
        note: "Order matters: reading a variable before defining it raises a NameError.",
        flowSteps: ["gems = 3", "total = 15", "print(total)"],
        example: "gems = 3",
        result: "total = 20",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "vars",
              stageLabel: "Variable Boxes",
              chips: ["gems = 4", "bonus = 5", "total = gems * 5", "print(total)"],
              starterCode: "gems = 3\nbonus = 5\ntotal = gems * 5",
              solutionCode: "gems = 3\nbonus = 5\ntotal = gems * 5 + bonus\nprint(total)",
              expectedVar: ["total", 20],
              goalLabel: "Make total = 20",
              hint: "Update total = gems * 5 + bonus so total equals 20!",
            };
          }
          const g = rng.int(2, 12);
          const m = rng.int(2, 9);
          const b = rng.int(1, 15);
          const sign = rng.pick(["+", "-"]);
          const ans = sign === "+" ? g * m + b : g * m - b;
          const sig = `pyvar-${g}-${m}-${sign}-${b}`;
          return {
            key: sig,
            stageMode: "vars",
            stageLabel: `Boxes #${idx + 1}`,
            chips: [`gems = ${g}`, `bonus = ${b}`, `total = gems * ${m} ${sign} bonus`, "print(total)"],
            starterCode: `gems = ${g}\nbonus = ${b}\ntotal = gems * ${m}`,
            solutionCode: `gems = ${g}\nbonus = ${b}\ntotal = gems * ${m} ${sign} bonus\nprint(total)`,
            expectedVar: ["total", ans],
            goalLabel: `Make total = ${ans}`,
          };
        }),
    },
    {
      id: "py-turtle-polygons",
      tier: "7-12",
      icon: "🐢",
      title: "Python Turtle Polygons",
      prompt: "Draw crisp polygons with Python forward() and right(angle) inside a for loop!",
      speech: {
        en: "Use Python forward and right angle commands in a loop to draw crisp polygons!",
        fr: "Utilise forward et right dans une boucle Python pour tracer de beaux polygones !",
        zh: "在 Python 循环里用前进和右转角度命令，画出漂亮的几何多边形！",
        yue: "喺 Python 迴圈入面用前進同右轉角度指令，畫出靚靚幾何多邊形！",
      },
      biggerIdea: {
        summary: "Turning 360 / sides degrees at each corner guarantees Turtle returns cleanly to its exact starting angle.",
        formula: "exterior_angle = 360 / sides",
        note: "Try 3 (120°), 4 (90°), 5 (72°), or 6 (60°) sides.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Python Turtle Polygons",
        paragraphs: [
          "Turtle graphics turns Python loops into visible geometry! Each iteration draws one side with `forward(len)` and pivots by `right(angle)`.",
          "Because a closed polygon makes one complete 360° turn, each exterior turn must equal `360 / sides` degrees.",
        ],
        formula: "for i in range(N): forward(L); right(360 / N)",
        note: "If turns don't sum to 360°, the shape stays open or overlaps.",
        flowSteps: ["forward(60)", "right(deg)", "360° closed"],
        example: "range(4)",
        result: "Square",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const specs = [
            { name: "Square", sides: 4, deg: 90, len: 68 },
            { name: "Triangle", sides: 3, deg: 120, len: 82 },
            { name: "Pentagon", sides: 5, deg: 72, len: 58 },
            { name: "Hexagon", sides: 6, deg: 60, len: 50 },
            { name: "Heptagon", sides: 7, deg: 51, len: 44 },
            { name: "Octagon", sides: 8, deg: 45, len: 40 },
            { name: "Nonagon", sides: 9, deg: 40, len: 36 },
            { name: "Decagon", sides: 10, deg: 36, len: 32 },
          ];
          const sp = idx === 0 ? specs[0] : rng.pick(specs);
          const sideLen = idx === 0 ? sp.len : Math.max(24, sp.len + rng.int(-8, 12));
          const turnFn = idx === 0 ? "right" : rng.pick(["right", "left"]);
          const startAngle = idx === 0 ? 0 : rng.pick([0, 15, 30, 45, 60]);
          const sig = `pyturtle-${sp.name}-${sideLen}-${turnFn}-a${startAngle}`;
          return {
            key: sig,
            stageMode: "turtle",
            turtle: true,
            startAngle,
            stageLabel: `Turtle ${sp.name}`,
            chips: [`for i in range(${sp.sides}):`, `  forward(${sideLen})`, `  ${turnFn}(${sp.deg})`],
            starterCode: `for i in range(${Math.max(2, sp.sides - 1)}):\n  forward(${sideLen})\n  ${turnFn}(${sp.deg})`,
            solutionCode: `for i in range(${sp.sides}):\n  forward(${sideLen})\n  ${turnFn}(${sp.deg})`,
            checkWin: (f) => (f.world?.trail?.length || 0) >= sp.sides + 1,
            goalLabel: `Draw ${sp.sides}-side ${sp.name}`,
            hint: `Use range(${sp.sides}) with ${turnFn}(${sp.deg}) to close the ${sp.name}!`,
          };
        }),
    },
    {
      id: "py-print-story",
      tier: "7-12",
      icon: "💬",
      title: "Python print() & Arithmetic",
      prompt: "Combine arithmetic and strings inside print() to send a verified answer to the console!",
      speech: {
        en: "Use print in Python to calculate answers and show them in the speech bubble!",
        fr: "Utilise print en Python pour calculer des réponses et les afficher dans la bulle !",
        zh: "用 Python 的 print 语句计算表达式，并在输出气泡里展示结果！",
        yue: "用 Python 嘅 print 語句計出算式結果，喺氣泡度顯示出嚟！",
      },
      biggerIdea: {
        summary: "Python evaluates expressions inside `print(...)` first, then converts the result to readable text in the output stream.",
        formula: "print(expr)  ⇒  eval(expr) → console",
        note: "Use print() checkpoints whenever you want to inspect hidden values.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Python print() & Arithmetic",
        paragraphs: [
          "The `print()` function is your flashlight into a running program. Whatever expression sits inside the parentheses gets evaluated first.",
          "Python follows standard math order of operations (`**`, then `*`/`/`, then `+`/`-`) unless parentheses group parts differently.",
        ],
        formula: "a + b * c = a + (b * c)   vs   (a + b) * c",
        note: "Parentheses make tricky formulas crystal clear for human readers.",
        flowSteps: ["a = 6, b = 4", "(a + b) * 2", "print(20)"],
        example: "print(ans)",
        result: "Output: 20",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "vars",
              stageLabel: "Console Output",
              chips: ["a = 6", "b = 4", "ans = (a + b) * 2", "print(ans)"],
              starterCode: "a = 6\nb = 4\nans = a + b\nprint(ans)",
              solutionCode: "a = 6\nb = 4\nans = (a + b) * 2\nprint(ans)",
              expectedPrint: "20",
              goalLabel: "Print 20",
              hint: "Compute (a + b) * 2 so print(ans) outputs 20!",
            };
          }
          const a = rng.int(2, 15);
          const b = rng.int(2, 15);
          const k = rng.int(2, 9);
          const form = rng.pick([0, 1]);
          const exprStr = form === 0 ? `(a + b) * ${k}` : `a * ${k} + b`;
          const ans = form === 0 ? (a + b) * k : a * k + b;
          const sig = `pyprint-${a}-${b}-${k}-f${form}`;
          return {
            key: sig,
            stageMode: "vars",
            stageLabel: `Print #${idx + 1}`,
            chips: [`a = ${a}`, `b = ${b}`, `ans = ${exprStr}`, "print(ans)"],
            starterCode: `a = ${a}\nb = ${b}\nans = a + b\nprint(ans)`,
            solutionCode: `a = ${a}\nb = ${b}\nans = ${exprStr}\nprint(ans)`,
            expectedPrint: String(ans),
            goalLabel: `Print ${ans}`,
          };
        }),
    },
    {
      id: "lisp-first-bubbles",
      tier: "7-12",
      icon: "🔵",
      title: "Rainbow Lisp Bubbles",
      prompt: "Watch nested rainbow bubbles shrink step by step—tap ▶ Reduce Step to pop the inner bubble first!",
      speech: {
        en: "Tap Reduce Step to watch the glowing inner Lisp bubble shrink into a number first!",
        fr: "Touche Réduire pour voir la bulle Lisp intérieure rétrécir en premier !",
        zh: "点击逐步化简，观察发光的内层括号气泡如何先算出结果再合并！",
        yue: "撳逐步化簡，睇住發光嘅內層括號氣泡點樣先計出結果再合併！",
      },
      biggerIdea: {
        summary: "Lisp puts the action word first inside colorful parenthesis bubbles: (+ 2 3) means add 2 and 3. Inner bubbles always pop first!",
        formula: "(+ 2 (* 3 4))  ⇒  (+ 2 12)  ⇒  14",
        note: "Each parenthesis pair is a neat bubble holding one operator and its inputs.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Rainbow Lisp Bubbles",
        paragraphs: [
          "Every Lisp bubble puts its operator first inside parentheses: `(+ 2 3)` adds `2` and `3`. Nested bubbles show a tree right inside the expression!",
          "Clicking `▶ Reduce Step` pops the glowing innermost bubble `(* 3 4)` into `12`, then shrinks `(+ 2 12)` into `14`.",
        ],
        formula: "(+ 2 (* 3 4))  ⇒  (+ 2 12)  ⇒  14",
        note: "Innermost bubbles always evaluate before outer bubbles.",
        flowSteps: ["(+ 2 (* 3 4))", "(+ 2 12)", "14"],
        example: "(* 3 4)",
        result: "12",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageLabel: "Nested Arithmetic",
              starterExpr: "(+ 2 (* 3 4))",
              solutionExpr: "(+ 2 (* 3 4))",
              target: "14",
              chips: ["(+ 2 (* 3 4))", "(+ 5 6)", "(* 4 5)", "(+ (* 2 3) 4)"],
              goalLabel: "Reduce to 14",
              hint: "Tap ▶ Reduce Step twice: first (* 3 4) → 12, then (+ 2 12) → 14!",
            };
          }
          const a = rng.int(1, 14);
          const b = rng.int(2, 11);
          const c = rng.int(2, 11);
          const pattern = rng.pick([0, 1, 2]);
          let expr = `(+ ${a} (* ${b} ${c}))`;
          let target = a + b * c;
          if (pattern === 1) {
            expr = `(- (* ${b} ${c}) ${a})`;
            target = b * c - a;
          } else if (pattern === 2) {
            expr = `(* ${a} (+ ${b} ${c}))`;
            target = a * (b + c);
          }
          return {
            key: `lisp1-${expr}`,
            stageLabel: `Bubble #${idx + 1}`,
            starterExpr: expr,
            solutionExpr: expr,
            target: String(target),
            chips: [expr, `(* ${b} ${c})`, `(+ ${a} ${b})`],
            goalLabel: `Reduce to ${target}`,
          };
        }),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("coding", "u2-scratch-logic-loops", chapters);
  }
})();
