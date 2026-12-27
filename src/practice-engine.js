export function normalizeRecall(value){
  return String(value||'')
    .toLowerCase()
    .replace(/&/g,' and ')
    .replace(/[^a-z0-9]+/g,' ')
    .trim()
    .replace(/\s+/g,' ');
}

export function recallMatches(input,answer,aliases=[]){
  const typed=normalizeRecall(input);
  if(!typed)return false;
  const compact=typed.replace(/\s+/g,'');
  const aliasList=Array.isArray(aliases)?aliases:[];
  return [answer,...aliasList].some(candidate=>{
    const normalized=normalizeRecall(candidate);
    return normalized===typed||normalized.replace(/\s+/g,'')===compact;
  });
}

// A question that shows an abbreviation asks for the full term, so copying the label is not an answer.
export function typedAnswerMatches(input,term,promptKind){
  const labels=new Set((term.drawing_labels||[]).map(normalizeRecall));
  const aliases=(term.aliases_en||[]).filter(alias=>promptKind!=='drawing-label'||!labels.has(normalizeRecall(alias)));
  return recallMatches(input,term.term,aliases);
}

// A related term can be an equally right answer (pavement, pavement structure), so it is not
// offered as a wrong option. The one exception is the pair that "Similar terms" compares on purpose.
export function distractorPool(correct,terms=[]){
  const names=term=>[normalizeRecall(term.id),normalizeRecall(term.term)];
  const related=term=>new Set((term.related_terms||[]).map(normalizeRecall));
  const own=related(correct);
  return terms.filter(term=>term.id!==correct.id
    &&!names(term).some(name=>own.has(name))
    &&!names(correct).some(name=>related(term).has(name)));
}

function cleanStrings(values=[]){
  const source=Array.isArray(values)?values:[];
  const seen=new Set();
  const out=[];
  for(const value of source){
    if(typeof value!=='string'||!value.trim())continue;
    const cleaned=value.trim();
    const key=cleaned.toLowerCase();
    if(seen.has(key))continue;
    seen.add(key);out.push(cleaned);
  }
  return out;
}

export function mergeTermMetadata(terms,metadata={}){
  const metaMap=metadata&&typeof metadata==='object'&&!Array.isArray(metadata)
    ?(metadata.terms&&typeof metadata.terms==='object'?metadata.terms:metadata)
    :{};
  return terms.map(term=>{
    const meta=metaMap[term.id]&&typeof metaMap[term.id]==='object'?metaMap[term.id]:{};
    return {
      ...term,
      aliases_en:cleanStrings([...(Array.isArray(term.aliases_en)?term.aliases_en:[]),...(Array.isArray(meta.aliases_en)?meta.aliases_en:[])]),
      drawing_labels:cleanStrings([...(Array.isArray(term.drawing_labels)?term.drawing_labels:[]),...(Array.isArray(meta.drawing_labels)?meta.drawing_labels:[])])
    };
  });
}

function promptLeaksAnswer(text,term){
  const source=normalizeRecall(text);
  if(!source)return false;
  const accepted=cleanStrings([term?.term,...(Array.isArray(term?.aliases_en)?term.aliases_en:[])])
    .map(normalizeRecall)
    .filter(Boolean);
  return accepted.some(answer=>source.includes(answer));
}

// language: the learner's support language. When given, only that language's translation is used as a prompt.
export function typedPromptCandidates(term,language){
  if(!term||typeof term!=='object')return [];
  const candidates=[];
  for(const kind of ['ru','vi','uk']){
    const list=term['translation_'+kind];
    const text=Array.isArray(list)?list[0]:'';
    if(text&&(!language||language===kind))candidates.push({kind,prompt:`Type the English construction term for “${text}”.`});
  }
  if(term.definition_en&&!promptLeaksAnswer(term.definition_en,term))candidates.push({kind:'definition',prompt:`Type the construction term described here: ${term.definition_en}`});
  if(term.scenario&&!promptLeaksAnswer(term.scenario,term))candidates.push({kind:'scenario',prompt:`Type the construction term that best fits this situation: ${term.scenario}`});
  for(const label of cleanStrings(term.drawing_labels)){
    if(normalizeRecall(label)!==normalizeRecall(term.term))candidates.push({kind:'drawing-label',prompt:`A civil drawing uses “${label}”. Type the full English construction term.`});
  }
  return candidates;
}

export function pickTypedPrompt(term,random=Math.random,language){
  const candidates=typedPromptCandidates(term,language);
  if(!candidates.length)return {kind:'fallback',prompt:'Type the English construction term.'};
  const value=Math.max(0,Math.min(.999999,Number(random())||0));
  return candidates[Math.floor(value*candidates.length)];
}

