---
name: baby-app-devteam
description: Multi-persona educational app design, engineering, playtesting, and adversarial review workflow for bbclaw STEM, Math, CS, and early-childhood apps.
---

# `baby-app-devteam` — Multi-Persona Curriculum, UX & Verification Skill

Use this skill whenever building, auditing, upgrading, or reviewing any app, chapter, or interactive lab in `bbclaw` (`StemStudio` workbenches, `/play/` courses and `Experiments`, legacy `LessonKit` upgrades, or `index.html` Home surfaces).

---

## 1. Core `bbclaw` Design & Engineering Standards

Every change MUST uphold these non-negotiable standards:

### 1.1 Architecture & Workbench Surfaces
- **Multi-chapter STEM/Math workbenches (`StemStudio`):** Use `StemStudio.create({...})` (`assets/stem-studio.js`, `assets/stem-studio.css`) with a dedicated `<app>/style.css` and `chapters` spanning all 6 tiers (`3-6`, `7-12`, `hs`, `ug`, `ms`, `phd` — at least 2 chapters per tier for full workbenches). Never introduce new single-screen `LessonKit` apps; upgrade legacy `LessonKit` screens to multi-chapter `StemStudio` workbenches.
- **CS, Engineering & Humanities Courses (`/play/`):** Register interactive labs in `play/experiments.js`, `play/labs.js`, `play/cs-engines.js`, `play/mastery-labs.js`, `play/stem-humanities-engines.js` (plus dedicated engine modules like `play/algo-visualizers.js` when added), and `play/study-paths.js`. Keep every `StudyPaths` entry valid in `PlayCatalog` or `Experiments`, keep `solution(...)` non-empty, and never break existing solvable chapters.
- **Immediate Game Discoverability:** All chapters and games must be directly discoverable on load. Never hide games behind a separate `"✦ Games"` (`.practice-link`) toggle/menu, and never add duplicate `<select aria-label="Chapter">` dropdowns.

### 1.2 Direct Manipulation & Gameplay First
- **Manipulation over Click-Only Trivia:** Teach concepts through direct pointer dragging (`ctx.handle`, `ctx.drag` on SVG/Canvas), live simulations, sliders-free step/mode chips (`ctx.chipGroup`, `ctx.btn`), construction, or debugging—not click-only multiple-choice buttons.
- **Optional Collapsed Reading:** Reading (`details.stem-bigger-idea` or `/play/` `.answer-card`) must ALWAYS exist (never zero-reading) and ALWAYS start **collapsed** (`open = false`) on load so it never blocks play.
- **Children's-Author Voice:** Prompts (`prompt`) and `biggerIdea.summary` use warm, concrete, sensory storytelling (E.B. White / Beatrix Potter clarity—short active sentences, zero textbook walls). Put exact equations, edge conditions, and rigor inside `biggerIdea.formula` and `biggerIdea.note` (or `/play/` `solution(...)`).
- **Tactile Audio Feedback:** Trigger gentle Web Audio feedback (`ctx.sfx`) on meaningful interactions without noisy spam.

### 1.3 Visual Hierarchy, GM3 Polish & Viewport Invariants
- **Clean GM3 Material UI (Zero Badge Clutter):**
  - On **Home (`index.html`, `assets/home.js`, `assets/style.css`)**: Keep clean card surfaces without top `.card-meta-row` / `.card-tier-pill` / `.subject-label` pill clutter; preserve `.section-heading .tag`, Home category/search/7 `.level-pill` filters, and `data-*` filter attributes. Place a single subtle, unobtrusive age/tier range line (`span.card-tier-foot`, e.g., `3–6 → 7–12` or `3–6 → PhD`) at the bottom of each card.
  - On **`StemStudio` & `/play/` workspaces**: Remove redundant stacked tier badges (`.stem-bar-tier`, `.stem-pill-tier`, `.stem-tier-badge` in prompt row, `.chapter-pill .tier-badge`) while keeping `data-tier` attributes on pills and tier badges inside the `All Chapters` modal. Place a single subtle muted tier range footer at the bottom of the side/answer panel (`p.stem-tier-footer` / `p.play-tier-foot`) with `0px` overflow overhead.
