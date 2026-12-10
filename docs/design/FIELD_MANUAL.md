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
- Looked at in a browser at 1440 px and 375 px: Today, first-run dialog, Dictionary, term pages (system and non-system), Practice (one answered question), Progress, Explorer. No horizontal overflow; no console errors on Today, Drawings, Dictionary, a term page and the Explorer.
- Looked at as screenshots at 1440 px only: Drawings tab and lesson step 3.

## Not checked or not done

- `npm run test:a11y-browser` and `npm run test:redesign-browser` (Playwright) were not run; they assert details of the previous layout and need updating.
- No real phones, no screen readers, no full keyboard pass.
- Dark mode follows the system setting through tokens but was not looked at screen by screen.
- Only one system (Duct bank) has generated figures; the other 400 terms keep their small diagrams.
- Lesson progress is not saved and is not connected to the scheduler.
- Russian and Vietnamese part names and all engineering statements need review: see `DUCT_BANK_ENGINEERING_REVIEW.md`.
