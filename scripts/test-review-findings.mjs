import assert from 'node:assert/strict';
import fs from 'node:fs';
// Review findings that were still true in the code: one block each.
const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const json=path=>JSON.parse(read(path));

// The browser may refuse to give access to site data at all.
Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('SecurityError')}});
const {isIos}=await import('../src/onboarding.js');
const {copyText}=await import('../src/clipboard.js');
const {loadInbox,saveInbox,addInboxTerms,removeInboxTerm,termsNotInInbox,VOCAB_INBOX_LIMIT}=await import('../src/vocab-inbox.js');
const {loadProfile,loadPersonalFocus}=await import('../src/learner-profile.js');
const {loadActiveSession}=await import('../src/active-session.js');
const {hasPreImportSnapshot}=await import('../src/progress-backup.js');
const {findExactVocabularyTerm,searchVocabulary}=await import('../src/term-search.js');
const {typedAnswerMatches,distractorPool,termOptions,mergeTermMetadata,drawingLabelTerms}=await import('../src/practice-engine.js');
assert.deepEqual(loadInbox(),[]);
assert.deepEqual(saveInbox([{term:'crew'}]).map(item=>item.term),['crew']);
assert.equal(loadProfile(),null);
assert.deepEqual(loadPersonalFocus().terms,[]);
assert.equal(loadActiveSession([]),null);
assert.equal(hasPreImportSnapshot(),false);

