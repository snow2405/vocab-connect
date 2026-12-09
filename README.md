# Vocab Connect

A local-first React matching game. Includes **natulang 1–10** (111 pairs), **natulang 11–20** (84 pairs), **natulang 21–30** (93 pairs), and five Preply lesson sets: **prepply 1** (11 pairs, [Quizlet set](https://quizlet.com/gb/1241828766/prepply-1-flash-cards/)), **prepply 2** (30 pairs, At the Door, Gifts & Compliments, [Quizlet set](https://quizlet.com/gb/1243583778/prepply-2-flash-cards/)), **prepply 3** (13 pairs, days of the week and seasons, [Quizlet set](https://quizlet.com/gb/1243876642/prepply-3-flash-cards/)), **prepply 4** (67 pairs, 07.12.2026 words and Lesson 3, [Quizlet set](https://quizlet.com/gb/1244567030/prepply-4-flash-cards/)) and **prepply 5** (30 pairs, high-value Lesson 4 phrases, [Quizlet set](https://quizlet.com/gb/1245703185/prepply-5-flash-cards/)).

## Run locally

```sh
npm install
npm run dev
```

Open the localhost URL printed by Vite.

## Features

- 6, custom, 50, or all pairs in one scrollable board.
- Minimal blue-and-white board with randomized rounds, matching feedback, and a progress count.
- Optional fullscreen. Setup controls stay hidden during rounds; exit with × to change settings.
- **Scrolling:** all selected pairs on one scrollable board.
- **Infinite-fixed:** screen-sized board that refills matched slots with new complete pairs until the selected round is finished. All screen sizes refill after every 3 pairs by default. An optional **Fill in pages** setting (off by default) waits until the whole visible board is cleared, then refills all slots at once. Every active card has a match on screen. Layout and card heights respond to window size, with side margins matching the scrolling board.
- Import semicolon CSV or tab-separated Quizlet exports (paste or file).
- Select a vocabulary set before starting. Import multiple CSV files at once; imports add to your library rather than replacing earlier sets.
- Library and selection saved in this browser's local storage, with migration of previously imported vocabulary.
- Click any Ukrainian card to hear it pronounced with bundled offline audio (Piper "Tetiana" voice). Mute is available in the header and during a round, and the preference is saved locally.
- No backend, account, or automatic Quizlet URL importer.

## Verify / build

```sh
npm test
npm run build
```

Audio clips are committed in `public/audio`. To regenerate them locally, install `espeak-ng` and the one-off generator, then run:

```sh
npm install --no-save pipertts
npm run audio
```

Use `FORCE_AUDIO=1 npm run audio` to regenerate every clip after changing the voice settings. The script discovers all `.csv`/`.txt` card files in the project root automatically, splits comma-separated phrases before synthesis (Piper's Ukrainian phonemizer otherwise drops everything after a comma), skips existing clips unless forced, and trims leading/trailing silence so cards speak promptly. Audio filenames are versioned, so changing voice settings busts browser caches; stale clips are removed automatically. The Piper model downloads into the ignored `models/` folder and is not part of the site.

For Vercel, use the **Vite** preset, build command `npm run build`, output `dist`.
Production deployment: https://vocab-connect.vercel.app (free tier), linked to `snow2405/vocab-connect` for automatic deploys from `main`. Uses system fonts with no external UI resources.
