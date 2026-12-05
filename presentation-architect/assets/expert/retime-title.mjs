import {existsSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {parseArgs} from "node:util";
import {loadPlan, validate} from "./storyboard.mjs";
import {buildOutput} from "./build-output.mjs";
import {previewReview} from "./review-preview.mjs";
import {savePortableBrief, sharedScene} from "./shared-scenes.mjs";

function retime() {
  const {positionals, values} = parseArgs({allowPositionals:true, options:{web:{type:"string"}}});
  const [source, from, to, delay, output] = positionals;
  if (positionals.length !== 5) {
    throw Error("Usage: node retime-title.mjs approved-brief.json from-id to-id delay-ms new-output [--web scenes.json]");
  }
  const ms = Number(delay);
  if (!/^(?:0|[1-9]\d*)$/.test(delay) || !Number.isSafeInteger(ms)) {
    throw Error("Title delay must be a non-negative integer in milliseconds");
  }
  const brief = resolve(source);
  const original = loadPlan(brief);
  const index = original.pages.findIndex(page => page.id === to);
  if (index < 1 || original.pages[index-1].id !== from) {
    throw Error("Use the IDs of two adjacent saved slides in forward order");
  }
  const motion = original.pages[index].motion;
  if (!motion?.webEffect || !Number.isSafeInteger(motion.durationMs)) {
    throw Error("Start from a saved transition with its chosen web effect and travel duration");
  }
  if ((motion.titleDelayMs ?? 0) === ms) throw Error("The saved title delay already has that value");
  if (!Number.isSafeInteger(motion.durationMs + ms + (motion.titleFadeMs ?? 220))) {
    throw Error("Total playback duration is out of range");
  }
  const input = values.web ? resolve(values.web) : undefined;
  if (!sharedScene(original) && (!input || !existsSync(input))) {
    throw Error("For a legacy storyboard, pass its original --web scenes.json");
  }
  const revised = structuredClone(original);
  revised.pages[index].motion.titleDelayMs = ms;
  // A zero wait still fades the title after the approved travel phase.
  if (ms === 0) revised.pages[index].motion.titleFadeMs = motion.titleFadeMs ?? 220;
  validate(revised);

  const target = {kind:"transition",from,to};
  const report = buildOutput(output, root => {
    const files = previewReview(input,brief,root,original,{target},{plan:revised},{includeOptions:false});
    savePortableBrief(resolve(root,"effective-brief.json"),revised,brief);
    const report = {
      target,
      webEffect:motion.webEffect,
      travelMs:motion.durationMs,
      titleDelayMs:{before:motion.titleDelayMs ?? 0, after:ms},
      files:[...files,"effective-brief.json"],
      nativePowerPoint:"not built"
    };
    writeFileSync(resolve(root,"timing-report.json"),JSON.stringify(report,null,2)+"\n");
    return report;
  });
  console.log(JSON.stringify(report));
}

try {
  retime();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

