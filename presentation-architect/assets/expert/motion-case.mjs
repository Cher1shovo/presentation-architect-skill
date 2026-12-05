import assert from "node:assert/strict";
import {existsSync,mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {deriveReview,openReview,readReview,recordReply} from "./review.mjs";
import {loadPlan} from "./storyboard.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const [output] = process.argv.slice(2);
if (!output) throw Error("Usage: node motion-case.mjs new-output");
const root = resolve(output);
if (existsSync(root)) throw Error("Use a fresh output directory");
mkdirSync(root,{recursive:true});
const read = path=>JSON.parse(readFileSync(path,"utf8"));
const fixture = name=>read(join(here,"reviews",name+".json"));
const original = loadPlan(join(here,"briefs","launch.json"));
const timed = join(root,"v22-baseline-review");
const interpretation = fixture("launch-turn-reply");
openReview(original,fixture("launch-turn"),timed);
recordReply(original,timed,"第 3 → 4 页推进慢一点，标题晚一点","user-example",interpretation);
const plan = deriveReview(original,readReview(timed)).plan;
const brief = join(root,"baseline.json");
writeFileSync(brief,JSON.stringify(plan,null,2));
const state = join(root,"design-review");
const proposal = fixture("launch-motion");
const record = join(here,"reviews","launch-motion-sources.json");
const web = join(here,"../motion-lab/scenes.json");
openReview(plan,proposal,state);
function build(name,research) {
  const out = join(root,name);
  const child = spawnSync(process.execPath,[join(here,"workflow.mjs"),brief,out,"--review",state,
    "--web",web,...(research?["--research",research]:[])],{stdio:"inherit",windowsHide:true});
  if (child.error) throw child.error;
  assert.equal(child.status,0);
  return read(join(out,"handoff.json"));
}
assert.equal(build("before-research").status,"awaiting-motion-research");
assert(!existsSync(join(root,"before-research","options.html")));
assert.equal(build("trial",record).status,"awaiting-confirmation");
assert(existsSync(join(root,"trial","options.html")));
recordReply(plan,state,"交给你决定","simulated");
const adapted = build("adapted",record);
assert.equal(adapted.review.status,"delegated");
assert.equal(adapted.research.status,"searched");
assert(existsSync(join(root,"adapted","after.html")));
console.log("PASS: independent prep, researched A/B, and simulated design choice feed the same build.");
