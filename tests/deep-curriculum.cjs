const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";

const newChapters = [
  ["learning", "Forward pass: tune a neuron"],
  ["learning", "Backpropagation: trace the blame"],
  ["learning", "Transformer attention spotlight"],
  ["learning", "Solve XOR with a hidden layer"],
  ["learning", "Bellman backup: value from treasure"],
  ["learning", "Bandit machines: explore vs exploit"],
  ["boolean", "Ripple-carry binary adder"],
  ["terminals", "Hamming(7,4): heal the flipped bit"],
  ["computers", "Two’s complement negative numbers"],
  ["computers", "Floating-point mantissa & exponent"],
  ["internet", "Diffie-Hellman secret paint mixing"],
  ["algorithms", "Huffman tree: merge the lightest piles"],
  ["computation", "Shannon entropy: best 50/50 split"],
  ["algorithms", "Minimum spanning tree (Kruskal)"],
  ["algorithms", "Dynamic programming: beat greedy coins"],
  ["algorithms", "Bloom filter: hash bit probes"],
  ["distributed", "Vector clocks: spot concurrent events"],
  ["distributed", "Byzantine quorum: survive traitors"],
  ["distributed", "CRDT merge: converge without a boss"],
  ["systems", "Break the deadlock cycle"],
  ["backend", "B-Tree node split: promote the middle"],
  ["web", "Event loop: microtasks before timers"],
  ["computation", "Turing machine: unary addition stepper"],
  ["computation", "Zero-knowledge proof: 3-coloring check"],
  ["biology", "DNA to mRNA codon translator"],
  ["biology", "Hardy-Weinberg allele balance"],
  ["medicine", "Bayesian test: watch the base rate"],
  ["medicine", "Medicine half-life: stay in the green zone"],
  ["medicine", "Action potential: fire a nerve spike"],
  ["geometry_lab", "Euler’s formula: V − E + F = 2"],
  ["geometry_lab", "Curved globe triangle (> 180°)"],
  ["physical", "Relativity light clock: time slows down"],
  ["electricity", "Nyquist rate: stop signal aliasing"],
  ["music_theory", "Build a musical cadence (I → IV → V → I)"],
  ["law", "Standards of proof: civil vs criminal"],
  ["writing", "Spot the hidden logic flaw (syllogism)"],
  ["linux", "chmod bits: build Unix permissions"],
  ["vision", "Convolution kernel: detect the edge"],
  ["mandarin", "成语故事（一）"],
  ["mandarin", "自然科学小发现"],
  // Milestone 9: 22 CS & Algorithms visualizers
  ["algorithms", "Sorting studio: Bubble, Insertion, Merge & Quick"],
  ["algorithms", "Binary search: bisect sorted cards"],
  ["algorithms", "BFS ripples vs DFS maze explorer"],
  ["algorithms", "Recursion call tree & memoization cache"],
  ["algorithms", "Min-Heap priority queue: sift up & pop"],
  ["algorithms", "Balanced BST & AVL tree rotations"],
  ["algorithms", "Prefix Trie autocomplete engine"],
  ["algorithms", "Topological sort: Kahn's DAG scheduler"],
  ["algorithms", "String matching: KMP prefix vs naive slide"],
  ["algorithms", "Edit distance (Levenshtein) DP matrix"],
  ["algorithms", "Union-Find: path compression & Kruskal"],
  ["algorithms", "Big-O complexity race"],
  ["backend", "Hash table collisions: chaining vs probing"],
  ["algorithms", "LZ77 sliding-window compression"],
  ["computation", "Interactive DFA & Regex state runner"],
  ["computation", "Lexer & recursive-descent AST builder"],
  ["computation", "P vs NP: 3-SAT to Vertex Cover gadget"],
  ["internet", "RSA public-key lockbox (mᵉ mod n)"],
  ["internet", "Merkle tree tamper-proof audit"],
  ["systems", "Concurrency race & Mutex fix"],
  ["systems", "Mark-and-Sweep garbage collector"],
  ["distributed", "Raft leader election & split-vote recovery"],
];

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));

    // 1. Check tablet fit (1024x768 and 800x600) and non-empty solutions for EVERY new chapter
    for (const vp of [{ width: 1024, height: 768 }, { width: 800, height: 600 }]) {
      await page.setViewportSize(vp);
      for (const [app, chapter] of newChapters) {
        await page.goto(
          base + "/play/index.html?" + new URLSearchParams({ app, chapter }),
        );
        assert.ok(
          (await page.locator(".answer-card strong").innerText()).length > 10,
          `${app} / ${chapter} missing solution`,
        );
        const overflow = await page.evaluate(() => ({
          x: document.documentElement.scrollWidth - innerWidth,
          y: document.documentElement.scrollHeight - innerHeight,
        }));
        assert.ok(
          overflow.x <= 2 && overflow.y <= 4,
          `${app} / ${chapter} overflow at ${vp.width}x${vp.height}: ${JSON.stringify(overflow)}`,
        );
      }
    }

    // 2. End-to-end interactive gameplay solves across diverse engines!
    await page.setViewportSize({ width: 1024, height: 768 });
    const board = page.locator(".game-board");

    // Transformer Attention
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "learning", chapter: "Transformer attention spotlight" }));
    await board.getByRole("button", { name: /Size-Big/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Bellman Backup
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "learning", chapter: "Bellman backup: value from treasure" }));
    await board.getByRole("button", { name: /Room 2/ }).click();
    await board.getByRole("button", { name: /Room 1/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Hamming(7,4) heal flipped bit #3
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "terminals", chapter: "Hamming(7,4): heal the flipped bit" }));
    await board.getByRole("button", { name: /#3/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Diffie-Hellman interactive secret paint selection + Eve trap + shared secret S
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "internet", chapter: "Diffie-Hellman secret paint mixing" }));
    await board.getByRole("button", { name: /Cobalt \(b=3\)/ }).click();
    await board.getByRole("button", { name: /Test Eve wiretapper/ }).click();
    assert.doesNotMatch(await page.locator(".feedback").textContent(), /^★/);
    await board.locator('button[data-secret="6"]').click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Dynamic Programming Coin Change (3 + 3 = 6)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "algorithms", chapter: "Dynamic programming: beat greedy coins" }));
    await board.getByRole("button", { name: "💰 +3" }).click();
    await board.getByRole("button", { name: "💰 +3" }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Byzantine Quorum (3 nodes for f=1, n=4)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "distributed", chapter: "Byzantine quorum: survive traitors" }));
    await board.getByRole("button", { name: /Node 1/ }).click();
    await board.getByRole("button", { name: /Node 2/ }).click();
    await board.getByRole("button", { name: /Node 3/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Deadlock Breaker
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "systems", chapter: "Break the deadlock cycle" }));
    await board.getByRole("button", { name: /Cook 2/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Turing Machine Unary Addition (1 + 1 -> 11)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "computation", chapter: "Turing machine: unary addition stepper" }));
    await board.getByRole("button", { name: /\(q0, 1\)/ }).click();
    await board.getByRole("button", { name: /\(q0, \+\)/ }).click();
    await board.getByRole("button", { name: /\(q1, 1\)/ }).click();
    await board.getByRole("button", { name: /\(q1, _\)/ }).click();
    await board.getByRole("button", { name: /\(q2, 1\)/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Bayesian Diagnosis
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "medicine", chapter: "Bayesian test: watch the base rate" }));
    await board.getByRole("button", { name: /50%/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Pharmacokinetics Half-Life (3 doses)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "medicine", chapter: "Medicine half-life: stay in the green zone" }));
    for (let i = 0; i < 3; i++) await board.getByRole("button", { name: /Give \+4 mg/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Music Cadence I -> IV -> V -> I
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "music_theory", chapter: "Build a musical cadence (I → IV → V → I)" }));
    await board.getByRole("button", { name: /I · C Major/ }).click();
    await board.getByRole("button", { name: /IV · F Major/ }).click();
    await board.getByRole("button", { name: /V · G Major/ }).click();
    await board.getByRole("button", { name: /I · C Major/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Milestone 9: Binary search (bisect sorted cards via middle probe)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "algorithms", chapter: "Binary search: bisect sorted cards" }));
    for (let step = 0; step < 4; step++) {
      const midBtn = board.locator('button[aria-label$=" middle"]');
      if ((await midBtn.count()) === 0) break;
      await midBtn.click();
    }
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Milestone 9: Topological sort (Kahn's DAG scheduler)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "algorithms", chapter: "Topological sort: Kahn's DAG scheduler" }));
    for (const task of ["Wake", "Socks", "Shirt", "Shoes", "Jacket", "Go Out"]) {
      await board.locator(`[aria-label^="Task ${task} "]`).click();
    }
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Milestone 9: Balanced BST & AVL tree rotations (RR -> Rotate Left)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "algorithms", chapter: "Balanced BST & AVL tree rotations" }));
    await board.getByRole("button", { name: "RR [10,20,30]" }).click();
    await board.getByRole("button", { name: "[Rotate Left]" }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Milestone 9: RSA public-key lockbox (wrong key trap + unlock)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "internet", chapter: "RSA public-key lockbox (mᵉ mod n)" }));
    await board.getByRole("button", { name: /Lock \(mᵉ mod n\)/ }).click();
    await board.getByRole("button", { name: /Wrong d'=5/ }).click();
    assert.doesNotMatch(await page.locator(".feedback").textContent(), /^★/);
    await board.getByRole("button", { name: /Unlock \(cᵈ mod n\)/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Milestone 9: Merkle tree tamper-proof audit (tamper leaf + restore)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "internet", chapter: "Merkle tree tamper-proof audit" }));
    await board.getByRole("button", { name: 'Edit "Pay $5"' }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);
    await board.getByRole("button", { name: "Fix Pay $5" }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Milestone 9: Concurrency race & Mutex fix (trigger lost update, then serialize with Mutex)
    await page.goto(base + "/play/index.html?" + new URLSearchParams({ app: "systems", chapter: "Concurrency race & Mutex fix" }));
    await board.getByRole("button", { name: /Step A \(LOAD\)/ }).click();
    await board.getByRole("button", { name: /Step B \(LOAD\)/ }).click();
    await board.getByRole("button", { name: /Step A \(ADD\)/ }).click();
    await board.getByRole("button", { name: /Step B \(ADD\)/ }).click();
    await board.getByRole("button", { name: /Step A \(STORE\)/ }).click();
    await board.getByRole("button", { name: /Step B \(STORE\)/ }).click();
    assert.doesNotMatch(await page.locator(".feedback").textContent(), /^★/);
    await board.getByRole("button", { name: /Mutex Lock OFF/ }).click();
    await board.getByRole("button", { name: /Step A \(LOAD\)/ }).click();
    await board.getByRole("button", { name: /Step B \(LOAD\)/ }).click();
    await board.getByRole("button", { name: /Step A \(ADD\)/ }).click();
    await board.getByRole("button", { name: /Step A \(STORE\)/ }).click();
    await board.getByRole("button", { name: /Step B \(LOAD\)/ }).click();
    await board.getByRole("button", { name: /Step B \(ADD\)/ }).click();
    await board.getByRole("button", { name: /Step B \(STORE\)/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // Multi-age tier filter: persistent inline strip synced with Chapters dialog (not reset on modal open)
    await page.goto(base + "/play/index.html?app=learning");
    await page.locator('.tier-strip [data-tier="deep"]').click();
    assert.ok(
      (await page.locator('[role="tablist"][aria-label="Chapters"] [role="tab"]:visible').count()) >= 3,
      "inline deep tier filter keeps >= 3 visible chapter tabs",
    );
    await page.getByRole("button", { name: "▦ Chapters" }).click();
    assert.equal(
      await page.getByLabel("Age level").inputValue(),
      "deep",
      "modal preserves inline tier filter without resetting",
    );
    assert.ok((await page.locator(".chapter-tiles button").count()) >= 3);
    await page.getByLabel("Age level").selectOption("3-6");
    assert.ok((await page.locator(".chapter-tiles button").count()) >= 1);
    assert.equal(
      await page.locator('.tier-strip [data-tier="3-6"]').getAttribute("aria-pressed"),
      "true",
      "inline tier strip synced with modal selection",
    );

    assert.deepEqual(errors, []);
    console.log(
      `PASS ${newChapters.length} new deep curriculum chapters at 1024x768 & 800x600, 17 interactive solves, and multi-age tier filter`,
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
