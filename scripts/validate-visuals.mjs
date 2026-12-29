import fs from 'node:fs';
import {getDrawingScenes} from '../src/drawing-challenges.js';
import {renderTermVisual,hasOwnDrawing,notDrawnIds} from '../src/visuals-all.js';

const terms=[
  ...JSON.parse(fs.readFileSync(new URL('../data/terms.json',import.meta.url),'utf8')),
  ...JSON.parse(fs.readFileSync(new URL('../data/terms-expansion.json',import.meta.url),'utf8'))
];
const termIds=new Set(terms.map(t=>t.id));
const termById=new Map(terms.map(t=>[t.id,t]));
const visualSources=[
  fs.readFileSync(new URL('../src/visuals.js',import.meta.url),'utf8'),
  fs.readFileSync(new URL('../src/visuals-extra.js',import.meta.url),'utf8'),
  fs.readFileSync(new URL('../src/visuals-chat.js',import.meta.url),'utf8'),
  fs.readFileSync(new URL('../src/visuals-loading.js',import.meta.url),'utf8')
].join('\n');
const app=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cssSources=[
  fs.readFileSync(new URL('../src/term-visuals.css',import.meta.url),'utf8'),
  fs.readFileSync(new URL('../src/field-manual.css',import.meta.url),'utf8'),
  fs.readFileSync(new URL('../src/field-manual.css',import.meta.url),'utf8')
].join('\n');
const scenes=getDrawingScenes();
const errors=[];

const inSources=term=>visualSources.includes(`'${term.id}':`);
const missing=terms.filter(term=>hasOwnDrawing(term)&&!inSources(term)).map(term=>term.id);
if(missing.length)errors.push(`Missing dedicated visual diagrams: ${missing.join(', ')}`);
const hidden=terms.filter(term=>!hasOwnDrawing(term)&&inSources(term)).map(term=>term.id);
if(hidden.length)errors.push(`Drawn, but still listed as not drawn: ${hidden.join(', ')}`);

// Two terms with the same drawing: at most one of them can be shown right. Terms without a drawing are listed
// and say so on the card. The list only gets shorter: draw the term, then take it out.
const byDrawing=new Map();
for(const term of terms.filter(hasOwnDrawing)){
  const drawing=renderTermVisual(term,{quiz:true});
  byDrawing.set(drawing,[...(byDrawing.get(drawing)||[]),term]);
}
for(const same of byDrawing.values()){
  if(same.length>1)errors.push(`${same.map(term=>term.id).join(', ')}: the same drawing; draw each term itself`);
}
const NOT_DRAWN_LIMIT=155;
if(notDrawnIds.length>NOT_DRAWN_LIMIT)errors.push(`${notDrawnIds.length} terms without a drawing, more than the ${NOT_DRAWN_LIMIT} allowed; draw the new term instead of listing it`);
for(const id of notDrawnIds){
  if(!termIds.has(id)){errors.push(`The list of terms without a drawing names a missing term: ${id}`);continue}
  if(/<svg|<figcaption/.test(renderTermVisual(termById.get(id))))errors.push(`${id}: listed as not drawn, but the card shows a picture`);
}

const requiredIds=[
  'practiceScope','practiceCategory','practiceMode','quizCard','dictionaryGrid','quickSession',
  'dailyGoalCard','drawingSceneSelect','newDrawingQuestion','drawingChallenge',
  'progressOverview','hardestWords','sessionHistory'
];
for(const requiredId of requiredIds){
  if(!index.includes(`id="${requiredId}"`))errors.push(`index.html is missing required element #${requiredId}`);
}

for(const importPath of ['./visuals-all.js','./learning-state.js','./practice-engine.js','./drawing-challenges.js']){
  if(!app.includes(`from '${importPath}'`))errors.push(`app.js is not wired to ${importPath}`);
}
if(!app.includes("mode==='contrast'"))errors.push('app.js is missing similar-term contrast practice');
if(!app.includes("mode==='typed'"))errors.push('app.js is missing typed active-recall practice');
if(!app.includes('adaptiveWeight')||!app.includes('weightedPick'))errors.push('app.js is missing adaptive smart-review weighting');
if(!index.includes('value="contrast"')||!index.includes('value="typed"'))errors.push('index.html is missing advanced practice options');
if(!index.includes('value="focus"'))errors.push('index.html is missing My focus list practice scope');
if(!app.includes("fetchJson('data/focus-terms.json')"))errors.push('app.js is not loading data/focus-terms.json');
if(!app.includes('session.poolIds.length')||!app.includes('poolIds:initialPool.map'))errors.push('Quick 10 is not freezing its starting practice pool');

