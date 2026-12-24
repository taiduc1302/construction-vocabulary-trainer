# Technical Visualization Standard

## Core requirements

- Use cross-sections, plan views, longitudinal profiles, isometric/detail views or process diagrams according to the concept.
- Preserve a consistent material palette: soil, granular fill, concrete, asphalt, steel, pipe and water.
- Label only the studied component and the minimum context needed to understand it.
- Highlight the active component without making it appear to be the complete design.
- Use arrows for flow, sequence or movement.
- Show boundaries and layer relationships.
- Include an explicit caution that dimensions and details are generic unless verified against project documents.

## Reusable primitives

- Soil and excavation
- Bedding and granular layers
- Concrete envelope
- Round and rectangular pipe
- Conduit and cable
- Spacer and support hardware
- Backfill and compaction
- Pavement/restoration
- Direction and dimension arrows
- Callouts and component labels

## State rules

- Default: selected component, labels and reference layers visible.
- Component select: inspector updates; drawing highlight follows selection.
- Labels off: remove visible and ARIA answer-revealing labels; keep a component list.
- Layers off: hide non-selected optional layers, not the whole teaching context.
- Zoom: expand the visual without losing keyboard dismissal.
- Process: show only the current construction stage and preserve Back/Next controls.

## Engineering review status

Any schematic with uncertain dimensions or installation requirements must be labeled **Requires Expert Review**.
