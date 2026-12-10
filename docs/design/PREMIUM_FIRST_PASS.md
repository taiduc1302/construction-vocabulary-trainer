# Premium First Pass

> Historical record of the earlier "Professional Learning Workspace" pass. The interface that shipped is described in [FIELD_MANUAL.md](FIELD_MANUAL.md).

## Objective

Present a selectable design direction and one working educational vertical slice. This is not a claim that the entire vocabulary has been redesign or technically revalidated.

## Three concept directions

### A. Technical Atlas

- Reference-first composition
- Dense term context and a formal drawing column
- Best for estimators and engineering-heavy detail
- Tradeoff: can feel static if learning actions are not integrated
- Prototype: `docs/design/prototypes/technical-handbook.html`
- Screenshot: `audit-logs/second-pass/prototype-handbook-home.png`

### B. Professional Learning Workspace

- Next lesson, active pack and due terms in one workspace
- Balanced compact navigation and technical illustration
- Best general compromise for mixed professional roles
- Tradeoff: requires strong educational content to avoid becoming a dashboard
- Prototype: `docs/design/prototypes/learning-workspace.html`
- Screenshot: `audit-logs/second-pass/prototype-workspace-home.png`

### C. Visual Field Academy

- Large lesson stage and direct component identification
- Best for guided visual learning and mobile teaching
- Tradeoff: less efficient for reference lookup and estimating
- Prototype: `docs/design/prototypes/visual-academy.html`
- Screenshot: `audit-logs/second-pass/prototype-academy-home.png`

## Recommended base

**Professional Learning Workspace** is the recommended base: it preserves strong reference behavior while keeping the active learning action prominent. The Duct Bank Explorer can use the visual field-lesson language only where technical interaction justifies it.

## Working Duct Bank slice

The app integrates an interactive Duct Bank Explorer on `term.html?term=duct-bank`.

- Cross-section, plan and process views
- Component selection and inspector
- Labels, layers and zoom
- Construction sequence controls
- Russian/Vietnamese support
- Canonical term links
- Explicit generic-schematic caution

Evidence:

- Desktop: `audit-logs/premium-first-pass/duct-bank-desktop.png`
- Mobile: `audit-logs/premium-first-pass/duct-bank-mobile.png`
- 320 px: `audit-logs/premium-first-pass/duct-bank-narrow.png`

## Owner decision required

Choose A, B or C for the product base before broadening to Storm Drainage and Road Structure. This pass does not request or imply merge approval.