function classesUsed(source,prefix){
  const out=new Set();
  for(const match of source.matchAll(/class="([^"]+)"/g)){
    for(const name of match[1].split(/\s+/))if(name.startsWith(prefix))out.add(name);
  }
  return out;
}
function classesDefined(source,prefix){
  const out=new Set();
  for(const match of source.matchAll(/\.([A-Za-z0-9_-]+)/g))if(match[1].startsWith(prefix))out.add(match[1]);
  return out;
}
function normalized(value){
  return String(value||'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}
function containsPhrase(text,phrase){
  const hay=` ${normalized(text)} `;
  const needle=normalized(phrase);
  return needle?hay.includes(` ${needle} `):false;
}

const definedTv=classesDefined(cssSources,'tv-');
// The labels are English for everyone; the card shows the translation in the learner's own language.
const translated=terms.filter(term=>[...renderTermVisual(term).matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].some(match=>/\p{Script=Cyrillic}/u.test(match[1])));
if(translated.length)errors.push(`${translated.length} drawings carry a Russian or Ukrainian label whatever language the learner chose: ${translated.map(term=>term.id).join(', ')}`);
const missingTv=[...classesUsed(visualSources,'tv-')].filter(name=>!definedTv.has(name));
if(missingTv.length)errors.push(`Visual SVG classes missing CSS definitions: ${missingTv.join(', ')}`);

// A class can be defined and still give its shape no fill, when the rule is written for child elements only.
// SVG then paints the shape solid black. Each shape needs a fill of its own or from the group around it.
const fillSelectors=new Set();
for(const [,selectors,body] of cssSources.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  if(/(?:^|;)\s*fill\s*:/.test(body))for(const selector of selectors.split(','))fillSelectors.add(selector.trim());
}
function shapesWithoutFill(html){
  const open=[],found=[];
  for(const [,closing,tag,attributes,selfClosing] of html.matchAll(/<(\/?)([a-z]+)([^>]*?)(\/?)>/gi)){
    if(closing){open.pop();continue}
    const classes=(attributes.match(/class="([^"]*)"/)?.[1]||'').split(/\s+/).filter(Boolean);
    const filled=/\bfill="/.test(attributes)||classes.some(name=>fillSelectors.has(`.${name}`));
    const filledByGroup=open.some(group=>group.filled||group.classes.some(name=>fillSelectors.has(`.${name} ${tag}`)));
    if(/^(?:path|rect|circle|ellipse|polygon)$/.test(tag)&&!filled&&!filledByGroup)found.push(classes.length?`${tag}.${classes.join('.')}`:`${tag} without a class`);
    if(!selfClosing)open.push({classes,filled});
  }
  return found;
}
for(const term of terms){
  const black=shapesWithoutFill(renderTermVisual(term));
  if(black.length)errors.push(`${term.id}: shapes without a fill render solid black: ${[...new Set(black)].join(', ')}`);
}

const sceneIds=new Set();
let drawingTargets=0;
for(const scene of scenes){
  if(!scene||typeof scene!=='object'){errors.push('Drawing challenge scene must be an object');continue}
  if(!scene.id||sceneIds.has(scene.id))errors.push(`Drawing challenge has missing/duplicate scene id: ${scene.id||'(missing)'}`);
  sceneIds.add(scene.id);
  if(!scene.title||!scene.description||!scene.svg)errors.push(`Drawing scene ${scene.id} is missing title, description, or SVG`);
  if(!Array.isArray(scene.targets)||scene.targets.length<2){errors.push(`Drawing scene ${scene.id} needs at least two targets`);continue}
  const labels=new Set();
  const sceneTermIds=new Set();
  const visibleText=[...scene.svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi)].map(m=>m[1].replace(/<[^>]+>/g,' ').trim()).join(' ');
  const ariaText=[...scene.svg.matchAll(/aria-label="([^"]+)"/gi)].map(m=>m[1]).join(' ');
  const userFacingContext=`${scene.title} ${scene.description} ${visibleText} ${ariaText}`;
  for(const target of scene.targets){
    drawingTargets++;
    if(!target.label||labels.has(target.label))errors.push(`Drawing scene ${scene.id} has missing/duplicate label ${target.label||'(missing)'}`);
    labels.add(target.label);
    if(!target.termId||!termIds.has(target.termId))errors.push(`Drawing scene ${scene.id} references missing term ${target.termId||'(missing)'}`);
    if(sceneTermIds.has(target.termId))errors.push(`Drawing scene ${scene.id} repeats target term ${target.termId}`);
    sceneTermIds.add(target.termId);
    if(target.label&&!new RegExp(`>${target.label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}<\\/text>`).test(scene.svg))errors.push(`Drawing scene ${scene.id} target ${target.label} has no visible callout label in SVG`);
    const term=termById.get(target.termId)?.term;
    if(term&&containsPhrase(userFacingContext,term))errors.push(`Drawing scene ${scene.id} leaks answer term “${term}” in title, caption, SVG text, or accessibility text`);
  }
}

const drawingSource=scenes.map(scene=>scene.svg).join('\n');
const definedDc=classesDefined(cssSources,'dc-');
const missingDc=[...classesUsed(drawingSource,'dc-')].filter(name=>!definedDc.has(name));
if(missingDc.length)errors.push(`Drawing SVG classes missing CSS definitions: ${missingDc.join(', ')}`);

if(errors.length){
  console.error(`Visual/app validation failed with ${errors.length} issue(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

console.log(`Visual coverage OK: ${terms.length-notDrawnIds.length}/${terms.length} terms have a drawing of their own, ${notDrawnIds.length} say that there is none yet.`);
console.log(`Visual CSS coverage OK: ${definedTv.size} tv-* classes defined; every used class resolves.`);
console.log(`Drawing challenge coverage OK: ${scenes.length} scenes / ${drawingTargets} valid callouts; every dc-* class resolves and answer text stays hidden.`);
console.log('Practice app contract OK: focus scope, strict practice engine and frozen Quick 10 pool are wired.');
