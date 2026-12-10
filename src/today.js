// Today: put the subject on the first screen.
// Names the hero after the learner's active path and shows a system figure the learner can open.
import {SYSTEMS,loadSystemFigures,mountFigure} from './systems.js';

const system=SYSTEMS[0];

function nameHero(){
  const title=document.querySelector('#todayTitle');
  const kicker=document.querySelector('#todayKicker');
  const pathTitle=document.querySelector('#learnerPathCard .path-copy h2')?.textContent.trim();
  if(!title)return;
  if(pathTitle){
    title.textContent=pathTitle;
    if(kicker)kicker.textContent='Today · your learning path';
  }else{
    title.textContent='Construction English for real work';
    if(kicker)kicker.textContent='Today · start here';
  }
}

async function renderPlate(){
  const host=document.querySelector('#todayPlate');
  if(!host)return;
  try{
    const {FIGURES}=await loadSystemFigures(system);
    host.innerHTML=`<span class="plate-tag">Fig. 2 · ${system.title} · cutaway</span><div class="today-figure"></div>
      <div class="plate-foot"><a class="is-primary" href="${system.lesson}">Lesson ${system.lessonNumber} · ${system.title}</a><a href="${system.explorer}">Explore the parts</a><span>15 parts · 5 figures</span></div>`;
    mountFigure(host.querySelector('.today-figure'),FIGURES.axonometric,{crop:'300 84 1150 1010',labels:false});
    const thumb=document.querySelector('#systemThumbDuctBank');
    if(thumb)mountFigure(thumb,FIGURES.crossSection,{crop:'150 545 790 500',labels:false});
  }catch(error){
    console.warn('Featured figure unavailable; Today still works without it.',error);
    host.hidden=true;
  }
}

function openRequestedView(){
  const view=new URLSearchParams(location.search).get('view');
  if(!view)return;
  const tab=document.querySelector(`.tab[data-view="${CSS.escape(view)}"]`);
  const ready=()=>document.querySelector('#appLoadStatus')?.hidden!==false;
  const go=()=>{if(ready())tab?.click();else setTimeout(go,120)};
  go();
}

// Dictionary preview: a term that belongs to a system shows the system figure with its part selected.
const PREVIEW_CROPS={crossSection:'150 545 790 500',axonometric:'330 150 1060 800',longitudinal:'300 380 900 460',detail:'60 130 1400 700'};
async function upgradePreview(){
  const detail=document.querySelector('#dictionaryDetail');
  const visual=detail?.querySelector('.dictionary-detail-visual:not(.is-system)');
  const link=detail?.querySelector('a.term-page-link');
  if(!visual||!link)return;
  const termId=new URL(link.href,location.href).searchParams.get('term');
  if(!Object.prototype.hasOwnProperty.call(system.terms,termId))return;
  const part=system.terms[termId];
  try{
    const {FIGURES}=await loadSystemFigures(system);
    if(!visual.isConnected)return;
    const figure=system.figures.find(item=>!part||FIGURES[item.id].includes(`data-part="${part}"`))||system.figures[0];
    visual.classList.add('is-system');
    visual.innerHTML=`<span class="plate-tag">${figure.n} · ${system.title}</span><div></div><div class="plate-foot"><a href="${system.explorer}?fig=${figure.id}${part?`&sel=${part}`:''}">Explore the parts</a></div>`;
    mountFigure(visual.querySelector('div'),FIGURES[figure.id],{crop:PREVIEW_CROPS[figure.id],labels:false}).select(part);
  }catch(error){console.warn('System preview unavailable; keeping the standard diagram.',error)}
}
const detailHost=document.querySelector('#dictionaryDetail');
if(detailHost)new MutationObserver(upgradePreview).observe(detailHost,{childList:true});

const pathCard=document.querySelector('#learnerPathCard');
if(pathCard)new MutationObserver(nameHero).observe(pathCard,{childList:true,subtree:true});
nameHero();
renderPlate();
openRequestedView();
