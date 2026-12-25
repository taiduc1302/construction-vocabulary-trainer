import {renderTermVisual as renderCoreVisual} from './visuals.js';
import {renderExtraVisual} from './visuals-extra.js';
import {renderChatVisual} from './visuals-chat.js';
import {renderLoadingVisual} from './visuals-loading.js';

// Terms whose drawing is a stand-in: several terms share it, so it does not show the term.
// They get no picture question and no caption. After redrawing a term, take its id out of this list.
const STAND_INS=new Set(`
adjustable-manhole-frame airport-apron airside alternate-price anchor-grouting asphalt bank-cubic-metre bearing-elevation bid-leveling
bottom-of-excavation box-culvert-joint budget-estimate butt-fusion butt-fusion-joint bypass-pumping cable-tray cable-trough carry-a-number
cast-iron-casting casting-grade-adjustment catch-basin-frame catch-basin-hood cctv-pipe-inspection cement-stabilized-base centerline-length cofferdam
combination-inlet concrete concrete-apron concrete-slab construction-gate construction-sequencing contaminated-soil copper-water-line core-footing
corrugated-hdpe-pipe crane-pad crushed-granular-base curb-inlet-casting decommissioning demolition detailed-excavation disposal dock-apron dock-ramp
double-counting dowel-bar dropped-footing ductile-iron-casting ductile-iron-pipe electrofusion-coupling elevation elevator-pit erosion-control
escalation excavation-ramp excavation-sloping exclusion final-backfill flange-adaptor footing gantt-schedule general-contractor grade grade-beam
gravity-pipe groundwater haul-distance hdpe-pipe headstand-road heavy-duty-pavement historical-pricing horizontal-directional-drilling
hydrostatic-pressure-test imported-fill inclusion initial-backfill interceptor lagging locking-manhole-cover loose-cubic-metre manhole-frame-and-cover
manhole-riser-ring manhole-sump marking-removal mat-foundation mechanical-excavation mechanical-joint mobilization mud-slab
non-reinforced-concrete-pipe open-cut-pipe-installation over-excavation pad-footing pavement pavement-joint pavement-restoration pavement-structure
pcc-pavement permanent-pavement-marking pipe pipe-air-test pipe-alignment pipe-barrel pipe-cut-length pipe-cutting pipe-deflection-test pipe-embedment
pipe-flange pipe-flushing pipe-gradient pipe-isolation pipe-jacking pipe-joint-deflection pipe-joint-testing pipe-laser-level pipe-leakage-test
pipe-lowering pipe-nominal-diameter pipe-plugging pipe-section pipe-stringing pipe-thrust-restraint pipe-trench-shoring pipe-zone plug-number
precast-box-culvert precast-catch-basin precast-concrete precast-headwall precast-joint-sealant precast-junction-box precast-lifting-anchor
precast-lifting-clutch precast-manhole precast-utility-vault precast-wingwall prequalification pressure-pipe price-validity pump-station push-on-joint
pvc-drain-pipe pvc-sdr28 pvc-sdr35 qualification raker reinforced-concrete-pipe restrained-joint rfeoi rim-elevation sanitary-pump-station
schedule-driver scope-gap secant-pile-wall select-backfill sheet-pile shotcrete shutdown-window side-inlet-casting slab-on-grade slab-preparation
slope-ratio soil-stabilization soldier-pile split-level standby-time statement-of-qualifications stockpile strip-footing strut subcontractor
subcontractor-quote sump-pit sump-pumping surcharge-load swell-factor temporary-access-road temporary-detour temporary-fencing
temporary-pavement-marking temporary-works tieback-anchor tipping-fee trench-drain-grate truck-cycle-time trucking underground-parkade underpinning
unsuitable-material utility-casting utility-chamber utility-conflict valve-chamber vented-manhole-cover ventilation-duct waler watermain-disinfection
watertight-manhole-cover wet-well working-space zone-of-influence
`.trim().split(/\s+/));
export const standInIds=[...STAND_INS];
export function hasOwnDrawing(term){return !STAND_INS.has(term.id)}

const STAND_IN_NOTE='Placeholder drawing shared by several terms. It does not show this term; use the definition.';
function labelStandIn(html){
  return html
    .replace(/aria-label="[^"]*"/i,`aria-label="${STAND_IN_NOTE}"`)
    .replace(/<figcaption>[\s\S]*?<\/figcaption>/i,`<figcaption>${STAND_IN_NOTE}</figcaption>`);
}

function hideQuizLabels(html){
  return html
    .replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi,'')
    .replace(/aria-label="[^"]*"/gi,'aria-label="Construction vocabulary diagram"')
    .replace(/<figcaption>[\s\S]*?<\/figcaption>/i,'<figcaption>Identify the construction term shown.</figcaption>');
}

export function renderTermVisual(term,{quiz=false}={}){
  const html=renderChatVisual(term)||renderLoadingVisual(term)||renderExtraVisual(term)||renderCoreVisual(term);
  if(quiz)return hideQuizLabels(html);
  return hasOwnDrawing(term)?html:labelStandIn(html);
}
