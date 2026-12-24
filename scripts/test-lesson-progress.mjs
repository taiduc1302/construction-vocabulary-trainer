import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LESSON_KEY,loadLesson,saveLesson,clearLesson,recordLessonMiss,reviewStatus,termForPart} from '../src/lesson-progress.js';
import {loadLearningState,recordFor,dueNow,recordAnswer} from '../src/learning-state.js';

class MemoryStorage{
  constructor(){this.map=new Map()}
  getItem(key){return this.map.has(key)?this.map.get(key):null}
  setItem(key,value){this.map.set(key,String(value))}
  removeItem(key){this.map.delete(key)}
}
globalThis.localStorage=new MemoryStorage();
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const parts=read('figures/duct-bank/parts.json').parts.map(part=>part.id);
const termIds=new Set([...read('data/terms.json'),...read('data/terms-expansion.json')].map(term=>term.id));
const lesson=readFileSync(new URL('../lesson.html',import.meta.url),'utf8');
const now=new Date('2026-12-24T12:00:00');

// A missed part becomes a wrong answer for its card and is due by the app's own rule.
assert.equal(reviewStatus('base-spacer',now).when,'not in review yet');
assert.equal(recordLessonMiss('base-spacer',now),'base-spacer');
let record=recordFor(loadLearningState(),'base-spacer');
assert.equal(record.wrong,1);
assert.equal(record.status,'learning');
assert.equal(dueNow(record,now),true,'the missed term is in the Due list');
assert.equal(reviewStatus('base-spacer',now).when,'today','the lesson shows the day the scheduler chose');
// The lesson follows later answers in the app instead of its own calendar.
recordAnswer(loadLearningState(),'base-spacer',true,undefined,now);
assert.equal(reviewStatus('base-spacer',now).when,'tomorrow');

// The part name and the card name may differ; a part without a card is not scheduled and says so.
assert.equal(recordLessonMiss('duct',now),'conduit');
assert.equal(recordLessonMiss('tie-down',now),null);
assert.equal(reviewStatus('tie-down',now).when,'no card in the dictionary');
for(const id of parts){const term=termForPart(id);if(term)assert.ok(termIds.has(term),`${id} points at a missing card`)}
const missable=[...lesson.matchAll(/miss\('([a-z-]+)'\)|(?:miss|m): \[([^\]]+)\]/g)].flatMap(match=>match[1]?[match[1]]:[...match[2].matchAll(/'([a-z-]+)'/g)].map(item=>item[1]));
assert.ok(missable.length>5,'the lesson still reports misses');
for(const id of missable)assert.ok(parts.includes(id),`the lesson reports an unknown part: ${id}`);

// The result survives a reload, and broken storage starts a clean lesson.
saveLesson({step:7,done:[0,1,7],missed:new Set(['duct']),score:{right:3,total:5}});
assert.deepEqual(loadLesson(parts),{step:7,done:[0,1,7],missed:['duct'],score:{right:3,total:5}});
localStorage.setItem(LESSON_KEY,JSON.stringify({step:99,done:['x',2,-1],missed:['nope','duct'],score:{right:9,total:5}}));
assert.deepEqual(loadLesson(parts),{step:0,done:[2],missed:['duct'],score:{}});
localStorage.setItem(LESSON_KEY,'{broken');
assert.deepEqual(loadLesson(parts),{step:0,done:[],missed:[],score:{}});
clearLesson();
assert.equal(localStorage.getItem(LESSON_KEY),null);
const blocked={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')},removeItem(){throw new Error('blocked')}};
assert.equal(saveLesson({step:0,done:[],missed:[],score:{}},blocked),false);
assert.deepEqual(loadLesson(parts,blocked).missed,[]);

// The page uses this module and no longer promises its own intervals.
assert.match(lesson,/recordLessonMiss\(i\)/);
assert.doesNotMatch(lesson,/placeholder|tomorrow|in 3 days|prototype/i,'the lesson makes no promise of its own about dates');
const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
assert.match(app,/'pageshow'[^\n]*persisted[^\n]*reloadStoredProgress/,'going back from the lesson must not keep the old progress');
assert.match(app,/'storage'[^\n]*STATE_KEY[^\n]*reloadStoredProgress/,'another tab must not overwrite the lesson result');

console.log('Lesson progress OK: misses reach the review schedule, the result survives a reload, damaged storage is ignored.');
