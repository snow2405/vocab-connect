# Vocab Connect

A local-first React matching game. Includes **natulang 1–10** (111 pairs), **natulang 11–20** (84 pairs), **natulang 21–30** (93 pairs), and five Preply lesson sets: **prepply 1** (11 pairs, [Quizlet set](https://quizlet.com/gb/1241828766/prepply-1-flash-cards/)), **prepply 2** (30 pairs, At the Door, Gifts & Compliments, [Quizlet set](https://quizlet.com/gb/1243583778/prepply-2-flash-cards/)), **prepply 3** (13 pairs, days of the week and seasons, [Quizlet set](https://quizlet.com/gb/1243876642/prepply-3-flash-cards/)), **prepply 4** (67 pairs, 07.12.2026 words and Lesson 3, [Quizlet set](https://quizlet.com/gb/1244567030/prepply-4-flash-cards/)) and **prepply 5** (30 pairs, high-value Lesson 4 phrases, [Quizlet set](https://quizlet.com/gb/1245703185/prepply-5-flash-cards/)).

## Run locally

```sh
npm install
npm run dev
```

Open the localhost URL printed by Vite.

## Features

- Switch between **Match** and **Situations** on the same setup screen. Situations is silent. Tap one of four full sentences to see the grammar explanation and translation. Retry missed scenes after the round.
- **Grammar → Personal pronouns, cases & more** opens a seven-case reference. Tap a cell for examples and notes below the table, or pan and zoom. The Possessive view lets you change the noun to compare gender, number and animacy. In Situations, tap a coloured link after answering to see that cell, then use Back to return to the same card. Data and link resolution are in `src/grammar.js`; register additional topics in `src/Grammar.jsx`.
- 6, custom, 50, or all pairs in one scrollable board.
- Minimal blue-and-white board with randomized rounds, matching feedback, and a progress count.
- Optional fullscreen. Setup controls stay hidden during rounds; exit with × to change settings.
- **Scrolling:** all selected pairs on one scrollable board.
- **Infinite-fixed:** screen-sized board that refills matched slots with new complete pairs until the selected round is finished. All screen sizes refill after every 3 pairs by default. An optional **Fill in pages** setting (off by default) waits until the whole visible board is cleared, then refills all slots at once. Every active card has a match on screen. Layout and card heights respond to window size, with side margins matching the scrolling board.
- Import semicolon CSV or tab-separated Quizlet exports (paste or file).
- Select a vocabulary set before starting. Import multiple CSV files at once; imports add to your library rather than replacing earlier sets.
- Library and selection saved in this browser's local storage, with migration of previously imported vocabulary.
- In Match, click any Ukrainian card to hear it pronounced with bundled offline audio (Piper "Tetiana" voice). Mute is available in the header and during a round, and the preference is saved locally.
- No backend, account, or automatic Quizlet URL importer.

## Editing the Situations deck

`situations.tsv` is a separate deck bundled by Vite, not a two-column Match import. Each tab-separated row has a category, left label, action, right label, optional speech bubble, Ukrainian cue, full target sentence, explanation, English translation, `links`, and `forms`. Keep the header. Reuse the labels in `src/Scene.jsx` for consistent illustrations or add a new drawing there. The `About …` bubble labels show the person being discussed; other bubbles show dialogue. The `why` column gives the case, its trigger and any agreement rules. Use one explanation for the card or separate explanations with `|` in the same order as the contrast groups. Feedback appears immediately after a choice.

`links` lists space-separated `word:case` references for the correct sentence, e.g. `я:nom неї:acc`. Use the case ID from `src/grammar.js` and, for possessives, append the pattern ID (`твого:acc:ma`). For ambiguous forms append the row ID (`йому:dat:he`, `фото:acc:pi-фото`). The parser checks each link against the actual form and its case, including prepositional variants.

Use the noun’s actual number in scene labels: `Photo` draws one picture, `Photos` draws two. If the owner isn't already on the opposite side of a “whose?” arrow, include the owner in the label (`Your photos`, `Our parents`, `Her own brother`). This adds a small portrait tag without revealing the required possessive ending.

The `forms` field starts with the exact phrase being tested, then at least three incorrect forms of that same person or phrase separated by `|`. For `Я бачу твого брата.` use `твого брата|твій брат|твоєму братові|твоїм братом`. Do not include valid variants such as equivalent dative endings. To offer multiple drills on one card, separate groups with `;`, e.g. `мені|я|мене|мною;нього|його|йому|ним` for `Ти розповідаєш мені про нього.` Each draw varies only one group. The correct sentence is never generated from the wrong forms.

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
