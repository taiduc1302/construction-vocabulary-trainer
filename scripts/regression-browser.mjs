import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {chromium} from 'playwright';

const origin=process.env.E2E_BASE_URL||'http://127.0.0.1:4173';
const output=process.env.E2E_OUTPUT_DIR||'audit-logs/browser';
await mkdir(output,{recursive:true});
const chromePaths=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/opt/google/chrome/chrome','/usr/bin/chromium'];
const executablePath=chromePaths.find(existsSync);
console.log('Browser executable: '+(executablePath||'Playwright-managed Chromium'));
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{}),args:['--no-sandbox']});
let passed=0;
let failed=0;
const results=[];

function backup(progress,extra={}){
  return {
    backupType:'construction-vocabulary-progress',
    backupVersion:1,version:3,
    progress,daily:{},sessions:[],settings:{dailyGoal:10},
    learnerProfile:{role:'coordinator',focus:'utilities',supportLanguage:'vi',activePackId:'underground-utilities'},
    personalFocus:{version:1,terms:[{id:'duct-bank',source:'capture',added_at:'2026-11-13',last_requested_at:'2026-11-13',request_count:1}]},
    ...extra
  };
}
function termRecord(correct=1){return {status:'review',level:2,correct,wrong:0,lastReviewed:'2026-11-13T12:00:00.000Z',due:'2026-12-13T12:00:00.000Z',recentResults:[true]}}
async function openApp(page,{onboard=true}={}){
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#categoryFilter')?.options.length>1,null,{timeout:20000});
  if(onboard&&await page.locator('#learnerOnboarding').count()){
    await page.locator('#finishOnboarding').click();
    await page.locator('#learnerOnboarding').waitFor({state:'detached'});
  }
}
async function answer(page){
  await page.locator('#quizCard[data-answered="no"]').waitFor({timeout:10000});
  if(await page.locator('#quizCard #typedAnswer').count()){
    await page.locator('#typedAnswer').fill('intentionally-wrong-answer');
    await page.locator('#checkTypedAnswer').click();
  }else{
    await page.locator('#quizCard .quiz-option').first().click();
  }
  await page.locator('#quizCard[data-answered="yes"]').waitFor();
}
async function next(page){
  await page.locator('#quizCard .feedback-next').click();
  await page.locator('#quizCard[data-answered="no"]').waitFor();
}
async function startQuick(page){
  await page.locator('#learnActivePack').click();
  await page.locator('#practiceView.active').waitFor();
  await page.locator('#quizCard[data-answered="no"]').waitFor();
}
async function upload(page,contents,name='progress.json'){
  await page.locator('#importProgress').setInputFiles({
    name,mimeType:'application/json',buffer:Buffer.from(contents,'utf8')
  });
}
async function scenario(name,fn,{mobile=false,reducedMotion='no-preference'}={}){
  const context=await browser.newContext({
    viewport:mobile?{width:390,height:844}:{width:1280,height:800},
    deviceScaleFactor:mobile?3:1,
    isMobile:mobile,hasTouch:mobile,acceptDownloads:true,
    reducedMotion,serviceWorkers:'allow'
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',async dialog=>{try{await dialog.accept()}catch{}});
  try{
    await fn({page,context});
    assert.deepEqual(errors,[],'browser page errors must be empty');
    passed++;
    results.push({name,status:'PASS'});
    console.log('PASS '+name);
  }catch(e){
    failed++;
    results.push({name,status:'FAIL',message:e.stack||String(e)});
    console.error('FAIL '+name+': '+(e.stack||e));
    try{await page.screenshot({path:output+'/failure-'+failed+'.png',fullPage:true,timeout:4000})}catch{}
  }finally{
    await context.close();
  }
}

await scenario('Fresh onboarding, role selection, navigation and starter pack',async({page})=>{
  await openApp(page,{onboard:false});
  await page.locator('#learnerOnboarding').waitFor();
  await page.locator('[data-choice-type="role"][data-choice-value="estimator"]').click();
  await page.locator('[data-choice-type="focus"][data-choice-value="earthworks"]').click();
  await page.locator('[data-choice-type="supportLanguage"][data-choice-value="ru"]').click();
  await page.locator('#finishOnboarding').click();
  await page.locator('#learnerOnboarding').waitFor({state:'detached'});
  assert.equal(await page.locator('#learnerPathCard').count(),1);
  assert.ok((await page.locator('#learnerPathCard').innerText()).toLowerCase().includes('earthworks'));
  const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem('construction-vocab-learner-profile-v1')));
  assert.equal(profile.role,'estimator');
  assert.equal(profile.supportLanguage,'ru');
  assert.equal(profile.activePackId,'earthworks');
  for(const view of ['dictionary','progress','home']){
    await page.locator('.tabs .tab[data-view="'+view+'"]').click();
    await page.locator('#'+view+'View.active').waitFor();
  }
});

