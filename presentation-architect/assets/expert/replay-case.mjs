import assert from "node:assert/strict";
import {existsSync,mkdirSync,readFileSync} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const [output,python] = process.argv.slice(2);
if (!output) throw Error("Usage: node replay-case.mjs new-output [venv-python]");
const root = resolve(output);
if (existsSync(root)) throw Error("Use a fresh example output directory");
mkdirSync(root,{recursive:true});
const reviews = join(here,"reviews");
const web = join(here,"../motion-lab/scenes.json");
const launch = join(here,"briefs","launch.json");
const business = join(here,"briefs","business.json");
const userExample = "第 3 → 4 页这一翻太急。保留镜头跟着主体推进的感觉，动作慢一点，让下一页标题晚一点出来。";

function run(script,...args) {
  const proc = spawnSync(process.execPath,[join(here,script),...args],{
    stdio:"inherit",windowsHide:true
  });
  if (proc.error) throw proc.error;
  if (proc.status!==0) throw Error(script+" returned "+proc.status);
}
function open(name,source,proposal) {
  const folder = join(root,"review-state",name);
  run("review.mjs","open",source,join(reviews,proposal+".json"),folder);
  return folder;
}
function reply(source,state,raw,origin="simulated",interpretation) {
  run("review.mjs","reply",source,state,raw,origin,
    ...(interpretation?[join(reviews,interpretation+".json")]:[]));
}
function build(name,source,state,{browser=false,native=false}={}) {
  const folder = join(root,name);
  run("workflow.mjs",source,folder,...(native&&python?[python]:[]),"--review",state,...(browser?["--web",web]:[]));
  return JSON.parse(readFileSync(join(folder,"handoff.json"),"utf8"));
}

const guided = open("guided",launch,"launch-turn");
const pending = build("pending",launch,guided,{browser:true});
assert.equal(pending.status,"awaiting-confirmation");
assert.equal(pending.selected,null);
assert(!existsSync(join(root,"pending","after")));
assert(existsSync(join(root,"pending","options.html")));
reply(launch,guided,userExample,"user-example","launch-turn-reply");
const revised = build("revision",launch,guided,{browser:true,native:true});
assert.equal(revised.review.choice,"A");
assert.equal(revised.review.changes.durationMs.after,1550);
assert.equal(revised.review.changes.titleDelayMs.after,240);

const slower = open("slower",launch,"launch-turn");
reply(launch,slower,"选 A，但慢一点");
const chosen = build("slower",launch,slower,{browser:true});
assert.equal(chosen.review.status,"confirmed");
assert.equal(chosen.review.changes.durationMs.after,1610);

const delegate = open("delegate",launch,"launch-turn");
reply(launch,delegate,"交给你决定");
const delegated = build("delegated",launch,delegate,{browser:true});
assert.equal(delegated.review.status,"delegated");
assert.equal(delegated.review.changes.durationMs.after,1150);

const alternate = open("alternate",launch,"launch-turn");
reply(launch,alternate,"选 B");
const faded = build("alternate",launch,alternate,{native:true});
assert.equal(faded.review.changes.kind.after,"fade");

const bigPicture = open("launch-impact",launch,"launch-impact");
reply(launch,bigPicture,"更有冲击力","simulated","impact-reply");
const spatial = build("launch-impact",launch,bigPicture,{browser:true,native:true});
assert.equal(spatial.review.changes.zoom.after,1.14);

const numbers = open("business-impact",business,"business-impact");
const businessPending = build("business-pending",business,numbers,{native:true});
assert.equal(businessPending.status,"awaiting-confirmation");
assert.deepEqual(businessPending.options.map(option=>option.id),["A","B"]);
reply(business,numbers,"更有冲击力","simulated","impact-reply");
const numeric = build("business-impact",business,numbers,{native:true});
assert.equal(numeric.review.changes.emphasis.after,"number");
console.log("PASS: pending review resumed; supplied feedback, simulated choice, delegation, Fade and both impact cases generated.");
