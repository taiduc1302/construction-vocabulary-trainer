const MODULE_ID='duct-bank';
const ESC_HTML={ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>ESC_HTML[char]);

const DUCT_BANK_PARTS=[
  {id:'trench',label:'Trench excavation',termId:'trench',layer:'excavation'},
  {id:'bedding',label:'Bedding',termId:'bedding',layer:'bedding'},
  {id:'base-spacer',label:'Base spacer',termId:'base-spacer',layer:'assembly'},
  {id:'conduits',label:'Conduit / DB2',termId:'conduit',layer:'assembly'},
  {id:'duct-coupling',label:'Duct coupling',termId:'duct-coupling',layer:'assembly'},
  {id:'intermediate-spacer',label:'Intermediate interlock spacer',termId:'intermediate-interlock-spacer',layer:'assembly'},
  {id:'encasement',label:'Concrete encasement',termId:'concrete-encasement',layer:'encasement'},
  {id:'backfill',label:'Backfill',termId:'backfill',layer:'backfill'},
  {id:'restoration',label:'Pavement restoration',termId:'pavement-restoration',layer:'restoration'}
];

const PROCESS_STEPS=[
  {label:'Excavate',part:'trench',text:'Open the trench to the project alignment and depth.'},
  {label:'Prepare bedding',part:'bedding',text:'Prepare the support layer before placing the conduit assembly.'},
  {label:'Set conduits',part:'base-spacer',text:'Set base spacers and assemble the conduit tiers.'},
  {label:'Join sections',part:'duct-coupling',text:'Join conduits with the specified coupling system.'},
  {label:'Encase',part:'encasement',text:'Place the concrete envelope only where shown by the project detail.'},
  {label:'Backfill',part:'backfill',text:'Replace suitable material in controlled lifts after inspection.'},
  {label:'Restore',part:'restoration',text:'Restore the surface and complete the required tie-in.'}
];

function termById(terms,id){
  return terms.find(term=>term.id===id)||null;
}

