# Before / First pass / Second pass

> Historical record of the earlier "Professional Learning Workspace" pass. The interface that shipped is described in [FIELD_MANUAL.md](FIELD_MANUAL.md).

## Sources

All comparison evidence was captured with Chromium at 1440x900 and mobile viewport sizes where noted.

| State | Evidence |
|---|---|
| Original `main` | `audit-logs/second-pass/baseline-home.png` |
| PR #41 first pass | `audit-logs/second-pass/first-pr41-home.png` |
| Second-pass improved workspace | `audit-logs/second-pass/current-home-320.png` and key current views below |

## Three visual concepts

The second pass compared three genuinely different HTML/CSS prototypes:

- `prototypes/technical-handbook.html`
- `prototypes/learning-workspace.html`
- `prototypes/visual-academy.html`

Screenshots:

- `audit-logs/second-pass/prototype-handbook-home.png`
- `audit-logs/second-pass/prototype-workspace-home.png`
- `audit-logs/second-pass/prototype-academy-home.png`

**Selected direction:** Professional Learning Workspace. It keeps the next action, active pack, due terms and practice in one professional surface while preserving the field-reference depth of construction training.

## Improved product views

- Dictionary: `current-dictionary-desktop.png`
- Practice: `current-practice-desktop.png`
- Term detail: `current-term-320.png`

## QA evidence

- Cross-browser results: `audit-logs/second-pass/cross-browser/results.json`
- Chromium dark: `chromium-dark-home-390.png`, `chromium-dark-dictionary-390.png`, `chromium-dark-practice-390.png`
- 200% reflow: `chromium-200-percent-home-390.png`
