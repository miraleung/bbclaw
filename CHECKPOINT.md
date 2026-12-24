# Baby Apps continuation

The previous application checkpoint is `ed86e16`. This checkpoint revises Story Shelf. Start the site with `python3 -m http.server 8000`. The reader is at `/baby_reader/index.html`. The blank launcher accepts the existing password when tapped.

## Reader

- The shelf has 43 English selections, 19 French selections and 17 simplified Chinese selections. Each of the ten Winnie-the-Pooh chapters has its own cover entry.
- French includes 12 original La Fontaine verse fables and seven credited picture books centered on animals. Chinese includes traditional fables retold in modern Mandarin, optional original passages for the Han Feizi selections, and animal stories with credited human translations. The reader displays source information inside each book.
- Speech uses the selected device voice and keeps punctuation when reading sentences. Word events drive the highlight. Voices without word events highlight the active phrase and resume from its beginning.
- Imported Markdown books and restored JSON libraries use IndexedDB. Closing a book clears the reading position. The shelf does not record read status. The export contains imported books, including embedded illustrations.
- Run `tests/reader.cjs` for narration and shelf checks, and `tests/play.cjs` for chapter launches, solution controls and a Chinese illustrated book import/export round trip. Both use Node and Playwright. Set `BABY_APPS_URL` when using a port other than 8000.

## Continue from here

1. Listen on the family's actual iPad or Android tablet with installed English, French and Mandarin voices. Check narration, highlighting, voice selection, interruption and offline replay.
2. Expand the hands-on subject models. The browser suite opens 283 selectable chapters in the shared game runner. Many currently teach one ordering, prediction or small experiment. The requested full school-to-research curriculum remains unfinished. Start with direct matrix multiplication using editable entries, signed area and eigenvector discovery in Shape Machine.
3. Check landscape and portrait tablet layouts across chapter changes, large user-created projects and puzzles with long text. The earlier 1024 × 768 initial-view audit covered the app launch screens. It did not cover every activity state.
