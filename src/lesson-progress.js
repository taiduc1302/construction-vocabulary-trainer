// The duct bank lesson: what the learner did is kept on this device, and a missed part is a wrong
// answer for its dictionary term, so the app's own scheduler decides when it comes back.
import {browserStorage,loadLearningState,recordAnswer,recordFor,dueNow,localDateKey} from './learning-state.js';
import {SYSTEMS} from './systems.js';

export const LESSON_KEY='construction-vocab-lesson-duct-bank-v1';
export const LESSON_STEPS=9;
const PART_TERM=SYSTEMS.find(system=>system.id==='duct-bank').partTerm;

export function termForPart(partId){
  return Object.prototype.hasOwnProperty.call(PART_TERM,partId)?PART_TERM[partId]:null;
}

export function loadLesson(partIds,storage=browserStorage()){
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

export function saveLesson({step,done,missed,score},storage=browserStorage()){
  try{storage?.setItem(LESSON_KEY,JSON.stringify({step,done:[...done],missed:[...missed],score}));return Boolean(storage)}
  catch{return false}
}

export function clearLesson(storage=browserStorage()){
  try{storage?.removeItem(LESSON_KEY)}catch{}
}

// Returns the dictionary term that is scheduled, or null when the part has no card.
// Missing it again on the same day, with no right answer in between, is still the same wrong answer.
// The review record decides that, not the lesson: its list of misses stays for days.
export function recordLessonMiss(partId,now=new Date()){
  const termId=termForPart(partId);
  if(!termId)return null;
  const state=loadLearningState();
  const record=recordFor(state,termId);
  const counted=record.recentResults.at(-1)===false&&record.lastReviewed
    &&localDateKey(new Date(record.lastReviewed))===localDateKey(now)&&dueNow(record,now);
  if(!counted)recordAnswer(state,termId,false,undefined,now);
  return termId;
}

// What the review list really holds for a part, read back from storage.
export function reviewStatus(partId,now=new Date()){
  const termId=termForPart(partId);
  if(!termId)return {termId:null,due:false,when:'no card in the dictionary'};
  const record=recordFor(loadLearningState(),termId);
  if(record.status==='new'||!record.due)return {termId,due:false,when:'not in review yet'};
  const day=value=>Date.parse(`${localDateKey(value)}T00:00:00Z`);
  const days=Math.round((day(new Date(record.due))-day(now))/86400000);
  const due=dueNow(record,now);
  return {termId,due,when:due?'today':days<=0?'later today':days===1?'tomorrow':`in ${days} days`};
}

// Where the missed parts are now: a term answered right in the app has left the Due list.
export function missSummary(partIds,now=new Date()){
  const statuses=[...partIds].map(id=>reviewStatus(id,now));
  if(!statuses.length)return 'No term gave you trouble.';
  const count=test=>statuses.filter(test).length;
  const due=count(item=>item.due);
  const noCard=count(item=>!item.termId);
  const unscheduled=count(item=>item.termId&&item.when==='not in review yet');
  const later=statuses.length-due-noCard-unscheduled;
  const where=[
    due&&`${due} ${due>1?'are':'is'} in the app’s Due list now`,
    later&&`${later} ${later>1?'come':'comes'} back later (see the table)`,
    noCard&&`${noCard} ${noCard>1?'have no dictionary card and are':'has no dictionary card and is'} not scheduled`,
    unscheduled&&`${unscheduled} ${unscheduled>1?'are':'is'} not in review`
  ].filter(Boolean);
  return `${statuses.length} term${statuses.length>1?'s':''} gave you trouble somewhere in the lesson: ${where.join(', ')}.`;
}