// An iPad that calls itself a Mac still gets the install help; a real Mac does not.
const mac='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
assert.equal(isIos({userAgent:mac,maxTouchPoints:5}),true);
assert.equal(isIos({userAgent:mac,maxTouchPoints:0}),false);
assert.equal(isIos({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',maxTouchPoints:5}),true);
assert.equal(isIos({userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',maxTouchPoints:10}),false);

// Copy: a refused clipboard write falls back to the textarea, and a total failure is reported.
const refused={clipboard:{writeText:async()=>{throw new Error('NotAllowedError')}}};
let copiedText='';
const page=works=>({body:{appendChild(){}},createElement:()=>({style:{},setAttribute(){},select(){copiedText=this.value},remove(){}}),execCommand:()=>works});
assert.equal(await copyText('duct bank',{nav:refused,doc:page(true)}),true);
assert.equal(copiedText,'duct bank');
assert.equal(await copyText('duct bank',{nav:refused,doc:page(false)}),false);
assert.equal(await copyText('duct bank',{nav:{clipboard:{writeText:async()=>{}}},doc:null}),true);

// BOE is taught as a drawing label, and copying a label shown in the question is not an answer.
const metadata=json('data/term-meta.json');
const terms=mergeTermMetadata([...json('data/terms.json'),...json('data/terms-expansion.json')],metadata);
const byId=id=>terms.find(term=>term.id===id);
assert.ok(drawingLabelTerms(terms).some(term=>term.id==='bottom-of-excavation'));
assert.equal(typedAnswerMatches('BOE',byId('bottom-of-excavation'),'drawing-label'),false);
assert.equal(typedAnswerMatches('bottom of excavation',byId('bottom-of-excavation'),'drawing-label'),true);
assert.equal(typedAnswerMatches('CGB',byId('crushed-granular-base'),'drawing-label'),false);
assert.equal(typedAnswerMatches('CGB',byId('crushed-granular-base'),'definition'),true);

// A term that means nearly the same is never offered as a wrong option.
for(const [id,other] of [['pavement','pavement-structure'],['pavement-structure','pavement']]){
  const wrong=distractorPool(byId(id),terms).map(term=>term.id);
  assert.ok(!wrong.includes(other)&&!wrong.includes(id),`${id} must not compete with ${other}`);
  assert.ok(wrong.length>500,'enough other options remain');
}
// The same holds for "Similar terms" and drawing labels, for every term and whatever the shuffle puts first.
const appSource=read('src/app.js');
const pairs=[...appSource.match(/const confusablePairs=\[([\s\S]*?)\n\];/)[1].matchAll(/\['([a-z-]+)','([a-z-]+)'\]/g)].map(match=>[byId(match[1]),byId(match[2])]);
assert.ok(pairs.length>20&&pairs.flat().every(Boolean),'every compared pair has cards');
const labelled=drawingLabelTerms(terms);
const questions=[...pairs.flatMap(([a,b])=>[[a,{compareWith:b}],[b,{compareWith:a}]]),...labelled.map(term=>[term,{candidates:labelled}])];
for(const [target,options] of questions){
  const allowed=new Set(distractorPool(target,terms).map(term=>term.term));
  const relatedFirst=list=>[...list].sort((a,b)=>allowed.has(a.term)-allowed.has(b.term));
  const [answer,...wrong]=termOptions(target,terms,{...options,order:relatedFirst});
  assert.equal(answer,target.term);
  assert.equal(wrong.length,3,`${target.id} has four options`);
  if(options.compareWith)assert.equal(wrong.shift(),options.compareWith.term,'the compared term is always offered');
  for(const name of wrong)assert.ok(allowed.has(name),`${target.id}: the related term ${name} is offered as a wrong option`);
}
assert.ok(!distractorPool(byId('catch-basin'),terms).some(term=>term.id==='precast-catch-basin'));
assert.equal((appSource.match(/termOptions\(target,terms,/g)||[]).length,2,'both modes build their options this way');
assert.doesNotMatch(appSource,/fallback=shuffle\(terms/,'no mode fills up from the unfiltered list');

// "plug" alone is not the pricing term; the learner chooses among the plugs.
assert.equal(findExactVocabularyTerm(terms,'plug'),null);
const plugs=searchVocabulary(terms,'plug',{limit:5}).map(item=>item.term.id);
assert.ok(plugs.includes('plug-number')&&plugs.includes('pipe-plug'),`choices for plug: ${plugs}`);
// A translation shared by two cards is a choice as well.
const shared=[{id:'a',term:'base course',translation_ru:['основание']},{id:'b',term:'granular base',translation_ru:['основание'],aliases_en:['base']}];
assert.equal(findExactVocabularyTerm(shared,'основание'),null);
assert.equal(findExactVocabularyTerm(shared,'base').id,'b');

// Matching does not depend on the language of the device (Turkish turns INVERT into ınvert).
const original=String.prototype.toLocaleLowerCase;
String.prototype.toLocaleLowerCase=function(){return original.call(this,'tr')};
assert.equal(findExactVocabularyTerm([{id:'invert',term:'invert'}],'INVERT')?.id,'invert');
assert.deepEqual(removeInboxTerm([{term:'INVERT'}],'invert'),[]);
String.prototype.toLocaleLowerCase=original;

// A full inbox keeps what fits and gives the rest back.
const nearlyFull=addInboxTerms([],Array.from({length:VOCAB_INBOX_LIMIT-1},(_,i)=>`term ${i}`).join(','));
const full=addInboxTerms(nearlyFull,'crew, survey, risk');
assert.equal(full.length,VOCAB_INBOX_LIMIT);
assert.deepEqual(termsNotInInbox(full,['crew','survey','risk']),['survey','risk']);

const ui=read('src/ui-enhancements.js');
assert.match(ui,/addEventListener\('trainer-ready'/,'shortcuts wait for the data however long it takes');
assert.doesNotMatch(ui,/attempts</,'no time limit on a slow connection');
assert.doesNotMatch(ui+read('index.html').match(/<button id="toggleCardDensity"[^>]*>/)[0],/aria-pressed/,'a button that changes its name has no pressed state');
assert.match(read('src/public-mode.js'),/No matching term in the library/,'an empty search says so');

// Three drawings showed another thing: a triangle for a curb, a trailer for a fifth wheel, a forklift for a pallet jack.
const {renderTermVisual}=await import('../src/visuals-all.js');
const drawing=id=>renderTermVisual(byId(id),{quiz:true});
const rects=(id,kind)=>[...drawing(id).matchAll(new RegExp(`<rect class="${kind}" x="([\\d.]+)" y="([\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`,'g'))].map(m=>({x:+m[1],y:+m[2],w:+m[3],h:+m[4]}));
const circles=(id,kind)=>[...drawing(id).matchAll(new RegExp(`<circle class="${kind}" cx="([\\d.]+)" cy="([\\d.]+)" r="([\\d.]+)"`,'g'))].map(m=>({x:+m[1],y:+m[2],r:+m[3]}));
{
  const [curb]=rects('kerb','tv-layer-highlight'),[road]=rects('kerb','tv-layer-asphalt'),[walk]=rects('kerb','tv-concrete');
  assert.ok(curb,'the curb is an upright block');
  assert.ok(road.x+road.w===curb.x&&walk.x===curb.x+curb.w,'it stands between road and sidewalk');
  assert.ok(curb.y<road.y&&walk.y===curb.y,'it rises above the road, level with the sidewalk');
  const plate=drawing('fifth-wheel').match(/<path class="tv-layer-highlight" d="M(\d+) (\d+)h(\d+)/)?.slice(1).map(Number);
  assert.ok(plate,'the plate is highlighted');
  const drive=circles('fifth-wheel','tv-wheel').slice(1),[trailer]=rects('fifth-wheel','tv-fill-layer');
  assert.ok(drive.length===2&&drive.every(wheel=>wheel.x>plate[0]&&wheel.x<plate[0]+plate[2]),'the plate lies over the drive wheels of the tractor');
  assert.ok(trailer.y+trailer.h<plate[1],'the trailer is above it');
  const [forks]=rects('pallet-jack','tv-layer-highlight'),[load]=rects('pallet-jack','tv-fill-layer');
  assert.ok(forks.x<load.x&&forks.w>load.w&&forks.y>load.y+load.h,'the forks reach under the whole load');
  assert.match(drawing('pallet-jack'),/tv-person/,'a person walks with it');
}

// Eight drawings missed the part that makes the term, or showed it in the wrong place.
{
  const [bank]=rects('pvc-db2','tv-concrete'),ducts=circles('pvc-db2','tv-layer-highlight');
  assert.equal(ducts.length,6);
  for(const {x,y,r} of ducts)assert.ok(x-r>bank.x&&x+r<bank.x+bank.w&&y-r>bank.y&&y+r<bank.y+bank.h,'every duct lies inside the concrete');
  const [road]=rects('concrete-driveway','tv-road');
  const driveway=+drawing('concrete-driveway').match(/<path class="tv-layer-highlight" d="M\d+ (\d+)/)[1];
  assert.ok(driveway>=road.y+road.h,'the driveway ends at the curb');
  const [bed]=rects('dock-board','tv-fill-layer'),[dock]=rects('dock-board','tv-concrete');
  const board=drawing('dock-board').match(/<path class="tv-layer-highlight" d="M(\d+) (\d+)L\d+ \d+H\d+L(\d+) /).slice(1).map(Number);
  assert.ok(board[0]<bed.x+bed.w&&bed.x+bed.w<dock.x&&board[2]>dock.x&&board[1]===dock.y&&bed.y===dock.y,'the board bridges the gap from trailer to dock');
  const [thick]=circles('pvc-sdr28','tv-layer-highlight'),[thin]=circles('pvc-sdr28','tv-pipe'),bores=circles('pvc-sdr28','tv-cut');
  assert.equal(thick.r,thin.r,'same outside diameter');
  // Both walls are drawn 6 times thicker than the ratio gives.
  assert.deepEqual([thick.r-bores[0].r,thin.r-bores[1].r].map(wall=>Math.round(12*thick.r/wall)),[28,35]);
  const [left,right]=rects('pipe-trench-shoring','tv-steel'),braces=rects('pipe-trench-shoring','tv-layer-highlight');
  assert.ok(braces.length===2&&braces.every(brace=>brace.x===left.x+left.w&&brace.x+brace.w===right.x),'braces reach from wall to wall');
  const [wall]=rects('precast-headwall','tv-layer-highlight'),[pipe]=circles('precast-headwall','tv-pipe-ring');
  assert.ok(pipe.x-pipe.r>wall.x&&pipe.x+pipe.r<wall.x+wall.w&&pipe.y-pipe.r>wall.y,'one pipe opening in a wall, not a box frame');
  assert.equal(rects('manhole-frame-and-cover','tv-layer-highlight').length,1,'the cover is drawn');
  assert.equal((drawing('manhole-frame-and-cover').match(/<path class="tv-steel"/g)||[]).length,2,'and the frame on both sides of it');
  assert.equal(rects('temporary-detour','tv-removed').length,1,'the closed road is drawn');
  assert.ok((drawing('temporary-detour').match(/class="tv-arrow"/g)||[]).length>=2,'arrows follow the detour');
}

// SDR is a dimension ratio: outside diameter divided by wall thickness.
for(const [id,ratio] of [['pvc-sdr28',28],['pvc-sdr35',35]])assert.match(byId(id).definition_en,new RegExp(`standard dimension ratio of ${ratio} \\(outside diameter divided by wall thickness\\)`));

// The card teaches the Canadian spelling and still finds the British one. The id stays: progress is stored under it.
assert.equal(byId('kerb').term,'curb');
assert.ok(byId('kerb').example_en.includes('curb')&&!/kerb/i.test(byId('kerb').example_en+byId('kerb').visual));
for(const word of ['curb','kerb','curbs'])assert.equal(findExactVocabularyTerm(terms,word)?.id,'kerb');

// The Russian and Ukrainian word for the underside of a foundation is not the name of a footing.
for(const id of ['footing','strip-footing','pad-footing','dropped-footing','stem-wall']){
  const card=byId(id),names=[...card.translation_ru,...card.translation_uk].filter(name=>!/(?:отметк|позначк)\S* (?:подошвы|підошви)/.test(name));
  assert.ok(names.length>=2&&names.every(name=>!/подошв|підошв/i.test(name)),`${id}: ${names}`);
  assert.doesNotMatch(card.explanation_ru+card.explanation_uk,/^(?:Фундаментная подошва|Підошва)|бетонн\S+ (?:подошва|підошва)|над (?:подошвой|підошвою)/,id);
}

// A grade ring is counted, it is not part of an elevation. The fill question needs the singular.
assert.match(byId('precast-grade-ring').example_en,/^Count every precast grade ring needed to bring the manhole frame to the final road elevation\.$/);

// The rings adjust the frame ("регулировочные"); they are not adjustable themselves.
assert.match(byId('manhole-frame').explanation_ru,/регулировочные кольца/);

// Twelve terms showed a stand-in, some of them the opposite: an open trench for the two methods that need none,
// an empty cut for a braced wall and for a load at its edge, a width for a level.
{
  const {hasOwnDrawing}=await import('../src/visuals-all.js');
  const path=(id,kind)=>[...drawing(id).matchAll(new RegExp(`<path class="${kind}" d="([^"]+)"`,'g'))].map(m=>m[1].match(/-?[\d.]+/g).map(Number));
  const redrawn=['horizontal-directional-drilling','pipe-jacking','strut','surcharge-load','soldier-pile','excavation-sloping','zone-of-influence','hydrostatic-pressure-test','bearing-elevation','footing','push-on-joint','combination-inlet'];
  assert.deepEqual(redrawn.filter(id=>!hasOwnDrawing(byId(id))),[],'these terms have a drawing of their own');

  // Trenchless: the road between the pits is whole, and the pipe passes below both pits or straight out of the first.
  for(const id of ['horizontal-directional-drilling','pipe-jacking']){
    const [road]=rects(id,'tv-road'),pits=rects(id,'tv-cut');
    assert.equal(pits.length,2,`${id}: a pit at each end`);
    assert.ok(pits[0].x+pits[0].w<road.x&&road.x+road.w<pits[1].x,`${id}: no cut under the road`);
  }
  const bore=drawing('horizontal-directional-drilling').match(/d="M(\d+) (\d+)C\d+ (\d+) \d+ (\d+) (\d+) (\d+)" fill="none"/).slice(1).map(Number);
  const [entry,exit]=rects('horizontal-directional-drilling','tv-cut');
  assert.ok(bore[0]>entry.x&&bore[0]<entry.x+entry.w&&bore[4]>exit.x&&bore[4]<exit.x+exit.w,'the bore runs from pit to pit');
  assert.ok((bore[1]+3*bore[2]+3*bore[3]+bore[5])/8>entry.y+entry.h+20,'and curves down below them');
  const [launch]=rects('pipe-jacking','tv-cut'),pushed=rects('pipe-jacking','tv-layer-highlight'),[jack]=rects('pipe-jacking','tv-machine');
  assert.ok(jack.x>=launch.x&&jack.x+jack.w<pushed[0].x&&pushed[0].x<launch.x+launch.w,'the jack in the pit is behind the pipe');
  assert.ok(pushed.length>1&&pushed.every(pipe=>pipe.y===pushed[0].y),'pipe after pipe in a straight line');

  // Shored and sloped excavations.
  const [west,east]=rects('strut','tv-steel'),braces=rects('strut','tv-layer-highlight');
  assert.ok(braces.length===1&&braces[0].x===west.x+west.w&&braces[0].x+braces[0].w===east.x,'the strut reaches from wall to wall');
  const [shoring]=rects('surcharge-load','tv-steel'),[machine]=rects('surcharge-load','tv-machine'),[spread]=path('surcharge-load','tv-layer-highlight');
  assert.ok(machine.x+machine.w<shoring.x&&machine.y+machine.h<spread[1],'the machine stands on the ground behind the wall');
  assert.ok(spread.includes(shoring.x),'its load reaches the wall');
  const piles=rects('soldier-pile','tv-layer-highlight'),boards=rects('soldier-pile','tv-fill-layer');
  assert.ok(piles.length>=3&&new Set(piles.slice(1).map((pile,i)=>pile.x-piles[i].x)).size===1,'piles at equal intervals');
  assert.ok(piles.every(pile=>pile.y+pile.h>Math.max(...boards.map(board=>board.y+board.h))+15),'they go deeper than the excavation');
  const [topX,topY,toeX,toeY]=path('excavation-sloping','tv-cut')[0];
  assert.ok(toeX-topX>=toeY-topY,'the face is laid back 1H:1V or flatter');
  assert.equal(path('excavation-sloping','tv-cut-line').length,1,'next to the vertical faces it replaces');

  // Foundations: the wide base, the level under it and the soil that carries it.
  const [wall]=rects('footing','tv-concrete'),[base]=rects('footing','tv-layer-highlight');
  assert.ok(base.x<wall.x&&base.x+base.w>wall.x+wall.w&&base.y===wall.y+wall.h,'the footing is wider than the wall on it');
  const [level]=rects('bearing-elevation','tv-layer-highlight'),bearing=rects('bearing-elevation','tv-concrete')[1];
  assert.ok(level.y===bearing.y+bearing.h&&level.x<bearing.x&&level.x+level.w>bearing.x+bearing.w,'the level line is the underside of the footing');
  assert.doesNotMatch(drawing('bearing-elevation'),/tv-dimension/,'a level, not a width');
  const support=rects('zone-of-influence','tv-concrete')[1],[dig]=rects('zone-of-influence','tv-cut'),zone=path('zone-of-influence','tv-layer-highlight')[0];
  assert.ok(zone[0]===support.x&&zone[1]===support.y+support.h&&zone[2]===support.x+support.w,'the zone starts under the footing');
  assert.ok(zone[2]+(dig.y+dig.h-zone[1])*(zone[3]-zone[2])/(zone[4]-zone[1])<dig.x,'the excavation stays outside it');

  // Pipes and inlets.
  const [main]=rects('hydrostatic-pressure-test','tv-pipe-water'),caps=rects('hydrostatic-pressure-test','tv-steel');
  assert.ok(caps.length===2&&caps[0].x+caps[0].w===main.x&&caps[1].x===main.x+main.w,'the filled main is closed at both ends');
  assert.ok(circles('hydrostatic-pressure-test','tv-pump').length===1&&circles('hydrostatic-pressure-test','tv-layer-highlight').length===1,'with a pump and a gauge');
  const spigot=rects('push-on-joint','tv-layer-highlight'),gasket=circles('push-on-joint','tv-dark');
  assert.ok(spigot.length===2&&gasket.length===2&&gasket.every(ring=>ring.x<spigot[0].x+spigot[0].w),'the spigot is inside the gasket');
  assert.equal(gasket[0].y+gasket[0].r,spigot[0].y,'which touches it');
  const bars=rects('combination-inlet','tv-layer-highlight'),[box]=rects('combination-inlet','tv-cut'),hood=bars.at(-1),grate=bars.slice(0,-1);
  assert.ok(grate.length>=3&&grate.every(bar=>bar.y===grate[0].y)&&hood.y+hood.h<=grate[0].y-15,'a grate and an opening in the curb above it');
  assert.ok(grate[0].x>=box.x&&hood.x+hood.w<=box.x+box.w+8,'both over one chamber');
}

// 185 terms showed a drawing of something else. Thirty got their own on 29 December; the rest say that there is none.
{
  const {hasOwnDrawing,renderTermVisual:card}=await import('../src/visuals-all.js');
  const nums=(id,kind)=>[...drawing(id).matchAll(new RegExp(`<path class="${kind}" d="([^"]+)"`,'g'))].map(m=>m[1].match(/-?[\d.]+/g).map(Number));
  const drawn=['groundwater','sump-pumping','stockpile','excavation-ramp','over-excavation','slope-ratio','working-space','sheet-pile','lagging','tieback-anchor','raker','waler','pipe','pipe-zone','initial-backfill','final-backfill','gravity-pipe','butt-fusion','utility-conflict','precast-manhole','rim-elevation','wet-well','grade','pavement-structure','dowel-bar','elevation','slab-on-grade','pad-footing','strip-footing','mat-foundation'];
  assert.deepEqual(drawn.filter(id=>!hasOwnDrawing(byId(id))),[],'these terms have a drawing of their own');

  // No picture at all is better than a wrong one: every interface language says it, and nothing foreign is left.
  for(const term of terms.filter(item=>!hasOwnDrawing(item))){
    const html=card(term);
    assert.doesNotMatch(html,/<svg|<figcaption/,`${term.id}: no foreign drawing`);
    for(const text of ['<p lang="en">No drawing yet</p>','<p class="translation-ru" lang="ru">Рисунка пока нет</p>','<p class="translation-uk" lang="uk">Малюнка поки немає</p>','<p class="translation-vi" lang="vi">Chưa có hình vẽ</p>'])assert.ok(html.includes(text),`${term.id}: ${text}`);
  }
  assert.match(read('src/term-page.js'),/hasOwnDrawing\(term\)\?'<button class="diagram-expand/,'nothing to expand without a drawing');

  // Excavation.
  const face=nums('slope-ratio','tv-ground')[0];
  assert.equal((face[3]-face[2])/(face[4]-face[1]),1.5,'the face drawn as 1.5H:1V has that slope');
  const [pump]=rects('sump-pumping','tv-pump'),floor=nums('sump-pumping','tv-cut')[0];
  assert.ok(pump.y>floor[3],'the pump stands below the floor of the excavation');
  const [deeper]=nums('over-excavation','tv-layer-highlight'),[design]=nums('over-excavation','tv-cut-line');
  assert.ok(deeper[1]===design[1]&&deeper[3]>design[1],'the extra depth starts at the design bottom');
  const [,form]=rects('working-space','tv-steel'),[,clear]=rects('working-space','tv-layer-highlight');
  assert.ok(clear.x>=form.x+form.w,'working space lies outside the form');

  // Shoring: a tieback pulls from behind the wall, a raker pushes from inside the excavation.
  const [tied]=rects('tieback-anchor','tv-steel'),bond=drawing('tieback-anchor').match(/d="M(\d+) (\d+)L(\d+) (\d+)" fill="none"/).slice(1).map(Number),slip=nums('tieback-anchor','tv-cut-line')[0];
  assert.ok(bond[0]<tied.x&&bond[3]>bond[1],'the anchor runs down into the soil behind the wall');
  assert.ok(bond[0]<slip[2]+(slip[0]-slip[2])*(bond[1]-slip[3])/(slip[1]-slip[3])-15,'and is bonded behind the slip line');
  const [braced]=rects('raker','tv-steel'),brace=nums('raker','tv-layer-highlight')[0],[block]=rects('raker','tv-concrete');
  assert.ok(brace[0]>braced.x&&brace[3]>brace[1]&&brace[2]>=block.x&&brace[2]<=block.x+block.w,'the raker leans from the wall down to its block');
  const boards=rects('lagging','tv-layer-highlight').slice(0,2),[west,middle]=rects('lagging','tv-steel');
  assert.ok(boards[0].x===west.x+west.w&&boards[0].x+boards[0].w===middle.x,'the boards span from pile to pile');
  const [beam]=rects('waler','tv-layer-highlight'),heads=rects('waler','tv-dark');
  assert.ok(heads.length>=3&&heads.every(head=>head.x>beam.x&&head.x+head.w<beam.x+beam.w),'one beam over several supports');

  // Pipe trench: the zone holds the whole pipe, initial backfill covers it, final backfill starts above it.
  const layers=id=>nums(id,'tv-layer-highlight').map(points=>[points[1],points[4]]),[tube]=circles('pipe-zone','tv-pipe');
  assert.ok(layers('pipe-zone')[0][0]<tube.y-tube.r&&layers('pipe-zone')[0][1]>tube.y+tube.r);
  assert.ok(layers('initial-backfill')[0][0]<tube.y-tube.r&&layers('initial-backfill')[0][1]===tube.y);
  assert.ok(layers('final-backfill').every(([,bottom])=>bottom<tube.y-tube.r));
  const sewer=nums('gravity-pipe','tv-pipe')[0];
  assert.ok(sewer[3]>sewer[1],'the gravity pipe falls');
  const plate=rects('butt-fusion','tv-layer-highlight')[0],ends=rects('butt-fusion','tv-dark');
  assert.ok(ends[0].x+ends[0].w<plate.x&&ends[1].x>plate.x+plate.w,'the hot plate is between the pipe ends');

  // Levels: the rim is the top of the cover; the heights are to one scale from the datum.
  const [rim]=rects('rim-elevation','tv-layer-highlight'),[lid]=rects('rim-elevation','tv-steel');
  assert.ok(Math.abs(rim.y+rim.h/2-lid.y)<=1,'the rim level is the top of the cover');
  const datum=nums('elevation','tv-line-heavy')[0][1];
  assert.deepEqual(circles('elevation','tv-point').map(point=>Math.round((datum-point.y)/7)),[12,8,3]);

  // Concrete.
  const [bar]=rects('dowel-bar','tv-layer-highlight'),[slab,next]=rects('dowel-bar','tv-concrete');
  assert.ok(bar.x<slab.x+slab.w&&bar.x+bar.w>next.x&&bar.y+bar.h/2===slab.y+slab.h/2,'the dowel crosses the joint at mid-depth');
  const [,pad]=rects('pad-footing','tv-layer-highlight'),[,strip]=rects('strip-footing','tv-layer-highlight'),[,wall]=rects('strip-footing','tv-concrete');
  assert.ok(pad.w===pad.h&&strip.w===wall.w&&strip.h>wall.h,'a pad under one column, a strip under the whole wall');
  const [mat]=rects('mat-foundation','tv-layer-highlight');
  assert.ok(rects('mat-foundation','tv-concrete').every(part=>part.x>=mat.x&&part.x+part.w<=mat.x+mat.w),'one mat under every column and wall');
}

console.log('Review findings OK: blocked storage, iPad, copy fallback, drawing labels, ambiguous names, device language, full inbox and slow start.');