await scenario('Quick 10: frozen pack, four answers, refresh, finish and record history',async({page})=>{
  await openApp(page);
  await startQuick(page);
  for(let i=1;i<=4;i++){
    await answer(page);
    assert.match(await page.locator('#sessionStatus').innerText(),new RegExp('\\b'+i+' of 10\\b'));
    if(i<4)await next(page);
  }
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('construction-vocab-active-session-v1')));
  assert.equal(before.done,4);
  assert.equal(before.seenIds.length,4);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#practiceView.active').waitFor({timeout:15000});
  await page.locator('#quizCard[data-answered="no"]').waitFor();
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('construction-vocab-active-session-v1')));
  assert.equal(restored.done,4);
  assert.equal(restored.correct,before.correct);
  assert.match(await page.locator('#sessionStatus').innerText(),/\b4 of 10\b/);
  for(let i=5;i<=10;i++){
    await answer(page);
    if(i<10)await next(page);
  }
  assert.ok((await page.locator('#sessionStatus').innerText()).includes('Session complete:'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('construction-vocab-active-session-v1')),null);
  await page.locator('.tabs .tab[data-view="progress"]').click();
  assert.ok((await page.locator('#sessionHistory').innerText()).includes('Quick 10'));
});

await scenario('Invalid JSON is rejected without altering progress',async({page})=>{
  await openApp(page);
  await startQuick(page);
  await answer(page);
  const before=await page.evaluate(()=>localStorage.getItem('construction-vocab-state-v3'));
  await upload(page,'{"unrelated":true}');
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>localStorage.getItem('construction-vocab-state-v3')),before);
  assert.equal(await page.evaluate(()=>localStorage.getItem('construction-vocab-pre-import-snapshot-v1')),null);
});

await scenario('Valid import creates restore point, Undo restores profile and active session',async({page})=>{
  await openApp(page);
  await startQuick(page);
  await answer(page);
  const old=await page.evaluate(()=>({
    progress:localStorage.getItem('construction-vocab-state-v3'),
    profile:localStorage.getItem('construction-vocab-learner-profile-v1'),
    session:localStorage.getItem('construction-vocab-active-session-v1')
  }));
  const importedReload=page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame()});
  await upload(page,JSON.stringify(backup({'duct-bank':termRecord(19)})));
  await importedReload;
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('construction-vocab-state-v3')||'{}').progress?.['duct-bank']?.correct===19);
  assert.ok(await page.evaluate(()=>localStorage.getItem('construction-vocab-pre-import-snapshot-v1')));
  const button=page.locator('#undoProgressImport');
  await page.waitForFunction(()=>Boolean(window.ConstructionTrainer)&&!document.querySelector('#undoProgressImport')?.hidden,null,{timeout:15000});
  assert.equal(await button.getAttribute('hidden'),null);
  await page.locator('summary[aria-label="Learning settings and progress data menu"]').click();
  const undoReload=page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame()});
  await button.click();
  await undoReload;
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('construction-vocab-state-v3')||'{}').progress?.['duct-bank']?.correct!==19);
  assert.equal(await page.evaluate(()=>localStorage.getItem('construction-vocab-state-v3')),old.progress);
  assert.equal(await page.evaluate(()=>localStorage.getItem('construction-vocab-learner-profile-v1')),old.profile);
  assert.equal(await page.evaluate(()=>localStorage.getItem('construction-vocab-active-session-v1')),old.session);
  assert.equal(await page.evaluate(()=>localStorage.getItem('construction-vocab-pre-import-snapshot-v1')),null);
});

await scenario('Export downloads portable versioned backup',async({page})=>{
  await openApp(page);
  await startQuick(page);
  await answer(page);
  await page.locator('summary[aria-label="Learning settings and progress data menu"]').click();
  const downloadEvent=page.waitForEvent('download');
  await page.locator('#exportProgress').click();
  const download=await downloadEvent;
  const contents=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.equal(contents.backupType,'construction-vocabulary-progress');
  assert.equal(contents.backupVersion,1);
  assert.ok(contents.learnerProfile);
  assert.ok(contents.personalFocus);
  assert.ok(Object.keys(contents.progress).length>=1);
});

await scenario('Work-term lookup, multilingual term page and personal My Words',async({page})=>{
  await openApp(page);
  await page.locator('#publicCaptureInput').fill('DB2');
  await page.locator('#publicCaptureMatches .capture-match').first().waitFor({timeout:8000});
  const suggestions=await page.locator('#publicCaptureMatches').innerText();
  assert.ok(/DB2/i.test(suggestions));
  await page.goto(origin+'/term.html?term=duct-bank',{waitUntil:'domcontentloaded'});
  await page.locator('#termPage h1').waitFor();
  assert.ok(/duct bank/i.test(await page.locator('#termPage h1').innerText()));
  assert.ok(await page.locator('#termPage svg').count()>0);
  await page.locator('#addTermToWords').click();
  const focus=await page.evaluate(()=>JSON.parse(localStorage.getItem('construction-vocab-personal-focus-v1')));
  assert.ok(focus.terms.some(t=>t.id==='duct-bank'));
});

