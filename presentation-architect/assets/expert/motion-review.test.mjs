import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtempSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {loadMotionResearch} from "./motion-research.mjs";
import {deriveReview,openReview,readReview,recordReply} from "./review.mjs";
import {loadPlan} from "./storyboard.mjs";

function fixture(name){
  return JSON.parse(readFileSync(new URL("./reviews/"+name+".json",import.meta.url),"utf8"));
}
function load(record,proposal=fixture("launch-motion")) {
  const path=join(mkdtempSync(join(tmpdir(),"motion-review-")),"sources.json");
  writeFileSync(path,JSON.stringify(record));
  return loadMotionResearch(path,proposal);
}
test("a browsed motion review needs source links, playback evidence, and both search tracks",()=>{
  const record=fixture("launch-motion-sources");
  assert.equal(load(record).sources.length,2);
  assert.throws(()=>load({...record,queries:{visual:record.queries.visual}}),/both/);
  assert.throws(()=>load({...record,sources:record.sources.map(source=>({...source,demoStatus:"opened"}))}),/played/);
  assert.throws(()=>load({...record,sources:[{...record.sources[0],licenseUrl:""},record.sources[1]]}),/license/);
  assert.throws(()=>load({...record,sources:[{...record.sources[0],use:"code"},record.sources[1]]}),/notice/);
  assert.throws(()=>load({...record,candidates:[{...record.candidates[0],effect:"fade"},record.candidates[1]]}),/option A/);
  assert.throws(()=>load({...record,to:"pilot"}),/slide pair/);
});
test("an explicit playback limitation permits a documented local comparison",()=>{
  const record=fixture("launch-motion-sources");
  const local={...record,status:"limited",limit:"Offline runtime",sources:[],queries:{},
    candidates:record.candidates.map(candidate=>({...candidate,sources:[]}))};
  assert.equal(load(local).status,"limited");
  assert.throws(()=>load({...local,limit:""}),/limitation/);
});
test("a reviewed choice preserves its researched browser motion and native treatment",()=>{
  const dir=mkdtempSync(join(tmpdir(),"motion-decision-"));
  const plan=loadPlan(new URL("./briefs/launch.json",import.meta.url));
  const proposal=fixture("launch-motion");
  openReview(plan,proposal,dir);
  assert.throws(()=>recordReply(plan,dir,"选 A，但改淡入","simulated",{
    mode:"custom",option:"A",changes:{kind:"fade"},why:"change the effect"
  }),/different transition style/);
  recordReply(plan,dir,"选 B","simulated");
  const result=deriveReview(plan,readReview(dir));
  assert.equal(result.webEffect,"lanes");
  assert.equal(result.plan.pages[3].motion.kind,"fade");
});
