import {renderTermVisual} from './visuals-all.js';
import {renderConstructionSequence,installSequenceControls} from './visual-sequences.js';
import {mergeTermMetadata} from './practice-engine.js';
import {findExactVocabularyTerm} from './term-search.js';
import {renderTermTrees} from './term-tree.js';
import {loadPersonalFocus,savePersonalFocus,addCapturedFocus} from './learner-profile.js';
import {renderEngineeringExplorer} from './engineering-explorer.js';

function escapeHtml(value=''){
  return String(value).replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
}
async function fetchJson(path){const r=await fetch(path);if(!r.ok)throw new Error(`Could not load ${path}`);return r.json()}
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
  host.innerHTML=`
    <article class="term-public-card">
      <div class="term-public-head">
        <div><p class="term-public-kicker">${escapeHtml(term.category)} · construction English</p><h1>${escapeHtml(term.term)}</h1><p class="term-public-pronunciation">${escapeHtml(term.pronunciation||'')}</p></div>
        <button id="addTermToWords" type="button">+ Add to My Words</button>
      </div>
      <div class="term-public-visual">
        <button class="diagram-expand secondary" type="button" aria-expanded="false">Expand diagram</button>
        ${renderTermVisual(term)}
      </div>
      ${renderConstructionSequence(term.id)}
      ${term.id==='duct-bank'?'<div id="engineeringExplorerHost" class="engineering-explorer-host" aria-label="Interactive Duct Bank Explorer"></div>':''}
      <section><h2>What it means</h2><p>${escapeHtml(term.definition_en)}</p></section>
      ${treeMarkup}
      <div class="term-language-grid">
        <section><h2>Russian</h2><p><strong>${escapeHtml((term.translation_ru||[]).join(', '))}</strong></p><p>${escapeHtml(term.explanation_ru||'')}</p></section>
        <section><h2>Vietnamese</h2><p><strong>${escapeHtml((term.translation_vi||[]).join(', '))}</strong></p></section>
      </div>
      <section><h2>At work</h2><p>${escapeHtml(term.example_en)}</p></section>
      ${term.common_mistakes?.length?`<section class="term-watch"><h2>Estimator / field check</h2><ul>${term.common_mistakes.map(item=>`<li>${escapeHtml(item)}</li>`).join('')}</ul></section>`:''}
      ${related.length?`<section><h2>Related terms</h2><div class="related-term-links">${related.map(item=>`<a href="term.html?term=${encodeURIComponent(item.id)}">${escapeHtml(item.term)}</a>`).join('')}</div></section>`:''}
      <div class="term-public-actions">
        <a href="./?learn=${encodeURIComponent(term.id)}" class="primary-link">Practice this term</a>
        <button id="shareTerm" type="button" class="secondary">Share</button>
      </div>
    </article>`;
  installSequenceControls(document);
  if(term.id==='duct-bank'){
    const explorerHost=document.querySelector('#engineeringExplorerHost');
    if(explorerHost)renderEngineeringExplorer(explorerHost,terms,{moduleId:'duct-bank'});
  }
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