function crossSectionSvg(selected,labels,layers,stepPart){
  const selectedPart=selected?.id||'';
  const label=(part,text,x,y)=>labels
    ?`<text class="ee-label" x="${x}" y="${y}" data-ee-label-for="${part}">${escapeHtml(text)}</text>`
    :'';
  const partClass=(part,extra='')=>[
    'ee-part',
    extra,
    selectedPart===part?'is-selected':'',
    stepPart===part?'is-step-current':''
  ].filter(Boolean).join(' ');
  const layer=(id,markup)=>layers.has(id)?markup:'';
  return `
  <svg class="ee-svg ee-cross-section" viewBox="0 0 760 430" role="img" aria-label="Interactive cross-section of a duct bank">
    <g data-ee-layer="reference">
      <rect x="0" y="0" width="760" height="430" fill="#f4f7f5"/>
      <rect x="34" y="58" width="692" height="42" rx="4" fill="#b5b8b4"/>
      <text x="54" y="84" class="ee-small">SURFACE / RESTORATION LIMIT</text>
    </g>
    ${layer('restoration',`<g class="${partClass('restoration','ee-restoration')}" data-ee-part="restoration" tabindex="0" role="button" aria-label="Pavement restoration">
      <rect x="34" y="58" width="692" height="42" rx="4" fill="#6e7774"/>
      ${label('restoration','Pavement restoration',560,49)}
    </g>`)}
    ${layer('excavation',`<g class="${partClass('trench','ee-trench')}" data-ee-part="trench" tabindex="0" role="button" aria-label="Trench excavation">
      <path d="M92 100 L668 100 L625 360 L135 360 Z" fill="#d8ccb2" stroke="#9a8e71" stroke-width="3"/>
      <path d="M135 360 L625 360" stroke="#7d7057" stroke-width="8"/>
      ${label('trench','Trench excavation',70,186)}
    </g>`)}
    ${layer('bedding',`<g class="${partClass('bedding','ee-bedding')}" data-ee-part="bedding" tabindex="0" role="button" aria-label="Bedding">
      <path d="M138 320 L622 320 L610 352 L150 352 Z" fill="#cbbd99" stroke="#9b8962" stroke-width="3"/>
      ${label('bedding','Bedding',508,335)}
    </g>`)}
    ${layer('assembly',`<g class="${partClass('base-spacer','ee-base-spacer')}" data-ee-part="base-spacer" tabindex="0" role="button" aria-label="Base spacer">
      <path d="M192 300 H568" stroke="#53645f" stroke-width="12"/>
      <path d="M220 300 V326 M540 300 V326" stroke="#53645f" stroke-width="10"/>
      ${label('base-spacer','Base spacer',580,294)}
    </g>
    <g class="${partClass('conduits','ee-conduit')}" data-ee-part="conduits" tabindex="0" role="button" aria-label="Conduit and PVC DB2">
      <g fill="#edf3f1" stroke="#53645f" stroke-width="7">
        <circle cx="250" cy="260" r="42"/><circle cx="380" cy="260" r="42"/><circle cx="510" cy="260" r="42"/>
        <circle cx="250" cy="174" r="42"/><circle cx="380" cy="174" r="42"/><circle cx="510" cy="174" r="42"/>
      </g>
      ${label('conduits','Conduit / PVC DB2',92,146)}
    </g>
    <g class="${partClass('intermediate-spacer','ee-spacer')}" data-ee-part="intermediate-spacer" tabindex="0" role="button" aria-label="Intermediate interlock spacer">
      <rect x="224" y="212" width="312" height="18" rx="4" fill="#8e9d98" stroke="#53645f" stroke-width="4"/>
      <rect x="224" y="126" width="312" height="18" rx="4" fill="#8e9d98" stroke="#53645f" stroke-width="4"/>
      ${label('intermediate-spacer','Intermediate spacer',552,144)}
    </g>
    <g class="${partClass('duct-coupling','ee-coupling')}" data-ee-part="duct-coupling" tabindex="0" role="button" aria-label="Duct coupling">
      <rect x="356" y="238" width="48" height="44" rx="8" fill="#d8a44f" stroke="#7c5b2b" stroke-width="5"/>
      ${label('duct-coupling','Duct coupling',586,222)}
    </g>`)}
    ${layer('encasement',`<g class="${partClass('encasement','ee-encasement')}" data-ee-part="encasement" tabindex="0" role="button" aria-label="Concrete encasement">
      <rect x="174" y="112" width="412" height="224" rx="6" fill="#d8d9d4" fill-opacity=".78" stroke="#6d7571" stroke-width="5" stroke-dasharray="10 6"/>
      ${label('encasement','Concrete encasement',592,184)}
    </g>`)}
    ${layer('backfill',`<g class="${partClass('backfill','ee-backfill')}" data-ee-part="backfill" tabindex="0" role="button" aria-label="Backfill">
      <path d="M135 360 L625 360 L668 100 L592 100 L592 360 Z" fill="#baa889" fill-opacity=".72"/>
      <path d="M135 360 L625 360 L92 100 L168 100 Z" fill="#cbb994" fill-opacity=".72"/>
      ${label('backfill','Backfill',620,378)}
    </g>`)}
  </svg>`;
}

