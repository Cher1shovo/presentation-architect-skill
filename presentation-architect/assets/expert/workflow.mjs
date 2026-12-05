import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {buildOutput,requireNewOutput} from "./build-output.mjs";
import {spawnSync} from "node:child_process";
import {parseArgs} from "node:util";
import {loadPlan} from "./storyboard.mjs";
import {planRepair,repairCheck} from "./refinement.mjs";
import {deriveReview,readReview} from "./review.mjs";
import {loadMotionResearch} from "./motion-research.mjs";
import {savePortableBrief,sharedScene} from "./shared-scenes.mjs";

const home=dirname(fileURLToPath(import.meta.url));
const {positionals,values}=parseArgs({allowPositionals:true,options:{
  review:{type:"string"},web:{type:"string"},research:{type:"string"},format:{type:"string"}
}});
const [source,out,python]=positionals;
if(!source||!out||positionals.length>3||(values.research&&!values.review)) {
  throw Error("Usage: node workflow.mjs brief.json new-output [venv-python] [--format html|pptx|both] [--review directory] [--web scenes.json] [--research record.json]");
}
requireNewOutput(resolve(out));
const plan=loadPlan(resolve(source));
const shared=sharedScene(plan);
const format=values.format ?? (shared && !python ? "html" : shared || values.web ? "both" : "pptx");
if (!["html","pptx","both"].includes(format)) throw Error("Format must be html, pptx or both");
const buildWeb=format!=="pptx";
const buildPptx=format!=="html";
if (buildWeb && !shared && !values.web) throw Error("HTML output needs scene layouts or a --web scenes.json file");
const state=values.review ? readReview(resolve(values.review)) : null;
if (values.research && !state?.proposal.motionResearch) throw Error("Use --research with a motion research proposal");
const research=values.research ? loadMotionResearch(values.research,state.proposal) : null;
const revision=state ? deriveReview(plan,state,research) : null;
const read=file=>JSON.parse(readFileSync(file,"utf8"));
const write=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2));
function run(exe,args) {
  const child=spawnSync(exe,args,{stdio:"inherit",windowsHide:true,env:{
    ...process.env,PYTHONUTF8:"1",PYTHONDONTWRITEBYTECODE:"1"
  }});
  if(child.error)throw child.error;
  if(child.status!==0)throw Error(`${args[0]} returned ${child.status}`);
}
function generate(brief,directory) {
  run(process.execPath,[resolve(home,"render.mjs"),brief,directory]);
  if(!python) return undefined;
  run(python,[resolve(home,"native.py"),brief,directory]);
  return read(resolve(directory,"inspection.json"));
}

function deliveryStatus(inspection) {
  if (!buildPptx) return "html-ready";
  if (!inspection) return "draft-only";
  return inspection.findings.length ? "manual-review-needed" : "native-rendered";
}

const preview=buildWeb ? await import("./review-preview.mjs") : null;

function buildRevision(root) {
  const result={selected:null,review:revision.audit,web:[]};
  if (state.proposal.motionResearch && !research) {
    savePortableBrief(resolve(root,"prepared-brief.json"),plan,resolve(source));
    return {...result,status:"awaiting-motion-research"};
  }
  if (research) {
    write(resolve(root,"motion-research.json"),research);
    result.research={status:research.status,file:"motion-research.json"};
  }
  if (preview) result.web=preview.previewReview(values.web,resolve(source),root,plan,state.proposal,revision);
  if (!revision.plan) {
    savePortableBrief(resolve(root,"prepared-brief.json"),plan,resolve(source));
    if (state.proposal.target.kind==="page") {
      result.options=revision.options.map(option=>{
        const folder=resolve(root,"options",option.id);
        mkdirSync(folder,{recursive:true});
        const brief=resolve(folder,"preview-brief.json");
        savePortableBrief(brief,option.plan,resolve(source));
        const path="options/"+option.id;
        if (preview && shared) {
          preview.previewDeck(resolve(source),resolve(folder,"show.html"),option.plan,{startAt:revision.audit.pages[0]-1});
          result.web.push(path+"/show.html");
        }
        if (buildPptx) generate(brief,folder);
        return {id:option.id,label:option.label,path};
      });
    }
    return {...result,status:"awaiting-confirmation"};
  }

  const effective=resolve(root,"effective-brief.json");
  savePortableBrief(effective,revision.plan,resolve(source));
  let after;
  if (buildPptx) {
    generate(resolve(source),resolve(root,"before"));
    after=generate(effective,resolve(root,"after"));
  }
  return {...result,selected:buildPptx ? "after" : "after.html",remaining:after?.findings??[],
    status:deliveryStatus(after)};
}

function buildOriginal(root) {
  const before=buildPptx ? generate(resolve(source),resolve(root,"first")) : null;
  const result={selected:buildPptx ? "first" : "show.html",status:deliveryStatus(before),
    edits:[],remaining:before?.findings??[]};
  if (preview) {
    preview.previewDeck(resolve(source),resolve(root,"show.html"),plan,{input:values.web});
    result.web=["show.html"];
  }
  if (before?.findings.length) {
    const proposal=planRepair(plan,before);
    if (proposal.edits.length) {
      const repaired=resolve(root,"repair-brief.json");
      savePortableBrief(repaired,proposal.candidate,resolve(source));
      const after=generate(repaired,resolve(root,"repair"));
      result.edits=proposal.edits;
      result.refinement=repairCheck(before,after);
      if (result.refinement==="keep") {
        result.selected="repair";
        result.remaining=after.findings;
      }
    }
    result.status=result.remaining.length ? "manual-review-needed" : "native-rendered";
  }
  return result;
}

const result=buildOutput(out, root => {
  const result={format,...(revision ? buildRevision(root) : buildOriginal(root))};
  write(resolve(root,"handoff.json"),result);
  return result;
});
console.log(JSON.stringify(result));
