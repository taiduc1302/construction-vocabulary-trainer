// The duct bank lesson: what the learner did is kept on this device, and a missed part is a wrong
// answer for its dictionary term, so the app's own scheduler decides when it comes back.
import {loadLearningState,recordAnswer,recordFor,localDateKey} from './learning-state.js';
import {SYSTEMS} from './systems.js';

export const LESSON_KEY='construction-vocab-lesson-duct-bank-v1';
export const LESSON_STEPS=9;
const PART_TERM=SYSTEMS.find(system=>system.id==='duct-bank').partTerm;

export function termForPart(partId){
  return Object.prototype.hasOwnProperty.call(PART_TERM,partId)?PART_TERM[partId]:null;
}

export function loadLesson(partIds,storage=globalThis.localStorage){
  let raw=null;
  try{raw=JSON.parse(storage?.getItem(LESSON_KEY)||'null')}catch{}
  const source=raw&&typeof raw==='object'?raw:{};
  const isStep=value=>Number.isInteger(value)&&value>=0&&value<LESSON_STEPS;
  const known=new Set(partIds||[]);
  const {right,total}=source.score&&typeof source.score==='object'?source.score:{};
  const scored=Number.isInteger(total)&&total>0&&Number.isInteger(right)&&right>=0&&right<=total;
  return {
    step:isStep(source.step)?source.step:0,
    done:(Array.isArray(source.done)?source.done:[]).filter(isStep),
    missed:(Array.isArray(source.missed)?source.missed:[]).filter(id=>known.has(id)),
    score:scored?{right,total}:{}
  };
}

export function saveLesson({step,done,missed,score},storage=globalThis.localStorage){
  try{storage?.setItem(LESSON_KEY,JSON.stringify({step,done:[...done],missed:[...missed],score}));return Boolean(storage)}
  catch{return false}
}

export function clearLesson(storage=globalThis.localStorage){
  try{storage?.removeItem(LESSON_KEY)}catch{}
}

// Returns the dictionary term that was scheduled, or null when the part has no card.
export function recordLessonMiss(partId,now=new Date()){
  const termId=termForPart(partId);
  if(!termId)return null;
  recordAnswer(loadLearningState(),termId,false,undefined,now);
  return termId;
}

// What the review list really holds for a part, read back from storage.
export function reviewStatus(partId,now=new Date()){
  const termId=termForPart(partId);
  if(!termId)return {termId:null,when:'no card in the dictionary'};
  const record=recordFor(loadLearningState(),termId);
  if(record.status==='new'||!record.due)return {termId,when:'not in review yet'};
  const day=value=>Date.parse(`${localDateKey(value)}T00:00:00Z`);
  const days=Math.round((day(new Date(record.due))-day(now))/86400000);
  return {termId,when:days<=0?'today':days===1?'tomorrow':`in ${days} days`};
}
