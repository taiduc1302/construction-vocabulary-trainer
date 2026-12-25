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

console.log('Review findings OK: blocked storage, iPad, copy fallback, drawing labels, ambiguous names, device language, full inbox and slow start.');
