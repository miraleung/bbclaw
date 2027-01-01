# Remaining Plan & Resume Checkpoint (`bbclaw`)

**Status:** Paused cleanly at `346d510` (`master`) per user pause request (`2027-01-01T07:41Z`).
**Baseline Commit:** `c61f424` (all 15 baseline Playwright suites verified passing before edits).
**Standards Skill:** `/home/miralng/projects/bbclaw/skills/baby-app-devteam/SKILL.md`
**Playwright Runner:** `NODE_PATH=/tmp/baby-app-tools/node_modules BABY_APPS_URL=http://127.0.0.1:8000 node tests/<suite>.cjs`

---

## 1. Completed & Verified Milestones on `master`

| Commit | Milestone | Scope Delivered | Verification & Review Status |
|---|---|---|---|
| `6d1159c` | **M1a (R1)** | Word Emoji (`baby_emoji/` & `baby_pictogram/`): 5 scrollable Grade 5–9 sentences (`FEATURED_SENTENCES`), Sentence #1 default, 4-language highlighted speech (`en-CA`, `fr-CA`, `zh-CN`, `zh-HK`) with `onboundary` + Firefox/offline timer fallback, `data-own-reading`, zero-scroll `Browse Words` & `Listen & find`. | **PASSED** 7/7 suites (`word_emoji_sentences`, `browser`, `curriculum`, `pinyin`, `speech-and-stories`, `speech_and_ux`, `offline`) + **11/11 Personas PASS (0 Blocking)**. |
| `1709359` | **M1b (R1 30×)** | Word Emoji 30× vocabulary expansion (`665` core + `20,500` extended = **`21,165` verified trilingual entries** in `assets/vocabulary-extended.json`), `scripts/build_extended_vocab.py` child-safe & bidirectionally verified, `<10ms` indexed lookup + partial pinyin search, disambiguated favorites, `sw.js` `DATA_CACHE` `vocab` pack. | **PASSED** 7/7 suites (`word_emoji_sentences`, `offline`, `browser`, `curriculum`, `pinyin`, `speech-and-stories`, `speech_and_ux`) + **11/11 Personas PASS (0 Blocking)**. |
| `53026a5` | **M2 (R2+R3 Platform)** | Shared `ExplanationKit` (`assets/explanation-kit.js/.css`: collapsed-on-load 3-mode swappable `Summary` ↔ multi-page direct-illustration SVG `Comic` ↔ 4-section `Textbook` + `🔍 Expand` dialog) & `ExerciseKit` (`assets/exercise-kit.js`: deterministic 50-exercise generator + `1..50` stepper/picker/solved persistence), wired into `StemStudio`, `/play/`, all 27 `baby_*/index.html`, and `sw.js` `CORE`. | **PASSED** 8/8 suites (`explanations_and_exercises`, `play`, `labs`, `curriculum`, `deep-curriculum`, `gate2_regressions`, `textbook_platform`, `offline`) + **11/11 Personas PASS (0 Blocking)**. |
| `b12453e` | **M3 (R4 Coding)** | New standalone **`baby_coding/`** (64 chapters across 8 lazy-loaded units, `3-6` → `PhD`, Scratch-style snap blocks `blocks-sim.js`, sandboxed Python AST stepper `python-sim.js` with lexical closures, Lisp/Racket rainbow AST bubble reducer `lisp-sim.js`, 64/64 chapters × 50 distinct exercises, `ExplanationKit`, 4-lang speech, Home + `sw.js` + test lockstep). | **PASSED** 6/6 suites (`coding_and_vim_games`, `textbook_platform`, `discoveries`, `offline`, `speech_and_ux`, `gate2_regressions`) + **11/11 Personas PASS (0 Blocking)**. |
| `4639a91` | **M4 (R5 Vim)** | New standalone **`baby_vim/`** (64 chapters across 8 lazy-loaded units, `3-6` → `PhD`, deterministic `vim-engine.js` with Normal/Insert/Visual/Search/Ex modes & `3,200/3,200` verified par sequences, tactile key deck + physical keyboard, Vim-Golf par scoring, 64/64 chapters × 50 distinct exercises, `ExplanationKit`, 4-lang speech, Home + `sw.js` + test lockstep). | **PASSED** 6/6 suites (`coding_and_vim_games`, `textbook_platform`, `discoveries`, `offline`, `speech_and_ux`, `gate2_regressions`) + **11/11 Personas PASS (0 Blocking)**. |

---

## 2. Current Checkpoint: WIP Milestone M5 (`346d510`)

Commit `346d510` (`WIP Milestone M5`) captures the full **M5-A** and **M5-B** implementations plus the **M5 test sweeps** in `tests/explanations_and_exercises.cjs` (`node --check` passed on all 26 modified files).