await scenario('Phone: a tap on a dictionary row opens its term page',async({page})=>{
  await openApp(page);
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#searchInput').fill('culvert');
  const row=page.locator('#dictionaryGrid .term-card[data-term-id="precast-headwall"]');
  await row.waitFor();
  await row.tap();
  await page.waitForURL(/term\.html\?term=precast-headwall$/,{timeout:8000});
  await page.locator('#termPage h1').waitFor();
  assert.match(await page.locator('#termPage h1').innerText(),/precast headwall/i);
},{mobile:true});

await scenario('Desktop: a dictionary row fills the preview by mouse and by keyboard',async({page})=>{
  await openApp(page);
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#searchInput').fill('culvert');
  const row=id=>page.locator('#dictionaryGrid .term-card[data-term-id="'+id+'"]');
  await row('precast-headwall').click();
  assert.match(await page.locator('#dictionaryDetail h2').innerText(),/precast headwall/i);
  assert.equal(await page.locator('#dictionaryGrid .term-card.is-selected').count(),1);
  await row('culvert').locator('a.term-open').focus();
  await page.keyboard.press('Enter');
  assert.match(await page.locator('#dictionaryDetail h2').innerText(),/^culvert$/i);
  assert.ok(new URL(page.url()).pathname.endsWith('/'),'the list stays open beside the preview');
});

await scenario('Offline PWA reload retains shell and dictionary',async({page,context})=>{
  await openApp(page);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:12000});
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded',timeout:15000});
  await page.locator('#homeView.active #todayTitle').waitFor({timeout:15000});
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#dictionaryView.active .card-grid .term-card').first().waitFor({timeout:15000});
  // A term's query-bearing URL must resolve its precached HTML, not the home shell.
  await page.goto(origin+'/term.html?term=duct-bank',{waitUntil:'domcontentloaded',timeout:15000});
  await page.locator('#termPage h1').waitFor({timeout:15000});
  assert.match(await page.locator('#termPage h1').innerText(),/duct bank/i);
  await page.goto(origin+'/explorer.html?fig=axonometric',{waitUntil:'domcontentloaded',timeout:15000});
  await page.locator('#canvas svg [data-part="duct"]').first().waitFor({timeout:15000});
  await page.goto(origin+'/lesson.html',{waitUntil:'domcontentloaded',timeout:15000});
  await page.locator('#main h1').waitFor({timeout:15000});
  await page.locator('#fg svg').waitFor({timeout:15000});
  await page.goto(origin+'/?learn=culvert',{waitUntil:'domcontentloaded',timeout:15000});
  await page.waitForFunction(()=>Boolean(window.ConstructionTrainer),null,{timeout:15000});
});

await scenario('390px mobile navigation, touch targets and data controls',async({page})=>{
  await openApp(page,{onboard:false});
  await page.locator('#finishOnboarding').click();
  await page.locator('#learnerOnboarding').waitFor({state:'detached'});
  const bounds=await page.evaluate(()=>({
    width:window.innerWidth,scrollWidth:document.documentElement.scrollWidth,
    tabs:[...document.querySelectorAll('.tabs .tab')].map(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height}))
  }));
  assert.ok(bounds.scrollWidth<=bounds.width+2,'horizontal overflow: '+JSON.stringify(bounds));
  assert.equal(bounds.tabs.length,5);
  assert.ok(bounds.tabs.every(tab=>tab.h>=44),'mobile tab touch targets below 44px');
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#dictionaryView.active').waitFor();
  await page.locator('#searchInput').fill('duct bank');
  assert.ok((await page.locator('#dictionaryLoadMore').innerText()).includes('Showing'));
},{mobile:true});


await scenario('Term page process sequence: play, pause, manual next and replay',async({page})=>{
  // The dictionary is an index with a preview; the process sequence is on the term page.
  await page.goto(origin+'/term.html?term=culvert',{waitUntil:'domcontentloaded'});
  const demo=page.locator('.construction-sequence[data-sequence-id="culvert"]');
  await demo.waitFor();
  assert.equal(await demo.getAttribute('data-step'),'0');
  assert.equal(await demo.getAttribute('data-state'),'idle');
  await demo.locator('[data-sequence-action="play"]').click();
  await page.waitForFunction(()=>document.querySelector('.construction-sequence[data-sequence-id="culvert"]')?.dataset.step==='1',null,{timeout:7500});
  await demo.locator('[data-sequence-action="pause"]').click();
  assert.equal(await demo.getAttribute('data-state'),'paused');
  await page.waitForTimeout(2350);
  assert.equal(await demo.getAttribute('data-step'),'1','Pause must freeze the sequence');
  await demo.locator('[data-sequence-action="next"]').click();
  assert.equal(await demo.getAttribute('data-step'),'2');
  await demo.locator('[data-sequence-action="replay"]').click();
  assert.equal(await demo.getAttribute('data-step'),'0');
  assert.equal(await demo.getAttribute('data-state'),'playing');
});

