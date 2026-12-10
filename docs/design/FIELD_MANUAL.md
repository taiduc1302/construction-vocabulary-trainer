# Field Manual interface: what changed on this branch

Branch `field-manual`, started from the head of the premium first-pass branch (`ed2d35c`); that branch and its pull request are not changed by this one. No engineer has reviewed the technical content.

## What it is

The app now uses one interface language: paper, ink, one orange accent, IBM Plex (self-hosted), and generated system figures as the main object on the screen.

| Area | Before | Now |
|---|---|---|
| Stylesheets | 11 layered files, about 90 `!important` | `src/field-manual.css` (interface), `src/term-visuals.css` (colours of the small per-term diagrams), `src/fonts.css` |
| Fonts | System font | IBM Plex Sans (variable, also used condensed for headings) and Plex Mono, four script subsets, 236 KB, precached |
| Today | Banner and cards | Hero named after the learner's path, a figure plate (Duct bank cutaway), one primary action; review, goal and counts in a margin column |
| First run | 20 same-colour buttons, text at 1.09:1 and 1.35:1 | Same dialog, readable: ink on paper, selected choice marked by a bar, a tick and a tint |
| Dictionary | Cards with three buttons each | Index rows (term, drawing label, support language or definition, status) with a live preview; a system term previews the system figure |
| Term page | Stacked cards, text pushed into a narrow rail | Spread: text left, figure right. Terms of a system show the system figures with their part selected |
| Duct bank explorer | `src/engineering-explorer.js` (geometry overlapped the ducts, labels overlapped the drawing) | `explorer.html`: five generated figures, select by part, balloon or list, study mode, three languages |
| Lesson | none | `lesson.html`: nine steps, feedback for each wrong answer |
| Drawings tab | Drawing challenge | Systems list (Duct bank) above the drawing challenge |
| Packs | Card grid | Numbered contents list |

## Files

- `figures/duct-bank/` — model with provenance, part vocabulary (EN, RU, VI), generated `figures.js` / `figures.mjs` / `svg/`.
- `tools/build-figures.mjs` — regenerates every figure from the model. `tools/fetch-fonts.mjs` — re-downloads the font subsets.
- `src/systems.js` — which dictionary terms belong to which system and which part they are. `mountFigure` gives every mounted copy of a figure its own pattern and marker ids, so a copy in a hidden view cannot blank the hatches of a visible one.
- `src/today.js` — hero title, figure plate, system preview in the dictionary, `?view=` deep link.
- `scripts/test-duct-bank-explorer.mjs` — rewritten: checks model provenance, derived geometry, that all 15 parts are drawn with callouts, dictionary wiring, study mode, the nine lesson steps and offline assets.
- Contract tests that read stylesheet text now read `src/field-manual.css`; the assertions themselves are unchanged.
- `assets/fonts/` — IBM Plex subsets with their licence (`OFL.txt`, SIL Open Font License 1.1).
- `docs/design/DUCT_BANK_ENGINEERING_REVIEW.md` — sources of the example values and 20 statements for an expert to confirm.
- `audit-logs/field-manual/` — six screenshots at 1440 px.

## Checked

- `npm test` and `npm run validate`: pass.
- Browser suites, run locally against `python -m http.server` with Playwright 1.65.2 (CI pins 1.56.1 and runs its browser job only on manual dispatch, so CI has not run them):
  - `scripts/regression-browser.mjs`: 23 of 23 scenarios pass (Chromium).
  - `scripts/a11y-browser.mjs`: 11 of 11 pass (Chromium).
  - `scripts/test-redesign-browsers.mjs`: 19 of 19 pass: Chromium, Firefox and WebKit at 320, 390, 768, 1024 and 1440 px, plus dark mode, 195 px (a phone at 200% zoom), a short viewport and an offline reload in Chromium.
- Looked at in a browser at 1440 px and 375 px: Today, first-run dialog, Dictionary, term pages (system and non-system), Practice (one answered question), Progress, Explorer. Looked at as screenshots: Drawings tab, lesson at 195, 320 and 1440 px, Today at 195 px and in dark mode at 390 px, a term page in dark mode, Dictionary at 1024 px.

## What the browser suites changed

Tests that described the previous layout were rewritten, and new scenarios were added for the system figure on term pages, unique figure ids, the Explorer (selection, Escape, eight-stage sequence, study mode, keyboard), the lesson (wrong and right answer, keyboard), 44 px targets on phones, dark-mode text contrast and offline loading of `explorer.html` and `lesson.html`.

Two behaviours differ from before, and the tests now say so:

- The dictionary is an index with a preview. A process sequence (culvert, trench box) plays on the term page, not inside the dictionary.
- Duct bank no longer has the four-frame sequence. Its term pages link to the eight-stage build sequence in the Explorer.

One assertion was already out of date before this branch: the Quick 10 counter reads "4 of 10", the test expected "4/10".

Defects the suites found in this branch, all fixed:

- At 195 px the top bar, the bottom tabs, the Today title, a typed-answer field and long Russian words pushed the page sideways.
- At 195 px the lesson's Continue button ran off the screen; at 320 px its language switch was cut.
- Lesson step pegs were 26 px tall and the Listen button 36 px; both are 44 px now.
- In dark mode the "Expand diagram" button was light text on a light plate (1.12:1).
- At 1024 px the dictionary lost its preview pane; it now stays down to 901 px.
- The dictionary preview of the section figure had an empty band under the drawing.

## Not checked or not done

- No real phones, no screen readers, no manual keyboard pass beyond the automated Explorer and lesson paths.
- Dark mode: text contrast is checked automatically on the Explorer, the lesson and two term pages; the other screens were not reviewed one by one.
- The screenshots under `audit-logs/a11y/` and `audit-logs/second-pass/cross-browser/` are from earlier runs and show the previous layout; they were not regenerated.
- Only one system (Duct bank) has generated figures; the other 400 terms keep their small diagrams.
- Lesson progress is not saved and is not connected to the scheduler.
- Russian and Vietnamese part names and all engineering statements need review: see `DUCT_BANK_ENGINEERING_REVIEW.md`.
