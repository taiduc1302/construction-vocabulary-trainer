// Manual-only Chromium checks against an already running local checkout (no GitHub Actions).
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';

const origin=process.env.E2E_BASE_URL||'http://127.0.0.1:4173';
const output=process.env.E2E_OUTPUT_DIR||'audit-logs/a11y';
await mkdir(output,{recursive:true});
const executablePath=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/opt/google/chrome/chrome','/usr/bin/chromium'].find(existsSync);
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{}),args:['--no-sandbox']});
const results=[];
async function snap(page,label){await page.screenshot({path:path.join(output,label+'.png'),fullPage:true,animations:'disabled'});}
async function ready(page,complete=true){
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>Boolean(window.ConstructionTrainer),null,{timeout:20000});
  if(complete&&await page.locator('#learnerOnboarding').count()){
    await page.locator('#finishOnboarding').click();
    await page.locator('#learnerOnboarding').waitFor({state:'detached'});
  }
}
// Contrast of every element inside `scope` that is on screen and has text of its own; drawings are left out.
async function textContrast(page,scope,elements){
  return page.evaluate(({scope,elements})=>{
    const rgb=value=>(value.match(/[\d.]+/g)||[]).map(Number);
    const lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
    const background=node=>{for(let el=node;el;el=el.parentElement){const c=rgb(getComputedStyle(el).backgroundColor);if(c.length>=3&&(c[3]===undefined||c[3]>.95))return c}return [255,255,255]};
    const found=[];
    document.querySelectorAll(scope).forEach(root=>root.querySelectorAll(elements).forEach(node=>{
      if(node.closest('svg')||!node.offsetParent)return;
      const own=[...node.childNodes].some(child=>child.nodeType===3&&child.textContent.trim().length>1);
      if(!own)return;
      const style=getComputedStyle(node);if(+style.opacity<1)return;
      const a=lum(rgb(style.color)),b=lum(background(node));
      found.push({name:node.className||node.tagName.toLowerCase(),text:node.textContent.trim().slice(0,30),ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)});
    }));
    return found;
  },{scope,elements});
}
const tooLow=found=>[...new Set(found.filter(item=>item.ratio<4.5).map(item=>item.text+' '+item.ratio.toFixed(2)))].slice(0,12);
async function scenario(name,settings,fn){
  const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block',...settings});
  const page=await context.newPage();
  try{await fn(page);results.push({name,status:'PASS'});console.log('PASS '+name);}
  catch(error){
    results.push({name,status:'FAIL',error:String(error)});
    console.error('FAIL '+name+': '+(error.stack||error));
    try{await snap(page,'failure-'+results.length);}catch{}
  }finally{await context.close();}
}