await scenario('Public term pages: process sequences, Duct bank system figure and safe quiz separation',async({page})=>{
  for(const id of ['culvert','trench-box']){
    await page.goto(origin+'/term.html?term='+id,{waitUntil:'domcontentloaded'});
    const demo=page.locator('.construction-sequence[data-sequence-id="'+id+'"]');
    await demo.waitFor();
    assert.equal(await demo.locator('.sequence-status').count(),1);
    assert.ok((await demo.locator('.sequence-caution').innerText()).length>50);
    assert.equal(await demo.locator('[data-sequence-action]').count(),4);
    assert.equal(await demo.locator('svg[role="img"]').count(),1);
  }
  // Duct bank belongs to a system: its page shows the generated figures, and the build sequence is in the Explorer.
  await page.goto(origin+'/term.html?term=duct-bank',{waitUntil:'domcontentloaded'});
  await page.locator('#systemFigure .fig-stage svg').waitFor();
  assert.equal(await page.locator('.construction-sequence').count(),0,'Duct bank no longer uses the four-frame sequence');
  assert.equal(await page.locator('#systemFigure [role="tab"]').count(),4);
  assert.equal(await page.locator('#systemFigure a[href="explorer.html?fig=sequence"]').count(),1,'term page links to the eight-stage build sequence');
  await openApp(page);
  await page.locator('.tabs .tab[data-view="practice"]').click();
  await page.locator('.practice-settings summary').click();
  await page.locator('#practiceMode').selectOption('visual');
  await page.locator('#quizCard[data-answered="no"]').waitFor();
  assert.equal(await page.locator('#quizCard .construction-sequence').count(),0,'Quiz must never show the learning sequences');
  assert.equal(await page.locator('#quizCard svg text').count(),0,'Static diagram must not reveal labels');
});

await scenario('Reduced-motion preference: Play produces an immediate complete static illustration',async({page})=>{
  await page.goto(origin+'/term.html?term=culvert',{waitUntil:'domcontentloaded'});
  const demo=page.locator('.construction-sequence[data-sequence-id="culvert"]');
  await demo.waitFor();
  await demo.locator('[data-sequence-action="play"]').click();
  assert.equal(await demo.getAttribute('data-step'),'3');
  assert.equal(await demo.getAttribute('data-state'),'finished');
  assert.equal(await demo.locator('[data-sequence-action="pause"]').isDisabled(),true);
},{reducedMotion:'reduce'});

await scenario('390px mobile process diagram: no horizontal overflow, buttons remain usable',async({page})=>{
  await page.goto(origin+'/term.html?term=culvert',{waitUntil:'domcontentloaded'});
  const demo=page.locator('.construction-sequence[data-sequence-id="culvert"]');
  await demo.waitFor();
  const bounds=await page.evaluate(()=>({
    width:window.innerWidth,scroll:document.documentElement.scrollWidth,
    buttons:[...document.querySelectorAll('.construction-sequence button')].map(b=>b.getBoundingClientRect().height)
  }));
  assert.ok(bounds.scroll<=bounds.width+2,'Mobile process lesson overflows: '+JSON.stringify(bounds));
  assert.ok(bounds.buttons.every(h=>h>=44),'Sequence button touch targets too small');
  await demo.locator('[data-sequence-action="next"]').click();
  assert.equal(await demo.getAttribute('data-step'),'1');
},{mobile:true});


await scenario('Term drawing: Expand hides no part of it, on a phone and on a wide screen',async({page})=>{
  // As an overlay the button hid labels on 35 cards at 390px; these are three of them.
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:844});
    for(const id of ['native-backfill','cement-stabilized-base','statement-of-qualifications']){
      await page.goto(origin+'/term.html?term='+id,{waitUntil:'domcontentloaded'});
      await page.locator('.term-public-visual svg').first().waitFor();
      const at=await page.evaluate(()=>({
        drawing:document.querySelector('.term-public-visual svg').getBoundingClientRect().bottom,
        button:document.querySelector('.diagram-expand').getBoundingClientRect().top
      }));
      assert.ok(at.button>=at.drawing,id+' at '+width+'px: the button covers the drawing '+JSON.stringify(at));
    }
  }
});

await scenario('No drawing yet: the card says so in the learner's language and picture practice leaves the term out',async({page})=>{
  await page.goto(origin+'/term.html?term=pipe-stringing',{waitUntil:'domcontentloaded'});
  const empty=page.locator('.term-public-visual .no-drawing');
  assert.match(await empty.innerText(),/No drawing yet/);
  assert.equal(await page.locator('.term-public-visual svg, .diagram-expand').count(),0,'no foreign drawing and nothing to expand');
  for(const [language,text] of Object.entries({en:'No drawing yet',ru:'Рисунка пока нет',uk:'Малюнка поки немає',vi:'Chưa có hình vẽ'})){
    await page.evaluate(value=>{document.body.dataset.supportLanguage=value},language);
    const lines=(await empty.innerText()).split('\n').map(line=>line.trim()).filter(Boolean);
    assert.deepEqual(lines,language==='en'?[text]:['No drawing yet',text],language);
  }
  await openApp(page);
  await page.evaluate(()=>localStorage.setItem('construction-vocab-personal-focus-v1',JSON.stringify({version:1,terms:[{id:'pipe-stringing',source:'capture',added_at:'2026-12-01',last_requested_at:'2026-12-01',request_count:1}]})));
  await openApp(page);
  await page.locator('.tabs .tab[data-view="practice"]').click();
  await page.locator('.practice-settings summary').click();
  await page.locator('#practiceScope').selectOption('focus');
  await page.locator('#practiceMode').selectOption('visual');
  await page.waitForFunction(()=>/own drawing yet/.test(document.querySelector('#quizCard')?.textContent||''));
  await page.locator('#practiceMode').selectOption('scenario');
  await page.locator('#quizCard[data-answered="no"]').waitFor();
});