function planSvg(selected,labels,layers,stepPart){
  const partClass=part=>[
    'ee-part',
    selected?.id===part?'is-selected':'',
    stepPart===part?'is-step-current':''
  ].filter(Boolean).join(' ');
  const label=(text,x,y)=>labels?`<text class="ee-label" x="${x}" y="${y}">${escapeHtml(text)}</text>`:'';
  return `
  <svg class="ee-svg ee-plan" viewBox="0 0 760 430" role="img" aria-label="Interactive plan view of a duct bank">
    <rect x="0" y="0" width="760" height="430" fill="#f4f7f5"/>
    <g class="${partClass('trench')}" data-ee-part="trench" tabindex="0" role="button" aria-label="Trench alignment">
      <path d="M110 98 H650 V332 H110 Z" fill="#e0d4ba" stroke="#817557" stroke-width="4"/>
      ${label('Trench alignment',130,126)}
    </g>
    <g class="${partClass('conduits')}" data-ee-part="conduits" tabindex="0" role="button" aria-label="Conduit and duct bank layout">
      <g fill="#eef3f1" stroke="#53645f" stroke-width="7">
        <rect x="170" y="155" width="420" height="46" rx="23"/>
        <rect x="170" y="215" width="420" height="46" rx="23"/>
        <rect x="170" y="275" width="420" height="46" rx="23"/>
      </g>
      ${label('Conduit rows',170,145)}
    </g>
    <g class="${partClass('duct-coupling')}" data-ee-part="duct-coupling" tabindex="0" role="button" aria-label="Duct coupling locations">
      <rect x="360" y="155" width="52" height="46" rx="8" fill="#d8a44f" stroke="#7c5b2b" stroke-width="5"/>
      <rect x="360" y="215" width="52" height="46" rx="8" fill="#d8a44f" stroke="#7c5b2b" stroke-width="5"/>
      ${label('Coupling locations',426,250)}
    </g>
    ${layers.has('encasement')?`<g class="${partClass('encasement')}" data-ee-part="encasement" tabindex="0" role="button" aria-label="Concrete encasement envelope"><rect x="150" y="135" width="460" height="205" rx="10" fill="none" stroke="#6d7571" stroke-width="12" stroke-dasharray="18 10"/>${label('Concrete envelope',150,355)}</g>`:''}
  </svg>`;
}

function processSvg(stepPart,selected,labels){
  const selectedPart=selected?.id||stepPart;
  const partClass=part=>[
    'ee-part',
    selectedPart===part?'is-selected':'',
    stepPart===part?'is-step-current':''
  ].filter(Boolean).join(' ');
  return `
  <svg class="ee-svg ee-process" viewBox="0 0 760 430" role="img" aria-label="Interactive duct bank construction sequence">
    <rect x="0" y="0" width="760" height="430" fill="#f4f7f5"/>
    <g class="${partClass('trench')}" data-ee-part="trench" tabindex="0" role="button" aria-label="Excavated trench"><path d="M80 120H680L620 360H140Z" fill="#d8ccb2" stroke="#9a8e71" stroke-width="4"/>${labels?'<text class="ee-label" x="90" y="150">1. Excavation</text>':''}</g>
    <g class="${partClass('bedding')}" data-ee-part="bedding" tabindex="0" role="button" aria-label="Bedding"><path d="M140 320H620L608 352H152Z" fill="#cbbd99" stroke="#9b8962" stroke-width="4"/>${labels?'<text class="ee-label" x="510" y="340">2. Bedding</text>':''}</g>
    <g class="${partClass('base-spacer')}" data-ee-part="base-spacer" tabindex="0" role="button" aria-label="Base spacer"><path d="M210 300H550" stroke="#53645f" stroke-width="12"/>${labels?'<text class="ee-label" x="560" y="292">3. Base spacers</text>':''}</g>
    <g class="${partClass('conduits')}" data-ee-part="conduits" tabindex="0" role="button" aria-label="Conduit assembly"><g fill="#edf3f1" stroke="#53645f" stroke-width="7"><circle cx="250" cy="260" r="42"/><circle cx="380" cy="260" r="42"/><circle cx="510" cy="260" r="42"/></g>${labels?'<text class="ee-label" x="94" y="270">4. Conduit tiers</text>':''}</g>
    <g class="${partClass('encasement')}" data-ee-part="encasement" tabindex="0" role="button" aria-label="Concrete encasement"><rect x="174" y="112" width="412" height="224" rx="6" fill="#d8d9d4" fill-opacity=".68" stroke="#6d7571" stroke-width="5" stroke-dasharray="10 6"/>${labels?'<text class="ee-label" x="590" y="184">5. Encasement</text>':''}</g>
    <g class="${partClass('backfill')}" data-ee-part="backfill" tabindex="0" role="button" aria-label="Backfill"><path d="M140 360H620L680 100H600L600 360Z" fill="#baa889" fill-opacity=".72"/>${labels?'<text class="ee-label" x="620" y="378">6. Backfill</text>':''}</g>
  </svg>`;
}

