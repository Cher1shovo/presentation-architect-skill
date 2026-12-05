import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

const [run,out]=process.argv.slice(2);
if (!run || !out) throw Error("Usage: node motion-browser.mjs case-output evidence-output");
const {chromium}=createRequire(import.meta.url)(process.env.PA_PLAYWRIGHT || "playwright");
const browser=await chromium.launch({channel:"msedge",headless:true});
mkdirSync(out,{recursive:true});
try {
  const page=await browser.newPage({viewport:{width:1536,height:980}});
  const requests=[], errors=[];
  page.on("request",req=>{if(req.url().startsWith("http"))requests.push(req.url());});
  page.on("pageerror",error=>errors.push(error.message));
  const goto=name=>page.goto(pathToFileURL(resolve(run,name)).href);
  const wait=(index,progress)=>page.waitForFunction(([i,p])=>{
    const s=window.presentationArchitect.state();
    return s.index===i && s.progress===p && !s.busy;
  },[index,progress]);
  const select=id=>page.locator("#variant-"+id).click();
  const seek=progress=>page.evaluate(p=>window.presentationArchitect.seek(p),progress);
  const capture=async name=>{
    await page.evaluate(async ()=>{
      await document.fonts.ready;
      for(const img of document.images) if(img.getAttribute("src"))await img.decode();
    });
    return page.locator("#screen").screenshot({path:resolve(out,name+".png")});
  };
  const replay=()=>page.locator("#replay").click();
  async function endpoint(a,b) {
    if (a.equals(b)) return 0;
    const from = a.toString("base64"), to = b.toString("base64");
    return page.evaluate(async ([first,second])=>{
      async function pixels(base64) {
        const img = new Image();
        img.src = "data:image/png;base64,"+base64;
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width=img.width;
        canvas.height=img.height;
        const context = canvas.getContext("2d");
        context.drawImage(img,0,0);
        return {width:img.width,height:img.height,rgba:context.getImageData(0,0,img.width,img.height).data};
      }
      const [a,b]=await Promise.all([pixels(first),pixels(second)]);
      if (a.width!==b.width||a.height!==b.height) return 255;
      let maximum=0;
      for(let index=0;index<a.rgba.length;index++){
        maximum=Math.max(maximum,Math.abs(a.rgba[index]-b.rgba[index]));
      }
      return maximum;
    },[from,to]);
  }
  await goto("trial/options.html");
  await wait(2,0);
  const compare = await page.locator("#data").evaluate(node=>JSON.parse(node.textContent).variants);
  for (const key of ["ms","travelMs","titleDelayMs","titleFadeMs"]) {
    assert.equal(compare.A.cue[key],compare.B.cue[key]);
  }
  const openA=await capture("a-open");
  await seek(.40);
  assert(await page.locator(".bridge .pin").isVisible());
  assert(await page.locator(".signature-overlay path").first().getAttribute("d"));
  const middleA=await capture("a-middle");
  await seek(.81);
  assert.equal(await page.locator(".scene").nth(1).locator(".title").evaluate(node=>getComputedStyle(node).opacity),"0");
  await seek(1);
  const endA=await capture("a-end");
  await replay();
  await wait(2,1);
  await select("b");
  const openingDelta=await endpoint(openA,await capture("b-open"));
  assert(openingDelta<=2);
  await seek(.36);
  const masks=await page.locator("#signature-lanes-mask rect").evaluateAll(nodes=>nodes.map(node=>Number(node.getAttribute("width"))));
  assert(masks[1]>masks[0] && masks[1]>masks[2]);
  assert(!middleA.equals(await capture("b-middle")));
  await seek(1);
  // Chromium can round a channel differently after switching compositing paths.
  const landingDelta=await endpoint(endA,await capture("b-end"));
  assert(landingDelta<=2,"Unexpected landing image difference: "+landingDelta);
  await replay();
  await page.waitForFunction(()=>window.presentationArchitect.state().progress>.25);
  await page.locator("#play").click();
  const paused=await page.evaluate(()=>window.presentationArchitect.state());
  assert(paused.progress>0&&paused.progress<1&&!paused.busy);
  await page.locator("#play").click();
  await wait(2,1);
  await goto("adapted/after.html");
  await wait(0,0);
  const cue=await page.locator("#data").evaluate(node=>JSON.parse(node.textContent).sequence[2]);
  assert.equal(cue.effect,"tracking");
  for(let index=1;index<=4;index++){
    await page.keyboard.press("ArrowRight");
    await wait(index,1);
  }
  await page.keyboard.press("ArrowLeft");
  await wait(3,1);
  await page.keyboard.press("ArrowLeft");
  await wait(2,1);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.keyboard.press("ArrowRight");
  await wait(3,1);
  assert.deepEqual(requests,[]);
  assert.deepEqual(errors,[]);
  const report={browser:browser.version(),referenceBasedAB:"pass",sameOpenAndLanding:true,
    equalTimingMs:compare.A.cue.ms,maxChannelDelta:{opening:openingDelta,landing:landingDelta},
    trackingMarker:"visible mid-turn",lanes:"the center band leads",pauseReplay:"pass",
    continuous:[2,3,4,5],reverseAndReducedMotion:"pass",noNetwork:true};
  writeFileSync(resolve(out,"browser.json"),JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
