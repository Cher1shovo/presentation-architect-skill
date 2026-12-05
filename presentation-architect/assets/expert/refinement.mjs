import {readFileSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {validate} from "./storyboard.mjs";

const key = finding => [finding.slide,finding.shape,finding.kind].join("|");
export function planRepair(plan, inspection) {
  const original = validate(plan);
  if (inspection.deck !== original.title || inspection.slides !== original.pages.length) {
    throw Error("The inspection must belong to this brief");
  }
  const candidate = structuredClone(original);
  const edits = new Map();
  const manual = [];
  for (const finding of inspection.findings) {
    const page = candidate.pages[finding.slide-1];
    if (page?.layout === "summary" && page.summaryLayout !== "rows" &&
      finding.kind === "text-overflow" && /^pa:item-\d+$/.test(finding.shape)) {
      edits.set(page.id,{page:page.id,change:"summaryLayout: rows",detectedOn:finding.shape,
        verification:"Rebuild and measure saved PowerPoint text bounds"});
    } else manual.push(finding);
  }
  for (const page of candidate.pages) if (edits.has(page.id)) page.summaryLayout="rows";
  return {candidate,edits:[...edits.values()],manual};
}

export function repairCheck(before, after) {
  if (before.deck !== after.deck || before.slides !== after.slides ||
    JSON.stringify(before.package) !== JSON.stringify(after.package)) return "rollback";
  const oldKeys = new Set(before.findings.map(key));
  return after.findings.length < before.findings.length &&
    after.findings.every(finding=>oldKeys.has(key(finding))) ? "keep" : "rollback";
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [brief,inspection,output,record] = process.argv.slice(2);
  if(!record) throw Error("Usage: node refinement.mjs brief.json inspection.json repaired.json proposal.json");
  const read = name => JSON.parse(readFileSync(name,"utf8"));
  const proposal=planRepair(read(brief),read(inspection));
  if(proposal.edits.length)writeFileSync(output,JSON.stringify(proposal.candidate,null,2));
  writeFileSync(record,JSON.stringify({edits:proposal.edits,manual:proposal.manual},null,2));
  console.log(`${proposal.edits.length} suggested layout changes; ${proposal.manual.length} manual findings`);
}
