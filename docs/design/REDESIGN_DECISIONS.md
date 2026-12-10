# Redesign Decisions

## Concepts evaluated

### A. Modern Technical Handbook

Strong editorial hierarchy and dense reference behavior, but initially too close to a static handbook. It would make practice less immediate.

### B. Professional Learning Workspace

Selected. It gives the learner one clear primary action, persistent navigation and a compact right-side daily goal. Technical illustrations remain visible without turning the page into a dashboard.

### C. Visual Construction Academy

Most engaging for demonstrations, but risks feeling more promotional or game-like than necessary for estimators and field professionals.

## Implementation choice

The selected workspace is implemented as a semantic token layer in `src/redesign.css`, preserving existing learning, search and PWA code. Desktop uses a fixed left rail; mobile retains five fixed bottom tabs. Today is a personal workspace, not a catalogue landing page.

## Learning hierarchy

1. Continue learning / Start Smart 10.
2. Active learning path.
3. Daily goal and due progress.
4. Work-term capture and My Words.
5. Supporting vocabulary, drawing and progress modes.

The full learning-pack catalog is intentionally de-emphasized from Today and remains reachable through the learning-path and existing public profile flows.

## Reference provenance

The design reference library was checked in read-only mode. The implementation does not copy upstream artwork or protected UI. The selected reusable principles came from original/local component patterns and reviewed MIT-licensed evidence:

- Semantic tokens and theme roles.
- Compact navigation and decision-first layout.
- Explicit status and actionable components.
- Narrow-screen reflow and visible keyboard focus.

Library: `taiduc1302/design-reference-library`

The original upstream repositories in its catalog were identified but no source code or artwork was transplanted.
