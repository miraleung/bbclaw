# Baby Apps

Browser-based learning apps, games and a multilingual story reader, linked from `index.html`. Serve the files directly without a build step. See [the continuation checkpoint](CHECKPOINT.md) for the latest reader changes and remaining curriculum work.

Run locally:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. On a phone, serve over HTTPS for camera access and password hashing. The existing password is unchanged. App URLs remain directly accessible, as before.

- **Word Garden:** mobile typing, input composition, position-based highlights, automatic English/French/Chinese selection, numbers retaining the last language, and speech that queues to completion. Chinese can use Mandarin, Cantonese, or both sequentially.
- **Little Piano:** touch and keyboard chords, chromatic notes, octave setting, three guided songs with a next-note practice mode. White keys: `A S D F G H J K`; black keys: `W E T Y U`.
- **Emoji Safari:** letters, multilingual picture names, categories, saved favorites, listening games, paginated browsing, and tap-to-speak.
- **Picture Words:** words or short collections of words become pictures from the shared vocabulary.
- **Word Bridge:** curated offline word/phrase translations, separate read-only outputs, speech, and browser-local history. Unlisted text can be sent explicitly to MyMemory using “Try online.” There are no background translation requests; the public service can fail or reach its daily quota.
- **Camera Explorer:** live capture and photo selection, on-device OCR for simplified/traditional Chinese and printed pinyin, local pinyin generation, ambiguous-pinyin suggestions, and corrected-text translation. Photos never leave the browser. An explicit online action sends only recognized/edited Chinese text. Pinyin alone cannot uniquely identify arbitrary Chinese words.
- **Number Playground:** replayable addition and subtraction with tappable towers and the result on the right. Sharing Factory provides division practice.
- **Robot Workshop:** a programmable grid-world game with loops, conditions, variables, functions, movement, speech, game events, a world editor, saved projects, JSON import/export, examples, and three empty-plan challenge worlds. Parent guidance is appropriate for the advanced blocks. Runs have a 500-block safety limit and a 100-iteration while-loop limit.

Every app includes help/settings, light/dark mode, and touch-friendly layouts. Settings and history are stored only in this browser. English/French detection uses vocabulary and accent clues; ambiguous or unknown Latin text follows the editor's chosen English/French default. Chinese detection uses characters. This is not a general-purpose language detector or offline sentence translator.

The service worker caches the app shell after the first successful visit. Camera reader assets are bundled and cached on first use; run recognition once while connected before using it offline. Device speech needs installed voices; download English, French, Mandarin, and Cantonese voices for offline use. Some browsers/devices do not provide every voice. Speech output and camera permissions require a real-device check.

## New discovery apps

Each app starts with visual play and a short spoken/readable prompt. A collapsed **Open the bigger idea** section explains the concept for older learners and shows the live calculation. These are focused introductions, not complete courses or a claim that a preschooler has mastered the underlying subject.

| App               | Subject and activity                                                    |
| ----------------- | ----------------------------------------------------------------------- |
| Shape Studio      | Geometry: build, rotate, and count polygon corners                      |
| Sharing Factory   | Long division: share tens, regroup, share ones, check remainders        |
| Pizza Picnic      | Fractions: select equal slices and split them into equivalent fractions |
| Graph Garden      | High-school foundations: coordinates, linear rules, probability         |
| Mystery Balance   | Algebra: subtract from both sides and isolate the unknown               |
| Change Playground | Calculus: tangent slope and accumulation under a speed graph            |
| Motion Lab        | Physics: race different masses on a ramp with gravity and friction      |
| Light Lab         | Logic: AND, OR, XOR, NAND, NOR, XNOR, NOT and composed inversion        |
| Quantum Garden    | Single-qubit simulation: amplitudes, phase, interference, measurement   |
| Hill Explorer     | Multivariable calculus: contours, partial derivatives, gradient         |
| Tiny Steps        | Differentials: tangent approximation and its finite-step error          |
| Shape Machine     | Linear algebra: matrix transformations, determinant, area               |
| Data Garden       | Statistics: histogram, mean, median, variance, sampling                 |
| Arrow Adventure   | Vectors: tip-to-tail addition and opposites                             |
| Turning Numbers   | Complex numbers: rotation by i, scaling, conjugation                    |
| Outfit Factory    | Combinatorics: Cartesian products and the product rule                  |
| Growing Garden    | Differential equations: exponential growth/decay and Euler steps        |

## Vocabulary and dictionaries

There are **605 curated English/French/Chinese picture words and phrases**. The separate **Big dictionary** in Word Bridge adds broad vocabulary including advanced school terms. It keeps meaning descriptions and alternative translations; it does not invent pictures for abstract terms or feed imported dictionary text into random toddler games.

The six local WikDict files include 83,175 English→French and 25,416 English→Chinese headwords, with French and Chinese source dictionaries as well. Counts are per direction, not unique words across all languages. Coverage varies and is not a certified grade-12 curriculum list. Definitions and translation senses retain source ambiguities. Choose the source language and check the relevant sense.

Dictionary assets are about 24 MB total and load only when a language pair is first searched. After that, that pair works offline through the service worker. Data attribution, CC BY-SA 4.0 license, reproducible importer, source URLs, and hashes are in `assets/dictionary/README.md`, `assets/dictionary/manifest.json`, and `scripts/import-dictionaries.py`.

## Browser checks

The regression checks use Playwright with Chromium, including emulated mobile layouts and a controlled speech implementation to verify ordering and highlighting. They also run the real local OCR engine against a generated image. Install tooling outside the source tree if desired:

```sh
npm install --prefix /tmp/baby-app-tests playwright@1.48.2
/tmp/baby-app-tests/node_modules/.bin/playwright install chromium
NODE_PATH=/tmp/baby-app-tests/node_modules node tests/browser.cjs
NODE_PATH=/tmp/baby-app-tests/node_modules node tests/discoveries.cjs
```

Start the HTTP server on port 8000 first, or set `BABY_APPS_URL` to another local server URL. Set `BABY_TEST_CJK=1` on a host with a Chinese font to include the Chinese OCR image fixture. Emulation cannot verify the physical Android keyboard or audible device voices. When editing cached assets, bump the cache version in `sw.js`.

## Vendored assets

Runtime libraries are local: pinyin-pro (MIT), Tesseract.js and Tesseract.js-core (Apache-2.0), and Tesseract fast English/Chinese recognition data (Apache-2.0). Versions, origins, and licenses are in `assets/vendor/README.md` and adjacent license files. The OCR engine is loaded only by Camera Explorer.
