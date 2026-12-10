import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const core=JSON.parse(readFileSync('data/terms.json','utf8'));
const expanded=JSON.parse(readFileSync('data/terms-expansion.json','utf8'));
const terms=[...core,...expanded];
const byId=new Map(terms.map(term=>[term.id,term]));
const explorer=readFileSync('src/engineering-explorer.js','utf8');
const css=readFileSync('src/engineering-explorer.css','utf8');
const termPage=readFileSync('src/term-page.js','utf8');
const sw=readFileSync('sw.js','utf8');

const required=[
  'duct-bank','trench','bedding','conduit','duct-coupling','duct-spacer',
  'base-spacer','intermediate-interlock-spacer','concrete-encasement',
  'backfill','pavement-restoration'
];
for(const id of required){
  assert.ok(byId.has(id),`Duct Bank canonical term missing: ${id}`);
}

assert.match(explorer,/termId:'trench'/,'excavation/trench is present');
assert.match(explorer,/termId:'bedding'/,'bedding is present');
assert.match(explorer,/termId:'base-spacer'/,'base spacer is present');
assert.match(explorer,/termId:'intermediate-interlock-spacer'/,'intermediate spacer is present');
assert.match(explorer,/termId:'duct-coupling'/,'duct coupling is present');
assert.match(explorer,/termId:'concrete-encasement'/,'concrete encasement is present');
assert.match(explorer,/termId:'backfill'/,'backfill is present');
assert.match(explorer,/termId:'pavement-restoration'/,'pavement restoration is present');
assert.match(explorer,/Cross-section/, 'cross-section view exists');
assert.match(explorer,/Plan view/, 'plan view exists');
assert.match(explorer,/Process/, 'process view exists');
assert.match(explorer,/data-ee-toggle="labels"/, 'labels control exists');
assert.match(explorer,/data-ee-toggle="layers"/, 'layers control exists');
assert.match(explorer,/data-ee-toggle="zoom"/, 'zoom control exists');
assert.match(explorer,/Typical teaching cross-section/, 'project-detail caution exists');
assert.match(explorer,/aria-pressed/, 'selected and toggle state is exposed');
assert.match(css,/@media\(max-width:640px\)/, 'mobile explorer layout exists');
assert.match(css,/prefers-color-scheme:dark/, 'explorer dark mode exists');
assert.match(termPage,/renderEngineeringExplorer/, 'Duct Bank term page renders the explorer');
assert.match(sw,/engineering-explorer\.js/, 'explorer JS is offline precached');
assert.match(sw,/engineering-explorer\.css/, 'explorer CSS is offline precached');

console.log('Duct Bank explorer OK: canonical components, cross-section/plan/process views, labels/layers/zoom, dark/mobile states and offline wiring.');