### What Already Landed in `346d510`
- **M5-A (Standalone Custom Apps):**
  - `baby_editor/` (`index.html`, `app.js`, `style.css`): Word Garden Quest (`50` exercises + `ExplanationKit`).
  - `baby_music/` (`index.html`, `app.js`, `style.css`): Musical Quest (`50` ear/interval/chord/rhythm exercises + `ExplanationKit`).
  - `baby_translate/` (`index.html`, `app.js`): Bilingual Phrase Detective (`50` exercises + `ExplanationKit`).
  - `baby_camera/` (`index.html`, `app.js`, `style.css`): Character Detective (`50` exercises + offline card generator + `ExplanationKit`).
  - `baby_reader/` (`index.html`, `app.js`, `style.css`): Story Detective (`50` exercises + `ExplanationKit`).
  - `baby_programming/` (`app.js`, `engine.js`, `projects.js`, `style.css`): Block Workshop category badges, `Blocks N` counter, `50` mission challenges, `ExplanationKit` drawer (keeping Robotics Lab `robotics.js` & `units/**` separate for M8a).
  - M5-A passed `browser`, `reader`, `speech-and-stories`, `curriculum`, and all M5-A viewport/interactive checks.
- **M5-B (`/play/` 6 `Hands` + Core Bio/CS/Humanities + `labs` + `mastery-labs` + `catalog`):**
  - `play/hands.js` & `play/mandarin.js`: `50` distinct exercises each across all 6 `Hands` games (`drawing`, `clock`, `alphabet`, `hanzi`, `mandarin`, `bricks`).
  - `play/labs.js` (39 `board()` mini-games), `play/mastery-labs.js` (26 `quantLab` + 24 `toggleLab`), `play/cs-engines.js`, `play/stem-humanities-engines.js` (incl. DNA→mRNA), `assets/catalog.js`: upgraded visuals + `50` distinct exercises + `ExplanationKit` comics/textbooks.
- **Tests:** `tests/explanations_and_exercises.cjs` updated with `M5A_STANDALONE_TARGETS` and `M5B_PLAY_TARGETS` sweeps.

### Known Remaining Items to Finish M5 (Start Here on Resume)
1. **Fix `mandarin/自然科学小发现` open-drawer overflow (`y: +29px`)** caught by M5-B probe (`task-291`) — check `.answer-panel:has(.play-bigger-idea[open])` / `.play-bigger-idea-body` height for `mandarin` at `1024x768` / `800x600`.
2. **Verify `/play/index.html?app=bricks` zero-scroll at `768x1024`** (`tests/speech_and_ux.cjs:604` failed mid-M5-B edits; confirm `play/hands.js` `bricks` fits `768x1024` with `scrollHeight <= innerHeight + 2` alongside `.play-ex-slot` stepper).
3. **Verify `play/labs.js`, `play/mastery-labs.js`, `play/cs-engines.js`, `play/stem-humanities-engines.js`** (the earlier probe stopped at `mandarin` before reaching `labs`/`mastery-labs`).
4. **Run all M5 Playwright suites:** `browser`, `curriculum`, `deep-curriculum`, `labs`, `play`, `reader`, `speech-and-stories`, `speech_and_ux`, `gate2_regressions`, `offline`, `explanations_and_exercises`.
5. **Run independent 11-Persona Live Review on M5**, fix any Blocking findings, add regression guards, re-verify, and finalize M5 commit on `master`.

---

## 3. Remaining Milestones (`M6` → `M9`)

### Milestone M6 — Remaining `/play/` Engines, `PlayCatalog` 3-Step Chapters & Visualizers (R2 + R3)
- **Files:** `play/experiments.js`, `play/algo-visualizers.js`, `play/cs-systems-visualizers.js`, `play/app.js` (mount 50-scenario `ExerciseKit` stepper on generic 3-step `PlayCatalog` chapters so all 151 chapters have 50 distinct exercises while `round === 0` preserves exact `curriculum`/`play` test seams), and remaining `play/*.js` interactive modules (excluding `hands.js` & `mandarin.js`).
- **Also include M2 minor polish:** `assets/explanation-kit.js:1165` `isConcurrency` regex pluralization (`vector\s+clocks?` / `concurren(?:t|cy)?`) so `"Vector clocks: spot concurrent events"` renders the concurrency diagram directly.
- **Verification:** `curriculum`, `deep-curriculum`, `labs`, `play`, `gate2_regressions`, `speech_and_ux`, `explanations_and_exercises` (extended with M6 targets) + 11-persona live review + clean milestone commit.

### Milestone M7a — 8 `StemStudio` Math Workbenches (R2 + R3)
- **Apps:** `baby_math`, `baby_fractions`, `baby_long_division`, `baby_geometry`, `baby_algebra`, `baby_high_school_math`, `baby_combinatorics`, `baby_statistics` (+ shared `assets/engines/geometry-workbench.js`, `assets/engines/prob-inference-engine.js` if touched).
- **Requirements per chapter (~64–68 chapters × 8 apps):**
  - Wire `ctx.exercises(...)` (`>= 50` genuinely distinct exercises per chapter; strip `key`/`index`/`stageLabel`/`tierLabel` uniqueness audit; `index 0` preserves existing default state & test hooks!).
  - Audit & enrich beyond-Grade-3 chapters (`tier !== "3-6"`) with concept-specific direct-illustration multi-page SVG comics (`diagramParams` / authored `explanation`), multi-paragraph summaries, and friendly 4-section textbooks.
  - Visual/UX polish on any dry/text-heavy chapters (especially `baby_long_division`, `baby_statistics`, `baby_combinatorics`).