await scenario('Onboarding keyboard trap, Escape, return focus',{},async page=>{
  await ready(page,false);
  await page.locator('#learnerOnboarding').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'onboardingTitle');
  assert.equal(await page.locator('main').evaluate(el=>el.inert),true);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'finishOnboarding');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'closeOnboarding');
  await page.keyboard.press('Escape');
  await page.locator('#learnerOnboarding').waitFor({state:'detached'});
  assert.equal(await page.locator('main').evaluate(el=>el.inert),false);
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.view),'home');
  await page.locator('#startOnboarding').click();
  await page.locator('#finishOnboarding').click();
  await page.locator('#learnerOnboarding').waitFor({state:'detached'});
  await page.locator('.skip-link').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'mainContent');
});
await scenario('Settings file picker keyboard access and navigation',{},async page=>{
  await ready(page);
  await page.locator('.data-menu > summary').click();
  await page.locator('#exportProgress').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'importProgress');
  assert.notEqual(await page.locator('#importProgress').evaluate(el=>getComputedStyle(el).display),'none');
  await page.locator('.tabs .tab[data-view="dictionary"]').focus();
  await page.keyboard.press('Enter');
  await page.locator('#dictionaryView.active').waitFor();
  // aria-current is updated in a queued microtask after the view switch.
  await page.waitForFunction(()=>document.querySelector('.tabs .tab[data-view="dictionary"]')?.getAttribute('aria-current')==='page',{},{timeout:5000});
  assert.equal(await page.locator('.tabs .tab[data-view="dictionary"]').getAttribute('aria-current'),'page');
});
await scenario('320px reflow and empty dictionary',{viewport:{width:320,height:700}},async page=>{
  await ready(page);
  const dims=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,tabs:[...document.querySelectorAll('.tabs .tab')].map(el=>el.getBoundingClientRect().height)}));
  assert.ok(dims.scroll<=dims.width+2,'horizontal overflow: '+JSON.stringify(dims));
  assert.ok(dims.tabs.every(h=>h>=44),'mobile touch targets under 44px');
  await snap(page,'home-320-light');
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#searchInput').fill('unlikely-term-zzzzzz');
  assert.match(await page.locator('#dictionaryGrid .empty').innerText(),/No (matching )?terms match|No matching terms/);
  await snap(page,'dictionary-empty-320');
});
await scenario('320px dark color scheme',{viewport:{width:320,height:700},colorScheme:'dark'},async page=>{
  await ready(page);
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-color-scheme: dark)').matches),true);
  const dims=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(dims.scroll<=dims.width+2,'dark mobile overflow: '+JSON.stringify(dims));
  await snap(page,'home-320-dark');
});
await scenario('Forced colors and keyboard focus',{forcedColors:'active'},async page=>{
  await ready(page);
  assert.equal(await page.evaluate(()=>matchMedia('(forced-colors: active)').matches),true);
  const active=page.locator('.tabs .tab[data-view="home"]');
  assert.equal(await active.getAttribute('aria-current'),'page');
  await active.focus();
  assert.notEqual(await active.evaluate(el=>getComputedStyle(el).outlineWidth),'0px');
  await snap(page,'home-forced-colors');
});
await scenario('Reduced-motion process illustration',{reducedMotion:'reduce'},async page=>{
  // Duct bank now shows the system figure; the sequence component is checked on a term that still has it.
  await page.goto(origin+'/term.html?term=culvert',{waitUntil:'domcontentloaded'});
  const demo=page.locator('.construction-sequence[data-sequence-id="culvert"]');
  await demo.waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
  await demo.locator('[data-sequence-action="play"]').click();
  assert.equal(await demo.getAttribute('data-state'),'finished');
  await snap(page,'term-reduced-motion');
});
await scenario('Explorer keyboard: callout is a named button, Enter selects, focus stays, Escape clears',{},async page=>{
  await page.goto(origin+'/explorer.html',{waitUntil:'domcontentloaded'});
  const callout=page.locator('#canvas .callout[data-part="duct"]').first();
  await callout.waitFor();
  assert.equal(await callout.getAttribute('role'),'button');
  assert.match(await callout.getAttribute('aria-label')||'',/duct/i);
  await callout.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.part),'duct','Tab returns to the callout');
  assert.notEqual(await callout.evaluate(el=>getComputedStyle(el).outlineStyle),'none','keyboard focus on a callout is visible');
  await page.keyboard.press('Enter');
  assert.ok(await page.locator('#canvas [data-part="duct"].is-sel').count()>0);
  assert.equal(await page.locator('#panel').getAttribute('aria-live'),'polite');
  assert.match(await page.locator('#panel h2').innerText(),/duct/i);
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.part),'duct','focus stays on the callout after selecting');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#canvas .is-sel').count(),0);
  const tabs=page.locator('#tabs [role="tab"]');
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true','arrow keys move between figures');
  await snap(page,'explorer-keyboard');
});
await scenario('Lesson keyboard: options are buttons, feedback is announced, Continue is reachable',{},async page=>{
  await page.goto(origin+'/lesson.html',{waitUntil:'domcontentloaded'});
  await page.locator('#main h1').waitFor();
  assert.equal(await page.locator('#main').getAttribute('aria-live'),'polite');
  const options=page.locator('#main .opts button');
  await options.nth(1).focus();
  await page.keyboard.press('Enter');
  assert.match(await page.locator('#main .fb').innerText(),/Correct/);
  assert.equal(await page.locator('#next').isDisabled(),false);
  await page.locator('#next').focus();
  await page.keyboard.press('Enter');
  assert.match(await page.locator('#main .cea-eyebrow').innerText(),/step 2 of 9/i);
  assert.equal(await page.locator('#pegs [aria-current="step"]').count(),1);
});
await scenario('320px Explorer, lesson and system term page reflow',{viewport:{width:320,height:700}},async page=>{
  for(const [route,label] of [['/explorer.html','explorer-320'],['/lesson.html','lesson-320'],['/term.html?term=base-spacer','term-system-320']]){
    await page.goto(origin+route,{waitUntil:'domcontentloaded'});
    await page.locator('.cea-fig svg, #fg svg').first().waitFor();
    const dims=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
    assert.ok(dims.scroll<=dims.width+2,route+' horizontal overflow: '+JSON.stringify(dims));
    await snap(page,label);
  }
});
await scenario('Dark colour scheme: Explorer, lesson and term page text contrast',{colorScheme:'dark'},async page=>{
  for(const route of ['/explorer.html','/lesson.html','/term.html?term=base-spacer','/term.html?term=culvert']){
    await page.goto(origin+route,{waitUntil:'domcontentloaded'});
    await page.locator('svg').first().waitFor();
    const low=tooLow(await textContrast(page,'body','h1,h2,h3,p,dd,dt,li,button,a,span'));
    assert.deepEqual(low,[],route+' has text under 4.5:1 in dark mode');
  }
  await snap(page,'term-dark');
});
for(const colorScheme of ['light','dark'])for(const width of [375,1280]){
  await scenario(`Selected dictionary row: text contrast, ${colorScheme}, ${width}px`,{colorScheme,viewport:{width,height:800}},async page=>{
    await ready(page);
    await page.locator('.tabs .tab[data-view="dictionary"]').click();
    await page.locator('#searchInput').fill('catch basin');
    await page.locator('.term-card.is-selected[data-term-id="catch-basin"]').waitFor();
    // The row shows the definition to English-only learners and one translation to the others.
    for(const [language,text] of [['en','definition'],['ru','ru-text'],['uk','uk-text'],['vi','vi-text']]){
      await page.evaluate(value=>{document.body.dataset.supportLanguage=value},language);
      const found=await textContrast(page,'.term-card.is-selected','*');
      for(const part of ['term-open','status-badge',text])assert.ok(found.some(item=>item.name.split(' ').includes(part)),language+': the row shows no '+part);
      assert.deepEqual(tooLow(found),[],language+': the selected row has text under 4.5:1');
    }
  });
}
await scenario('Server fetch error is visible and recoverable',{},async page=>{
  await page.route('**/data/terms.json',route=>route.fulfill({status:503,contentType:'text/plain',body:'Offline QA failure'}));
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.locator('#appLoadStatus[data-state="error"]').waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#appLoadStatus').getAttribute('role'),'alert');
  assert.equal(await page.locator('#retryAppLoad').isVisible(),true);
  await snap(page,'load-error');
});
await browser.close();
await writeFile(path.join(output,'results.json'),JSON.stringify({origin,results},null,2)+'\n');
const failed=results.filter(item=>item.status==='FAIL');
console.log('A11Y BROWSER SUMMARY '+(results.length-failed.length)+' passed, '+failed.length+' failed');
if(failed.length)process.exitCode=1;
