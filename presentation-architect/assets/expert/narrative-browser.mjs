import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

const [run,out]=process.argv.slice(2);
if (!run || !out) throw Error("Usage: node narrative-browser.mjs case-output evidence-output");
const {chromium}=createRequire(import.meta.url)(process.env.PA_PLAYWRIGHT || "playwright");
const browser=await chromium.launch({channel:"msedge",headless:true});
mkdirSync(out,{recursive:true});
try {
  const page=await browser.newPage({viewport:{width:1500,height:955},deviceScaleFactor:1});
  const requests=[],errors=[];
  page.on("request",req=>{if (/^https?:/.test(req.url())) requests.push(req.url());});
  page.on("pageerror",error=>errors.push(error.message));
  const goto=name=>page.goto(pathToFileURL(resolve(run,name)).href);
  const state=()=>page.evaluate(()=>window.presentationArchitect.state());
  const settled=(index,progress=1)=>page.waitForFunction(([i,p])=>{
    const state=window.presentationArchitect.state();
    return state.index===i && state.progress===p && !state.busy;
  },[index,progress]);
  const data=()=>page.locator("#data").evaluate(node=>JSON.parse(node.textContent));
  const select=id=>page.locator("#variant-"+id).click();
  const seek=progress=>page.evaluate(p=>window.presentationArchitect.seek(p),progress);
  const replay=()=>page.locator("#replay").click();
  const titleOpacity=()=>page.locator(".scene .title").last().evaluate(node=>Number(getComputedStyle(node).opacity));
  const capture=async name=>{
    await page.evaluate(async ()=>{
      await document.fonts.ready;
      for(const img of document.images) if(img.getAttribute("src")) await img.decode();
    });
    return page.locator("#screen").screenshot({path:resolve(out,name+".png")});
  };
  const next=async index=>{
    await page.keyboard.press("ArrowRight");
    await settled(index);
  };
  const position=selector=>page.locator(selector).evaluate(node=>{
    const {left,top,width,height}=node.getBoundingClientRect();
    return {x:left+width/2,y:top+height/2};
  });
  const midPin='.bridge .pin[data-anchor="pedestrian"]';
  const trace=".signature-overlay path";

  await goto("trial/options.html");
  await settled(2,0);
  const trial=await data();
  assert.equal(trial.variants.A.cue.effect,"tracking");
  assert.equal(trial.variants.B.cue.effect,"aperture");
  assert.equal(trial.variants.B.cue.color,"#"+trial.slides[3].anchor.color);
  for (const key of ["ms","travelMs","titleDelayMs","titleFadeMs"]) {
    assert.equal(trial.variants.A.cue[key],trial.variants.B.cue[key]);
  }
  assert(!trial.variants.A.shot && !trial.variants.B.shot);
  const startA=await capture("a-start");
  await seek(.26);
  assert(await page.locator(midPin).isVisible());
  const start=await position(midPin);
  await seek(.52);
  assert(await page.locator(midPin).isVisible());
  assert(await page.locator(trace).first().getAttribute("d"));
  const middle=await position(midPin);
  const movement=Math.hypot(middle.x-start.x,middle.y-start.y);
  assert(movement>6 && movement<250,"The tracked pedestrian must move along the camera path");
  assert(await page.locator('.bridge [data-object="roadside-ray"]').isVisible());
  assert.equal(await titleOpacity(),0);
  const middleA=await capture("a-middle");
  await seek(1);
  const landingA=await capture("a-landing");
  await replay();
  await page.waitForFunction(()=>window.presentationArchitect.state().progress>.20);
  await page.locator("#play").click();
  const paused=await state();
  assert(paused.progress>0 && paused.progress<1 && !paused.busy);
  await page.waitForTimeout(125);
  assert.equal((await state()).progress,paused.progress);
  await page.locator("#play").click();
  await settled(2);
  await replay();
  await settled(2);

  await select("b");
  const startB=await capture("b-start");
  await seek(.52);
  const [x,y]=trial.variants.B.cue.anchor;
  const clipAt=await page.locator(".scene").last().evaluate(node=>node.style.clipPath);
  const clip=clipAt.match(/circle\([\d.]+px at ([\d.]+)px ([\d.]+)px\)/);
  assert(clip);
  assert(Math.abs(Number(clip[1])-1600*x)<.1 && Math.abs(Number(clip[2])-900*y)<.1);
  assert.equal(await page.locator(".signature-overlay circle").last().getAttribute("stroke"),trial.variants.B.cue.color);
  assert.equal(await page.locator(".scene .copy").first().evaluate(node=>getComputedStyle(node).opacity),"0");
  assert.equal(await page.locator(".scene").first().evaluate(node=>getComputedStyle(node).isolation),"isolate");
  assert(!middleA.equals(await capture("b-middle")));
  await seek(1);
  const landingB=await capture("b-landing");
  // Both options build from the same scene data. Compare output pixels on the same browser.
  const endpoint=async(a,b)=>page.evaluate(async buffers=>{
    async function pixels(encoded) {
      const image=new Image();
      image.src="data:image/png;base64,"+encoded;
      await image.decode();
      const canvas=document.createElement("canvas");
      canvas.width=image.width;
      canvas.height=image.height;
      const context=canvas.getContext("2d");
      context.drawImage(image,0,0);
      return context.getImageData(0,0,image.width,image.height).data;
    }
    const [a,b]=await Promise.all(buffers.map(pixels));
    if (a.length!==b.length) return 255;
    let max=0;
    for (let i=0;i<a.length;i++) max=Math.max(max,Math.abs(a[i]-b[i]));
    return max;
  },[a.toString("base64"),b.toString("base64")]);
  const deltas={start:await endpoint(startA,startB),landing:await endpoint(landingA,landingB)};
  assert(deltas.start<=2 && deltas.landing<=2,JSON.stringify(deltas));
  await replay();
  await settled(2);

  await goto("timing/compare.html");
  await settled(2,0);
  const revised=await data();
  const before=revised.variants.A.cue, after=revised.variants.B.cue;
  assert.equal(before.effect,"tracking");
  assert.equal(after.effect,"tracking");
  for (const [variant,cue] of [["a",before],["b",after]]) {
    await select(variant);
    await seek(820/cue.ms);
    assert(await page.locator(midPin).isVisible());
    assert(await page.locator(trace).first().getAttribute("d"));
  }
  const proofTime=1870;
  await select("a");
  await seek(proofTime/before.ms);
  const earlier=await titleOpacity();
  assert(earlier>.30);
  await capture("240ms-title-at-1870");
  await select("b");
  await seek(proofTime/after.ms);
  assert.equal(await titleOpacity(),0);
  await capture("390ms-title-at-1870");
  await seek(1);
  await capture("390ms-title-settled");

  await goto("timing/after.html");
  await settled(0,0);
  await page.getByRole("button",{name:"开始放映"}).click();
  await page.waitForFunction(()=>document.getElementById("viewer").hasAttribute("data-audience"));
  await page.mouse.move(720,400);
  const audienceView=await page.evaluate(()=>{
    const screen=document.getElementById("screen").getBoundingClientRect();
    return {fullscreen:document.fullscreenElement?.id==="viewer",width:screen.width,height:screen.height,
      chromeVisible:[".bar",".transport"].some(selector=>getComputedStyle(document.querySelector(selector)).opacity!=="0")};
  });
  assert.equal(audienceView.chromeVisible,false);
  assert(Math.abs(audienceView.width/audienceView.height-16/9)<.01);
  await next(1);
  await page.locator("#screen").click();
  await settled(2);
  await page.screenshot({path:resolve(out,"audience-view.png")});
  await page.keyboard.press("ArrowLeft");
  await settled(1);
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>!document.fullscreenElement &&
    !document.getElementById("viewer").hasAttribute("data-audience"));
  assert.equal(await page.locator("#full").textContent(),"开始放映");
  await capture("web-slide-02");
  await next(2);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(()=>window.presentationArchitect.state().busy);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(()=>document.querySelector(".bridge .pin[data-anchor='pedestrian']")?.checkVisibility()
    && window.presentationArchitect.state().progress>.22);
  await capture("web-live-middle");
  await settled(3);
  await page.waitForTimeout(2100);
  assert.equal((await state()).index,3);
  await next(4);
  await capture("web-slide-05");
  for (const index of [3,2]) {
    await page.keyboard.press("ArrowLeft");
    await settled(index);
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  await next(3);
  await page.emulateMedia({reducedMotion:"no-preference"});

  for (const [option,title] of [["A","试点测量"],["B","验证项"]]) {
    await goto("page-options/options/"+option+"/show.html");
    await settled(4,0);
    assert.equal(await page.locator(".scene:not([hidden]) .title").textContent(),title);
  }

  await goto("page/after.html");
  await settled(0,0);
  const pageEdited=await data();
  assert.deepEqual(pageEdited.sequence[2],after);
  for (const index of [1,2,3,4]) await next(index);
  assert(pageEdited.slides[4].text.some(row=>row[1]==="试点测量"));

  await goto("transfer/options.html");
  await settled(0,0);
  const transfer=await data();
  assert.equal(transfer.recommended,"B");
  assert.equal(transfer.slides[1].anchor.id,"threshold");
  assert.notDeepEqual(transfer.variants.B.cue.anchor,trial.variants.B.cue.anchor);
  await capture("transfer-start");
  await seek(.51);
  await capture("transfer-middle");
  await replay();
  await settled(0);
  await capture("transfer-landing");
  await goto("transfer/after.html");
  await settled(0,0);
  assert.equal((await data()).sequence[0].effect,"aperture");
  await next(1);

  await page.evaluate(()=>{
    document.getElementById("viewer").requestFullscreen=()=>Promise.reject(new Error("Simulated fullscreen restriction"));
  });
  await page.keyboard.press("f");
  await page.waitForFunction(()=>document.getElementById("viewer").hasAttribute("data-audience"));
  assert.equal(await page.evaluate(()=>document.fullscreenElement),null);
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>!document.getElementById("viewer").hasAttribute("data-audience"));

  assert.deepEqual(requests,[]);
  assert.deepEqual(errors,[]);
  const report={browser:browser.version(),mode:"Microsoft Edge, headless, actual browser playback and deterministic seek",
    endpointsMaxChannelDifference:deltas,strictTimingParity:true,
    tracking:{midpoint:middle,movementCssPx:Math.round(movement),visibleRoadsideRay:true},
    aperture:{centerPx:[Number(clip[1]),Number(clip[2])],accent:trial.variants.B.cue.color,outgoingCopyHidden:true},
    revision:{atMs:proofTime,beforeTitleOpacity:earlier,afterTitleOpacity:0,bothTracking:true},
    continuous:[2,3,4,5],page4HeldMs:2100,pauseResumeReplay:true,rapidInputKeptSequence:true,reverse:true,
    audienceView:{...audienceView,keyboardAndClick:true,escape:true,inWindowFallback:true},
    reducedMotion:true,pageReview:"opens each option at page 5",pageEdit:"page 5 title only",
    transfer:"played local aperture on the threshold",
    noNetwork:true,pageErrors:errors};
  writeFileSync(resolve(out,"browser.json"),JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
