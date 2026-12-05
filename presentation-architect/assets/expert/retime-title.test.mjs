import assert from "node:assert/strict";
import {test} from "node:test";
import {spawnSync} from "node:child_process";
import {existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {loadPlan} from "./storyboard.mjs";

const run = (name, ...args) => spawnSync(process.execPath,
  [fileURLToPath(new URL(name, import.meta.url)), ...args], {encoding:"utf8", windowsHide:true});
const readDeck = file => JSON.parse(readFileSync(file, "utf8")
  .match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);

test("retime a saved transition without changing the choice, media or adjacent pages", t => {
  const work = mkdtempSync(join(tmpdir(), "pa-retime-"));
  t.after(() => rmSync(work, {recursive:true,force:true}));
  const fixtures = join(work, "fixtures");
  const baselineRun = run("./narrative-case.mjs", fixtures);
  assert.equal(baselineRun.status, 0, baselineRun.stderr);
  const approved = join(fixtures, "adopted", "effective-brief.json");
  const original = readFileSync(approved, "utf8");
  const plan = loadPlan(approved);
  const [from,to] = plan.pages.slice(2,4).map(page => page.id);
  const attempt = (a,b,delay,out) => run("./retime-title.mjs", "--", approved, a,b,delay,out);
  const output = join(work, "scoped");
  const result = attempt(from,to,"390",output);
  assert.equal(result.status,0,result.stderr);
  assert.equal(readFileSync(approved,"utf8"),original);
  plan.pages[3].motion.titleDelayMs = 390;
  assert.deepEqual(loadPlan(join(output,"effective-brief.json")),plan);
  const before = readDeck(join(output,"before.html"));
  assert.deepEqual(before,readDeck(join(fixtures,"adopted","after.html")));
  const after = readDeck(join(output,"after.html"));
  assert.equal(before.sequence[2].effect,"tracking");
  assert.equal(before.sequence[2].titleDelayMs,240);
  const expected = structuredClone(before);
  expected.sequence[2].titleDelayMs = 390;
  expected.sequence[2].ms += 150;
  assert.deepEqual(after,expected);
  const compare = readDeck(join(output,"compare.html"));
  assert.deepEqual(compare.compare,[2,3]);
  assert.deepEqual(compare.variants.A.cue,before.sequence[2]);
  assert.deepEqual(compare.variants.B.cue,after.sequence[2]);
  for (const [a,b,delay,error] of [
    [from,to,"-1",/non-negative/],[from,to,"2.5",/non-negative/],[from,to,"240",/already/],
    [plan.pages[0].id,to,"390",/adjacent/],
  ]) {
    const target = join(work,"rejected");
    const bad = attempt(a,b,delay,target);
    assert.notEqual(bad.status,0);
    assert.match(bad.stderr,error);
    assert(!existsSync(target));
  }
  const overwrite = attempt(from,to,"420",output);
  assert.notEqual(overwrite.status,0);
  assert.match(overwrite.stderr,/new output/);
  assert.deepEqual(readDeck(join(output,"after.html")),after);
});

test("zero wait keeps the approved title fade, motion, and unedited slides", t => {
  const work = mkdtempSync(join(tmpdir(), "pa-retime-zero-"));
  t.after(() => rmSync(work, {recursive:true,force:true}));
  const fixtures = join(work,"fixtures");
  const built = run("./narrative-case.mjs",fixtures);
  assert.equal(built.status,0,built.stderr);
  const approved = join(fixtures,"adopted","effective-brief.json");
  const saved = readFileSync(approved,"utf8");
  const plan = loadPlan(approved);
  const [from,to] = plan.pages.slice(2,4).map(page => page.id);
  const root = join(work,"no-wait");
  const result = run("./retime-title.mjs",approved,from,to,"0",root);
  assert.equal(result.status,0,result.stderr);
  assert.equal(readFileSync(approved,"utf8"),saved);
  const before = readDeck(join(root,"before.html"));
  const expected = structuredClone(before);
  const cue = expected.sequence[2];
  assert.equal(cue.titleDelayMs,240);
  assert.equal(cue.titleFadeMs,220);
  cue.ms -= 240;
  cue.titleDelayMs = 0;
  assert.deepEqual(readDeck(join(root,"after.html")),expected);
  const compare = readDeck(join(root,"compare.html"));
  assert.deepEqual(compare.variants.B.cue,cue);
  const revised = loadPlan(join(root,"effective-brief.json"));
  assert.equal(revised.pages[3].motion.titleFadeMs,220);
  const repeat = run("./retime-title.mjs",join(root,"effective-brief.json"),from,to,"0",join(work,"repeat"));
  assert.notEqual(repeat.status,0);
  assert.match(repeat.stderr,/already/);
  assert(!existsSync(join(work,"repeat")));
});
for (const command of ["retime-title", "workflow"]) {
  test(command + " can retry the same output path after a missing image", t => {
    const work = mkdtempSync(join(tmpdir(), "pa-retry-"));
    t.after(() => rmSync(work, {recursive:true,force:true}));
    const fixtures = join(work,"fixtures");
    const built = run("./narrative-case.mjs",fixtures);
    assert.equal(built.status,0,built.stderr);
    const approved = join(fixtures,"adopted","effective-brief.json");
    const original = readFileSync(approved,"utf8");
    const badPlan = loadPlan(approved);
    const [from,to] = badPlan.pages.slice(2,4).map(page=>page.id);
    Object.values(badPlan.media)[0].path = "missing-asset.png";
    const broken = join(fixtures,"adopted","broken.json");
    writeFileSync(broken,JSON.stringify(badPlan));
    const output = join(work,"delivery");
    const build = source => command === "workflow"
      ? run("./workflow.mjs",source,output,"--format","html")
      : run("./retime-title.mjs",source,from,to,"390",output);
    const failed = build(broken);
    assert.notEqual(failed.status,0);
    assert.match(failed.stderr,/missing-asset\.png/);
    assert.deepEqual(readdirSync(work),["fixtures"],"failed build left output or staging files");
    assert.equal(readFileSync(approved,"utf8"),original);
    const retry = build(approved);
    assert.equal(retry.status,0,retry.stderr);
    const delivered = readdirSync(output);
    for (const file of command === "workflow"
        ? ["show.html","handoff.json"]
        : ["before.html","after.html","effective-brief.json","timing-report.json"]) {
      assert(delivered.includes(file),file);
    }
    assert.deepEqual(readdirSync(work).sort(),["delivery","fixtures"],"success left staging files");
    const entry = join(output,command === "workflow" ? "show.html" : "after.html");
    const unchanged = readFileSync(entry,"utf8");
    const overwrite = build(approved);
    assert.notEqual(overwrite.status,0);
    assert.match(overwrite.stderr,/new output path/);
    assert.equal(readFileSync(entry,"utf8"),unchanged);
    if (command === "retime-title") {
      const effective = loadPlan(join(output,"effective-brief.json"));
      for (const asset of Object.values(effective.media)) assert(existsSync(join(output,asset.path)));
    }
  });
}