await scenario('Unicode dictionary search supports Russian, Vietnamese, aliases and punctuation',async({page})=>{
  await openApp(page);
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  const input=page.locator('#searchInput');
  await input.fill('шпунт');
  await page.waitForFunction(()=>document.querySelector('#dictionaryGrid')?.textContent?.toLowerCase().includes('sheet pile'));
  await input.fill('ống nhựa');
  await page.waitForFunction(()=>document.querySelector('#dictionaryGrid')?.textContent?.includes('PVC DB2'));
  await input.fill('DB-2');
  await page.waitForFunction(()=>document.querySelector('#dictionaryGrid')?.textContent?.includes('PVC DB2'));
});
await scenario('Russian feedback appears only after choosing RU learner support',async({page})=>{
  await openApp(page,{onboard:false});
  await page.locator('[data-choice-type="supportLanguage"][data-choice-value="ru"]').click();
  await page.locator('#finishOnboarding').click();
  await page.locator('.tabs .tab[data-view="practice"]').click();
  await page.locator('.practice-settings summary').click();
  await page.locator('#practiceScope').selectOption('all');
  await page.locator('#practiceMode').selectOption('visual');
  await page.locator('#quizCard[data-answered="no"]').waitFor();
  await page.locator('#quizCard .quiz-option').first().click();
  const feedback=await page.locator('#feedback').innerText();
  assert.match(feedback,/RU:/,'RU learners should see Russian supplementary explanation');
  assert.doesNotMatch(feedback,/VI:/,'RU learners should not get duplicate Vietnamese feedback');
});
await scenario('Vietnamese feedback appears only after choosing VI learner support',async({page})=>{
  await openApp(page,{onboard:false});
  await page.locator('[data-choice-type="supportLanguage"][data-choice-value="vi"]').click();
  await page.locator('#finishOnboarding').click();
  await page.locator('.tabs .tab[data-view="practice"]').click();
  await page.locator('.practice-settings summary').click();
  await page.locator('#practiceScope').selectOption('all');
  await page.locator('#practiceMode').selectOption('visual');
  await page.locator('#quizCard[data-answered="no"]').waitFor();
  await page.locator('#quizCard .quiz-option').first().click();
  const feedback=await page.locator('#feedback').innerText();
  assert.match(feedback,/VI:/,'VI learners should see Vietnamese support');
  assert.doesNotMatch(feedback,/RU:/,'VI learners should not see Russian by default');
});
await scenario('Ukrainian support: first-run choice, feedback, search, term page, Explorer and lesson',async({page})=>{
  await openApp(page,{onboard:false});
  await page.locator('[data-choice-type="supportLanguage"][data-choice-value="uk"]').click();
  await page.locator('#finishOnboarding').click();
  await page.locator('#learnerOnboarding').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>document.body.dataset.supportLanguage),'uk');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('construction-vocab-learner-profile-v1')).supportLanguage),'uk');
  await page.locator('.tabs .tab[data-view="practice"]').click();
  await page.locator('.practice-settings summary').click();
  await page.locator('#practiceScope').selectOption('all');
  await page.locator('#practiceMode').selectOption('visual');
  await page.locator('#quizCard[data-answered="no"]').waitFor();
  await page.locator('#quizCard .quiz-option').first().click();
  const feedback=await page.locator('#feedback').innerText();
  assert.match(feedback,/UA:/,'UA learners should see the Ukrainian explanation');
  assert.match(feedback,/[іїєґ]/,'the explanation is Ukrainian text');
  assert.doesNotMatch(feedback,/\b(?:RU|VI):/,'UA learners should not see Russian or Vietnamese');
  await page.locator('#practiceMode').selectOption('uk-en');
  await page.locator('#quizCard[data-answered="no"]').waitFor();
  assert.match(await page.locator('#quizCard .quiz-question').innerText(),/[а-щьюяіїєґ]/i,'Ukrainian to English question shows a Ukrainian prompt');
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#searchInput').fill('водопропускна');
  await page.waitForFunction(()=>document.querySelector('#dictionaryGrid')?.textContent?.toLowerCase().includes('culvert'));
  assert.equal(await page.locator('#dictionaryGrid .term-card').first().locator('.translation-uk').first().isVisible(),true,'index row shows the Ukrainian translation');
  assert.equal(await page.locator('#dictionaryGrid .term-card').first().locator('.translation-block.translation-ru').isVisible(),false);
  await page.goto(origin+'/term.html?term=culvert',{waitUntil:'domcontentloaded'});
  await page.locator('#termPage h1').waitFor();
  assert.equal(await page.locator('#termPage dd.translation-uk').isVisible(),true);
  assert.equal(await page.locator('#termPage dd.translation-ru').isVisible(),false);
  assert.equal(await page.locator('#termPage .term-note.translation-uk').isVisible(),true);
  assert.equal(await page.locator('#termPage .term-note.translation-ru').isVisible(),false);
  await page.goto(origin+'/explorer.html',{waitUntil:'domcontentloaded'});
  await page.locator('#canvas svg').waitFor();
  assert.equal(await page.locator('[data-lang="uk"]').getAttribute('aria-pressed'),'true','Explorer follows the saved support language');
  assert.match(await page.locator('#list').innerText(),/бетонна обойма/);
  await page.locator('#list button[data-id="concrete"]').click();
  assert.match(await page.locator('#panel').innerText(),/UA/);
  await page.goto(origin+'/lesson.html',{waitUntil:'domcontentloaded'});
  await page.locator('#main h1').waitFor();
  assert.equal(await page.locator('[data-lang="uk"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#main .gloss').getAttribute('lang'),'uk');
});
await scenario('English-only learners see no duplicate translation blocks',async({page})=>{
  await openApp(page,{onboard:false});
  await page.locator('[data-choice-type="supportLanguage"][data-choice-value="en"]').click();
  await page.locator('#finishOnboarding').click();
  await page.locator('.tabs .tab[data-view="practice"]').click();
  await page.locator('.practice-settings summary').click();
  await page.locator('#practiceScope').selectOption('all');
  await page.locator('#practiceMode').selectOption('visual');
  await page.locator('#quizCard[data-answered="no"]').waitFor();
  await page.locator('#quizCard .quiz-option').first().click();
  const feedback=await page.locator('#feedback').innerText();
  assert.doesNotMatch(feedback,/\b(?:RU|UA|VI):/,'English-only answers should focus on English');
});


