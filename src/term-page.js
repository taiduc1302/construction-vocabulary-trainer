import {renderTermVisual,hasOwnDrawing} from './visuals-all.js';
import {renderConstructionSequence,installSequenceControls} from './visual-sequences.js';
import {mergeTermMetadata} from './practice-engine.js';
import {findExactVocabularyTerm} from './term-search.js';
import {renderTermTrees} from './term-tree.js';
import {loadProfile,loadPersonalFocus,savePersonalFocus,addCapturedFocus} from './learner-profile.js';
import {systemForTerm,loadSystemFigures,mountFigure} from './systems.js';

function escapeHtml(value=''){
  return String(value).replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
}
async function fetchJson(path){const r=await fetch(path);if(!r.ok)throw new Error(`Could not load ${path}`);return r.json()}
// A term that belongs to a system (for example Duct bank) shows that system's generated figures
// with its own part selected. If the figures cannot be loaded, the small stand-alone diagram is used.
async function renderSystemFigure(host,{system,part},term,fallbackMarkup){
  if(!host)return;
  try{
    const {FIGURES,PARTS,CROPS}=await loadSystemFigures(system);
    const partById=Object.fromEntries(PARTS.map(item=>[item.id,item]));
    const available=system.figures.filter(figure=>!part||FIGURES[figure.id].includes(`data-part="${part}"`));
    const figures=available.length?available:system.figures;
    let current=figures[0].id,selected=part;
    host.innerHTML=`
      <div class="fig-tabs" role="tablist" aria-label="Figures">${figures.map(figure=>`<button type="button" role="tab" data-figure="${figure.id}"><b>${escapeHtml(figure.n)}</b>${escapeHtml(figure.title)}</button>`).join('')}</div>
      <div class="fig-stage"></div>
      <p class="fig-note" role="status" aria-live="polite"></p>
      <div class="plate-foot"><a class="is-primary" href="${system.explorer}?fig=${figures[0].id}${part?`&sel=${part}`:''}">Open in Explorer</a><a href="${system.explorer}?fig=sequence">Build sequence</a><a href="${system.explorer}?mode=study">Study the parts</a><a href="${system.lesson}">Lesson ${escapeHtml(system.lessonNumber)}</a></div>`;
    const stage=host.querySelector('.fig-stage'),note=host.querySelector('.fig-note');
    const describe=()=>{
      const item=selected&&partById[selected];
      const linked=item&&system.partTerm[item.id]&&system.partTerm[item.id]!==term.id;
      note.innerHTML=item
        ?`<b>${item.n} · ${escapeHtml(item.en)}</b>${linked?` — <a href="term.html?term=${encodeURIComponent(system.partTerm[item.id])}">open this term</a>`:''}`
        :'Example for learning the vocabulary, not a design. Tap a part to name it.';
    };
    const draw=()=>{
      host.querySelectorAll('[data-figure]').forEach(button=>button.setAttribute('aria-selected',String(button.dataset.figure===current)));
      const figure=mountFigure(stage,FIGURES[current],{crop:CROPS[current],compact:true,onPick(id){selected=selected===id?null:id;figure.select(selected);describe()}});
      figure.select(selected&&figure.has(selected)?selected:null);
      describe();
    };
    host.querySelectorAll('[data-figure]').forEach(button=>button.addEventListener('click',()=>{current=button.dataset.figure;draw()}));
    draw();
  }catch(error){
    console.warn('System figure unavailable; showing the standard term diagram.',error);
    host.outerHTML=fallbackMarkup;
    installSequenceControls(document);
  }
}

