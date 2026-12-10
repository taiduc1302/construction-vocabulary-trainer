import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

// Duct Bank system: generated figures, the Explorer, the lesson and their wiring into the dictionary.
const terms=[...JSON.parse(readFileSync('data/terms.json','utf8')),...JSON.parse(readFileSync('data/terms-expansion.json','utf8'))];
const termIds=new Set(terms.map(term=>term.id));
const model=JSON.parse(readFileSync('figures/duct-bank/duct-bank.model.json','utf8'));
const parts=JSON.parse(readFileSync('figures/duct-bank/parts.json','utf8')).parts;
const report=JSON.parse(readFileSync('figures/duct-bank/geometry-report.json','utf8'));
const figures=readFileSync('figures/duct-bank/figures.mjs','utf8');
const explorer=readFileSync('explorer.html','utf8');
const lesson=readFileSync('lesson.html','utf8');
const systems=readFileSync('src/systems.js','utf8');
const termPage=readFileSync('src/term-page.js','utf8');
const sw=readFileSync('sw.js','utf8');

// 1. Every number in the model says where it came from.
const provenance=Object.keys(model.provenance).join(' ');
for(const key of ['ductOD','clearBetweenDucts','concreteCover','sideClearance','bedding','coverToTopOfBank','tapeAboveBank','spacerIntervalExample']){
  assert.ok(key in model.example,`model value missing: ${key}`);
}
for(const hint of ['ductCentreToCentre','edgeToFirstCentre','ductOD','coverToTopOfDucts','tapeAboveBank','bedding','sideClearance','spacerIntervalExample']){
  assert.ok(provenance.includes(hint),`model provenance missing for ${hint}`);
}

// 2. Derived geometry is consistent with the model (bank size, net concrete used in the lesson).
const m=model.example;
const width=2*m.concreteCover+m.cols*m.ductOD+(m.cols-1)*m.clearBetweenDucts;
const height=2*m.concreteCover+m.rows*m.ductOD+(m.rows-1)*m.clearBetweenDucts;
assert.equal(report.bankWidth_mm,width,'bank width follows the model');
assert.equal(report.bankHeight_mm,height,'bank height follows the model');
const net=(width*height-m.cols*m.rows*Math.PI*(m.ductOD/2)**2)/1e6;
assert.ok(Math.abs(report.netConcrete_m3_per_m-net)<1e-3,'net concrete per metre follows the model');
assert.ok(Math.abs(net*40-7.99)<0.02,'lesson step 7 expects about 7.99 m3 for a 40 m run');
assert.match(lesson,/7\.99/,'lesson states the worked concrete volume');

// 3. Parts: stable numbers, four languages, a definition and an estimating note each.
assert.equal(new Set(parts.map(part=>part.n)).size,parts.length,'callout numbers are unique');
for(const part of parts){
  for(const field of ['id','n','en','ru','uk','vi','def_en','def_ru','def_uk','def_vi','est'])assert.ok(part[field],`part ${part.id} is missing ${field}`);
  assert.ok(Array.isArray(part.abbr),`part ${part.id} needs drawing abbreviations`);
}

// 4. Every part is drawn and has a callout in at least one figure.
for(const part of parts){
  assert.ok(figures.includes(`data-part=\\"${part.id}\\"`),`part ${part.id} is not drawn in any figure`);
  assert.ok(figures.includes(`data-callout=\\"${part.n}\\"`),`part ${part.id} has no callout`);
}
for(const figure of ['crossSection','axonometric','longitudinal','detail','sequence'])assert.ok(figures.includes(`"${figure}":`),`figure missing: ${figure}`);
assert.match(figures,/not a design/,'figures carry the teaching-example caution');
assert.match(figures,/role=\\"button\\"/,'callouts are keyboard reachable buttons');

// 5. Dictionary wiring: mapped terms exist, and the term page shows the system figure.
const mapped=[...systems.matchAll(/'([a-z-]+)':(?:'[a-z-]+'|null)/g)].map(match=>match[1]);
assert.ok(mapped.length>=12,'system maps dictionary terms to parts');
for(const id of ['duct-bank','conduit','duct-coupling','base-spacer','intermediate-interlock-spacer','concrete-encasement','backfill','pavement-restoration','trench','bedding','pull-string']){
  assert.ok(termIds.has(id),`dictionary term missing: ${id}`);
  assert.ok(mapped.includes(id),`term is not mapped to the system: ${id}`);
}
for(const match of systems.matchAll(/partTerm:\{([\s\S]*?)\}/g)){
  for(const target of match[1].matchAll(/:'([a-z-]+)'/g))assert.ok(termIds.has(target[1]),`partTerm points at a missing term: ${target[1]}`);
}
assert.match(termPage,/renderSystemFigure/,'term page renders the system figure');
assert.match(termPage,/showing the standard term diagram/,'term page falls back to the small diagram');

// 5b. The same figure mounted twice must not share pattern or marker ids:
// a pattern that resolves into a hidden view paints nothing (seen on the Drawings thumbnail).
const {uniqueFigureIds}=await import('../src/systems.js');
const {FIGURES}=await import('../figures/duct-bank/figures.mjs');
for(const [name,markup] of Object.entries(FIGURES).flatMap(([key,value])=>Array.isArray(value)?value.map((item,i)=>[`${key}[${i}]`,item]):[[key,value]])){
  const idsOf=text=>new Set([...text.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]));
  const first=uniqueFigureIds(markup,'m1'),second=uniqueFigureIds(markup,'m2');
  const firstIds=idsOf(first),secondIds=idsOf(second);
  assert.equal(firstIds.size,idsOf(markup).size,`${name}: ids lost when renamed`);
  for(const id of firstIds)assert.ok(!secondIds.has(id),`${name}: id shared by two copies: ${id}`);
  const refs=[...first.matchAll(/url\(#([^)]+)\)/g),...first.matchAll(/href="#([^"]+)"/g)].map(match=>match[1]);
  for(const ref of refs)assert.ok(firstIds.has(ref),`${name}: reference to a missing id: ${ref}`);
}

// 6. Explorer and lesson behaviour contracts.
assert.match(explorer,/role="tablist"/,'figures are tabs');
assert.match(explorer,/startStudy/,'study mode exists');
assert.match(explorer,/'find'/,'study asks word to place');
assert.match(explorer,/'name'/,'study asks place to word');
assert.match(explorer,/queue\.splice/,'a missed part is asked again');
assert.match(explorer,/aria-live="polite"/,'selection is announced');
assert.match(explorer,/Escape/,'Escape clears the selection');
assert.match(explorer,/max-width:700px/,'phone layout exists');
assert.match(lesson,/Skip this step/,'every lesson step can be skipped');
assert.match(lesson,/S\.missed/,'missed terms are collected for review');
assert.equal((lesson.match(/^\/\/ \d ---/gm)||[]).length,9,'lesson has nine steps');

// 7. Offline.
for(const asset of ['./explorer.html','./lesson.html','./figures/duct-bank/figures.js','./figures/duct-bank/figures.mjs','./src/systems.js']){
  assert.ok(sw.includes(`'${asset}'`),`not precached: ${asset}`);
  assert.ok(existsSync(asset),`missing file: ${asset}`);
}

console.log('Duct Bank system OK: sourced model, consistent geometry, 15 parts in four languages drawn in 5 figures, dictionary wiring, Explorer study mode, nine-step lesson and offline assets.');
