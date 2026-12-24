// Systems: one generated figure set shared by many dictionary terms.
// A term that belongs to a system shows the system figure with its own part selected,
// instead of a small stand-alone diagram.
export const SYSTEMS=[{
  id:'duct-bank',
  title:'Duct bank',
  lessonNumber:'4.2',
  lesson:'lesson.html',
  explorer:'explorer.html',
  module:'../figures/duct-bank/figures.mjs',
  figures:[
    {id:'crossSection',n:'Fig. 1',title:'Section'},
    {id:'axonometric',n:'Fig. 2',title:'Cutaway'},
    {id:'longitudinal',n:'Fig. 3',title:'Along the run'},
    {id:'detail',n:'Fig. 4',title:'Spacers and couplings'}
  ],
  // dictionary term id -> part id in the figures (null = the whole assembly)
  terms:{
    'duct-bank':null,'conduit':'duct','duct-coupling':'coupling','duct-spacer':'base-spacer','base-spacer':'base-spacer',
    'intermediate-interlock-spacer':'intermediate-spacer','interlock-spacer':'intermediate-spacer','concrete-encasement':'concrete',
    'backfill':'backfill','pavement-restoration':'surface','trench':'trench','bedding':'bedding','pull-string':'pull-string',
    'pull-rope':'pull-string','crushed-granular-base':'granular-base','mandrel-test':null
  },
  // part id -> the dictionary term that explains it
  partTerm:{
    surface:'pavement-restoration','granular-base':'crushed-granular-base',backfill:'backfill',concrete:'concrete-encasement',duct:'conduit',
    'intermediate-spacer':'intermediate-interlock-spacer','base-spacer':'base-spacer',bedding:'bedding','pull-string':'pull-string',
    coupling:'duct-coupling',trench:'trench',manhole:'manhole'
  }
}];

export function systemForTerm(termId){
  const system=SYSTEMS.find(item=>Object.prototype.hasOwnProperty.call(item.terms,termId));
  return system?{system,part:system.terms[termId]}:null;
}

export async function loadSystemFigures(system){
  return import(system.module);
}

// The same figure can be mounted several times on one page (Today plate, dictionary preview,
// Drawings thumbnail). Pattern and marker ids must then differ per copy: a browser resolves
// url(#id) to the first element with that id, and a pattern inside a hidden view paints nothing.
let mountCount=0;
export function uniqueFigureIds(svgMarkup,suffix){
  const ids=new Set([...svgMarkup.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]));
  if(!ids.size)return svgMarkup;
  const rename=id=>ids.has(id)?`${id}-${suffix}`:id;
  return svgMarkup
    .replace(/(\sid=")([^"]+)(")/g,(all,a,id,b)=>a+rename(id)+b)
    .replace(/url\(#([^)]+)\)/g,(all,id)=>`url(#${rename(id)})`)
    .replace(/(href="#)([^"]+)(")/g,(all,a,id,b)=>a+rename(id)+b)
    .replace(/(aria-(?:labelledby|describedby)=")([^"]+)(")/g,(all,a,list,b)=>a+list.split(/\s+/).map(rename).join(' ')+b);
}

// Mount one figure into a host element. Returns helpers to select a part.
export function mountFigure(host,svgMarkup,{crop=null,compact=false,labels=true,onPick=null}={}){
  mountCount+=1;
  host.innerHTML=uniqueFigureIds(svgMarkup,`m${mountCount}`);
  host.classList.add('cea-fig');
  host.classList.toggle('cea-fig--compact',compact);
  host.classList.toggle('cea-fig--nolabels',!labels);
  const svg=host.querySelector('svg');
  if(crop)svg.setAttribute('viewBox',crop);
  if(!onPick){
    svg.setAttribute('aria-hidden','true');
    svg.querySelectorAll('[tabindex]').forEach(node=>node.removeAttribute('tabindex'));
  }else{
    svg.querySelectorAll('[data-part]').forEach(node=>{
      node.addEventListener('click',event=>{event.stopPropagation();onPick(node.dataset.part)});
      node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onPick(node.dataset.part)}});
    });
  }
  return {
    svg,
    has(part){return Boolean(svg.querySelector(`[data-part="${part}"]`))},
    select(part){
      host.classList.toggle('has-sel',Boolean(part));
      svg.querySelectorAll('[data-part]').forEach(node=>node.classList.toggle('is-sel',node.dataset.part===part));
    }
  };
}
