import {readFileSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {buildOutput} from "./build-output.mjs";
import {previewReview} from "./review-preview.mjs";
import {loadPlan,validate} from "./storyboard.mjs";
import {savePortableBrief,sceneText,sharedScene} from "./shared-scenes.mjs";

function readRequest(path) {
  const request = JSON.parse(readFileSync(path,"utf8").replace(/^\uFEFF/,""));
  if (!request || typeof request !== "object" || Array.isArray(request) ||
      !["title","label"].includes(request.element)) {
    throw Error("Choose a title or label text edit");
  }
  const fields = ["page","element","before","after",...(request.element === "label" ? ["label"] : [])];
  if (Object.keys(request).length !== fields.length ||
      fields.some(key => !Object.hasOwn(request,key) || typeof request[key] !== "string")) {
    throw Error("Provide exactly these string fields: "+fields.join(", "));
  }
  if (!request.after.trim()) throw Error("Replacement text must be non-empty");
  return request;
}

function revise() {
  const [source,requestFile,output] = process.argv.slice(2);
  if (process.argv.length !== 5) {
    throw Error("Usage: node revise-text.mjs approved-brief.json edit.json new-output");
  }
  const {before,after,...target} = readRequest(requestFile);
  const brief = resolve(source);
  const original = loadPlan(brief);
  if (!sharedScene(original)) throw Error("Text edits require a shared-scene HTML storyboard");
  const index = original.pages.findIndex(page => page.id === target.page);
  if (index < 0) throw Error("Use a saved slide ID");
  const page = original.pages[index];
  const title = target.element === "title";
  const labelIndex = title ? -1 : page.scene.labels.findIndex(label => label.id === target.label);
  if (!title && labelIndex < 0) throw Error("Use a saved label ID on the selected slide");
  const current = title ? page.title : page.scene.labels[labelIndex].text;
  if (current !== before) throw Error("The saved text does not match 'before'; reopen the approved storyboard");
  if (current === after) throw Error("The saved text already has that value");

  const revised = structuredClone(original);
  const edited = revised.pages[index];
  if (title) edited.title = after;
  else edited.scene.labels[labelIndex].text = after;
  if (sceneText(edited)[labelIndex+1].text !== after) {
    throw Error("The text is overridden by the scene; use a separately reviewed edit");
  }
  validate(revised);

  const report = buildOutput(output,root => {
    const files = previewReview(undefined,brief,root,original,
      {target:{kind:"page",page:target.page}},{plan:revised});
    savePortableBrief(resolve(root,"effective-brief.json"),revised,brief);
    const summary = {target,slideNumber:index+1,before,after,
      files:[...files,"effective-brief.json","text-report.json"],nativePowerPoint:"not built"};
    writeFileSync(resolve(root,"text-report.json"),JSON.stringify(summary,null,2)+"\n");
    return summary;
  });
  console.log(JSON.stringify(report));
}

try {
  revise();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