await scenario('Suspended slab is discoverable from Today and Dictionary and shows typed concept trees',async({page})=>{
  await openApp(page);
  const card=page.locator('.term-tree-home a[href="term.html?term=suspended-slab"]');
  await card.waitFor();
  await card.click();
  await page.locator('#termPage h1').waitFor();
  assert.match(await page.locator('#termPage h1').innerText(),/suspended slab/i);
  const tree=page.locator('.term-tree-explorer');
  await tree.waitFor();
  assert.ok(await tree.locator('a[href="term.html?term=one-way-slab"]').count());
  assert.ok(await tree.locator('a[href="term.html?term=two-way-slab"]').count());
  assert.ok(await tree.locator('a[href="term.html?term=slab-formwork"]').count());
  assert.match(await tree.innerText(),/Construction and temporary works/i);
  await tree.locator('a[href="term.html?term=flat-plate"]').click();
  assert.match(await page.locator('#termPage h1').innerText(),/flat plate/i);
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>Boolean(window.ConstructionTrainer),null,{timeout:15000});
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#categoryFilter').selectOption('electrical');
  await page.locator('#searchInput').fill('suspended slab');
  assert.equal(await page.locator('#categoryFilter').inputValue(),'all','typing should reset stale category restriction');
  assert.match(await page.locator('#dictionaryGrid .term-title').first().innerText(),/suspended slab/i);
  assert.ok((await page.locator('#dictionaryLoadMore').innerText()).includes('Showing'));
},{mobile:true});


await scenario('Pipe crown / obvert and invert are findable and linked to precast and casting trees',async({page})=>{
  await openApp(page);
  await page.locator('.term-tree-home-links a[href="term.html?term=pipe"]').click();
  await page.locator('#termPage h1').waitFor();
  assert.match(await page.locator('#termPage h1').innerText(),/^pipe$/i);
  assert.ok(await page.locator('.term-tree-explorer').count(),'pipe card should include relationship trees');
  assert.ok(await page.locator('.term-tree-explorer a[href="term.html?term=pipe-crown"]').count());
  await page.locator('.term-tree-explorer a[href="term.html?term=pipe-crown"]').first().click();
  assert.match(await page.locator('#termPage h1').innerText(),/pipe crown/i);
  assert.match(await page.locator('#termPage').innerText(),/obvert/i);
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#categoryFilter')?.options.length>1,null,{timeout:20000});
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#categoryFilter').selectOption('concrete');
  await page.locator('#searchInput').fill('obvert');
  assert.equal(await page.locator('#categoryFilter').inputValue(),'all');
  await page.waitForFunction(()=>document.querySelector('#dictionaryGrid')?.textContent?.toLowerCase().includes('pipe crown'));
  assert.match(await page.locator('#dictionaryGrid .term-title').first().innerText(),/pipe crown/i);
  await page.locator('#searchInput').fill('RCP');
  await page.waitForFunction(()=>document.querySelector('#dictionaryGrid')?.textContent?.toLowerCase().includes('reinforced concrete pipe'));
},{mobile:true});

