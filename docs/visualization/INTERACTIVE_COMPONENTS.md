# Interactive Engineering Components

## Engineering Explorer contract

Reusable inputs:

- Canonical terms array.
- Module ID.
- Default selected term.
- Supported views.
- Visible layers.
- Labels state.
- Process steps.

Reusable behavior:

- Click or keyboard-select a drawing component.
- Update the selected term definition and multilingual support.
- Switch cross-section, plan and process views.
- Toggle labels, layers and zoom.
- Move through construction stages.
- Link to canonical term pages.
- Keep a visible project-detail caution.
- Avoid answer leakage in quiz contexts.

## Duct Bank implementation

The first implementation uses inline SVG and DOM controls in `src/engineering-explorer.js` with visual styles in `src/engineering-explorer.css`. It is integrated into `term.html?term=duct-bank`.

It uses canonical IDs:

- `duct-bank`
- `trench`
- `bedding`
- `conduit`
- `duct-coupling`
- `base-spacer`
- `intermediate-interlock-spacer`
- `concrete-encasement`
- `backfill`
- `pavement-restoration`