export function renderEngineeringExplorer(host,terms,{moduleId=MODULE_ID}={}){
  if(moduleId!==MODULE_ID||!host)return '';
  const state={selected:termById(terms,'duct-bank'),view:'cross',labels:true,layers:new Set(['excavation','bedding','assembly','encasement','backfill','restoration']),zoom:false,step:0};

  host.classList.add('engineering-explorer');
  host.innerHTML=`
    <header class="ee-header">
      <div>
        <p class="ee-kicker">Golden vertical slice · Duct Bank</p>
        <h2>Explore the complete underground assembly</h2>
        <p class="ee-caution">Typical teaching cross-section. Verify cover, spacing, concrete and work methods against the project drawings and specifications.</p>
      </div>
      <span class="ee-status" role="status" aria-live="polite"></span>
    </header>
    <div class="ee-toolbar" aria-label="Explorer controls">
      <div class="ee-view-controls" role="group" aria-label="View">
        <button type="button" data-ee-view="cross" aria-pressed="true">Cross-section</button>
        <button type="button" data-ee-view="plan" aria-pressed="false">Plan view</button>
        <button type="button" data-ee-view="process" aria-pressed="false">Process</button>
      </div>
      <div class="ee-display-controls" role="group" aria-label="Display">
        <button type="button" data-ee-toggle="labels" aria-pressed="true">Labels</button>
        <button type="button" data-ee-toggle="layers" aria-pressed="true">Layers</button>
        <button type="button" data-ee-toggle="zoom" aria-pressed="false">Zoom</button>
      </div>
    </div>
    <div class="ee-layout">
      <div class="ee-visual-column">
        <div class="ee-viewport" data-ee-viewport></div>
        <div class="ee-process" data-ee-process hidden></div>
      </div>
      <aside class="ee-inspector" aria-label="Selected component">
        <p class="ee-inspector-kicker">Selected component</p>
        <h3 data-ee-title></h3>
        <p data-ee-definition></p>
        <div class="ee-language">
          <p><strong>Russian</strong><span data-ee-ru></span></p>
          <p><strong>Vietnamese</strong><span data-ee-vi></span></p>
        </div>
        <div class="ee-related" data-ee-related></div>
      </aside>
    </div>
    <div class="ee-parts" aria-label="Duct bank components">
      ${DUCT_BANK_PARTS.map(part=>{
        const term=termById(terms,part.termId);
        return `<button type="button" data-ee-part="${part.id}" data-ee-term="${part.termId}" ${term?'':'disabled'}><span>${escapeHtml(part.label)}</span><small>${term?escapeHtml(term.category):'Canonical term unavailable'}</small></button>`;
      }).join('')}
    </div>
  `;

  const viewport=host.querySelector('[data-ee-viewport]');
  const processHost=host.querySelector('[data-ee-process]');
  const status=host.querySelector('.ee-status');

  function render(){
    const stepPart=state.view==='process'?PROCESS_STEPS[state.step]?.part:null;
    if(state.view==='cross')viewport.innerHTML=crossSectionSvg(state.selected,state.labels,state.layers,stepPart);
    if(state.view==='plan')viewport.innerHTML=planSvg(state.selected,state.labels,state.layers,stepPart);
    if(state.view==='process')viewport.innerHTML=processSvg(stepPart,state.selected,state.labels);
    host.classList.toggle('is-zoomed',state.zoom);
    if(state.view==='process'){
      processHost.hidden=false;
      processHost.innerHTML=`
        <div class="ee-process-head"><strong>${escapeHtml(PROCESS_STEPS[state.step].label)}</strong><span>${state.step+1} of ${PROCESS_STEPS.length}</span></div>
        <p>${escapeHtml(PROCESS_STEPS[state.step].text)}</p>
        <div class="ee-process-actions">
          <button type="button" data-ee-step="prev" ${state.step===0?'disabled':''}>Previous</button>
          <button type="button" data-ee-step="next" ${state.step===PROCESS_STEPS.length-1?'disabled':''}>Next stage</button>
        </div>`;
    }else{
      processHost.hidden=true;
    }

    const term=state.selected||termById(terms,'duct-bank');
    host.querySelector('[data-ee-title]').textContent=term?.term||'Duct bank';
    host.querySelector('[data-ee-definition]').textContent=term?.definition_en||'A grouped underground conduit system.';
    host.querySelector('[data-ee-ru]').textContent=(term?.translation_ru||[]).join(', ');
    host.querySelector('[data-ee-vi]').textContent=(term?.translation_vi||[]).join(', ');
    const related=(term?.related_terms||[]).slice(0,5).map(id=>{
      const item=termById(terms,id);
      return item?`<a href="term.html?term=${encodeURIComponent(item.id)}">${escapeHtml(item.term)}</a>`:'';
    }).filter(Boolean).join('');
    host.querySelector('[data-ee-related]').innerHTML=related?`<strong>Related terms</strong><div>${related}</div>`:'';
    host.querySelectorAll('[data-ee-part]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.eePart===state.selected?.id));
    });
    host.querySelectorAll('svg [data-ee-part]').forEach(node=>{
      node.setAttribute('aria-pressed',String(node.dataset.eePart===state.selected?.id));
      const activate=()=>{
        const part=DUCT_BANK_PARTS.find(item=>item.id===node.dataset.eePart);
        if(!part)return;
        const selectedTerm=termById(terms,part.termId);
        if(selectedTerm)selectPart(selectedTerm,part);
      };
      node.onclick=activate;
      node.onkeydown=event=>{
        if(event.key==='Enter'||event.key===' '){event.preventDefault();activate();}
      };
    });
    status.textContent=term?`${term.term} selected`:'';
  }

  function selectPart(term,part){
    state.selected=term;
    if(part?.id)host.querySelectorAll('[data-ee-part]').forEach(button=>{
      button.classList.toggle('is-selected',button.dataset.eePart===part.id);
    });
    render();
  }

  host.querySelectorAll('[data-ee-view]').forEach(button=>button.addEventListener('click',()=>{
    state.view=button.dataset.eeView;
    host.querySelectorAll('[data-ee-view]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    render();
  }));
  host.querySelectorAll('[data-ee-toggle]').forEach(button=>button.addEventListener('click',()=>{
    const toggle=button.dataset.eeToggle;
    if(toggle==='labels'){state.labels=!state.labels}
    if(toggle==='layers'){
      state.labels=true;
      state.layers=new Set(state.layers.size?[]:['excavation','bedding','assembly','encasement','backfill','restoration']);
    }
    if(toggle==='zoom'){state.zoom=!state.zoom}
    button.setAttribute('aria-pressed',String(toggle==='labels'?state.labels:toggle==='layers'?state.layers.size>0:state.zoom));
    render();
  }));
  host.querySelectorAll('.ee-parts [data-ee-part]').forEach(button=>button.addEventListener('click',()=>{
    const part=DUCT_BANK_PARTS.find(item=>item.id===button.dataset.eePart);
    const term=termById(terms,part?.termId);
    if(term)selectPart(term,part);
  }));
  processHost.addEventListener('click',event=>{
    const button=event.target.closest?.('[data-ee-step]');
    if(!button)return;
    const delta=button.dataset.eeStep==='next'?1:-1;
    state.step=Math.max(0,Math.min(PROCESS_STEPS.length-1,state.step+delta));
    const part=DUCT_BANK_PARTS.find(item=>item.id===PROCESS_STEPS[state.step].part);
    if(part){const term=termById(terms,part.termId);if(term)state.selected=term}
    render();
  });
  render();
  return host;
}
