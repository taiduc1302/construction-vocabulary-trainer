# UI/UX Audit

> Historical record of the earlier "Professional Learning Workspace" pass. The interface that shipped is described in [FIELD_MANUAL.md](FIELD_MANUAL.md).

## Scope

Audited the current worktree against `main`, repository instructions, the five-tab public learner flow, term detail page, dictionary, practice, drawing challenges, onboarding, progress, PWA behavior and existing accessibility contracts.

## Confirmed before redesign

- The Today page led with a generic welcome banner rather than a personalized next action.
- Equal-weight cards and repeated green controls made the primary learning action difficult to locate.
- Dense dictionary cards showed too much content before the learner could scan terms.
- Desktop used a wide single-column prototype layout instead of persistent navigation.
- Mobile navigation appeared as a toolbar; the visual hierarchy was not strongly product-specific.
- Emoji and text symbols appeared beside controls instead of a consistent icon system.
- Learning packs and long-term exploration competed with the immediate learning workspace.
- Term details were visually sparse relative to their technical diagrams.
- CSS overrides across styles, UX, public, dark and term-page layers made state behavior difficult to maintain.

## Source of truth

The audit used the local application, `README.md`, `AI_INSTRUCTIONS.md`, existing QA documents and real Chromium screenshots at 1440, 768, 390 and 320 px. The code and learning engine remain local-first and PWA-based.

## Evidence

Screenshots are retained in `audit-logs/`:

- `final-home-desktop.png`
- `final-home-mobile.png`
- `final-home-narrow.png`
- `final-dictionary-desktop.png`
- `final-dictionary-narrow.png`
- `final-practice-desktop.png`
- `final-practice-narrow.png`
- `final-term-mobile.png`

## Remaining verification

- Firefox and WebKit were not available in the first pass.
- Physical iPhone and Android, VoiceOver, TalkBack and external screen-reader compatibility require manual device QA.
- Browser runtime plugin integration was unavailable; Chromium evidence was produced through Playwright.

## Second-pass corrections

- Restored Listen and Open term page actions in the dictionary.
- Added a dedicated learning-pack catalogue and support for using or starting every pack.
- Replaced the large welcome banner with a next-action, active-pack, daily-goal and due-review workspace.
- Added desktop split-view dictionary preview and mobile full-term navigation.
- Made compact cards suppress visual sequences and long supporting content.
- Added practice-session progress and diagram expansion with Escape dismissal.
- Added regression source contracts and Chromium/Firefox/WebKit browser runners.