- **Zero-Scroll Desktop/Tablet & Zero-Horizontal-Overflow Mobile:**
  - `1024x768`, `800x600`, and `768x1024`: `scrollHeight <= innerHeight + 2` and `scrollWidth <= innerWidth + 2` both with `details.stem-bigger-idea` **closed** and **open**.
  - `390x844` (mobile): zero horizontal overflow (`scrollWidth <= innerWidth + 2`).
- **Touch Targets & Controls:**
  - All interactive buttons, chips, pills, and drag handles satisfy `>= 44x44px` effective hit area (`hitR >= 24` on SVG handles).
  - **Zero `<input type="range">`** inside `.stem-app`. Use direct SVG/Canvas drag handles or tactile chip/step buttons instead.
- **SVG & Numerical Robustness:**
  - Keep all visible SVG geometry inside the viewBox (`0 0 640 400` in `StemStudio`), set explicit `fill` on `<text>` elements, guard degenerate/collinear/zero-denominator inputs so `NaN`, `Infinity`, or `undefined` never appear, and cap particle/dot counts or use `<canvas>` for Monte Carlo / sampling bursts.
- **Forbidden Unicode 13+ Emojis:**
  - NEVER use: `["🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"]` anywhere in UI text, icons, or code.

### 1.4 4-Language Speech & Offline Service Worker
- **4-Language Chrome-First Speech + Offline Fallback:**
  - Support `en-CA`, `fr-CA`, `zh-CN`, `zh-HK`.
  - Keep `BabyApps.chooseVoice` ranking Chrome/Google (`isChromeOrGoogle`) + `educatorByLang` first online, skipping `localService === false` offline, and filtering `isLowQualityVoice` (eSpeak/Eloquence).
  - Always set `data-own-reading` on Mandarin (`zh-CN`) and Cantonese (`zh-HK`) language pills so `pinyin-guide.js` never injects `<ruby>` onto them.
- **100% `sw.js` Offline Coverage:**
  - Retain `baby-apps-v36-release` cache prefix, `Promise.allSettled`, and non-blocking `install`.
  - Every new or renamed HTML, JS, CSS, or JSON file MUST be added to `CORE` in `sw.js` **in the same commit**.

### 1.5 Existing Playwright Verification Suites (All 14 Must Pass)
Run against a local static server (`python3 -m http.server 8000`):
```bash
python3 -m http.server 8000 >/dev/null 2>&1 &
SRV=$!; trap "kill $SRV" EXIT
for s in browser curriculum deep-curriculum discoveries labs offline pinyin play reader speech-and-stories speech_and_ux stem_and_survival_apps rl_lab gate2_regressions; do
  BABY_APPS_URL=http://127.0.0.1:8000 node tests/${s}.cjs || exit 1
done
```

---

## 2. The 11 Review Personas & Evaluation Rubric

Every milestone MUST pass an independent review representing all **11 personas**, grouped into 4 specialist panels below. Findings are classified as either **BLOCKING** (must fix before commit) or **POLISH** (fix if low-risk or track cleanly).

### Group A — 50-Year-Experience Subject Professors (3 Personas)

