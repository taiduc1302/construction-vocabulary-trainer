import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium,firefox,webkit} from 'playwright';

const origin=process.env.E2E_BASE_URL||'http://127.0.0.1:3000';
const output=process.env.E2E_OUTPUT_DIR||'audit-logs/second-pass/cross-browser';
await mkdir(output,{recursive:true});
const engines=[['chromium',chromium],['firefox',firefox],['webkit',webkit]];
const viewports=[['320',320,700],['390',390,844],['768',768,1024],['1024',1024,768],['1440',1440,900]];
const results=[];

for(const [engineName,engine] of engines){
  let browser;
  try{browser=await engine.launch({headless:true})}
  catch(error){
    results.push({engine:engineName,status:'NOT_AVAILABLE',error:String(error)});
    continue;
  }
  for(const [label,width,height] of viewports){
    const context=await browser.newContext({viewport:{width,height},serviceWorkers:'allow'});
    const page=await context.newPage();
    try{
      await page.goto(origin+'/',{waitUntil:'networkidle'});
      await page.waitForFunction(()=>Boolean(window.ConstructionTrainer));
      if(await page.locator('#learnerOnboarding').count())await page.locator('#closeOnboarding').click();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),true,`${engineName} ${label}px horizontal overflow`);
      assert.equal(await page.locator('#todayDueCard').count(),1,'Today due card missing');
      const nav=await page.evaluate(()=>[...document.querySelectorAll('.tabs .tab')].filter(el=>el.classList.contains('active')).map(el=>el.dataset.view));
      assert.deepEqual(nav,['home'],`${engineName} ${label}px active tab`);
      await page.screenshot({path:path.join(output,`${engineName}-${label}-home.png`),fullPage:false});

      await page.evaluate(()=>document.querySelector('[data-quick-action="packs"]')?.click());
      await page.waitForSelector('#packsView.active');
      assert.ok(await page.locator('#learningPackGrid .pack-card').count()>0,'learning pack catalog empty');

      await page.locator('.tabs .tab[data-view="dictionary"]').click();
      await page.waitForSelector('#dictionaryView.active');
      assert.equal(await page.locator('.listen-btn').count()>0,true,'Listen button missing');
      assert.equal(await page.locator('.term-page-link').count()>0,true,'Open term page missing');
      if(width>=1024){
        assert.equal(await page.locator('#dictionaryDetail').isVisible(),true,'desktop split detail missing');
      }
      // The dictionary is one index now (no density toggle): rows on the left, preview on the right.
      assert.ok(await page.locator('#dictionaryGrid .term-card').count()>0,'dictionary index rows missing');
      await page.screenshot({path:path.join(output,`${engineName}-${label}-dictionary.png`),fullPage:false});

      await page.locator('.tabs .tab[data-view="practice"]').click();
      await page.waitForSelector('#practiceView.active');
      assert.equal(await page.locator('#quickSession').isVisible(),true,'practice start missing');
      await page.locator('#newQuestion').click();
      assert.equal(await page.locator('#quizCard').isVisible(),true,'practice question missing');
      await page.screenshot({path:path.join(output,`${engineName}-${label}-practice.png`),fullPage:false});

      const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2);
      // A term of a system shows the generated system figures with a part selected.
      await page.goto(origin+'/term.html?term=base-spacer',{waitUntil:'networkidle'});
      await page.waitForSelector('#systemFigure .fig-stage svg');
      assert.ok(await page.locator('#systemFigure .fig-stage [data-part="base-spacer"].is-sel').count()>0,'system term did not select its own part');
      await page.locator('#systemFigure .fig-stage .callout[data-part="concrete"] .bal').first().click();
      assert.match(await page.locator('#systemFigure .fig-note').innerText(),/concrete encasement/i,'part selection did not update the note');
      await page.locator('#systemFigure [role="tab"]').nth(1).click();
      assert.ok(await page.locator('#systemFigure .fig-stage svg [data-part]').count()>0,'second figure did not draw');
      assert.equal(await fits(),true,`${engineName} ${label}px system term page overflow`);
      await page.screenshot({path:path.join(output,`${engineName}-${label}-term.png`),fullPage:false});

      // Any other term keeps its own diagram, which can be expanded and closed with Escape.
      await page.goto(origin+'/term.html?term=culvert',{waitUntil:'networkidle'});
      await page.waitForSelector('.diagram-expand');
      await page.locator('.diagram-expand').click();
      assert.equal(await page.locator('.term-public-visual.is-expanded').count(),1,'diagram expansion missing');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.term-public-visual.is-expanded').count(),0,'diagram expansion did not close');
      assert.equal(await fits(),true,`${engineName} ${label}px term page overflow`);

      // Explorer: select from the list, step through the build sequence.
      await page.goto(origin+'/explorer.html',{waitUntil:'networkidle'});
      await page.waitForSelector('#canvas svg');
      await page.locator('#list button[data-id="concrete"]').click();
      assert.ok(await page.locator('#canvas [data-part="concrete"].is-sel').count()>0,'Explorer list selection did not highlight the part');
      assert.equal(await fits(),true,`${engineName} ${label}px Explorer overflow`);
      await page.screenshot({path:path.join(output,`${engineName}-${label}-explorer.png`),fullPage:false});
      await page.locator('#tabs [data-fig="sequence"]').click();
      await page.locator('#sNext').click();
      assert.equal((await page.locator('#canvas .stepn').innerText()).trim(),'02','build sequence did not advance');

      // Lesson: the right answer unlocks the next step.
      await page.goto(origin+'/lesson.html',{waitUntil:'networkidle'});
      await page.waitForSelector('#fg svg');
      await page.locator('#main .opts button').nth(1).click();
      assert.match(await page.locator('#main .fb').innerText(),/Correct/,'lesson feedback missing');
      assert.equal(await page.locator('#next').isDisabled(),false,'lesson did not unlock Continue');
      assert.equal(await fits(),true,`${engineName} ${label}px lesson overflow`);
      await page.screenshot({path:path.join(output,`${engineName}-${label}-lesson.png`),fullPage:false});

      results.push({engine:engineName,viewport:label,status:'PASS'});
    }catch(error){
      results.push({engine:engineName,viewport:label,status:'FAIL',error:String(error)});
    }finally{
      await context.close();
    }
  }
  if(engineName==='chromium'){
    const extra=async(name,fn)=>{
      try{await fn();results.push({engine:engineName,viewport:name,status:'PASS'})}
      catch(error){results.push({engine:engineName,viewport:name,status:'FAIL',error:String(error)})}
    };
    await extra('dark home, dictionary, practice at 390px',async()=>{
      const darkContext=await browser.newContext({viewport:{width:390,height:844},colorScheme:'dark'});
      const darkPage=await darkContext.newPage();
      await darkPage.goto(origin+'/',{waitUntil:'networkidle'});
      await darkPage.waitForFunction(()=>Boolean(window.ConstructionTrainer));
      if(await darkPage.locator('#learnerOnboarding').count())await darkPage.locator('#closeOnboarding').click();
      await darkPage.screenshot({path:path.join(output,'chromium-dark-home-390.png'),fullPage:false});
      await darkPage.locator('.tabs .tab[data-view="dictionary"]').click();
      await darkPage.waitForSelector('#dictionaryView.active');
      await darkPage.screenshot({path:path.join(output,'chromium-dark-dictionary-390.png'),fullPage:false});
      await darkPage.locator('.tabs .tab[data-view="practice"]').click();
      await darkPage.waitForSelector('#practiceView.active');
      await darkPage.screenshot({path:path.join(output,'chromium-dark-practice-390.png'),fullPage:false});
      await darkContext.close();
    });
    await extra('200% zoom (195px) reflow',async()=>{
      const zoomContext=await browser.newContext({viewport:{width:195,height:844}});
      const zoomPage=await zoomContext.newPage();
      await zoomPage.goto(origin+'/',{waitUntil:'networkidle'});
      await zoomPage.waitForFunction(()=>Boolean(window.ConstructionTrainer));
      if(await zoomPage.locator('#learnerOnboarding').count())await zoomPage.locator('#closeOnboarding').click();
      assert.equal(await zoomPage.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),true,'200% zoom horizontal overflow');
      await zoomPage.screenshot({path:path.join(output,'chromium-200-percent-home-390.png'),fullPage:false});
      for(const route of ['/lesson.html','/explorer.html','/explorer.html?mode=study','/term.html?term=duct-bank','/term.html?term=culvert']){
        await zoomPage.goto(origin+route,{waitUntil:'networkidle'});
        assert.equal(await zoomPage.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),true,'200% zoom horizontal overflow on '+route);
      }
      // Fixed bars do not widen the page, so check that the lesson's Continue button is still on screen.
      await zoomPage.goto(origin+'/lesson.html',{waitUntil:'networkidle'});
      assert.equal(await zoomPage.locator('#next').evaluate(node=>node.getBoundingClientRect().right<=innerWidth+1),true,'lesson Continue runs off a 195px screen');
      await zoomContext.close();
    });
    await extra('search field stays visible with a short viewport',async()=>{
      const keyboardContext=await browser.newContext({viewport:{width:390,height:400}});
      const keyboardPage=await keyboardContext.newPage();
      await keyboardPage.goto(origin+'/',{waitUntil:'networkidle'});
      await keyboardPage.waitForFunction(()=>Boolean(window.ConstructionTrainer));
      if(await keyboardPage.locator('#learnerOnboarding').count())await keyboardPage.locator('#closeOnboarding').click();
      await keyboardPage.locator('.tabs .tab[data-view="dictionary"]').click();
      await keyboardPage.locator('#searchInput').focus();
      assert.equal(await keyboardPage.locator('#searchInput').isVisible(),true,'mobile search keyboard viewport obscures input');
      await keyboardContext.close();
    });
    await extra('offline reload',async()=>{
      const offlineContext=await browser.newContext({viewport:{width:390,height:844}});
      const offlinePage=await offlineContext.newPage();
      await offlinePage.goto(origin+'/',{waitUntil:'networkidle'});
      await offlinePage.waitForFunction(()=>Boolean(window.ConstructionTrainer));
      await offlinePage.waitForTimeout(800);
      await offlineContext.setOffline(true);
      await offlinePage.reload({waitUntil:'domcontentloaded'});
      await offlinePage.waitForFunction(()=>Boolean(window.ConstructionTrainer),null,{timeout:20000});
      assert.equal(await offlinePage.locator('#todayDueCard').count(),1,'offline Today card missing');
      await offlineContext.close();
    });
  }
  await browser.close();
}

await writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
const failed=results.filter(result=>result.status==='FAIL');
console.log(`REDESIGN BROWSER SUMMARY ${results.length-failed.length} passed, ${failed.length} failed`);
if(failed.length)process.exitCode=1;
