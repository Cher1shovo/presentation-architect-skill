import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {basename,dirname,resolve} from "node:path";
import {pathToFileURL} from "node:url";

const [input,output]=process.argv.slice(2);
if (!input || !output) throw Error("Usage: node profile-browser.mjs ab.html profile.json");
const {chromium}=createRequire(import.meta.url)(process.env.PA_PLAYWRIGHT || "playwright");
const browser=await chromium.launch({channel:"msedge",headless:true});
const viewport={width:1500,height:955};

const percentile=(samples,fraction)=>{
  const sorted=[...samples].sort((a,b)=>a-b);
  return sorted[Math.ceil(fraction*sorted.length)-1];
};
const ms=value=>Math.round(value*100)/100;
try {
  const page=await browser.newPage({viewport,reducedMotion:"no-preference"});
  await page.route(/^https?:\/\//,route=>route.abort());
  await page.goto(pathToFileURL(resolve(input)).href);
  const idle=await page.evaluate(async ()=>{
    await document.fonts.ready;
    await Promise.all([...document.images].filter(image=>image.hasAttribute("src")).map(image=>image.decode()));
    if (document.getElementById("variant-a").offsetWidth===0) throw Error("Open a lab with A/B options");
    const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const samples=[];
    let previous=await nextFrame();
    for (let i=0;i<30;i++) {
      const current=await nextFrame();
      samples.push(current-previous);
      previous=current;
    }
    return samples;
  });
  const idleMedian=percentile(idle,.5);
  const results={};
  for (const variant of ["A","B"]) {
    const runs=[];
    for (let attempt=0;attempt<3;attempt++) {
      const samples=await page.evaluate(async variant=>{
        const player=window.presentationArchitect;
        player.select(variant);
        const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
        let previous=await nextFrame();
        player.replay();
        const times=[];
        while (player.state().busy) {
          const current=await nextFrame();
          times.push(current-previous);
          previous=current;
        }
        if (player.state().progress!==1) throw Error("Transition failed to settle");
        return times;
      },variant);
      assert(samples.length>3,"Choose a nonzero motion cue");
      runs.push({frames:samples.length,p95Ms:ms(percentile(samples,.95)),maxMs:ms(Math.max(...samples)),
        slowerThan1_5xIdle:samples.filter(sample=>sample>idleMedian*1.5).length});
    }
    const controlMutations=await page.evaluate(variant=>{
      const player=window.presentationArchitect;
      player.select(variant);
      player.seek(.15);
      const observer=new MutationObserver(()=>{});
      for (const id of ["time","play","count","back","next"]) {
        observer.observe(document.getElementById(id),{childList:true,attributes:true});
      }
      for (let i=0;i<40;i++) player.seek(.18+i*.016);
      const mutations=observer.takeRecords();
      observer.disconnect();
      return mutations.reduce((counts,{target})=>{
        counts[target.id]=(counts[target.id]??0)+1;
        return counts;
      },{});
    },variant);
    results[variant]={runs,controlMutationsDuring40Seeks:controlMutations};
  }
  const report={file:basename(input),browser:browser.version(),viewport,idleMedianMs:ms(idleMedian),
    measurement:"requestAnimationFrame callback intervals in headless Edge. Use a trace on the presentation hardware to diagnose rendering.",variants:results};
  mkdirSync(dirname(resolve(output)),{recursive:true});
  writeFileSync(output,JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