| Persona | Core Evaluation Focus | BLOCKING Criteria | POLISH Criteria |
|---|---|---|---|
| **1. Mathematics Professor** (50 yrs) | Conceptual & formal rigor across Geometry, Algebra, Calculus, Linear Algebra, DiffEq, Complex, Multivariable, Stats, Probability, Combinatorics, Quantum Math | Wrong formulas, sign errors, misleading visual proofs (e.g., non-area-preserving shears, wrong Euler line / circumcircle), unhandled singularities ($0/0$, collinear vertices, $a \le 0$ in logs/conics), `NaN`/`Infinity` leaks, undisclosed toy simplifications | Notation consistency, richer `biggerIdea.note` intuition, extra edge-case presets |
| **2. Computer Science Professor** (50 yrs) | Soundness across Automata, Parsing, Architecture, OS/Concurrency, Networks, Crypto, Distributed Systems, ML | Broken state-machine semantics, incorrect protocol invariants (e.g., Raft quorum, RSA totient/coprime constraints, Mutex interleaving, Merkle proof paths), misleading race/memory diagrams | Clearer state transition labels, subtle protocol edge notes |
| **3. Algorithms Professor** (50 yrs) | Complexity bounds, invariants, and step accuracy (Sorting, Search, BFS/DFS, DP, Greedy, Heaps, AVL, Tries, KMP, Union-Find, NP reductions) | Wrong step count or invariant break (e.g., invalid heap property, wrong AVL rotation case, broken KMP `lps[]`, wrong Big-O curve scaling, invalid 3-SAT→VC reduction) | Additional adversarial test inputs (already-sorted, duplicate keys, cycle graphs) |

### Group B — Narrative, Visual & Game Craft (4 Personas)

| Persona | Core Evaluation Focus | BLOCKING Criteria | POLISH Criteria |
|---|---|---|---|
| **4. Famous Children's Author & Copy Editor** | Warmth, rhythm, clarity, and wonder in `prompt`, labels, feedback, and `biggerIdea.summary` | Dense textbook jargon in `3-6`/`7-12` prompts, preachy/patronizing tone, broken or awkward phrasing across EN/FR/ZH/YUE, missing `biggerIdea` reading text, banned Unicode 13+ emojis | Tighter imagery, fresher verbs, stronger emotional "aha" punchlines |
| **5. GM3 Visual Design Veteran** | Material 3 Expressive surface hierarchy, typography, spacing, contrast, SVG cleanliness, decluttered chrome | Overlapping SVG labels or clipped shapes outside `viewBox`, `<text>` missing explicit `fill` / unreadable in dark or light mode, unnecessary badge clutter, prominent/loud tier pills instead of subtle bottom text | Minor padding balance, icon harmonization, smoother color transitions |
| **6. UX Designer** | Zero-scroll ergonomics, touch target geometry, discoverability, navigation clarity | Any overflow at `1024x768`, `800x600`, `768x1024` (with `biggerIdea` open or closed) or horizontal overflow at `390x844`; touch target `< 44x44px`; `<input type="range">` inside `.stem-app`; clipped button text; hidden games or duplicate chapter dropdowns; forced reading before play | Faster reset/preset access, clearer active-state affordance |
| **7. Video Game Designer** | Agency, tactile juice, immediate feedback loop, progressive challenge across tiers | Passive "click next / pick A-B-C" chapters pretending to be games; unresponsive drags; unclear win/goal or cause-and-effect; no audible/visual response on action | Extra celebratory micro-feedback, smoother snap/physics feel |

### Group C — Real-World Playtesters (3 Personas)

| Persona | Core Evaluation Focus | BLOCKING Criteria | POLISH Criteria |
|---|---|---|---|
| **8. Adult First-Time Playtester** | Unassisted comprehension within 10 seconds, clear controls, predictable state/reset | Confusing controls with no clear starting cue, mysterious telemetry numbers, stuck/unrecoverable state without reset | Helpful tooltip/unit suffixes, slightly clearer step labels |
| **9. 3–6yo Child Playtester** | Purely visual/tactile playability without reading (`3-6` tier & entry chapters), big hitboxes, delight | Requires reading paragraphs to know what to touch; tiny drag handles (`hitR < 24`); dead/unclickable cute elements on stage; frustrating failure states | Bigger/bouncier celebration visuals, gentler audio pitch cues |
| **10. 7–12yo Child Playtester** | Genuine curiosity, experimentation, puzzle challenge, non-babyish respect | Feels patronizing or trivial; limits exploration to 1 hardcoded answer instead of open sandbox testing; lacks "Wait—why did that happen?!" discovery | Bonus challenge presets or "Try breaking it!" prompts |

