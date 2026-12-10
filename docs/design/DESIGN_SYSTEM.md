# Design System

> Historical record of the earlier "Professional Learning Workspace" pass. The interface that shipped is described in [FIELD_MANUAL.md](FIELD_MANUAL.md).

## Direction

**Professional Learning Workspace** is the selected visual direction. It combines a persistent desktop rail, a compact mobile navigation bar, neutral surfaces and restrained construction green. Technical diagrams remain central and are not replaced by decorative artwork.

## Semantic tokens

| Role | Light | Dark | Purpose |
|---|---:|---:|---|
| Canvas | `#f3f5f6` | `#0d1517` | Page background |
| Surface | `#ffffff` | `#121d20` | Cards and panels |
| Surface soft | `#f7f9f9` | `#182427` | Secondary areas |
| Ink | `#17212b` | `#e9efed` | Primary text |
| Muted | `#667681` | `#9caaa6` | Supporting text |
| Line | `#dde5e8` | `#29383b` | Borders and dividers |
| Accent | `#176b52` | `#64b798` | Primary action and active state |
| Accent strong | `#115340` | `#b4dfcd` | Active text |
| Warm | `#c58a44` | `#c58a44` | Construction/field highlight |
| Danger | `#9b4545` | `#d68a8a` | Incorrect/error state |

## Typography

- Product: Segoe UI Variable / Segoe UI / system UI.
- Desktop h1: 1.18rem in the app shell.
- Today headline: clamp(1.75rem, 3.5vw, 2.65rem).
- Term headline: clamp(2.1rem, 5vw, 4.1rem).
- Body remains 1rem with restrained line height for technical reading.

## Spacing and radius

- Space units: 8, 12, 14, 16, 18, 20, 22, 24 px.
- Small controls: 10 px radius.
- Cards and panels: 16 px radius.
- Major workspace surfaces: 18-22 px radius.

## Components

- Persistent sidebar at desktop widths and fixed bottom navigation on mobile.
- Primary action is a filled industrial-green button.
- Secondary actions use bordered neutral surfaces.
- Cards use neutral borders, subtle shadow and concise status text.
- Dictionary cards use compact scanning metadata, category, status and large technical visual.
- Practice uses one question panel, large answer targets and an inserted feedback/Next state.
- Term details use a large visual, identity header and right rail for language/field notes.
- Loading, error, empty, disabled and focus states use semantic borders and live regions.

## Icons

Navigation uses inline SVG strokes for Today, Practice, Dictionary, Drawings and Progress. The app avoids decorative emoji and random text symbols as interface icons.

## Accessibility

- 44 px minimum mobile targets.
- Visible keyboard focus with 3 px outline.
- Forced-colors outlines for selected and correct/incorrect states.
- Dark-mode token roles.
- Reduced-motion fallbacks.
- Safe-area bottom padding.
- Semantic tab, status, dialog and live-region behavior retained.
