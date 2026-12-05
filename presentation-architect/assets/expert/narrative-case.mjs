import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {existsSync,mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {openReview,recordReply} from "./review.mjs";
import {loadPlan} from "./storyboard.mjs";

const home=dirname(fileURLToPath(import.meta.url));
const [destination,python]=process.argv.slice(2);
if (!destination) throw Error("Usage: node narrative-case.mjs new-output [venv-python]");
const root=resolve(destination);
if (existsSync(root)) throw Error("Use a fresh output directory");
mkdirSync(root,{recursive:true});
const read=path=>JSON.parse(readFileSync(path,"utf8"));
const fixture=name=>join(home,"reviews",name+".json");
const brief=name=>join(home,"briefs",name+".json");
const effective=name=>join(root,name,"effective-brief.json");
const data=(folder,file="after.html")=>{
  const html=readFileSync(join(root,folder,file),"utf8");
  return JSON.parse(html.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1]);
};

function build(source,name,folder,{research,native,web}={}) {
  const output=join(root,name);
  const command=[join(home,"workflow.mjs"),source,output,...(native && python ? [python] : ["--format","html"]),
    "--review",folder,...(research ? ["--research",research] : []),...(web ? ["--web",web] : [])];
  const child=spawnSync(process.execPath,command,{stdio:"inherit",windowsHide:true});
  if (child.error) throw child.error;
  assert.equal(child.status,0);
  return read(join(output,"handoff.json"));
}

function round(source,name,proposal,answer,origin,cfg) {
  const folder=join(root,"reviews",name);
  const plan=loadPlan(source);
  openReview(plan,proposal,folder);
  if (answer) recordReply(plan,folder,answer,origin);
  return build(source,name,folder,cfg);
}

const source=brief("visibility");
const initial=loadPlan(source);
const motion=read(fixture("visibility-motion"));
const research=fixture("visibility-sources");
const state=join(root,"reviews","visibility-motion");
openReview(initial,motion,state);
assert.equal(build(source,"prep",state).status,"awaiting-motion-research");
assert.equal(build(source,"trial",state,{research}).status,"awaiting-confirmation");
assert(!existsSync(effective("trial")));
const trial=data("trial","options.html");
assert.deepEqual(trial.compare,[2,3]);
for (const key of ["ms","travelMs","titleDelayMs","titleFadeMs"]) {
  assert.equal(trial.variants.A.cue[key],trial.variants.B.cue[key]);
}
recordReply(initial,state,"选 A","user-example");
const adopted=build(source,"adopted",state,{research});
assert.equal(adopted.status,"html-ready");
assert(!existsSync(join(root,"adopted","after","draft.pptx")));
assert.equal(adopted.review.choice,"A");
const first=loadPlan(effective("adopted"));
const prior=first.pages[3].motion;
assert.equal(prior.titleDelayMs,240);
assert.equal(prior.kind,"morph");
assert.equal(prior.webEffect,"tracking");
assert.equal(prior.research.anchor,"pedestrian");
assert(prior.research.sources[0].revision);
assert(existsSync(join(root,"adopted",first.media.road.path)));

const timing={
  id:"visibility-timing",target:motion.target,confirmation:"required",recommended:"A",
  question:"继续追踪同一个行人，标题留出多久的观察时间？",
  verification:"前后只有第 4 页标题等待有变化，追踪角标、行人、转场长度和落地图相同。",
  options:[
    {id:"A",label:"标题等待 390 毫秒",why:"连线落到行人时，多留 150 毫秒让观众认出位置。",changes:{titleDelayMs:390}},
    {id:"B",label:"标题等待 300 毫秒",why:"叙述较紧凑，从图较快读到结论。",changes:{titleDelayMs:300}}
  ]
};
const tuned=round(effective("adopted"),"timing",timing,"选 A","user-example",{native:true});
assert.equal(tuned.review.changes.titleDelayMs.after,390);
const revised=loadPlan(effective("timing"));
const expected=structuredClone(first);
expected.pages[3].motion.titleDelayMs=390;
assert.deepEqual(revised,expected,"Exactly one saved property should change during the timing edit");
const before=data("timing","before.html");
const after=data("timing");
assert.deepEqual(before,data("adopted"),"The replay baseline must restore the previously approved version");
assert.deepEqual(before.slides,after.slides);
assert.deepEqual(after.sequence.map(cue=>cue.effect),["fade","fade","tracking","fade"]);
assert.equal(before.sequence[2].titleDelayMs,240);
assert.equal(after.sequence[2].titleDelayMs,390);

