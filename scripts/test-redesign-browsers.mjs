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
      await page.locator('#toggleCardDensity').click();
      await page.screenshot({path:path.join(output,`${engineName}-${label}-dictionary.png`),fullPage:false});

      await page.locator('.tabs .tab[data-view="practice"]').click();
      await page.waitForSelector('#practiceView.active');
      assert.equal(await page.locator('#quickSession').isVisible(),true,'practice start missing');
      await page.locator('#newQuestion').click();
      assert.equal(await page.locator('#quizCard').isVisible(),true,'practice question missing');
      await page.screenshot({path:path.join(output,`${engineName}-${label}-practice.png`),fullPage:false});

      await page.goto(origin+'/term.html?term=duct-bank',{waitUntil:'networkidle'});
      await page.waitForSelector('.diagram-expand');
      await page.waitForSelector('#engineeringExplorerHost');
      await page.locator('[data-ee-view="plan"]').click();
      await page.locator('.ee-parts [data-ee-part="base-spacer"]').click();
      assert.equal(await page.locator('[data-ee-title]').innerText(),'base spacer','Duct Bank component selection did not update inspector');
      await page.locator('[data-ee-view="process"]').click();
      await page.locator('[data-ee-step="next"]').click();
      await page.locator('[data-ee-toggle="zoom"]').click();
      await page.locator('[data-ee-toggle="labels"]').click();
      await page.locator('.diagram-expand').click();
      assert.equal(await page.locator('.term-public-visual.is-expanded').count(),1,'diagram expansion missing');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.term-public-visual.is-expanded').count(),0,'diagram expansion did not close');
      await page.screenshot({path:path.join(output,`${engineName}-${label}-term.png`),fullPage:false});

      results.push({engine:engineName,viewport:label,status:'PASS'});
    }catch(error){
      results.push({engine:engineName,viewport:label,status:'FAIL',error:String(error)});
    }finally{
      await context.close();
    }
  }
  if(engineName==='chromium'){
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

    const zoomContext=await browser.newContext({viewport:{width:195,height:844}});
    const zoomPage=await zoomContext.newPage();
    await zoomPage.goto(origin+'/',{waitUntil:'networkidle'});
    await zoomPage.waitForFunction(()=>Boolean(window.ConstructionTrainer));
    if(await zoomPage.locator('#learnerOnboarding').count())await zoomPage.locator('#closeOnboarding').click();
    assert.equal(await zoomPage.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),true,'200% zoom horizontal overflow');
    await zoomPage.screenshot({path:path.join(output,'chromium-200-percent-home-390.png'),fullPage:false});
    await zoomContext.close();

    const keyboardContext=await browser.newContext({viewport:{width:390,height:400}});
    const keyboardPage=await keyboardContext.newPage();
    await keyboardPage.goto(origin+'/',{waitUntil:'networkidle'});
    await keyboardPage.waitForFunction(()=>Boolean(window.ConstructionTrainer));
    if(await keyboardPage.locator('#learnerOnboarding').count())await keyboardPage.locator('#closeOnboarding').click();
    await keyboardPage.locator('.tabs .tab[data-view="dictionary"]').click();
    await keyboardPage.locator('#searchInput').focus();
    assert.equal(await keyboardPage.locator('#searchInput').isVisible(),true,'mobile search keyboard viewport obscures input');
    await keyboardContext.close();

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
  }
  await browser.close();
}

await writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2)+'\n');
const failed=results.filter(result=>result.status==='FAIL');
console.log(`REDESIGN BROWSER SUMMARY ${results.length-failed.length} passed, ${failed.length} failed`);
if(failed.length)process.exitCode=1;
