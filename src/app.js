import {renderTermVisual,hasOwnDrawing} from './visuals-all.js';
import {renderConstructionSequence,installSequenceControls} from './visual-sequences.js';
import {getDrawingScenes,randomDrawingTarget,renderDrawingScene} from './drawing-challenges.js';
import {
  typedAnswerMatches,distractorPool,termOptions,selectPracticePool,preferUnseen,buildUniqueOptions,mergeTermMetadata,
  pickTypedPrompt,drawingLabelTerms,pictureQuestionPool,pickDrawingLabel,estimatorChallengesForPool,pickEstimatorChallenge,focusRecencyMultiplier,mixedPracticeModes
} from './practice-engine.js';
import {
  STATE_KEY,loadLearningState,saveLearningState,recordFor,dueNow,recordAnswer,weaknessScore,
  adaptiveWeight,weightedPick,dailySummary,calculateStreak,setDailyGoal,recordSession,
  localDateKey
} from './learning-state.js';
import {loadProfile,loadPersonalFocus,savePersonalFocus,addCapturedFocus,maintainerEnabled} from './learner-profile.js';
import {createProgressBackup,parseProgressBackup,applyProgressBackup,hasPreImportSnapshot,undoLastProgressImport} from './progress-backup.js';
import {saveActiveSession,loadActiveSession,clearActiveSession} from './active-session.js';
import {findExactVocabularyTerm,searchVocabulary} from './term-search.js';
import {matchesDictionaryTerm,maskDefinitionAnswer,selectedFeedbackLanguage} from './learning-quality.js';

const els={
  stats:document.querySelector('#stats'),
  dailyGoal:document.querySelector('#dailyGoalCard'),
  todayDue:document.querySelector('#todayDueCard'),
  dictionaryDetail:document.querySelector('#dictionaryDetail'),
  grid:document.querySelector('#dictionaryGrid'),
  search:document.querySelector('#searchInput'),
  category:document.querySelector('#categoryFilter'),
  practiceScope:document.querySelector('#practiceScope'),
  practiceCategory:document.querySelector('#practiceCategory'),
  practiceMode:document.querySelector('#practiceMode'),
  quiz:document.querySelector('#quizCard'),
  reviewList:document.querySelector('#reviewList'),
  weakList:document.querySelector('#weakList'),
  sessionStatus:document.querySelector('#sessionStatus'),
  drawingScene:document.querySelector('#drawingSceneSelect'),
  drawingChallenge:document.querySelector('#drawingChallenge'),
  progressOverview:document.querySelector('#progressOverview'),
  hardestWords:document.querySelector('#hardestWords'),
  sessionHistory:document.querySelector('#sessionHistory')
};

const intervals=[0,1,3,7,14,30,60];
const confusablePairs=[
  ['culvert','storm-sewer'],['catch-basin','manhole'],['trench-box','shoring'],
  ['subgrade','subbase'],['allowance','contingency'],['milling','overlay'],
  ['bedding','backfill'],['duct-bank','conduit'],['unit-price','lump-sum'],
  ['plan-view','profile'],['rfi','rfq'],['cut','fill'],
  ['sanitary-sewer','storm-sewer'],['force-main','sanitary-sewer'],
  ['base-course','subbase'],['daylighting','excavation'],
  ['clearing','grubbing'],['topsoil','growing-medium'],['borrow','imported-fill'],
  ['rough-grading','finish-grade'],['unit-rate-contract','lump-sum'],
  ['running-slope','cross-slope'],['driveway-letdown','curb-ramp']
];

const drawingScenes=getDrawingScenes();
let terms=[];
let categories=[];
let fillExamples={};
let focusEntries=[];
let ownerFocusEntries=[];
let focusIds=new Set();
let focusEntryById=new Map();
let estimatorChallenges=[];
let drawingLabelNote='Drawing abbreviations vary. Always verify the project legend.';
let learningState=loadLearningState();
let currentQuestion=null;
let currentDrawingTarget=null;
const DICTIONARY_PAGE_SIZE=24;
let dictionaryVisibleCount=DICTIONARY_PAGE_SIZE;
let dictionaryFilterKey='';
function blankSession(){return {active:false,total:0,done:0,correct:0,startedAt:null,mode:null,scope:null,category:null,seenIds:new Set(),poolIds:[]}}
let session=blankSession();

