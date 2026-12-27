import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const index=readFileSync('index.html','utf8');
const css=readFileSync('src/field-manual.css','utf8');
const app=readFileSync('src/app.js','utf8');
const termPage=readFileSync('src/term-page.js','utf8');
const publicMode=readFileSync('src/public-mode.js','utf8');
const sw=readFileSync('sw.js','utf8');

assert.match(index,/class="listen-btn secondary"/,'dictionary template restores Listen');
assert.match(index,/class="term-page-link secondary"/,'dictionary template restores Open term page');
assert.match(index,/id="learningPackGrid"/,'learning pack catalog host exists');
assert.match(index,/id="packsView"/,'packs has its own view');
assert.match(index,/id="dictionaryDetail"/,'desktop dictionary split detail host exists');
assert.match(index,/id="todayDueCard"/,'Today exposes a due-review card');
assert.match(app,/renderDictionaryDetail/,'dictionary preview renderer exists');
assert.match(app,/rowLink\.href=`term\.html\?term=/,'a dictionary row is a link to its term page');
assert.match(css,/\.term-card \.term-open::after\{[^}]*position:absolute;inset:0/,'the link covers the whole dictionary row');
assert.match(app,/savePersonalFocus\(addCapturedFocus/,'My Words remains available in dictionary preview');
assert.match(app,/sessionStorage\.setItem\('construction-vocab-dictionary-query'/,'dictionary query position is persisted');
assert.match(app,/practice-progress-track/,'practice session progress is rendered');
assert.match(termPage,/diagram-expand/,'term diagram has an expand control');
assert.match(css,/\.compact-cards \.term-card \.construction-sequence/, 'compact dictionary hides construction sequences');
assert.match(css,/\.dictionary-layout\{display:grid;/,'desktop dictionary split layout exists');
assert.match(css,/@media\(max-width:760px\)/,'mobile redesign breakpoint exists');
assert.match(css,/prefers-reduced-motion/, 'reduced-motion state exists');
assert.match(css,/forced-colors/, 'forced-colors state exists');
assert.match(publicMode,/data-packs-close|packsView|switchView\('packs'\)/,'learning pack catalog navigation exists');
assert.match(sw,/src\/field-manual\.css/,'interface stylesheet is offline precached');

console.log('Redesign contract OK: restored dictionary actions, learning packs, split view, Today due state, session progress and term diagram controls.');