### Group D — Market Benchmark (1 Persona)

| Persona | Core Evaluation Focus | BLOCKING Criteria | POLISH Criteria |
|---|---|---|---|
| **11. Adversarial Competitor Reviewer** | Benchmarks ruthlessly against **Brilliant**, **PhET**, **Desmos**, **GeoGebra**, **Khan Academy Kids**, and **VisuAlgo** | Shallow reskins, dead SVG diagrams, MCQ disguised as interactive labs, missing core direct-manipulation feel that makes PhET/Desmos/VisuAlgo great, laggy or broken controls | Higher-craft visual polish, richer comparison overlays (e.g., side-by-side trace vs formula) |

---

## 3. Reusable Multi-Persona Subagent Iteration Workflow

Follow this exact 7-step loop for every milestone:

### Step 1 — Implement Milestone Slice
- Implement changes cleanly within the milestone's owned files.
- Keep `sw.js` `CORE` synchronized in the same commit whenever files are added or renamed.
- Keep Chapter 0 (`index 0`) IDs and backward-compatible test hooks intact.

### Step 2 — Run Static & Playwright Verification
- Start static server (`python3 -m http.server 8000`) and run the milestone's targeted Playwright suites (plus `offline`, `speech_and_ux`, `stem_and_survival_apps`, `gate2_regressions`, and `curriculum` / `deep-curriculum` as applicable).
- Fix any deterministic test failures before spawning persona reviewers.

### Step 3 — Spawn Independent Multi-Persona Subagent Review
- Launch 1–2 **independent review subagents** (never the implementer reviewing its own unverified code blindly) that **load the live rendered app in Playwright** across desktop (`1024x768`, `800x600`), tablet (`768x1024`), and mobile (`390x844`), exercise drag handles / buttons / toggles / `biggerIdea` / `All Chapters` / 4-language speech selectors, and inspect the source files.
- Ensure every one of the **11 personas** submits an explicit verdict (`PASS` / `BLOCKING` / `POLISH`) with concrete file paths, chapter IDs, and reproduction steps.

### Step 4 — Triage Blocking vs. Polish
- **BLOCKING** = any factual/math/CS/algo error, `NaN`/glitch, broken drag or dead control, overflow/clipping/small touch target, contrast failure, badge clutter or prominent tier pill, missing `sw.js` coverage, passive non-manipulative gameplay, or unreadable `3-6` flow.
- **POLISH** = wording refinements, optional extra presets, subtle spacing/color tweaks.
- Never downgrade a genuine correctness, UX, or gameplay defect to Polish.

### Step 5 — Repair & Add Regression Guards
- Fix **all BLOCKING** findings (and high-leverage POLISH items).
- Whenever a subtle layout, numerical edge case, or interaction bug is uncovered, add or verify a regression assertion in the appropriate `tests/*.cjs` suite.

### Step 6 — Re-Verify Gate
- Re-run all affected Playwright suites and have the review subagent confirm every Blocking issue is resolved on the live rendered app (`0` Blocking issues remaining).

### Step 7 — Small-to-Medium Git Milestone Commit
- Inspect `git status` and `git diff --stat`, ensure no temp/scratch files pollute the repository, and commit the milestone cleanly with a descriptive message.

---

## 4. Ready-to-Use Subagent Prompt Templates

### 4.1 Full 11-Persona Live Review Prompt Template

Use this prompt when invoking an independent review subagent after a milestone:

