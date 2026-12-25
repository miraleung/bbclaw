# Baby Apps continuation

Serve the site with `python3 -m http.server 8000`. Tap the blank launcher and enter the existing password to reach the app library. The previous checkpoint commit is `08a4fa8`.

## Play and learn

- The shared game runner has 455 selectable chapters, including 80 added in this checkpoint. Open **Chapters** for searchable cards, or jump directly to a lesson with `/play/index.html?app=linear_algebra&chapter=Eigenvector+hunt`.
- Shape Machine has editable matrix multiplication, signed area, eigenvectors, largest compass-direction stretch, kernel, change of basis, and orthogonal projection. Longer explanations and examples sit in the solution cards. Cards are revealed initially. **Hide solutions** turns them face down for new games.
- New games use graph roads, editable pixel images, score thresholds, step-by-step state machines, isometric brick construction, plotted curves, or evidence cards. The exercises include worked solutions from the current round. They cover topics such as spanning trees, image filters, consistent snapshots, copy-on-write, Boolean solid operations, and the structure of an argument.
- Chinese writing opens with 82 themed examples. **万字字库** opens the 10,000-character shelf. Search by character or Mandarin pinyin. Some entries are traditional or rare. The reference includes 9,664 English definitions. All 100 stroke packs are available offline after the service worker finishes installing. The Chinese words in Emoji Safari and Picture Words link to their tracing models. Science, nature, community, and reading topics include example sentences and Mandarin playback. Stroke data credits are in `play/NOTICE.txt`.
- The tablet audit covers the initial view of standalone apps and all selectable chapters at 800 × 600, 960 × 600, 1024 × 768 and 768 × 1024. Active-state checks cover a long robot program, nine-basket long division, and several finished games. Long robot plans scroll within the editor.

## Curriculum in this checkpoint

| Strand | What children do | What to discuss after playing |
| --- | --- | --- |
| All 24 subject courses | Carry tasks to a two-place workbench and run independent jobs together. Compare the number of beats with a computed shortest schedule. | Which prerequisites actually force a wait? The model gives each task one beat. |
| All 24 subject courses | Find one observation that breaks a stated claim. Inspect examples outside its scope and examples that support it. | A counterexample defeats a universal claim. Several favorable examples cannot prove it. |
| Architecture, Linux, operating systems, algorithms and backend | Make space on a three-place shelf using FIFO, LRU, LFU, look-ahead or second chance. | Replay the requests and explain why the policy kept one guest and moved another. Look-ahead has access to future requests. |
| Mathematics, vision, engineering and graphics | Drag a ring to construct a fourth vertex, predict a tracked point, locate a centroid or fit a coordinate transform. Move two bridge loads and compare support readings. | Which quantities change together? Can a different placement give the same readings? |
| Calculus, algebra, physics and probability | Trace observed curves and match their parameters. Compare accumulation, Taylor error, cooling, probability and wave models. | Look for settings that agree at one point but give different predictions elsewhere. |
| Early literacy, time and drawing | Build words from letter tiles in English or French, move clock hands across an hour boundary, and draw overlap, perspective, shading or symmetry. | Read the finished word, count five-minute jumps, or explain the visual cue in the drawing. |

The computing activities draw on the algorithmic foundations, operating systems, graphics, networking and parallel computing strands in [CS2023](https://csed.acm.org/knowledge-areas/). Beam design and comparison tasks draw on [NGSS Engineering Design](https://www.nationalacademies.org/read/18290/chapter/15). Evidence games practice the relationship between claims and relevant observations in the [Common Core writing standards](https://corestandards.org/wp-content/uploads/2023/09/ADA-Compliant-ELA-Standards.pdf). The courtroom activities use fictional park rules alongside the existing US appellate-record lesson. [US Courts classroom resource](https://www.uscourts.gov/about-federal-courts/educational-resources/educational-activities/us-courts-appeals-and-their-impact-your-life)

## Story Shelf

Open `/baby_reader/index.html`. The shelf has 43 English, 19 French and 17 simplified Chinese selections. French features La Fontaine's animal fables and credited animal picture books. Chinese features traditional fables, optional Han Feizi passages and animal stories with credited human translations. Source details appear inside the books.

Speech uses the selected device voice. Word events drive the highlight. Voices without word events highlight a phrase at a time and resume from the start of that phrase. Markdown imports and restored JSON libraries live in IndexedDB. JSON export includes imported illustrations. Closing a book clears its position. The shelf does not record read status.

## Verification and remaining work

Run `tests/browser.cjs`, `tests/discoveries.cjs`, `tests/reader.cjs`, `tests/play.cjs` `tests/labs.cjs` and `tests/curriculum.cjs` with Node and Playwright while the static server is running. Set `BABY_APPS_URL` if serving on a port other than 8000. The lab suite exercises direct manipulation, solved states, and offline navigation after the cache is installed.

The complete school-to-research curriculum is still open. Continue by turning short introduction exercises into linked investigations with varied data, cumulative projects, and worked explanations. Verify real English, French, and Mandarin playback and touch behavior on the family's tablet. The automated reader suite uses simulated voice events.