function progressRecord(id){return recordFor(learningState,id)}
function termById(id){return terms.find(t=>t.id===id)}
function categoryLabel(id){return categories.find(c=>c.id===id)?.label||id}
function escapeHtml(v=''){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function viewActive(name){return document.querySelector(`#${name}View`)?.classList.contains('active')}
function findTerm(value){return findExactVocabularyTerm(terms,value)}
function searchTerms(value,limit=5){return searchVocabulary(terms,value,{limit})}
function getProgressForIds(ids=[]){
  const uniqueIds=[...new Set(ids)].filter(id=>termById(id));
  const records=uniqueIds.map(id=>progressRecord(id));
  const started=records.filter(record=>record.status!=='new').length;
  const mastered=records.filter(record=>record.status==='mastered').length;
  const due=records.filter(record=>record.status!=='new'&&dueNow(record)).length;
  const attempts=records.reduce((sum,record)=>sum+(record.correct||0)+(record.wrong||0),0);
  const correct=records.reduce((sum,record)=>sum+(record.correct||0),0);
  return {
    total:uniqueIds.length,
    started,
    mastered,
    due,
    attempts,
    correct,
    accuracy:attempts?Math.round(correct/attempts*100):0
  };
}
function applyFocusEntries(entries){
  const idSet=new Set(terms.map(t=>t.id));
  focusEntries=(Array.isArray(entries)?entries:[]).filter(item=>idSet.has(item.id));
  focusIds=new Set(focusEntries.map(item=>item.id));
  focusEntryById=new Map(focusEntries.map(item=>[item.id,item]));
}
function refreshFocusSource(){
  applyFocusEntries(maintainerEnabled()?ownerFocusEntries:loadPersonalFocus().terms);
}

function speak(text){
  if(!('speechSynthesis' in window))return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang='en-CA';u.rate=.82;
  speechSynthesis.speak(u);
}

function updateProgress(id,correct){
  recordAnswer(learningState,id,correct,intervals);
  renderStats();
  renderDailyGoal();
  renderReviewLists();
  renderProgressView();
  if(viewActive('dictionary'))renderDictionary();
  window.dispatchEvent(new CustomEvent('trainer-progress-changed'));
}

// The lesson page, or another tab, writes to the same store. Without this the next answer
// here would save the old copy over it.
function reloadStoredProgress(){
  learningState=loadLearningState();
  renderStats();
  renderDailyGoal();
  renderReviewLists();
  renderProgressView();
  if(viewActive('dictionary'))renderDictionary();
  window.dispatchEvent(new CustomEvent('trainer-progress-changed'));
}

function renderStats(){
  if(!els.stats)return;
  const records=terms.map(t=>progressRecord(t.id));
  const mastered=records.filter(r=>r.status==='mastered').length;
  const learning=records.filter(r=>r.status==='learning'||r.status==='review').length;
  const due=records.filter(r=>r.status!=='new'&&dueNow(r)).length;
  const attempts=records.reduce((s,r)=>s+(r.correct||0)+(r.wrong||0),0);
  const correct=records.reduce((s,r)=>s+(r.correct||0),0);
  const accuracy=attempts?Math.round(correct/attempts*100):0;
  els.stats.innerHTML=[
    ['Terms',terms.length],['Learning',learning],['Mastered',mastered],['Due now',due],['Accuracy',`${accuracy}%`]
  ].map(([a,b])=>`<div class="stat"><span>${a}</span><strong>${b}</strong></div>`).join('');
}

function renderDailyGoal(){
  const today=dailySummary(learningState);
  const streak=calculateStreak(learningState);
  const pct=Math.min(100,Math.round(today.attempts/today.goal*100));
  const options=[5,10,15,20,30].includes(today.goal)?[5,10,15,20,30]:[today.goal,5,10,15,20,30];
  els.dailyGoal.innerHTML=`
    <div class="goal-copy">
      <div><span class="goal-kicker">Today</span><strong>${today.attempts}/${today.goal} reviews</strong></div>
      <div class="goal-streak">${streak} day${streak===1?'':'s'} streak</div>
    </div>
    <div class="goal-progress" aria-label="${pct}% of daily goal"><span style="width:${pct}%"></span></div>
    <div class="goal-controls">
      <span>${today.complete?'Daily goal complete':'Keep going — every answered question counts'}</span>
      <label>Goal <select id="dailyGoalSelect">${[...new Set(options)].sort((a,b)=>a-b).map(v=>`<option value="${v}" ${v===today.goal?'selected':''}>${v}/day</option>`).join('')}</select></label>
    </div>`;
  document.querySelector('#dailyGoalSelect')?.addEventListener('change',e=>{
    setDailyGoal(learningState,Number(e.target.value));
    renderDailyGoal();renderProgressView();
  });
}

function renderTodayDue(){
  if(!els.todayDue)return;
  const due=dueTerms();
  const first=due[0];
  if(!first){
    els.todayDue.innerHTML=`
      <p class="system-kicker">Review queue</p>
      <strong>No words due now</strong>
      <p>${focusIds.size?'Your next review is not scheduled yet.':'Choose My Words or a learning pack to build a review queue.'}</p>
      <button type="button" class="secondary" data-today-review>${focusIds.size?'Browse dictionary':'Choose a learning pack'}</button>`;
  }else{
    els.todayDue.innerHTML=`
      <p class="system-kicker">Due for review</p>
      <strong>${due.length} word${due.length===1?'':'s'} ready</strong>
      <p><b>${escapeHtml(first.term)}</b> · ${escapeHtml(categoryLabel(first.category))}</p>
      <button type="button" data-today-review>Review due words</button>`;
  }
  els.todayDue.querySelector('[data-today-review]')?.addEventListener('click',()=>{
    if(first)switchView('review');
    else switchView('packs');
  });
  const heroCopy=document.querySelector('#todayHeroCopy');
  if(heroCopy){
    heroCopy.textContent=first
      ?`${due.length} term${due.length===1?' is':'s are'} ready for review. Start with ${first.term}.`
      :'Complete a short practice session or choose a professional learning pack.';
  }
}

function renderDictionaryDetail(t){
  if(!els.dictionaryDetail||!t)return;
  const saved=new Set(loadPersonalFocus().terms.map(item=>item.id)).has(t.id);
  els.dictionaryDetail.innerHTML=`
    <div class="dictionary-detail-head">
      <div>
        <p class="dictionary-detail-category">${escapeHtml(categoryLabel(t.category))}</p>
        <h2>${escapeHtml(t.term)}</h2>
        <p class="dictionary-detail-pronunciation">${escapeHtml(t.pronunciation||'')}</p>
      </div>
      <span class="status-badge">${escapeHtml(progressRecord(t.id).status)}</span>
    </div>
    <div class="dictionary-detail-visual">${renderTermVisual(t)}</div>
    <section>
      <p class="dictionary-detail-label">Plain-English meaning</p>
      <p>${escapeHtml(t.definition_en)}</p>
    </section>
    <div class="dictionary-detail-language">
      <section class="translation-ru"><strong>RU</strong><p lang="ru">${escapeHtml((t.translation_ru||[]).join(', '))}</p></section>
      <section class="translation-uk"><strong>UA</strong><p lang="uk">${escapeHtml((t.translation_uk||[]).join(', '))}</p></section>
      <section class="translation-vi"><strong>VI</strong><p lang="vi">${escapeHtml((t.translation_vi||[]).join(', '))}</p></section>
    </div>
    <section>
      <p class="dictionary-detail-label">Example</p>
      <p>${escapeHtml(t.example_en)}</p>
    </section>
    ${t.common_mistakes?.length?`<section class="dictionary-detail-watch"><p class="dictionary-detail-label">Field / estimator check</p><p>${escapeHtml(t.common_mistakes.join(' '))}</p></section>`:''}
    <div class="dictionary-detail-actions">
      <button type="button" id="dictionaryDetailListen">Listen</button>
      <button type="button" id="dictionaryDetailFocus" class="secondary">${saved?'In My Words':'Add to My Words'}</button>
      <a class="term-page-link" href="term.html?term=${encodeURIComponent(t.id)}">Open term page</a>
    </div>`;
  document.querySelector('#dictionaryDetailListen')?.addEventListener('click',()=>speak(t.term));
  document.querySelector('#dictionaryDetailFocus')?.addEventListener('click',event=>{
    savePersonalFocus(addCapturedFocus(loadPersonalFocus(),t.id));
    event.currentTarget.textContent='In My Words';
    event.currentTarget.disabled=true;
    window.dispatchEvent(new CustomEvent('learner-focus-changed'));
  });
}

// The dictionary row is a link to the term page. Where the preview panel is shown, a plain click fills the panel instead.
function openDictionaryTerm(t,event){
  if(!els.dictionaryDetail?.getClientRects().length||event.ctrlKey||event.metaKey||event.shiftKey)return;
  event.preventDefault();
  try{sessionStorage.setItem('construction-vocab-dictionary-selected',t.id)}catch{}
  renderDictionaryDetail(t);
  document.querySelectorAll('#dictionaryGrid .term-card').forEach(card=>card.classList.toggle('is-selected',card.dataset.termId===t.id));
}

function renderDictionary(){
  if(!terms.length)return;
  const q=els.search.value.trim();
  const cat=els.category.value;
  const filterKey=JSON.stringify([q,cat]);
  if(filterKey!==dictionaryFilterKey){
    dictionaryVisibleCount=DICTIONARY_PAGE_SIZE;
    dictionaryFilterKey=filterKey;
  }
  const matches=terms.filter(t=>(cat==='all'||t.category===cat)&&matchesDictionaryTerm(t,q));
  if(q){
    const ranking=new Map(searchVocabulary(matches,q,{limit:20}).map((item,index)=>[item.term.id,index]));
    matches.sort((a,b)=>(ranking.get(a.id)??Number.POSITIVE_INFINITY)-(ranking.get(b.id)??Number.POSITIVE_INFINITY));
  }
  const filtered=matches.slice(0,dictionaryVisibleCount);
  els.grid.innerHTML='';
  const tpl=document.querySelector('#termCardTemplate');
  filtered.forEach(t=>{
    const node=tpl.content.cloneNode(true);
    node.querySelector('.category-pill').textContent=categoryLabel(t.category);
    const rowLink=document.createElement('a');
    rowLink.className='term-open';
    rowLink.href=`term.html?term=${encodeURIComponent(t.id)}`;
    rowLink.textContent=t.term;
    rowLink.addEventListener('click',event=>openDictionaryTerm(t,event));
    node.querySelector('.term-title').append(rowLink);
    const pronunciation=node.querySelector('.pronunciation');
    pronunciation.textContent=t.pronunciation||'';
    if(t.drawing_labels?.length){
      const label=document.createElement('p');
      label.className='tiny-muted drawing-label-note';
      label.textContent=`Drawing labels: ${t.drawing_labels.join(', ')} · verify project legend`;
      pronunciation.after(label);
    }
    const status=progressRecord(t.id).status;
    node.querySelector('.status-badge').textContent=focusIds.has(t.id)?`${status} · focus`:status;
    const visualBox=node.querySelector('.visual-box');
    visualBox.innerHTML=renderTermVisual(t);
    const sequenceMarkup=renderConstructionSequence(t.id);
    if(sequenceMarkup){
      const host=document.createElement('div');
      host.innerHTML=sequenceMarkup;
      visualBox.after(host.firstElementChild);
    }
    node.querySelector('.definition').textContent=t.definition_en;
    node.querySelector('.ru-text').textContent=t.translation_ru.join(', ');
    node.querySelector('.vi-text').textContent=t.translation_vi.join(', ');
    node.querySelector('.uk-text').textContent=(t.translation_uk||[]).join(', ');
    node.querySelector('.ru-explanation').textContent=t.explanation_ru;
    node.querySelector('.uk-explanation').textContent=t.explanation_uk||'';
    node.querySelector('.related-text').textContent=`Related: ${t.related_terms?.length?t.related_terms.join(', '):'—'}`;
    node.querySelector('.mistakes-text').textContent=t.common_mistakes?.length?`Watch out: ${t.common_mistakes.join(' ')}`:'No common mistake note yet.';
    node.querySelector('.example-text').textContent=t.example_en;
    const listenButton=node.querySelector('.listen-btn');
    listenButton?.addEventListener('click',()=>speak(t.term));
    const termLink=node.querySelector('.term-page-link');
    if(termLink){
      termLink.href=`term.html?term=${encodeURIComponent(t.id)}`;
      termLink.addEventListener('click',()=>{
        try{
          sessionStorage.setItem('construction-vocab-dictionary-query',els.search.value);
          sessionStorage.setItem('construction-vocab-dictionary-category',els.category.value);
          sessionStorage.setItem('construction-vocab-dictionary-scroll',String(window.scrollY));
        }catch{}
      });
    }
    const cardArticle=node.querySelector('.term-card');
    cardArticle?.setAttribute('data-term-id',t.id);
    els.grid.appendChild(node);
  });
  if(filtered.length){
    const selectedId=sessionStorage.getItem('construction-vocab-dictionary-selected');
    const selected=termById(selectedId)||filtered[0];
    renderDictionaryDetail(selected);
    requestAnimationFrame(()=>{
      document.querySelectorAll('#dictionaryGrid .term-card').forEach(card=>{
        card.classList.toggle('is-selected',card.dataset.termId===selected.id);
      });
    });
  }else if(els.dictionaryDetail){
    els.dictionaryDetail.innerHTML='<div class="empty">Choose a matching term to preview it here.</div>';
  }
  if(!filtered.length){
    els.grid.innerHTML='<div class="empty">No matching terms. Try another spelling or reconnect online and refresh the installed app to load new vocabulary.</div>';
    if(q&&cat!=='all'&&terms.some(t=>matchesDictionaryTerm(t,q)))els.grid.innerHTML='<div class="empty">This term is outside the selected category. Search across All categories to find it.</div>';
  }
  const pagination=document.querySelector('#dictionaryLoadMore');
  if(pagination){
    pagination.replaceChildren();
    const count=document.createElement('span');
    count.textContent='Showing '+filtered.length+' of '+matches.length+' terms';
    pagination.appendChild(count);
    if(filtered.length<matches.length){
      const more=document.createElement('button');
      more.type='button';
      more.className='secondary';
      more.textContent='Show '+Math.min(DICTIONARY_PAGE_SIZE,matches.length-filtered.length)+' more terms';
      more.addEventListener('click',()=>{
        dictionaryVisibleCount+=DICTIONARY_PAGE_SIZE;
        renderDictionary();
      });
      pagination.appendChild(more);
    }
  }
}

function shuffle(a){
  const out=[...a];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out;
}
function unique(values){return [...new Set(values.filter(Boolean))]}
function chooseDistractors(correct,field,pool=terms){return unique(shuffle(distractorPool(correct,pool)).map(t=>field(t))).slice(0,3)}
function blankExample(t){
  const source=fillExamples[t.id]||t.example_en;
  const re=new RegExp(t.term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');
  const blanked=source.replace(re,'_____');
  return blanked===source?`The relevant construction term is _____: ${t.definition_en}`:blanked;
}

function dueTerms(){return terms.filter(t=>{const r=progressRecord(t.id);return r.status!=='new'&&dueNow(r)})}
function weakTerms(){return terms.filter(t=>weaknessScore(progressRecord(t.id))>0).sort((a,b)=>weaknessScore(progressRecord(b.id))-weaknessScore(progressRecord(a.id)))}

function selectedPool(){
  if(session.active&&session.poolIds.length){
    return session.poolIds.map(termById).filter(Boolean);
  }
  return selectPracticePool({
    terms,
    scope:els.practiceScope.value,
    category:els.practiceCategory.value,
    focusIds,
    recordFor:progressRecord,
    dueNow,
    weaknessScore
  });
}

function practiceWeight(term){
  const base=adaptiveWeight(progressRecord(term.id));
  const focusBoost=focusIds.has(term.id)?focusRecencyMultiplier(focusEntryById.get(term.id)):1;
  return base*focusBoost;
}

function pickPracticeTerm(pool){
  if(!pool.length)return null;
  const candidates=session.active?preferUnseen(pool,session.seenIds):pool;
  const scope=session.active?session.scope:els.practiceScope.value;
  if(scope==='smart'||scope==='focus'||String(scope).startsWith('pack:'))return weightedPick(candidates,practiceWeight);
  return candidates[Math.floor(Math.random()*candidates.length)];
}

function markSessionTerm(term){if(session.active&&term)session.seenIds.add(term.id)}

function makeContrastQuestion(pool,{allowRepeatedTargets=true}={}){
  const allowed=new Set(pool.map(t=>t.id));
  const available=confusablePairs
    .map(([a,b])=>[termById(a),termById(b)])
    .filter(([a,b])=>a&&b&&(allowed.has(a.id)||allowed.has(b.id)));
  if(!available.length)return null;
  const unseenInPool=session.active?pool.filter(t=>!session.seenIds.has(t.id)):[];
  const freshPairs=session.active?available.filter(pair=>pair.some(t=>allowed.has(t.id)&&!session.seenIds.has(t.id))):[];
  if(session.active&&!allowRepeatedTargets&&unseenInPool.length&&!freshPairs.length)return null;
  const choices=freshPairs.length?freshPairs:available;
  const pair=choices[Math.floor(Math.random()*choices.length)];
  const [first,second]=pair;
  let candidates=[first,second].filter(t=>allowed.has(t.id));
  if(session.active)candidates=preferUnseen(candidates,session.seenIds);
  const target=weightedPick(candidates,practiceWeight);
  const other=target.id===first.id?second:first;
  return {
    term:target,compareWith:other,answer:target.term,
    prompt:`Which term best fits this situation? ${target.scenario}`,
    options:shuffle(termOptions(target,terms,{compareWith:other,order:shuffle})),extra:''
  };
}

function makeDrawingLabelQuestion(pool,{allowRepeatedTargets=true}={}){
  const labeled=drawingLabelTerms(pool);
  if(!labeled.length)return null;
  if(session.active&&!allowRepeatedTargets&&pool.some(t=>!session.seenIds.has(t.id))&&!labeled.some(t=>!session.seenIds.has(t.id)))return null;
  const target=pickPracticeTerm(labeled);
  const label=pickDrawingLabel(target);
  if(!target||!label)return null;
  return {
    term:target,answer:target.term,
    prompt:`A civil drawing uses “${label}”. What does this abbreviation most likely mean?`,
    options:shuffle(termOptions(target,terms,{candidates:drawingLabelTerms(terms),order:shuffle})),
    extra:`<div class="contrast-note"><strong>Drawing abbreviation practice.</strong> ${escapeHtml(drawingLabelNote)}</div>`
  };
}

function makeEstimatorQuestion(pool,{allowRepeatedTargets=true}={}){
  const remaining=session.active?pool.filter(t=>!session.seenIds.has(t.id)):[];
  if(session.active&&!allowRepeatedTargets&&remaining.length&&!estimatorChallengesForPool(estimatorChallenges,remaining).length)return null;
  const challenge=pickEstimatorChallenge(estimatorChallenges,pool,Math.random,session.active?session.seenIds:[]);
  if(!challenge)return null;
  const term=termById(challenge.term_id);
  const correct=challenge.options.find(option=>option.correct===true);
  if(!term||!correct)return null;
  return {
    term,
    answer:correct.text,
    prompt:`${challenge.scenario} ${challenge.question}`,
    options:shuffle(challenge.options.map(option=>option.text)),
    extra:`<div class="contrast-note"><strong>${escapeHtml(challenge.title)}</strong> · Generic estimator decision</div>`,
    estimatorExplanation:challenge.explanation
  };
}

function renderChoiceQuestion({t,prompt,answer,mode,options,extra='',compareWith=null,estimatorExplanation=''}){
  currentQuestion={term:t,answer,mode,compareWith,estimatorExplanation};
  markSessionTerm(t);
  els.quiz.dataset.answered='no';
  const canSpeakBeforeAnswer=mode==='en-ru';
  const speakButton=canSpeakBeforeAnswer?'<button class="speak-question secondary" type="button">Listen</button>':'';
  els.quiz.innerHTML=`${extra}<div class="quiz-meta"><span>${escapeHtml(categoryLabel(t.category))}</span>${speakButton}</div><h2 class="quiz-question">${escapeHtml(prompt)}</h2><div class="quiz-options">${options.map(o=>`<button class="quiz-option" data-answer="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join('')}</div><div id="feedback" role="status" aria-live="polite" aria-atomic="true"></div>`;
  if(canSpeakBeforeAnswer)els.quiz.querySelector('.speak-question').addEventListener('click',()=>speak(t.term));
  els.quiz.querySelectorAll('.quiz-option').forEach(b=>b.addEventListener('click',()=>answerQuestion(b)));
}

function renderTypedQuestion(t){
  // A translation prompt is asked only in the learner's own support language.
  const recallPrompt=pickTypedPrompt(t,Math.random,loadProfile()?.supportLanguage||'en');
  currentQuestion={term:t,answer:t.term,mode:'typed',compareWith:null,promptKind:recallPrompt.kind};
  markSessionTerm(t);
  els.quiz.dataset.answered='no';
  const hint=recallPrompt.kind==='drawing-label'
    ?`Write the full term, not just the abbreviation. ${drawingLabelNote}`
    :'Hyphens, spaces and capitalization are normalized. Legitimate English aliases are accepted.';
  els.quiz.innerHTML=`<div class="quiz-meta"><span>${escapeHtml(categoryLabel(t.category))}</span><span class="recall-badge">Active recall · ${escapeHtml(recallPrompt.kind)}</span></div><h2 class="quiz-question">${escapeHtml(recallPrompt.prompt)}</h2><div class="typed-answer-row"><input id="typedAnswer" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the English term" /><button id="checkTypedAnswer" type="button">Check answer</button></div><div class="small-muted typed-hint">${escapeHtml(hint)}</div><div id="feedback" role="status" aria-live="polite" aria-atomic="true"></div>`;
  const input=document.querySelector('#typedAnswer');
  document.querySelector('#checkTypedAnswer').addEventListener('click',submitTypedAnswer);
  input.addEventListener('keydown',e=>{if(e.key==='Enter')submitTypedAnswer()});
  input.focus();
}

function renderEmptyPractice(message){
  currentQuestion=null;
  els.quiz.dataset.answered='yes';
  els.quiz.innerHTML=`<div class="empty" role="status">${escapeHtml(message)}</div>`;
  renderSessionStatus();
}

function scopeEmptyMessage(){
  const scope=els.practiceScope.value;
  const cat=els.practiceCategory.value;
  const suffix=cat==='all'?'':` in ${categoryLabel(cat)}`;
  if(scope==='focus')return `No words in My Words${suffix}. Choose a learning pack or add a term from work.`;
  if(scope==='due')return `No words are due${suffix}.`;
  if(scope==='weak')return `No weak words${suffix} yet.`;
  if(scope==='new')return `No new words${suffix}.`;
  return `No words match this practice selection${suffix}.`;
}

function makeQuestion(){
  if(!terms.length)return;
  const pool=selectedPool();
  if(!pool.length){renderEmptyPractice(scopeEmptyMessage());return}

  let mode=els.practiceMode.value;
  const mixed=mode==='mixed';
  if(mixed)mode=shuffle(mixedPracticeModes(loadProfile()?.supportLanguage||'en'))[0];

  if(mode==='typed'){
    const t=pickPracticeTerm(pool);
    renderTypedQuestion(t);renderSessionStatus();return;
  }

  if(mode==='drawing-label'){
    const q=makeDrawingLabelQuestion(pool,{allowRepeatedTargets:!mixed});
    if(q){renderChoiceQuestion({t:q.term,prompt:q.prompt,answer:q.answer,mode,options:q.options,extra:q.extra});renderSessionStatus();return}
    if(!mixed){renderEmptyPractice('No drawing abbreviations exist for this practice selection. Broaden the scope or choose another mode.');return}
    mode='scenario';
  }

  if(mode==='estimator'){
    const q=makeEstimatorQuestion(pool,{allowRepeatedTargets:!mixed});
    if(q){renderChoiceQuestion({t:q.term,prompt:q.prompt,answer:q.answer,mode,options:q.options,extra:q.extra,estimatorExplanation:q.estimatorExplanation});renderSessionStatus();return}
    if(!mixed){renderEmptyPractice('No estimator scenario is linked to this practice selection yet. Broaden the scope or choose another mode.');return}
    mode='scenario';
  }

  let t,prompt,answer,field,extra='',options=[],compareWith=null;
  if(mode==='contrast'){
    const q=makeContrastQuestion(pool,{allowRepeatedTargets:!mixed});
    if(!q){
      if(mixed)mode='scenario';
      else{renderEmptyPractice('No Similar terms pair exists for this practice selection. Choose another mode or broader scope.');return}
    }else{
      t=q.term;prompt=q.prompt;answer=q.answer;options=q.options;extra=q.extra;compareWith=q.compareWith;
    }
  }

  let candidatePool=pool;
  if(mode==='visual'){
    const drawn=pictureQuestionPool(pool,hasOwnDrawing,{seenIds:session.seenIds,avoidRepeats:mixed&&session.active});
    if(drawn.length)candidatePool=drawn;
    else if(mixed)mode='scenario';
    else{renderEmptyPractice('No term in this practice selection has its own drawing yet. Broaden the scope or choose another mode.');return}
  }

  if(mode!=='contrast'){
    t=pickPracticeTerm(candidatePool);
    if(mode==='en-ru'){prompt=`What does “${t.term}” mean in Russian?`;answer=t.translation_ru[0];field=x=>x.translation_ru[0]}
    else if(mode==='ru-en'){prompt=`What is the English term for “${t.translation_ru[0]}”?`;answer=t.term;field=x=>x.term}
    else if(mode==='uk-en'){prompt=`What is the English construction term for “${t.translation_uk[0]}”?`;answer=t.term;field=x=>x.term}
    else if(mode==='vi-en'){prompt=`What is the English construction term for “${t.translation_vi[0]}”?`;answer=t.term;field=x=>x.term}
    else if(mode==='definition'){prompt=maskDefinitionAnswer(t);answer=t.term;field=x=>x.term}
    else if(mode==='scenario'){prompt=t.scenario;answer=t.term;field=x=>x.term}
    else if(mode==='visual'){prompt='Identify the construction term shown by this diagram.';answer=t.term;field=x=>x.term;extra=renderTermVisual(t,{quiz:true})}
    else{prompt=`Complete the sentence: ${blankExample(t)}`;answer=t.term;field=x=>x.term}
    const candidates=chooseDistractors(t,field);
    const fallback=shuffle(distractorPool(t,terms)).map(field);
    options=shuffle(buildUniqueOptions(answer,candidates,fallback,4));
  }

  renderChoiceQuestion({t,prompt,answer,mode,options,extra,compareWith});
  renderSessionStatus();
}

function answerLanguageMarkup(term){
  const support=selectedFeedbackLanguage(term,loadProfile()?.supportLanguage||'en');
  if(!support)return '';
  return '<div class="small-muted">'+escapeHtml(support.label)+': '+escapeHtml(support.text)+'</div>';
}

function feedbackMarkup(correct,userAnswer=''){
  const contrast=currentQuestion.compareWith?`<div class="contrast-note"><strong>Compare with ${escapeHtml(currentQuestion.compareWith.term)}:</strong> ${escapeHtml(currentQuestion.compareWith.definition_en)}</div>`:'';
  const caution=currentQuestion.term.common_mistakes?.length?`<div class="contrast-note"><strong>Watch out:</strong> ${escapeHtml(currentQuestion.term.common_mistakes.join(' '))}</div>`:'';
  const aliases=currentQuestion.term.aliases_en?.length?`<div class="small-muted">Also accepted: ${escapeHtml(currentQuestion.term.aliases_en.join(', '))}</div>`:'';
  const drawingLabels=currentQuestion.term.drawing_labels?.length?`<div class="small-muted">Common drawing label(s): ${escapeHtml(currentQuestion.term.drawing_labels.join(', '))} · verify the project legend.</div>`:'';
  const estimator=currentQuestion.estimatorExplanation?`<div class="contrast-note"><strong>Estimator reasoning:</strong> ${escapeHtml(currentQuestion.estimatorExplanation)}</div>`:'';
  const yourAnswer=userAnswer&&!correct?`<div class="small-muted">Your answer: ${escapeHtml(userAnswer)}</div>`:'';
  return `<div class="feedback"><strong>${correct?'Correct':'Not quite'}.</strong> <strong>${escapeHtml(currentQuestion.term.term)}</strong> — ${escapeHtml(currentQuestion.term.definition_en)}${yourAnswer}${aliases}${drawingLabels}${answerLanguageMarkup(currentQuestion.term)}${estimator}${contrast}${caution}<button class="feedback-speak secondary" type="button">Listen to ${escapeHtml(currentQuestion.term.term)}</button></div>`;
}

function setSessionControlsLocked(locked){
  els.practiceScope.disabled=locked;
  els.practiceCategory.disabled=locked;
  els.practiceMode.disabled=locked;
  const quick=document.querySelector('#quickSession');
  quick.disabled=locked;
  quick.textContent=locked?'Quick 10 running':'Quick 10';
  document.querySelector('#newQuestion').textContent=locked?'Next question':'New question';
}

function finishSessionIfNeeded(){
  if(!session.active||session.done<session.total)return false;
  const finished={...session,completedAt:new Date().toISOString()};
  recordSession(learningState,finished);
  const pct=Math.round(session.correct/session.total*100);
  session.active=false;
  clearActiveSession();
  setSessionControlsLocked(false);
  els.sessionStatus.innerHTML=`Session complete: <strong>${session.correct}/${session.total}</strong> correct (${pct}%). Saved to Progress.`;
  renderProgressView();
  return true;
}

function completeAnswer(correct,{button=null,userAnswer=''}={}){
  if(!currentQuestion||els.quiz.dataset.answered==='yes')return;
  els.quiz.dataset.answered='yes';
  updateProgress(currentQuestion.term.id,correct);
  if(session.active){session.done++;if(correct)session.correct++}

  els.quiz.querySelectorAll('.quiz-option').forEach(b=>{
    if(b.dataset.answer===currentQuestion.answer)b.classList.add('correct');
    else if(b===button)b.classList.add('wrong');
    b.disabled=true;
  });
  const typedInput=document.querySelector('#typedAnswer');
  const typedButton=document.querySelector('#checkTypedAnswer');
  if(typedInput)typedInput.disabled=true;
  if(typedButton)typedButton.disabled=true;

  document.querySelector('#feedback').innerHTML=feedbackMarkup(correct,userAnswer);
  document.querySelector('.feedback-speak')?.addEventListener('click',()=>speak(currentQuestion.term.term));
  renderSessionStatus();
  const finished=finishSessionIfNeeded();
  if(!finished&&session.active)saveActiveSession(session);
  if(!finished&&session.active){
    document.querySelector('#feedback').insertAdjacentHTML('beforeend','<button class="feedback-next" type="button">Next question</button>');
    document.querySelector('.feedback-next')?.addEventListener('click',nextQuestion);
  }
}

function answerQuestion(button){completeAnswer(button.dataset.answer===currentQuestion.answer,{button})}
function submitTypedAnswer(){
  if(!currentQuestion||els.quiz.dataset.answered==='yes')return;
  const input=document.querySelector('#typedAnswer');
  const raw=input?.value.trim()||'';
  if(!raw){input?.focus();return}
  completeAnswer(typedAnswerMatches(raw,currentQuestion.term,currentQuestion.promptKind),{userAnswer:raw});
}

function nextQuestion(){makeQuestion()}
function startPackSession(packIds,packId='custom'){
  if(session.active){switchView('practice');return false}
  const pool=[...new Set(packIds||[])].map(termById).filter(Boolean);
  if(!pool.length){renderEmptyPractice('This learning pack has no available terms.');return false}
  session={
    active:true,total:Math.min(10,pool.length),done:0,correct:0,startedAt:new Date().toISOString(),
    mode:'mixed',scope:`pack:${packId}`,category:'all',
    seenIds:new Set(),poolIds:pool.map(term=>term.id)
  };
  els.practiceMode.value='mixed';els.practiceScope.value='all';els.practiceCategory.value='all';
  currentQuestion=null;els.quiz.dataset.answered='yes';
  setSessionControlsLocked(true);saveActiveSession(session);switchView('practice');return true;
}

function startQuickSession(){
  const initialPool=selectedPool();
  if(!initialPool.length){
    renderEmptyPractice(scopeEmptyMessage());
    return;
  }
  session={
    active:true,total:10,done:0,correct:0,startedAt:new Date().toISOString(),
    mode:'mixed',scope:els.practiceScope.value,category:els.practiceCategory.value,
    seenIds:new Set(),poolIds:initialPool.map(term=>term.id)
  };
  els.practiceMode.value='mixed';
  setSessionControlsLocked(true);
  saveActiveSession(session);
  makeQuestion();
}
function renderSessionStatus(){
  if(!session.active){
    if(!els.sessionStatus.innerHTML)els.sessionStatus.innerHTML=`<span>Smart review adapts to your mistakes. My Words currently contains ${focusIds.size} term${focusIds.size===1?'':'s'}.</span>`;
    return;
  }
  const pct=Math.round((session.done/session.total)*100);
  els.sessionStatus.innerHTML=`<div class="practice-progress-head"><strong>${session.done} of ${session.total}</strong><span>${session.correct} correct</span></div><div class="practice-progress-track" aria-label="${pct}% complete"><span style="width:${pct}%"></span></div>`;
}

function renderReviewLists(){
  if(!terms.length)return;
  const due=dueTerms().sort((a,b)=>new Date(progressRecord(a.id).due)-new Date(progressRecord(b.id).due));
  els.reviewList.innerHTML=due.length?due.map(t=>row(t,'Due now')).join(''):'<div class="empty">Nothing is due yet. Practice some words first.</div>';
  const weak=weakTerms();
  els.weakList.innerHTML=weak.length?weak.map(t=>row(t,`Weakness ${weaknessScore(progressRecord(t.id)).toFixed(1)}`)).join(''):'<div class="empty">No weak words yet.</div>';
}
function row(t,right){
  const r=progressRecord(t.id);
  const focus=focusIds.has(t.id)?' · focus':'';
  return `<div class="list-row"><div><strong>${escapeHtml(t.term)}</strong><div class="small-muted">${escapeHtml(t.definition_en)}</div><div class="tiny-muted">${escapeHtml(categoryLabel(t.category))}${focus} · ${r.correct||0} correct / ${r.wrong||0} wrong</div></div><span>${escapeHtml(right)}</span></div>`;
}

function lastDays(count=7){
  const out=[];
  for(let i=count-1;i>=0;i--){
    const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-i);
    const key=localDateKey(d);const day=dailySummary(learningState,key);
    out.push({key,label:d.toLocaleDateString(undefined,{weekday:'short'}),attempts:day.attempts,correct:day.correct,goal:day.goal});
  }
  return out;
}

function renderProgressView(){
  if(!terms.length)return;
  const days=lastDays(7);
  const sevenAttempts=days.reduce((s,d)=>s+d.attempts,0);
  const sevenCorrect=days.reduce((s,d)=>s+d.correct,0);
  const sevenAccuracy=sevenAttempts?Math.round(sevenCorrect/sevenAttempts*100):0;
  const allAttempts=Object.values(learningState.daily).reduce((s,d)=>s+(Number(d.attempts)||0),0);
  const streak=calculateStreak(learningState);
  const maxAttempts=Math.max(1,...days.map(d=>d.attempts));
  els.progressOverview.innerHTML=`
    <div class="progress-metrics">
      <div class="stat"><span>Total reviews</span><strong>${allAttempts}</strong></div>
      <div class="stat"><span>7-day accuracy</span><strong>${sevenAccuracy}%</strong></div>
      <div class="stat"><span>Current streak</span><strong>${streak}</strong></div>
      <div class="stat"><span>Focus words</span><strong>${focusIds.size}</strong></div>
      <div class="stat"><span>Saved sessions</span><strong>${learningState.sessions.length}</strong></div>
    </div>
    <div class="week-chart" aria-label="Reviews during the last seven days">
      ${days.map(d=>`<div class="day-bar"><span class="bar-count">${d.attempts}</span><div class="bar-track"><span style="height:${Math.max(4,Math.round(d.attempts/maxAttempts*100))}%"></span></div><small>${escapeHtml(d.label)}</small></div>`).join('')}
    </div>`;

  const hardest=weakTerms().slice(0,8);
  els.hardestWords.innerHTML=hardest.length?hardest.map(t=>row(t,weaknessScore(progressRecord(t.id)).toFixed(1))).join(''):'<div class="empty">Answer some questions and your hardest words will appear here.</div>';

  const recent=learningState.sessions.slice(0,10);
  els.sessionHistory.innerHTML=recent.length?recent.map(s=>{
    const pct=s.total?Math.round(s.correct/s.total*100):0;
    const when=new Date(s.completedAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    const cat=s.category==='all'?'All categories':categoryLabel(s.category);
    return `<div class="list-row"><div><strong>Quick ${s.total}</strong><div class="small-muted">${escapeHtml(cat)} · ${escapeHtml(s.scope)}</div><div class="tiny-muted">${escapeHtml(when)}</div></div><span>${s.correct}/${s.total} · ${pct}%</span></div>`;
  }).join(''):'<div class="empty">Completed Quick 10 sessions will be saved here.</div>';
}

function renderDrawingQuestion(){
  if(!terms.length)return;
  const scene=drawingScenes.find(s=>s.id===els.drawingScene.value)||drawingScenes[0];
  const previous=currentDrawingTarget?.termId;
  currentDrawingTarget=randomDrawingTarget(scene,previous);
  const term=termById(currentDrawingTarget.termId);
  if(!term){els.drawingChallenge.innerHTML='<div class="empty">This scene references a missing vocabulary term.</div>';return}
  const labels=scene.targets.map(t=>t.label);
  els.drawingChallenge.dataset.answered='no';
  els.drawingChallenge.innerHTML=`
    ${renderDrawingScene(scene)}
    <div class="drawing-question-card">
      <div class="quiz-meta"><span>${escapeHtml(scene.title)}</span><span class="recall-badge">Drawing reading</span></div>
      <h2 class="quiz-question">Which callout identifies <strong>${escapeHtml(term.term)}</strong>?</h2>
      <div class="drawing-options">${labels.map(label=>`<button class="drawing-option" data-label="${label}">${label}</button>`).join('')}</div>
      <div id="drawingFeedback" role="status" aria-live="polite" aria-atomic="true"></div>
    </div>`;
  els.drawingChallenge.querySelectorAll('.drawing-option').forEach(btn=>btn.addEventListener('click',()=>answerDrawingQuestion(btn,term)));
}

function answerDrawingQuestion(button,term){
  if(els.drawingChallenge.dataset.answered==='yes')return;
  els.drawingChallenge.dataset.answered='yes';
  const correct=button.dataset.label===currentDrawingTarget.label;
  updateProgress(term.id,correct);
  els.drawingChallenge.querySelectorAll('.drawing-option').forEach(btn=>{
    if(btn.dataset.label===currentDrawingTarget.label)btn.classList.add('correct');
    else if(btn===button)btn.classList.add('wrong');
    btn.disabled=true;
  });
  document.querySelector('#drawingFeedback').innerHTML=`<div class="feedback"><strong>${correct?'Correct':'Not quite'}.</strong> Callout <strong>${currentDrawingTarget.label}</strong> is ${escapeHtml(term.term)} — ${escapeHtml(term.definition_en)}${answerLanguageMarkup(term)}<button class="drawing-speak secondary" type="button">Listen</button></div>`;
  document.querySelector('.drawing-speak')?.addEventListener('click',()=>speak(term.term));
}

function switchView(view){
  document.querySelectorAll('.tab').forEach(tab=>{
    const active=tab.dataset.view===view;
    tab.classList.toggle('active',active);
    // Keep keyboard and assistive-technology navigation in sync immediately.
    if(active)tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
  });
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.querySelector(`#${view}View`)?.classList.add('active');
  if(view==='practice'&&(!currentQuestion||els.quiz.dataset.answered==='yes'))nextQuestion();
  if(view==='drawing')renderDrawingQuestion();
  if(view==='progress')renderProgressView();
  if(view==='review'||view==='weak')renderReviewLists();
}

function updateUndoControl(){
  const button=document.querySelector('#undoProgressImport');
  if(button)button.hidden=!hasPreImportSnapshot();
}
function downloadProgressFile(name,payload){
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  const href=URL.createObjectURL(blob);
  a.href=href;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(href),0);
}
function exportProgress(){
  downloadProgressFile('construction-vocabulary-progress-v3.json',
    createProgressBackup(learningState,loadProfile(),loadPersonalFocus()));
}
async function importProgress(file){
  try{
    if(file.size>5*1024*1024)throw new Error('Backup exceeds the 5 MB import limit.');
    const parsed=parseProgressBackup(JSON.parse(await file.text()));
    const currentCount=Object.keys(learningState.progress||{}).length;
    const message='Import '+parsed.importedTerms+' term progress records?\n\n'+
      'This will replace progress currently saved for '+currentCount+' terms on this device. '+
      'A local restore point will be created so you can undo this import.';
    if(!window.confirm(message))return;
    applyProgressBackup(parsed);
    alert('Progress imported. To restore the previous data, use Settings > Undo last import.');
    window.location.reload();
  }catch(error){
    alert('Progress was NOT imported: '+(error?.message||'Invalid backup file.'));
  }finally{
    const picker=document.querySelector('#importProgress');
    if(picker)picker.value='';
    updateUndoControl();
  }
}
function undoProgressImport(){
  if(!window.confirm('Restore the progress saved before the last import? This will replace your current device progress.'))return;
  try{
    undoLastProgressImport();
    window.location.reload();
  }catch(error){
    alert('Could not undo import: '+(error?.message||'Restore failed.'));
    updateUndoControl();
  }
}

async function fetchJson(path){
  const response=await fetch(path);
  if(!response.ok)throw new Error(`Could not load ${path}`);
  return response.json();
}

async function fetchFocusData(){
  try{return await fetchJson('data/focus-terms.json')}
  catch(error){console.warn('Focus list unavailable; continuing without it.',error);return {version:1,terms:[]}}
}

async function init(){
  const [coreTerms,expandedTerms,loadedCategories,loadedFillExamples,focusData,termMetadata,loadedEstimatorChallenges]=await Promise.all([
    fetchJson('data/terms.json'),
    fetchJson('data/terms-expansion.json'),
    fetchJson('data/categories.json'),
    fetchJson('data/fill-examples.json'),
    fetchFocusData(),
    fetchJson('data/term-meta.json'),
    fetchJson('data/estimator-challenges.json')
  ]);
  terms=mergeTermMetadata([...coreTerms,...expandedTerms],termMetadata);categories=loadedCategories;
  drawingLabelNote=typeof termMetadata?.note==='string'&&termMetadata.note.trim()?termMetadata.note:drawingLabelNote;
  estimatorChallenges=Array.isArray(loadedEstimatorChallenges)?loadedEstimatorChallenges:[];
  fillExamples=loadedFillExamples&&typeof loadedFillExamples==='object'&&!Array.isArray(loadedFillExamples)?loadedFillExamples:{};
  const ids=terms.map(t=>t.id);
  if(new Set(ids).size!==ids.length)throw new Error('Duplicate vocabulary IDs detected.');
  const idSet=new Set(ids);
  const rawFocus=Array.isArray(focusData?.terms)?focusData.terms:[];
  const missingFocus=rawFocus.filter(item=>!idSet.has(item.id));
  if(missingFocus.length)console.warn(`Ignoring focus IDs missing from current vocabulary: ${missingFocus.map(item=>item.id).join(', ')}`);
  ownerFocusEntries=rawFocus.filter(item=>idSet.has(item.id));
  refreshFocusSource();

  try{
    const savedQuery=sessionStorage.getItem('construction-vocab-dictionary-query');
    const savedCategory=sessionStorage.getItem('construction-vocab-dictionary-category');
    if(savedQuery)els.search.value=savedQuery;
    if(savedCategory&&[...els.category.options].some(option=>option.value===savedCategory))els.category.value=savedCategory;
  }catch{}

  categories.forEach(c=>{
    const option=`<option value="${c.id}">${escapeHtml(c.label)}</option>`;
    els.category.insertAdjacentHTML('beforeend',option);
    els.practiceCategory.insertAdjacentHTML('beforeend',option);
  });
  drawingScenes.forEach(scene=>els.drawingScene.insertAdjacentHTML('beforeend',`<option value="${scene.id}">${escapeHtml(scene.title)}</option>`));

  renderStats();renderDailyGoal();renderTodayDue();renderDictionary();renderReviewLists();renderProgressView();renderSessionStatus();
  installSequenceControls(document);
  document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>switchView(t.dataset.view)));
  els.search.addEventListener('input',()=>{
    // Typing a new dictionary query searches the entire vocabulary; category filters are for browsing.
    if(els.search.value.trim())els.category.value='all';
    try{sessionStorage.setItem('construction-vocab-dictionary-query',els.search.value)}catch{}
    renderDictionary();
  });
  els.category.addEventListener('change',()=>{
    try{sessionStorage.setItem('construction-vocab-dictionary-category',els.category.value)}catch{}
    renderDictionary();
  });
  document.querySelector('#newQuestion').addEventListener('click',nextQuestion);
  document.querySelector('#quickSession').addEventListener('click',startQuickSession);
  els.practiceMode.addEventListener('change',nextQuestion);
  els.practiceScope.addEventListener('change',()=>{els.sessionStatus.textContent='';nextQuestion();renderSessionStatus()});
  els.practiceCategory.addEventListener('change',nextQuestion);
  els.drawingScene.addEventListener('change',renderDrawingQuestion);
  document.querySelector('#newDrawingQuestion').addEventListener('click',renderDrawingQuestion);
  document.querySelector('#exportProgress').addEventListener('click',exportProgress);
  document.querySelector('#importProgress').addEventListener('change',e=>e.target.files[0]&&importProgress(e.target.files[0]));
  document.querySelector('#undoProgressImport').addEventListener('click',undoProgressImport);
  updateUndoControl();
  window.addEventListener('learner-focus-changed',()=>{
    refreshFocusSource();els.sessionStatus.textContent='';
    renderStats();renderDailyGoal();renderTodayDue();renderDictionary();renderReviewLists();renderProgressView();renderSessionStatus();
  });

  const resumed=loadActiveSession(ids);
  if(resumed){
    session=resumed;
    els.practiceMode.value='mixed';
    els.practiceScope.value=resumed.scope.startsWith('pack:')?'all':resumed.scope;
    els.practiceCategory.value=resumed.category;
    setSessionControlsLocked(true);
    switchView('practice');
  }

  window.ConstructionTrainer={
    startPackSession,
    isSessionActive:()=>session.active,
    findTerm,
    searchTerms,
    getProgressForIds,
    getTerms:()=>terms.map(term=>({...term})),
    switchView,
    showTermInDictionary(id){
      const term=termById(id);if(!term)return false;
      els.search.value=term.term;renderDictionary();switchView('dictionary');return true;
    }
  };
  const loadStatus=document.querySelector('#appLoadStatus');
  if(loadStatus)loadStatus.hidden=true;
  window.addEventListener('pageshow',event=>{if(event.persisted)reloadStoredProgress()});
  window.addEventListener('storage',event=>{if(event.key===STATE_KEY)reloadStoredProgress()});
  window.dispatchEvent(new CustomEvent('trainer-ready',{detail:window.ConstructionTrainer}));
  try{
    const savedScroll=Number(sessionStorage.getItem('construction-vocab-dictionary-scroll')||'0');
    if(savedScroll>0)requestAnimationFrame(()=>window.scrollTo(0,savedScroll));
  }catch{}
}

init().catch(err=>{
  const status=document.querySelector('#appLoadStatus');
  if(status){
    status.hidden=false;
    status.dataset.state='error';
    status.setAttribute('role','alert');
    status.innerHTML=`<strong>Vocabulary could not load:</strong> ${escapeHtml(err.message)}. <button id="retryAppLoad" type="button">Retry loading</button>`;
    status.querySelector('#retryAppLoad')?.addEventListener('click',()=>window.location.reload());
  }else{
    document.querySelector('main')?.insertAdjacentHTML('afterbegin',`<div class="empty fatal-error" role="alert">App failed to load: ${escapeHtml(err.message)}.</div>`);
  }
  console.error(err);
});