async function init(){
  const [core,expanded,meta,treeData]=await Promise.all([
    fetchJson('data/terms.json'),fetchJson('data/terms-expansion.json'),fetchJson('data/term-meta.json'),
    fetchJson('data/term-trees.json').catch(error=>{console.warn('Term trees unavailable; showing standard term page.',error);return null})
  ]);
  const terms=mergeTermMetadata([...core,...expanded],meta);
  const query=new URLSearchParams(location.search).get('term')||'';
  const term=findExactVocabularyTerm(terms,query);
  const host=document.querySelector('#termPage');
  if(!term){
    document.title='Term not found · Civil Construction English';
    host.innerHTML='<section class="term-not-found"><h1>Term not found</h1><p>Try the main dictionary search.</p><a href="./">Open dictionary</a></section>';
    return;
  }
  document.title=`${term.term} — construction meaning · Civil Construction English`;
  const related=term.related_terms?.map(id=>terms.find(item=>item.id===id)).filter(Boolean).slice(0,8)||[];
  let treeMarkup='';
  try{if(treeData)treeMarkup=renderTermTrees(treeData,terms,term.id)}
  catch(error){console.warn('Cannot render term tree; keeping term card visible.',error)}
  const inSystem=systemForTerm(term.id);
  const categoryLabel=String(term.category||'').replace(/[-_]/g,' ');
  const labels=(term.drawing_labels||term.abbreviations||[]).slice(0,4);
  const ru=(term.translation_ru||[]).join(', '),uk=(term.translation_uk||[]).join(', '),vi=(term.translation_vi||[]).join(', ');
  // Support language: the learner's saved choice, else the browser's language if it is one we support.
  const browserLanguage=(navigator.language||'').slice(0,2).toLowerCase();
  const supportLanguage=loadProfile()?.supportLanguage||(['ru','uk','vi'].includes(browserLanguage)?browserLanguage:'');
  if(supportLanguage)document.body.dataset.supportLanguage=supportLanguage;
  const legacyVisual=`
      <div class="term-public-visual">
        ${hasOwnDrawing(term)?'<button class="diagram-expand secondary" type="button" aria-expanded="false">Expand diagram</button>':''}
        ${renderTermVisual(term)}
      </div>
      ${renderConstructionSequence(term.id)}`;
  host.innerHTML=`
    <article class="term-spread term-public-card">
      <div class="term-text">
        <p class="term-public-kicker">Dictionary / ${escapeHtml(categoryLabel)}</p>
        <h1>${escapeHtml(term.term)}</h1>
        <div class="term-say">
          <span class="term-public-pronunciation">${escapeHtml(term.pronunciation||'')}</span>
          <button id="listenTerm" type="button" class="secondary">Listen</button>
          ${labels.map(label=>`<span class="cea-tag">${escapeHtml(label)}</span>`).join('')}
        </div>
        <dl class="term-tr">
          ${ru?`<dt class="translation-ru">RU</dt><dd class="translation-ru" lang="ru">${escapeHtml(ru)}</dd>`:''}
          ${uk?`<dt class="translation-uk">UA</dt><dd class="translation-uk" lang="uk">${escapeHtml(uk)}</dd>`:''}
          ${vi?`<dt class="translation-vi">VI</dt><dd class="translation-vi" lang="vi">${escapeHtml(vi)}</dd>`:''}
        </dl>
        <p class="term-def">${escapeHtml(term.definition_en)}</p>
        ${term.explanation_ru?`<p class="term-note translation-ru" lang="ru">${escapeHtml(term.explanation_ru)}</p>`:''}
        ${term.explanation_uk?`<p class="term-note translation-uk" lang="uk">${escapeHtml(term.explanation_uk)}</p>`:''}
        <section><h2>At work</h2><p class="term-site">${escapeHtml(term.example_en)}</p></section>
        ${term.common_mistakes?.length?`<section class="term-watch"><h2>Estimator / field check</h2><ul>${term.common_mistakes.map(item=>`<li>${escapeHtml(item)}</li>`).join('')}</ul></section>`:''}
        ${related.length?`<section><h2>Related terms</h2><div class="related-term-links">${related.map(item=>`<a href="term.html?term=${encodeURIComponent(item.id)}">${escapeHtml(item.term)}</a>`).join('')}</div></section>`:''}
        <div class="term-public-actions">
          <a href="./?learn=${encodeURIComponent(term.id)}" class="primary-link">Practice this term</a>
          <button id="addTermToWords" type="button" class="secondary">+ Add to My Words</button>
          <button id="shareTerm" type="button" class="secondary">Share</button>
        </div>
      </div>
      <aside class="term-figure" aria-label="Figure">
        ${inSystem?'<div id="systemFigure"></div>':legacyVisual}
      </aside>
    </article>
    ${treeMarkup?`<div class="term-below">${treeMarkup}</div>`:''}`;
  installSequenceControls(document);
  document.querySelector('#listenTerm')?.addEventListener('click',()=>{
    if(!('speechSynthesis' in window))return;
    const utterance=new SpeechSynthesisUtterance(term.term);utterance.lang='en-US';utterance.rate=.9;
    speechSynthesis.cancel();speechSynthesis.speak(utterance);
  });
  if(inSystem)renderSystemFigure(document.querySelector('#systemFigure'),inSystem,term,legacyVisual);
  const visual=document.querySelector('.term-public-visual');
  const visualExpand=document.querySelector('.diagram-expand');
  visualExpand?.addEventListener('click',()=>{
    const expanded=visual.classList.toggle('is-expanded');
    visualExpand.setAttribute('aria-expanded',String(expanded));
    visualExpand.textContent=expanded?'Close diagram':'Expand diagram';
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&visual?.classList.contains('is-expanded')){
      visual.classList.remove('is-expanded');
      visualExpand?.setAttribute('aria-expanded','false');
      if(visualExpand)visualExpand.textContent='Expand diagram';
      visualExpand?.focus();
    }
  });
  document.querySelector('#addTermToWords').addEventListener('click',event=>{
    savePersonalFocus(addCapturedFocus(loadPersonalFocus(),term.id));
    event.currentTarget.textContent='✓ Added to My Words';event.currentTarget.disabled=true;
  });
  document.querySelector('#shareTerm').addEventListener('click',async()=>{
    const url=location.href;
    const text=`${term.term} — ${term.definition_en}`;
    if(navigator.share){try{await navigator.share({title:term.term,text,url});return}catch(error){if(error?.name==='AbortError')return}}
    await navigator.clipboard?.writeText?.(url);
    document.querySelector('#shareTerm').textContent='Link copied';
  });
}
init().catch(error=>{
  const host=document.querySelector('#termPage');
  host.innerHTML=`<section class="term-not-found" role="alert"><h1>Could not load this term</h1><p>${escapeHtml(error.message)}</p><button id="retryTermPage" type="button">Retry loading</button> <a href="./">Open dictionary</a></section>`;
  host.querySelector('#retryTermPage')?.addEventListener('click',()=>location.reload());
});