- **Verification:** `curriculum`, `stem_and_survival_apps` (use `>= 1800s` timeout!), `gate2_regressions`, `textbook_platform`, `explanations_and_exercises` + 11-persona live review + clean milestone commit.

### Milestone M7b — 7 `StemStudio` Advanced Math Workbenches (R2 + R3)
- **Apps:** `baby_vectors`, `baby_complex_numbers`, `baby_linear_algebra`, `baby_differentials`, `baby_calculus`, `baby_multivariable`, `baby_differential_equations` (+ shared `assets/engines/graph-workbench.js`, `assets/engines/ode-field-engine.js` if touched).
- **Requirements:** `>= 50` genuinely distinct exercises per chapter (`index 0` preserves existing test seams), concept-specific multi-page direct-illustration SVG comics & textbooks for all beyond-Grade-3 chapters, visual/UX polish, zero `NaN`/`Infinity`.
- **Verification:** `curriculum`, `stem_and_survival_apps` (`>= 1800s`), `gate2_regressions`, `textbook_platform`, `explanations_and_exercises` + 11-persona live review + clean milestone commit.

### Milestone M8a — 6 `StemStudio` Physics, Quantum, Logic, Robotics, RL & Circuits Workbenches (R2 + R3)
- **Apps:** `baby_physics`, `baby_quantum`, `baby_logic`, `baby_programming` (`robotics.js` + `units/**`), `baby_rl`, `baby_circuits` (+ shared `assets/engines/circuit-signal-engine.js`, `assets/engines/algo-graph-engine.js` if touched).
- **Requirements:** `>= 50` genuinely distinct exercises per chapter (`index 0` preserves existing test seams including `rl_lab.cjs` & `gate2_regressions.cjs`), concept-specific multi-page direct-illustration comics & textbooks, visual/UX polish (especially `baby_logic`).
- **Verification:** `rl_lab`, `stem_and_survival_apps` (`>= 1800s`), `gate2_regressions`, `textbook_platform`, `explanations_and_exercises` + 11-persona live review + clean milestone commit.

### Milestone M8b — 6 `StemStudio` Engineering, Auto & Survival Workbenches (R2 + R3)
- **Apps:** `baby_electrical`, `baby_mechanical`, `baby_civil`, `baby_cars`, `baby_self_driving`, `baby_survival`.
- **Requirements:** `>= 50` genuinely distinct exercises per chapter (`index 0` preserves existing test seams including `stem_and_survival_apps.cjs` `fire-triangle`, `water-purify`, `brake-bleed`, `faraday-induction`, `smart-grid-opf`, etc.), rich direct-illustration multi-page comics & textbooks (especially `baby_survival` shelter/water/fire/navigation physics!), visual/UX polish.
- **Verification:** `stem_and_survival_apps` (`>= 1800s`), `gate2_regressions`, `textbook_platform`, `explanations_and_exercises` + 11-persona live review + clean milestone commit.

### Milestone M9 — Final Full-Suite Gate, Offline & 11-Persona Sign-Off
- Verify `sw.js` `CORE`, `UNIT_PACKS`, and `DATA_CACHE` (`vocab` pack + all 36 `baby_*` apps + `/play/`) have 100% precache & offline speech fallback coverage.
- Run **all 15 existing Playwright suites + all 3 new suites (18 suites total)** cleanly on the final tree (`GATE_RESULT.md`):
  - Existing 15: `browser`, `curriculum`, `deep-curriculum`, `discoveries`, `labs`, `offline`, `pinyin`, `play`, `reader`, `speech-and-stories`, `speech_and_ux`, `stem_and_survival_apps` (use `>= 2400s` timeout!), `rl_lab`, `gate2_regressions`, `textbook_platform`.
  - New 3: `word_emoji_sentences`, `explanations_and_exercises`, `coding_and_vim_games`.
- Verify zero `<input type="range">` in `.stem-app`, zero banned Unicode 13+ emojis, zero SVG/DOM text-in-box overflow, minimal bottom tier footers, zero duplicate chapter dropdowns, immediately discoverable games, `>= 44x44px` touch targets, and zero-scroll tablet fit (`1024x768`, `800x600`, `768x1024`) + zero mobile horizontal overflow (`390x844`).
- Complete final independent Gate 2 `teamwork_reviewer` + `teamwork_challenger` pass (0 Blocking issues).

---

## 4. Quick Resume Commands

```bash
cd /home/miralng/projects/bbclaw
git log -n 8 --oneline

# Start static server & run M5 verification first:
python3 -m http.server 8000 </dev/null >/dev/null 2>&1 &
SRV=$!; trap "kill $SRV" EXIT
sleep 1
for s in browser curriculum deep-curriculum labs play reader speech-and-stories speech_and_ux gate2_regressions offline explanations_and_exercises; do
  NODE_PATH=/tmp/baby-app-tools/node_modules BABY_APPS_URL=http://127.0.0.1:8000 node tests/${s}.cjs || exit 1
done
```