```text
You are an independent Multi-Persona Review Panel auditing milestone [MILESTONE_NAME] in `/home/miralng/projects/bbclaw`.

Target apps / routes / chapters to review:
- [LIST_APP_URLS_AND_CHAPTER_IDS_OR_PLAY_COURSES]

Instructions:
1. Start a local static server (`python3 -m http.server 8000` or free port) and inspect the LIVE rendered pages using Playwright (plus read the modified source files).
2. Test interactively across viewports `1024x768`, `800x600`, `768x1024`, and `390x844` (including `details.stem-bigger-idea` closed & open, light & dark mode if applicable, dragging SVG/Canvas handles, clicking presets/modes, checking for `NaN`/`undefined`, console/page errors, clipped buttons, `< 44px` targets, `<input type="range">` in `.stem-app`, Unicode 13+ banned emojis, badge clutter, subtle bottom tier range, and `sw.js` `CORE` coverage).
3. Evaluate strictly from ALL 11 personas:
   - Group A (50-Yr Professors): [1] Math Professor, [2] CS Professor, [3] Algorithms Professor
   - Group B (Craft): [4] Famous Children's Author & Copy Editor, [5] GM3 Visual Design Veteran, [6] UX Designer, [7] Video Game Designer
   - Group C (Playtesters): [8] Adult First-Time Playtester, [9] 3-6yo Child Playtester, [10] 7-12yo Child Playtester
   - Group D (Market): [11] Adversarial Competitor Reviewer (vs Brilliant, PhET, Desmos, GeoGebra, Khan Academy Kids, VisuAlgo)
4. Classify every finding strictly as **BLOCKING** or **POLISH**, citing exact file path, chapter ID, viewport, and reproduction steps. Do NOT edit files—report back clearly so the implementer can repair and re-verify.
```

### 4.2 Split Two-Panel Prompt (For Heavy Multi-App Milestones)
When reviewing large milestones (e.g., 3–6 upgraded 12-chapter apps), split into two parallel read-only reviewers so neither context saturates:
- **Reviewer 1 (Rigor, Craft & Competitor — Personas 1, 2, 3, 4, 11):** Verifies mathematical/CS/algorithmic soundness, edge cases, `biggerIdea` / `solution()` accuracy, children's-author voice, and Brilliant/PhET/Desmos/VisuAlgo depth across every chapter.
- **Reviewer 2 (GM3, UX, Game Feel & Playtesters — Personas 5, 6, 7, 8, 9, 10):** Drives Playwright across all 4 viewports (`1024x768`, `800x600`, `768x1024`, `390x844`), drags live handles, checks `>= 44x44px` touch targets, dark/light contrast, badge declutter, subtle bottom tier footer, `3-6` non-reader playability, `7-12` sandbox depth, and `<10s` adult onboarding.

---

## 5. Milestone Triage & Sign-Off Checklist

Before committing any milestone, confirm every row is checked:

| Gate Check | Pass Criterion | Status |
|---|---|---|
| **Curriculum & Rigor (Personas 1–3)** | Zero math/CS/algorithmic errors; degenerate inputs guarded; `0` `NaN`/`Infinity` | [ ] |
| **Copy & Speech (Persona 4)** | Warm children's-author `prompt` & `biggerIdea.summary`; `biggerIdea` collapsed on load; 4-lang Chrome-first + `data-own-reading` intact; `0` banned emojis | [ ] |
| **GM3 Visual & Declutter (Persona 5)** | No overlapping SVG/DOM text; light & dark contrast >= AA; Home/workspace badge clutter removed; subtle bottom tier range only | [ ] |
| **UX & Viewport Fit (Persona 6)** | Zero scroll `1024x768`, `800x600`, `768x1024` (reading open & closed); zero horizontal overflow `390x844`; `>= 44x44px` targets; zero `<input type="range">` in `.stem-app` | [ ] |
| **Gameplay & Playtesters (Personas 7–10)** | Direct manipulation in every chapter; `3-6` playable without reading; `7-12` offers real discovery; adult understands in `< 10s` | [ ] |
| **Competitor Bar (Persona 11)** | Holds up against PhET/Desmos/GeoGebra/Brilliant/VisuAlgo/Khan Kids without passive MCQ filler | [ ] |
| **Offline & Automated Suites** | All new/renamed assets in `sw.js` `CORE`; targeted + regression Playwright suites exit `0`; clean git diff ready for milestone commit | [ ] |
