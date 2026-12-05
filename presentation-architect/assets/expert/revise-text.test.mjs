import assert from "node:assert/strict";
import {test} from "node:test";
import {spawnSync} from "node:child_process";
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {loadPlan} from "./storyboard.mjs";

const run = (name,...args) => spawnSync(process.execPath,
  [fileURLToPath(new URL(name,import.meta.url)),...args],{encoding:"utf8",windowsHide:true});
const json = file => JSON.parse(readFileSync(file,"utf8"));
const deck = file => JSON.parse(readFileSync(file,"utf8")
  .match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);

function fixture(t) {
  const work = mkdtempSync(join(tmpdir(),"pa-revise-text-"));
  t.after(() => rmSync(work,{recursive:true,force:true}));
  const baseline = join(work,"baseline");
  const runCase = run("./narrative-case.mjs",baseline);
  assert.equal(runCase.status,0,runCase.stderr);
  const approved = join(baseline,"adopted","effective-brief.json");
  const requestFile = join(work,"request.json");
  const output = join(work,"revision");
  function edit(request, source=approved) {
    writeFileSync(requestFile,JSON.stringify(request));
    return run("./revise-text.mjs",source,requestFile,output);
  }
  return {work,approved,baseline,output,edit,plan:loadPlan(approved)};
}

for (const element of ["title","label"]) {
  test("edit one "+element+" without changing any other rendered text, scene or transition", t => {
    const {approved,baseline,output,edit,plan} = fixture(t);
    const saved = readFileSync(approved,"utf8");
    const index = 3;
    const page = plan.pages[index];
    const n = element === "title" ? 0 : 1;
    const field = n === 0 ? page : page.scene.labels[0];
    const key = n === 0 ? "title" : "text";
    const before = field[key];
    const after = "\u4ec5\u4fee\u8ba2\u8fd9\u53e5 < 2 s";
    const target = {page:page.id,element,...(n ? {label:field.id} : {})};
    const result = edit({...target,before,after});
    assert.equal(result.status,0,result.stderr);
    assert.equal(readFileSync(approved,"utf8"),saved);
    field[key] = after;
    assert.deepEqual(loadPlan(join(output,"effective-brief.json")),plan);
    const original = deck(join(baseline,"adopted","after.html"));
    assert.equal(original.sequence[2].effect,"tracking");
    assert.equal(original.sequence[2].titleDelayMs,240);
    assert.deepEqual(deck(join(output,"before.html")),original);
    original.slides[index].text[n][1] = after;
    assert.deepEqual(deck(join(output,"after.html")),original);
    assert.deepEqual(json(join(output,"text-report.json")).target,target);
    const rebuilt = join(output,"rebuild");
    const repeat = run("./workflow.mjs",join(output,"effective-brief.json"),rebuilt,"--format","html");
    assert.equal(repeat.status,0,repeat.stderr);
    assert.deepEqual(deck(join(rebuilt,"show.html")),original);
    const overwrite = edit({...target,before,after:"A second version"});
    assert.notEqual(overwrite.status,0);
    assert.match(overwrite.stderr,/new output/);
    assert.deepEqual(deck(join(output,"after.html")),original);
  });
}

test("refuse stale, ambiguous or out-of-scope requests without writing output", t => {
  const {output,edit,plan} = fixture(t);
  const page = plan.pages[3];
  const request = {page:page.id,element:"title",before:page.title,after:"New title"};
  for (const [change,error] of [
    [{before:"Wrong version"},/saved text/],
    [{after:page.title},/already/],
    [{after:" \t "},/non-empty/],
    [{page:"unknown-page"},/slide ID/],
    [{element:"data"},/title or label/],
    [{label:"extra"},/fields/],
    [{element:"label",label:"unknown-label"},/label ID/],
    [{after:"New",motion:{}},/fields/]
  ]) {
    const result = edit({...request,...change});
    assert.notEqual(result.status,0);
    assert.match(result.stderr,error);
    assert(!existsSync(output));
  }
  const result = edit(request);
  assert.equal(result.status,0,result.stderr);
});

test("a missing image stops the text edit without leaving output and allows a retry", t => {
  const {work,approved,output,edit,plan} = fixture(t);
  const page = plan.pages[3];
  const request = {page:page.id,element:"title",before:page.title,after:"Approved title"};
  const broken = join(work,"broken.json");
  const asset = Object.values(plan.media)[0];
  asset.path = "missing.png";
  writeFileSync(broken,JSON.stringify(plan));
  const failed = edit(request,broken);
  assert.notEqual(failed.status,0);
  assert.match(failed.stderr,/missing\.png/);
  assert(!existsSync(output));
  const fixed = edit(request,approved);
  assert.equal(fixed.status,0,fixed.stderr);
  assert.equal(loadPlan(join(output,"effective-brief.json")).pages[3].title,"Approved title");
});