const pageProposal={
  id:"visibility-page",target:{kind:"page",page:"verify"},confirmation:"required",recommended:"A",
  question:"第 5 页标题是否改为试点测量？",verification:"只改变第 5 页标题，保留转场与相邻页。",
  options:[
    {id:"A",label:"试点测量",why:"标题直接对应三项测量。",changes:{title:"试点测量"}},
    {id:"B",label:"验证项",why:"适合内部快速汇报。",changes:{title:"验证项"}}
  ]
};
const pendingPage=round(effective("timing"),"page-options",pageProposal);
assert.equal(pendingPage.status,"awaiting-confirmation");
assert(!existsSync(effective("page-options")));
assert.equal(data("page-options","options/A/show.html").startAt,4);
assert.equal(data("page-options","options/B/show.html").startAt,4);
assert.equal(data("page-options","options/A/show.html").slides[4].text[0][1],"试点测量");
assert.equal(data("page-options","options/B/show.html").slides[4].text[0][1],"验证项");
round(effective("timing"),"page",pageProposal,"选 A","simulated",{native:true});
const expectedPage=structuredClone(revised);
expectedPage.pages[4].title="试点测量";
assert.deepEqual(loadPlan(effective("page")),expectedPage);
const page=data("page");
assert.deepEqual(page.slides.slice(0,4),after.slides.slice(0,4));
assert.deepEqual(page.sequence,after.sequence);
assert.equal(page.slides[4].text[0][1],"试点测量");

const web=join(home,"../motion-lab/scenes.json");
const legacy=brief("launch");
const legacyChoice=read(fixture("launch-motion"));
round(legacy,"legacy",legacyChoice,"选 A","simulated",{web,research:fixture("launch-motion-sources")});
round(effective("legacy"),"legacy-timing",{...timing,id:"legacy-timing",target:legacyChoice.target},
  "选 A","simulated",{web});
const legacyBefore=data("legacy-timing","before.html").sequence[2];
const legacyAfter=data("legacy-timing").sequence[2];
assert.equal(legacyBefore.effect,"tracking");
assert.deepEqual(legacyBefore,data("legacy").sequence[2]);
assert.deepEqual(legacyAfter,{...legacyBefore,ms:legacyBefore.ms+150,titleDelayMs:390});

const transfer=round(brief("threshold"),"transfer",read(fixture("threshold-motion")),"交给你决定","simulated",
  {research:fixture("threshold-sources"),native:true});
assert.equal(transfer.review.choice,"B");
const threshold=loadPlan(effective("transfer"));
assert.equal(threshold.pages[1].motion.webEffect,"aperture");
assert.equal(threshold.pages[1].motion.research.anchor,"threshold");
assert.equal(data("transfer").sequence[0].effect,"aperture");
assert.notEqual(threshold.media.gate.alt,first.media.road.alt);

const report={approval:"user example; page edit and transfer are simulated",
  native:python ? {timing:tuned.status,transfer:transfer.status} : "HTML only",
  stored:{web:prior.webEffect,powerPoint:prior.kind,anchor:prior.research.anchor,
    reference:prior.research.sources[0].revision},
  reopened:{before:before.sequence[2],after:after.sequence[2],onlyTimingPropertyChanged:true},
  pageScope:{page:5,title:"试点测量",otherPagesAndTransitionsIdentical:true},
  legacy:{before:legacyBefore,after:legacyAfter},transfer:{anchor:"threshold",chosen:"aperture"}};
writeFileSync(join(root,"case-test.json"),JSON.stringify(report,null,2)+"\n");
console.log("PASS: saved motion, independent builds, original replay, scoped title edit and transfer");