// ---- Duct bank system: generated figures, Explorer and lesson ----
// Every reference inside a mounted figure must resolve to an element of the same figure.
const figureIdProblems=()=>{
  const ids=[...document.querySelectorAll('.cea-fig svg [id]')].map(node=>node.id);
  const duplicates=[...new Set(ids.filter((id,index)=>ids.indexOf(id)!==index))];
  const foreign=[];
  document.querySelectorAll('.cea-fig svg').forEach(svg=>svg.querySelectorAll('*').forEach(node=>{
    for(const attribute of node.attributes){
      const target=(attribute.value.match(/url\(#([^)]+)\)/)||[])[1]||(/href$/.test(attribute.name)&&attribute.value.startsWith('#')?attribute.value.slice(1):null);
      if(target&&document.getElementById(target)?.closest('svg')!==svg)foreign.push(target);
    }
  }));
  return {duplicates,foreign:[...new Set(foreign)]};
};

await scenario('Duct bank term pages show the system figure with their own part selected',async({page})=>{
  await page.goto(origin+'/term.html?term=base-spacer',{waitUntil:'domcontentloaded'});
  const stage=page.locator('#systemFigure .fig-stage');
  await stage.locator('svg').waitFor();
  assert.ok(await stage.locator('[data-part="base-spacer"].is-sel').count()>0,'the page selects its own part');
  assert.match(await page.locator('#systemFigure .fig-note').innerText(),/base spacer/i);
  await stage.locator('.callout[data-part="concrete"] .bal').first().click();
  assert.match(await page.locator('#systemFigure .fig-note').innerText(),/concrete encasement/i);
  assert.equal(await page.locator('#systemFigure .fig-note a[href="term.html?term=concrete-encasement"]').count(),1,'a selected part links to its own term');
  const tabs=page.locator('#systemFigure [role="tab"]');
  assert.ok(await tabs.count()>=2);
  await tabs.nth(1).click();
  assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
  assert.ok(await stage.locator('svg [data-part]').count()>0);
  assert.deepEqual(await page.evaluate(figureIdProblems),{duplicates:[],foreign:[]});
  // A term outside the system keeps its own diagram.
  await page.goto(origin+'/term.html?term=culvert',{waitUntil:'domcontentloaded'});
  await page.locator('.term-public-visual svg').first().waitFor();
  assert.equal(await page.locator('#systemFigure').count(),0);
});

await scenario('System figures on Today, the dictionary preview and Drawings keep their own pattern ids',async({page})=>{
  await openApp(page);
  await page.locator('#todayPlate svg').waitFor();
  assert.equal(await page.locator('#todayPlate a[href="lesson.html"]').count(),1);
  await page.locator('.tabs .tab[data-view="dictionary"]').click();
  await page.locator('#searchInput').fill('duct bank');
  await page.locator('#dictionaryDetail .dictionary-detail-visual.is-system svg').waitFor();
  await page.locator('.tabs .tab[data-view="drawing"]').click();
  await page.locator('#systemThumbDuctBank svg').waitFor();
  // Three copies are mounted now, two of them in hidden views. Shared ids would blank the visible hatches.
  assert.ok(await page.locator('.cea-fig svg').count()>=3);
  assert.deepEqual(await page.evaluate(figureIdProblems),{duplicates:[],foreign:[]});
  assert.equal(await page.locator('.system-row a[href="lesson.html"]').count(),1);
  assert.equal(await page.locator('.system-row a[href="explorer.html?mode=study"]').count(),1);
});

await scenario('Duct bank Explorer: part selection, Escape, eight-stage build sequence and study mode',async({page})=>{
  await page.goto(origin+'/explorer.html',{waitUntil:'domcontentloaded'});
  await page.locator('#canvas svg').waitFor();
  assert.equal(await page.locator('#tabs [role="tab"]').count(),5);
  assert.equal(await page.locator('#list button').count(),15);
  await page.locator('#list button[data-id="duct"]').click();
  assert.ok(await page.locator('#canvas [data-part="duct"].is-sel').count()>0,'list selection highlights the part');
  assert.match(await page.locator('#panel h2').innerText(),/duct/i);
  assert.equal(await page.locator('#panel a[href="term.html?term=conduit"]').count(),1);
  await page.locator('#tabs [data-fig="axonometric"]').click();
  assert.ok(await page.locator('#canvas [data-part="duct"].is-sel').count()>0,'selection survives a change of figure');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#canvas .is-sel').count(),0);
  await page.locator('#tabs [data-fig="sequence"]').click();
  for(let step=1;step<=8;step++){
    assert.equal((await page.locator('#canvas .stepn').innerText()).trim(),String(step).padStart(2,'0'));
    assert.equal(await page.locator('#canvas .pic svg').count(),1);
    if(step<8)await page.locator('#sNext').click();
  }
  assert.equal(await page.locator('#sNext').isDisabled(),true);
  await page.locator('#tabs [data-fig="crossSection"]').click();
  await page.locator('#mStudy').click();
  assert.equal(await page.locator('#canvas .callout .name').evaluateAll(nodes=>nodes.length>0&&nodes.every(node=>getComputedStyle(node).display==='none')),true,'study mode hides the names');
  assert.equal(await page.locator('#canvas .bal text').evaluateAll(nodes=>nodes.every(node=>node.textContent==='?')),true,'study mode hides the numbers');
  const options=page.locator('#panel .x-opts button');
  if(await options.count())await options.first().click();
  else await page.locator('#canvas .callout .bal').first().click();
  await page.locator('#fb.ok, #fb.no').waitFor();
  assert.ok((await page.locator('#fb').innerText()).length>40,'study feedback explains the answer');
});

await scenario('Duct bank lesson: a wrong answer is explained, the right one unlocks Continue',async({page})=>{
  await page.goto(origin+'/lesson.html',{waitUntil:'domcontentloaded'});
  await page.locator('#main h1').waitFor();
  assert.equal(await page.locator('#pegs button').count(),9);
  assert.equal(await page.locator('#next').isDisabled(),true);
  const options=page.locator('#main .opts button');
  await options.nth(0).click();
  assert.match(await page.locator('#main .fb').innerText(),/Not this one/);
  assert.equal(await page.locator('#next').isDisabled(),true,'a wrong answer does not unlock the next step');
  await options.nth(1).click();
  assert.match(await page.locator('#main .fb').innerText(),/Correct/);
  await page.locator('#next').click();
  assert.match(await page.locator('#main .cea-eyebrow').innerText(),/step 2 of 9/i);
  await page.locator('#skip').click();
  assert.match(await page.locator('#main .cea-eyebrow').innerText(),/step 3 of 9/i);
});

await scenario('Duct bank lesson: a missed term survives a reload and is in the Due list of the app',async({page})=>{
  await page.goto(origin+'/lesson.html#8',{waitUntil:'domcontentloaded'});
  await page.locator('#main .opts').nth(1).locator('button').first().click();
  assert.match(await page.locator('#main .fb.no').first().innerText(),/Not this one/);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#pegs button').nth(8).click();
  const row=page.locator('.plan tbody tr',{hasText:'concrete encasement'});
  assert.match(await row.innerText(),/missed in this lesson[\s\S]*today/);
  assert.match(await page.locator('#main .lead').innerText(),/1 is in the app.s Due list now/);
  // Answered right in the app since then: the lesson says so, and a second miss makes it due again.
  await page.evaluate(()=>{
    const key='construction-vocab-state-v3',state=JSON.parse(localStorage.getItem(key)),record=state.progress['concrete-encasement'];
    Object.assign(record,{status:'review',level:2,correct:2,recentResults:[false,true,true],due:new Date(Date.now()+3*86400000).toISOString()});
    localStorage.setItem(key,JSON.stringify(state));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  assert.match(await page.locator('#main .lead').innerText(),/1 comes back later/);
  await page.locator('#pegs button').nth(7).click();
  await page.locator('#main .opts').nth(1).locator('button').first().click();
  await page.locator('#pegs button').nth(8).click();
  assert.match(await row.innerText(),/missed in this lesson[\s\S]*today/,'a second miss after a reload is scheduled again');
  await page.locator('#main a[href="./?view=review"]').click();
  await page.waitForFunction(()=>/concrete encasement/i.test(document.querySelector('#reviewList')?.textContent||''),null,{timeout:20000});
});

await scenario('390px mobile Explorer and lesson: no horizontal overflow, 44px controls',async({page})=>{
  for(const path of ['/explorer.html','/explorer.html?mode=study','/lesson.html','/term.html?term=concrete-encasement']){
    await page.goto(origin+path,{waitUntil:'domcontentloaded'});
    await page.locator('.cea-fig svg, #fg svg').first().waitFor();
    const bounds=await page.evaluate(()=>({
      width:window.innerWidth,scroll:document.documentElement.scrollWidth,
      small:[...document.querySelectorAll('button,a.cea-btn,.plate-foot a,select')].filter(node=>{const box=node.getBoundingClientRect();return box.width>0&&box.height>0&&box.height<43.5}).map(node=>(node.id||node.textContent.trim().slice(0,24))+':'+Math.round(node.getBoundingClientRect().height))
    }));
    assert.ok(bounds.scroll<=bounds.width+2,path+' overflows: '+JSON.stringify(bounds));
    assert.deepEqual(bounds.small,[],path+' has touch targets under 44px');
  }
},{mobile:true});

await browser.close();
console.log('BROWSER REGRESSION SUMMARY '+passed+' passed, '+failed+' failed');
await import('node:fs/promises').then(fs=>fs.writeFile(output+'/results.json',JSON.stringify({passed,failed,results},null,2)));
if(failed)process.exitCode=1;