const MIXED_MODES=['typed','drawing-label','estimator','definition','scenario','visual','fill','contrast'];
const MIXED_TRANSLATION_MODES={ru:['en-ru','ru-en'],uk:['uk-en'],vi:['vi-en']};

// Mixed practice asks only in the language the learner chose; English only gets no translation questions.
export function mixedPracticeModes(language){
  return [...MIXED_MODES,...(MIXED_TRANSLATION_MODES[language]||[])];
}

export function drawingLabelTerms(pool=[]){
  return pool.filter(term=>Array.isArray(term.drawing_labels)&&term.drawing_labels.length>0);
}

// A picture question needs a drawing of the term itself. avoidRepeats (mixed session): no picture
// question while the pool still has unseen terms and none of them has such a drawing.
export function pictureQuestionPool(pool,hasDrawing,{seenIds=new Set(),avoidRepeats=false}={}){
  const drawn=pool.filter(hasDrawing);
  const unseen=term=>!seenIds.has(term.id);
  return avoidRepeats&&pool.some(unseen)&&!drawn.some(unseen)?[]:drawn;
}

export function pickDrawingLabel(term,random=Math.random){
  const labels=cleanStrings(term?.drawing_labels);
  if(!labels.length)return null;
  const value=Math.max(0,Math.min(.999999,Number(random())||0));
  return labels[Math.floor(value*labels.length)];
}

export function estimatorChallengesForPool(challenges=[],pool=[]){
  const allowed=new Set(pool.map(term=>term.id));
  return challenges.filter(challenge=>challenge&&allowed.has(challenge.term_id)&&Array.isArray(challenge.options));
}

export function pickEstimatorChallenge(challenges,pool,random=Math.random,seenIds=[]){
  const eligible=estimatorChallengesForPool(challenges,pool);
  if(!eligible.length)return null;
  const seen=seenIds instanceof Set?seenIds:new Set(seenIds);
  const fresh=eligible.filter(challenge=>!seen.has(challenge.term_id));
  const candidates=fresh.length?fresh:eligible;
  const value=Math.max(0,Math.min(.999999,Number(random())||0));
  return candidates[Math.floor(value*candidates.length)];
}

export function focusRecencyMultiplier(entry,nowMs=Date.now()){
  if(!entry||typeof entry!=='object')return 1;
  const raw=entry.last_requested_at||entry.added_at;
  if(typeof raw!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(raw))return 1;
  const stamp=Date.parse(`${raw}T12:00:00Z`);
  if(!Number.isFinite(stamp))return 1;
  const days=Math.max(0,(Number(nowMs)-stamp)/86400000);
  if(days<=3)return 3;
  if(days<=14)return 2;
  if(days<=30)return 1.5;
  if(days<=90)return 1.15;
  return 1;
}

export function filterByCategory(pool,category){
  if(category==='all')return [...pool];
  return pool.filter(term=>term.category===category);
}

export function selectPracticePool({terms,scope='smart',category='all',focusIds=new Set(),recordFor,dueNow,weaknessScore}){
  let pool;
  switch(scope){
    case 'focus':
      pool=terms.filter(term=>focusIds.has(term.id));
      break;
    case 'due':
      pool=terms.filter(term=>{
        const record=recordFor(term.id);
        return record.status!=='new'&&dueNow(record);
      });
      break;
    case 'weak':
      pool=terms.filter(term=>weaknessScore(recordFor(term.id))>0);
      break;
    case 'new':
      pool=terms.filter(term=>recordFor(term.id).status==='new');
      break;
    case 'all':
    case 'smart':
    default:
      pool=[...terms];
      break;
  }
  return filterByCategory(pool,category);
}

export function preferUnseen(pool,seenIds=[]){
  const seen=seenIds instanceof Set?seenIds:new Set(seenIds);
  const unseen=pool.filter(term=>!seen.has(term.id));
  return unseen.length?unseen:pool;
}

// Answer first, then the compared term if there is one, then terms of the same category, then any term.
export function termOptions(target,terms,{candidates=terms,compareWith=null,order=list=>list}={}){
  const names=pool=>order(distractorPool(target,pool).filter(term=>term.id!==compareWith?.id)).map(term=>term.term);
  const sameCategory=names(candidates.filter(term=>term.category===target.category));
  return buildUniqueOptions(target.term,[compareWith?.term,...sameCategory],names(terms),4);
}

export function buildUniqueOptions(answer,candidates,fallbackCandidates=[],limit=4){
  const out=[];
  for(const value of [answer,...candidates,...fallbackCandidates]){
    if(value===undefined||value===null||value==='')continue;
    if(!out.includes(value))out.push(value);
    if(out.length>=limit)break;
  }
  return out;
}
