# Baby Apps continuation

Serve the site with `python3 -m http.server 8000`. Tap the blank launcher and enter the existing password to reach the app library. The previous checkpoint commit is `58d1b24`.

## Play and learn

- The shared game runner has 375 selectable chapters, including 92 added in this checkpoint. Open **Chapters** for searchable cards, or jump directly to a lesson with `/play/index.html?app=linear_algebra&chapter=Eigenvector+hunt`.
- Shape Machine has editable matrix multiplication, signed area, eigenvectors, largest compass-direction stretch, kernel, change of basis, and orthogonal projection. Longer explanations and examples sit in the solution cards. Cards are revealed initially. **Hide solutions** turns them face down for new games.
- New games use graph roads, editable pixel images, score thresholds, step-by-step state machines, isometric brick construction, plotted curves, or evidence cards. The exercises include worked solutions from the current round. They cover topics such as spanning trees, image filters, consistent snapshots, copy-on-write, Boolean solid operations, and the structure of an argument.
- Chinese writing has 82 stroke-order models and themed vocabulary. Science, nature, community, and reading topics include example sentences and Mandarin playback. Stroke data credits are in `play/NOTICE.txt`.
- The tablet audit covers the initial view of standalone apps and all selectable chapters at 800 × 600, 960 × 600, 1024 × 768 and 768 × 1024. Active-state checks cover a long robot program, nine-basket long division, and several finished games. Long robot plans scroll within the editor.

## Story Shelf

Open `/baby_reader/index.html`. The shelf has 43 English, 19 French and 17 simplified Chinese selections. French features La Fontaine's animal fables and credited animal picture books. Chinese features traditional fables, optional Han Feizi passages and animal stories with credited human translations. Source details appear inside the books.

Speech uses the selected device voice. Word events drive the highlight. Voices without word events highlight a phrase at a time and resume from the start of that phrase. Markdown imports and restored JSON libraries live in IndexedDB. JSON export includes imported illustrations. Closing a book clears its position. The shelf does not record read status.

## Verification and remaining work

Run `tests/browser.cjs`, `tests/discoveries.cjs`, `tests/reader.cjs`, `tests/play.cjs` and `tests/labs.cjs` with Node and Playwright while the static server is running. Set `BABY_APPS_URL` if serving on a port other than 8000. The lab suite exercises direct manipulation, solved states, and offline navigation after the cache is installed.

The complete school-to-research curriculum is still open. Continue by turning short introduction exercises into linked investigations with varied data, cumulative projects, and worked explanations. Verify real English, French, and Mandarin playback and touch behavior on the family's tablet. The automated reader suite uses simulated voice events.
