import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

const [run,out] = process.argv.slice(2);
if (!run || !out) throw Error("Usage: node review-browser.mjs case-output evidence-output");
const {chromium} = createRequire(import.meta.url)(process.env.PA_PLAYWRIGHT || "playwright");
mkdirSync(out,{recursive:true});
const browser = await chromium.launch({channel:"msedge",headless:true});
try {
  const page = await browser.newPage({viewport:{width:1536,height:980},deviceScaleFactor:1});
  const errors=[], requests=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",req=>{if (req.url().startsWith("http")) requests.push(req.url());});
  const state = ()=>page.evaluate(()=>window.presentationArchitect.state());
  const goto = name=>page.goto(pathToFileURL(resolve(run,name)).href,{waitUntil:"load"});
  const wait = (index,progress)=>page.waitForFunction(([i,p])=>{
    const s = window.presentationArchitect.state();
    return s.index===i && s.progress===p && !s.busy;
  },[index,progress]);
  const variant = name=>page.locator("#variant-"+name.toLowerCase()).click();
  const seek = progress=>page.evaluate(number=>window.presentationArchitect.seek(number),progress);
  const capture = async name=>{
    await page.evaluate(async()=>{
      await document.fonts.ready;
      for (const img of document.images) if (img.getAttribute("src")) await img.decode();
    });
    return page.locator("#screen").screenshot({path:resolve(out,name+".png")});
  };

  await goto("pending/options.html");
  await wait(2,0);
  const startA = await capture("option-a-start");
  await seek(.5);
  const middleA = await capture("option-a-middle");
  await seek(1);
  const endA = await capture("option-a-end");
  await variant("B");
  assert(startA.equals(await capture("option-b-start")));
  await seek(.5);
  assert(!middleA.equals(await capture("option-b-middle")));
  await seek(1);
  assert(endA.equals(await capture("option-b-end")));

  await goto("revision/compare.html");
  await wait(2,0);
  const measure = ()=>page.evaluate(()=>new Promise(resolve=>{
    const player = window.presentationArchitect;
    const key = document.getElementById("replay");
    const read = ()=> {
      const scene = document.querySelectorAll(".scene")[1];
      const heading = scene.querySelector(".title");
      const number = item=>Number(getComputedStyle(item).opacity);
      return scene.hidden?0:number(scene)*number(heading)*number(scene.querySelector(".copy"));
    };
    let firstTitle=null, last;
    const started=performance.now();
    key.click();
    const frame=()=>{
      const elapsed=performance.now()-started;
      if (firstTitle===null && read()>.05) firstTitle=elapsed;
      last=player.state();
      if (!last.busy) return resolve({finishMs:Math.round(elapsed),firstTitleMs:Math.round(firstTitle)});
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }));
  await variant("A");
  const before = await measure();
  await variant("B");
  const after = await measure();
  assert(before.firstTitleMs>600 && before.firstTitleMs<1150,JSON.stringify(before));
  assert(after.firstTitleMs>=1740 && after.firstTitleMs<1930,JSON.stringify(after));
  assert(after.finishMs>before.finishMs+720);
  await variant("A");
  await seek(1);
  await capture("before-at-1650ms");
  await variant("B");
  await seek(745/2010);
  const pin = await page.locator(".bridge .pin").boundingBox();
  const screen = await page.locator("#screen").boundingBox();
  assert(pin && pin.x>screen.x && pin.x+pin.width<screen.x+screen.width);
  await capture("after-mid-camera");
  await seek(1650/2010);
  assert.equal(await page.locator(".scene").nth(1).locator(".title").evaluate(title=>getComputedStyle(title).opacity),"0");
  await capture("after-at-1650ms");
  await seek(1);
  await capture("after-settled");
  await page.locator("#replay").click();
  await page.waitForFunction(()=>window.presentationArchitect.state().progress>.22);
  await page.locator("#play").click();
  const paused=await state();
  assert(paused.progress>0 && paused.progress<1 && !paused.busy);
  await page.locator("#play").click();
  await wait(2,1);

  const replies = {};
  for (const name of ["slower","delegated"]) {
    await goto(name+"/compare.html");
    await wait(2,0);
    replies[name] = await measure();
  }
  assert(replies.slower.finishMs > replies.delegated.finishMs+360);
  assert(replies.slower.firstTitleMs > replies.delegated.firstTitleMs+215);

  await goto("revision/after.html");
  await wait(0,0);
  for (let index=1;index<=4;index++){
    await page.keyboard.press("ArrowRight");
    await wait(index,1);
    if (index>=1) await capture("after-sequence-"+(index+1));
  }
  await page.keyboard.press("ArrowLeft");
  await wait(3,1);
  await page.keyboard.press("ArrowLeft");
  await wait(2,1);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.keyboard.press("ArrowRight");
  await wait(3,1);
  const now = await state();
  assert.equal(now.busy,false);
  await page.waitForTimeout(750);
  assert.deepEqual(await state(),now);

  await goto("launch-impact/compare.html");
  await wait(2,0);
  await variant("A");
  await seek(1);
  await capture("impact-launch-before");
  await variant("B");
  await seek(1);
  await capture("impact-launch-after");

  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,[]);
  const results = {browser:browser.version(),before,after,replies,framesAndControls:"pass",
    adjacentSequence:[2,3,4,5],endpointsIdentical:true,noNetwork:true,reducedMotion:"pass"};
  writeFileSync(resolve(out,"browser-verification.json"),JSON.stringify(results,null,2)+"\n");
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
