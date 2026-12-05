import assert from "node:assert/strict";
import {test} from "node:test";
import {existsSync,mkdtempSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {loadPlan} from "./storyboard.mjs";
import {deriveReview,listPreferences,openReview,readReview,recordReply,rememberPreference} from "./review.mjs";

const fixture = (name)=>JSON.parse(readFileSync(new URL("./reviews/"+name+".json",import.meta.url),"utf8"));
const brief = name=>loadPlan(new URL("./briefs/"+name+".json",import.meta.url));
const folder = ()=>mkdtempSync(join(tmpdir(),"presentation-review-"));
function start(name="launch",proposal=fixture("launch-turn")){
  const plan = brief(name);
  const path = folder();
  openReview(plan,proposal,path);
  return {plan,path};
}

test("an unanswered required review withholds the selected plan and offers two scoped previews",()=>{
  const {plan,path} = start();
  const result = deriveReview(plan,readReview(path));
  assert.equal(result.plan,null);
  assert.equal(result.audit.status,"awaiting-confirmation");
  assert.deepEqual(result.audit.pages,[3,4]);
  assert.equal(result.options[0].plan.pages[3].motion.kind,"morph");
  assert.equal(result.options[1].plan.pages[3].motion.kind,"fade");
});

test("saved free-form interpretation resumes without another answer and protects untouched pages",()=>{
  const {plan,path} = start();
  const custom = fixture("launch-turn-reply");
  const raw = "这一次标题等镜头停下再出来";
  recordReply(plan,path,raw,"user-example",custom);
  const result = deriveReview(plan,readReview(path));
  assert.equal(result.audit.reply.raw,raw);
  assert.equal(result.plan.pages[3].motion.titleDelayMs,240);
  assert.deepEqual(result.plan.pages.filter((_,i)=>i!==3),plan.pages.filter((_,i)=>i!==3));
  assert.equal(plan.pages[3].motion.durationMs,undefined);
  recordReply(plan,path,raw,"user-example",custom);
  assert.throws(()=>recordReply(plan,path,"选 B","simulated"),/decision already exists/);
});

test("short choices, qualified choices, and delegation yield different effective plans",()=>{
  for (const [input,effect,ms,status] of [
    ["选 B","fade",720,"confirmed"],["选 A，但慢一点","morph",1610,"confirmed"],
    ["交给你决定","morph",1150,"delegated"]
  ]) {
    const {plan,path} = start();
    recordReply(plan,path,input,"simulated");
    const outcome = deriveReview(plan,readReview(path));
    assert.equal(outcome.audit.status,status);
    assert.equal(outcome.plan.pages[3].motion.kind,effect);
    assert.equal(outcome.plan.pages[3].motion.durationMs,ms);
  }
});

test("stale briefs, nonadjacent turns and edits outside the declared scope are rejected",()=>{
  const {plan,path} = start();
  const changed = structuredClone(plan);
  changed.pages[2].title = "更新";
  assert.throws(()=>deriveReview(changed,readReview(path)),/source brief has changed/);
  const bad = fixture("launch-turn");
  bad.target.from = "blocked";
  assert.throws(()=>openReview(plan,bad,folder()),/adjacent/);
  assert.throws(()=>recordReply(plan,path,"改稿","simulated",{
    mode:"custom",option:"A",why:"试验",changes:{subtitle:"篡改副标题"}
  }),/allowed scope/);
  assert.equal(existsSync(join(path,"reply.json")),false);
});

test("optional reviews can propose a branch without treating silence as confirmation",()=>{
  const {plan,path} = start("business",{...fixture("business-impact"),confirmation:"optional"});
  const result = deriveReview(plan,readReview(path));
  assert.equal(result.audit.status,"provisional");
  assert.equal(result.audit.reply,null);
  assert.equal(result.plan.pages[1].emphasis,"number");
  assert.deepEqual(result.plan.pages[2],plan.pages[2]);
});

test("reusable preferences require a separately confirmed user choice and remain scoped",()=>{
  const optIn = {confirmed:true,consent:"以后项目里的商务汇报沿用",when:"经营评审",
    preference:"强化关键金额",example:"review/before-after.png"};
  const destination = folder();
  const {plan,path} = start("business",fixture("business-impact"));
  recordReply(plan,path,"选 A","user");
  const state = readReview(path);
  assert.throws(()=>rememberPreference(plan,state,destination,{...optIn,confirmed:false}),/consent/);
  assert.throws(()=>rememberPreference(plan,{...state,reply:{...state.reply,origin:"simulated"}},destination,optIn),/actual user/);
  const saved = rememberPreference(plan,state,destination,optIn);
  assert.deepEqual(listPreferences(destination,"business"),[saved]);
  assert.deepEqual(listPreferences(destination,"launch"),[]);
});
