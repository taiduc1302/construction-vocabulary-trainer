# Premium Quality Acceptance Criteria

No product area may be approved solely by a passing test suite.

## Visual Design

- Professional product identity is recognizable across Today, Dictionary, Term Explorer and Practice.
- Type, spacing and surface hierarchy remain legible at 320, 390, 768, 1024 and 1440 px.
- Evidence: Chromium screenshots and independent visual review.

## UX

- The next action is clear on Today.
- Dictionary search and term navigation preserve user position.
- Practice has one primary action and predictable feedback.
- Evidence: browser interactions and completed sessions.

## Technical Accuracy

- Canonical IDs exist and resolve.
- Schematics are labeled as typical/educational when project details are not provided.
- No sizes or normative requirements are invented.
- Evidence: reviewed content and source links.

## Illustration Quality

- Components are geometrically coherent and readable.
- Labels, material colors and arrows are consistent.
- Mobile rendering remains legible.
- Evidence: screenshots and expert review when uncertain.

## Interactive Experience

- Selection, view switching, layer and label controls and zoom are keyboard usable.
- Process steps have predictable Back/Next behavior.
- Evidence: real browser interactions in Chromium/Firefox/WebKit.

## Educational Quality

- Content explains function, context, sequence and estimator/field implications.
- Distractors represent plausible misunderstandings.
- Evidence: curriculum review and scenario testing.

## Accessibility

- No WCAG-critical keyboard, contrast or semantics regressions.
- Touch targets and 200% reflow remain usable.
- Evidence: automated browser suite and documented manual limits.

## Performance and Reliability

- Static app remains offline compatible.
- No learning engine or progress regression.
- Evidence: npm tests, validation and browser PWA reload.

## Critical gate

If Technical Accuracy or Illustration Quality is not approved, the whole module remains **Requires Expert Review**.
