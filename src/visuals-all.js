import {renderTermVisual as renderCoreVisual} from './visuals.js';
import {renderExtraVisual} from './visuals-extra.js';
import {renderChatVisual} from './visuals-chat.js';
import {renderLoadingVisual} from './visuals-loading.js';

// Terms nobody has drawn yet. The card says so in the learner's languages, and they get no picture question.
// After drawing a term, take its id out of this list.
const NOT_DRAWN=new Set(`
adjustable-manhole-frame airport-apron airside alternate-price anchor-grouting asphalt bank-cubic-metre bid-leveling bottom-of-excavation
box-culvert-joint budget-estimate butt-fusion-joint bypass-pumping cable-tray cable-trough carry-a-number cast-iron-casting
casting-grade-adjustment catch-basin-frame catch-basin-hood cctv-pipe-inspection cement-stabilized-base centerline-length cofferdam concrete
concrete-apron concrete-slab construction-gate construction-sequencing contaminated-soil copper-water-line core-footing corrugated-hdpe-pipe
crane-pad crushed-granular-base curb-inlet-casting decommissioning demolition detailed-excavation disposal dock-apron dock-ramp
double-counting dropped-footing ductile-iron-casting ductile-iron-pipe electrofusion-coupling elevator-pit erosion-control escalation
exclusion flange-adaptor gantt-schedule general-contractor grade-beam haul-distance hdpe-pipe headstand-road heavy-duty-pavement
historical-pricing imported-fill inclusion interceptor locking-manhole-cover loose-cubic-metre manhole-riser-ring manhole-sump
marking-removal mechanical-excavation mechanical-joint mobilization mud-slab non-reinforced-concrete-pipe open-cut-pipe-installation
pavement pavement-joint pavement-restoration pcc-pavement permanent-pavement-marking pipe-air-test pipe-alignment pipe-barrel
pipe-cut-length pipe-cutting pipe-deflection-test pipe-embedment pipe-flange pipe-flushing pipe-gradient pipe-isolation
pipe-joint-deflection pipe-joint-testing pipe-laser-level pipe-leakage-test pipe-lowering pipe-nominal-diameter pipe-plugging pipe-section
pipe-stringing pipe-thrust-restraint plug-number precast-box-culvert precast-catch-basin precast-concrete precast-joint-sealant
precast-junction-box precast-lifting-anchor precast-lifting-clutch precast-utility-vault precast-wingwall prequalification pressure-pipe
price-validity pump-station pvc-drain-pipe pvc-sdr35 qualification reinforced-concrete-pipe restrained-joint rfeoi sanitary-pump-station
schedule-driver scope-gap secant-pile-wall select-backfill shotcrete shutdown-window side-inlet-casting slab-preparation soil-stabilization
split-level standby-time statement-of-qualifications subcontractor subcontractor-quote sump-pit swell-factor temporary-access-road
temporary-fencing temporary-pavement-marking temporary-works tipping-fee trench-drain-grate truck-cycle-time trucking underground-parkade
underpinning unsuitable-material utility-casting utility-chamber valve-chamber vented-manhole-cover ventilation-duct watermain-disinfection
watertight-manhole-cover
`.trim().split(/\s+/));
export const notDrawnIds=[...NOT_DRAWN];
export function hasOwnDrawing(term){return !NOT_DRAWN.has(term.id)}

// The classes are those of the translations: the stylesheet hides the languages the learner did not choose.
const NO_DRAWING_YET=`<figure class="technical-visual no-drawing"><p lang="en">No drawing yet</p><p class="translation-ru" lang="ru">Рисунка пока нет</p><p class="translation-uk" lang="uk">Малюнка поки немає</p><p class="translation-vi" lang="vi">Chưa có hình vẽ</p></figure>`;

function hideQuizLabels(html){
  return html
    .replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi,'')
    .replace(/aria-label="[^"]*"/gi,'aria-label="Construction vocabulary diagram"')
    .replace(/<figcaption>[\s\S]*?<\/figcaption>/i,'<figcaption>Identify the construction term shown.</figcaption>');
}

export function renderTermVisual(term,{quiz=false}={}){
  if(!hasOwnDrawing(term))return NO_DRAWING_YET;
  const html=renderChatVisual(term)||renderLoadingVisual(term)||renderExtraVisual(term)||renderCoreVisual(term);
  return quiz?hideQuizLabels(html):html;
}
