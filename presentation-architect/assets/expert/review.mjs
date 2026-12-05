import {createHash,randomUUID} from "node:crypto";
import {closeSync,existsSync,mkdirSync,openSync,readFileSync,readdirSync,renameSync,unlinkSync,writeFileSync} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {loadPlan,validate} from "./storyboard.mjs";
import {webMotion} from "./motion-research.mjs";

const origins = new Set(["user","user-example","simulated"]);
const transitionFields = new Set(["kind","durationMs","titleDelayMs","titleFadeMs","zoom"]);
const pageFields = new Set(["emphasis","summaryLayout","title"]);
const read = path => JSON.parse(readFileSync(path,"utf8"));
const json = value => JSON.stringify(value,null,2)+"\n";
const text = value => typeof value === "string" && value.trim().length > 0;

function digest(plan) {
  const canonical = JSON.stringify(plan, (_key,value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]]))
      : value);
  return createHash("sha256").update(canonical).digest("hex");
}

function recordOnce(path, value) {
  function existing() {
    if (digest(read(path))!==digest(value)) {
      throw Error("A decision already exists. Open a fresh review for a different revision.");
    }
    return value;
  }
  if (existsSync(path)) return existing();
  mkdirSync(dirname(path),{recursive:true});
  const temporary = path+"."+randomUUID()+".tmp";
  const lock = path+".lock";
  const handle = openSync(lock,"wx");
  try {
    if (existsSync(path)) return existing();
    writeFileSync(temporary,json(value),{flag:"wx"});
    renameSync(temporary,path);
  } finally {
    try {
      if (existsSync(temporary)) unlinkSync(temporary);
    } finally {
      closeSync(handle);
      unlinkSync(lock);
    }
  }
  return value;
}

export function targetPage(plan,target) {
  if (target?.kind === "page") {
    const index = plan.pages.findIndex(page=>page.id===target.page);
    if (index >= 0) return index;
  }
  if (target?.kind === "transition") {
    const index = plan.pages.findIndex(page=>page.id===target.to);
    if (index > 0 && plan.pages[index-1].id===target.from) return index;
  }
  throw Error("Review must name a real page or an adjacent forward transition");
}

function edit(plan,proposal,changes,webEffect) {
  const next = structuredClone(plan);
  const page = next.pages[targetPage(next,proposal.target)];
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw Error("Expected an object of design changes");
  }
  const transition = proposal.target.kind === "transition";
  const allowed = transition ? transitionFields : pageFields;
  if (Object.keys(changes).some(key=>!allowed.has(key))) throw Error("Change is outside the review's allowed scope");
  if (transition) {
    if (changes.kind && !["morph","fade"].includes(changes.kind)) {
      throw Error("Choose Morph or Fade for a reviewed transition");
    }
    page.motion = {...page.motion,...changes};
    page.motion.reason ??= proposal.question;
    if (webEffect && webMotion.get(webEffect)!==page.motion.kind) {
      throw Error("Choose the matching option for a different transition style");
    }
    if (page.motion.webEffect && (webMotion.get(page.motion.webEffect)!==page.motion.kind ||
        (webEffect && page.motion.webEffect!==webEffect))) {
      delete page.motion.webEffect;
      delete page.motion.research;
    }
    if (webEffect) page.motion.webEffect=webEffect;
  } else {
    Object.assign(page,changes);
  }
  return validate(next);
}

function checkProposal(plan,proposal) {
  targetPage(plan,proposal.target);
  if (proposal.motionResearch !== undefined &&
      (proposal.motionResearch!==true || proposal.target.kind!=="transition")) {
    throw Error("Motion research applies to a new transition review");
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(proposal.id ?? "") ||
      !["required","optional"].includes(proposal.confirmation) ||
      !text(proposal.question) || !text(proposal.verification) ||
      !Array.isArray(proposal.options) || proposal.options.length !== 2) {
    throw Error("Set a review ID, confirmation mode, question, verification and two options");
  }
  const seen = new Set();
  for (const option of proposal.options) {
    if (!["A","B"].includes(option.id) || seen.has(option.id) || !text(option.label) || !text(option.why)) {
      throw Error("Provide distinct A and B options with a label and visual reason");
    }
    seen.add(option.id);
    const proposed = edit(plan,proposal,option.changes,option.webEffect);
    if (proposal.motionResearch || option.webEffect!==undefined) {
      const motion = proposed.pages[targetPage(plan,proposal.target)].motion;
      if (!proposal.motionResearch || !webMotion.has(option.webEffect) ||
          webMotion.get(option.webEffect)!==motion?.kind) {
        throw Error("Give each researched option a web effect and matching native treatment");
      }
    }
  }
  if (!seen.has(proposal.recommended)) throw Error("Recommend option A or B");
}

export function openReview(plan,proposal,folder) {
  checkProposal(plan,proposal);
  return recordOnce(join(folder,"review.json"),{version:1,source:digest(plan),scenario:plan.brief.kind,proposal});
}

export function readReview(folder) {
  const header = read(join(folder,"review.json"));
  if (header.version !== 1) throw Error("Unsupported review record version");
  const path = join(folder,"reply.json");
  return {...header,reply:existsSync(path) ? read(path) : null};
}

function shortReply(raw,state) {
  const cleaned = raw.trim().replace(/[。.!！]$/u,"");
  if (/^(交给你(?:决定)?|你决定|你来定|你来决定|delegate)$/iu.test(cleaned)) return {mode:"delegate"};
  const found = cleaned.match(/^(?:选(?:择)?\s*)?([AB])(?:[\s,，]*(?:但)?慢一点)?$/iu);
  if (!found) throw Error("Provide an interpretation file for a free-form reply");
  const option = found[1].toUpperCase();
  if (cleaned.endsWith("慢一点")) {
    if (state.proposal.target.kind !== "transition") throw Error("A slower transition needs a transition review");
    const base = state.proposal.options.find(item=>item.id===option);
    const duration = base.changes.durationMs ?? 1000;
    return {mode:"custom",option,changes:{durationMs:Math.round(duration*1.4)},why:"保留所选动作，把推进时间延长 40%。"};
  }
  return {mode:"choice",option};
}

function resolveReply(state,reply) {
  const {proposal} = state;
  if (!reply) return proposal.confirmation==="required" ? null : {
    option:proposal.recommended,changes:{},status:"provisional"
  };
  const {mode,option,changes,why} = reply.interpretation;
  if (mode==="delegate" && option===undefined && changes===undefined) {
    return {option:proposal.recommended,changes:{},status:"delegated"};
  }
  if (mode==="choice" && ["A","B"].includes(option) && changes===undefined) {
    return {option,changes:{},status:"confirmed"};
  }
  if (mode==="custom" && ["A","B"].includes(option) && text(why) &&
      changes && typeof changes === "object" && Object.keys(changes).length) {
    return {option,changes,status:"confirmed"};
  }
  throw Error("Reply must select an option, delegate, or describe a scoped change");
}

export function deriveReview(plan,state,research) {
  if (state.source !== digest(plan)) throw Error("The source brief has changed since this review was opened");
  checkProposal(plan,state.proposal);
  const {proposal,reply} = state;
  const index = targetPage(plan,proposal.target);
  const options = proposal.options.map(option=>({
    ...option,plan:edit(plan,proposal,option.changes,option.webEffect)
  }));
  const selected = resolveReply(state,reply);
  const status = selected?.status ?? "awaiting-confirmation";
  const audit = {id:proposal.id,source:state.source,status,target:proposal.target,
    pages:proposal.target.kind==="transition" ? [index,index+1] : [index+1],
    verification:proposal.verification,choice:selected?.option ?? null,reply};
  if (!selected) return {options,audit,plan:null};

  const choice = options.find(option=>option.id===selected.option);
  const actual = {...choice.changes,...selected.changes};
  const revised = edit(plan,proposal,actual,choice.webEffect);
  if (research) {
    const chosenResearch=research.candidates.find(candidate=>candidate.id===choice.id);
    const page=revised.pages[index];
    page.motion.research={
      review:research.review, checkedOn:research.checkedOn, status:research.status,
      option:choice.id, anchor:page.scene?.anchor?.id ?? page.marker ?? null,
      adaptation:chosenResearch.adaptation, native:chosenResearch.native,
      sources:research.sources.filter(source=>chosenResearch.sources.includes(source.id)),
      ...(research.limit ? {limit:research.limit} : {})
    };
  }
  const before = proposal.target.kind==="transition" ? plan.pages[index].motion ?? {kind:"cut"} : plan.pages[index];
  const after = proposal.target.kind==="transition" ? revised.pages[index].motion : revised.pages[index];
  audit.changes = Object.fromEntries(Object.keys(actual).map(key=>[key,{
    before:before[key] ?? null,after:after[key] ?? null
  }]));
  audit.why = reply?.interpretation.why ?? choice.why;
  return {options,audit,plan:revised,webEffect:revised.pages[index].motion?.webEffect};
}

export function recordReply(plan,folder,raw,origin,explicit) {
  if (!text(raw) || !origins.has(origin)) throw Error("Record the original reply and its origin");
  const state = readReview(folder);
  const interpretation = explicit ?? shortReply(raw,state);
  const reply = {raw,origin,interpretation};
  deriveReview(plan,{...state,reply});
  return recordOnce(join(folder,"reply.json"),reply);
}

export function rememberPreference(plan,state,folder,details) {
  const review = deriveReview(plan,state);
  if (details?.confirmed !== true || !text(details.consent) || !text(details.when) ||
      !text(details.preference) || !text(details.example)) {
    throw Error("Supply explicit user consent, when to apply it, a preference and an example");
  }
  if (review.audit.status !== "confirmed" || state.reply.origin !== "user") {
    throw Error("A reusable preference needs a confirmed choice from an actual user");
  }
  const {consent,when,preference,example} = details;
  const entry = {scenario:state.scenario,reviewId:review.audit.id,consent,when,preference,example,
    choice:review.audit.choice,source:state.source};
  return recordOnce(join(folder,state.scenario+"-"+review.audit.id+"-"+state.source.slice(0,12)+".json"),entry);
}

export function listPreferences(folder,scenario) {
  return existsSync(folder) ? readdirSync(folder,{withFileTypes:true})
    .filter(file=>file.isFile() && file.name.endsWith(".json"))
    .map(file=>read(join(folder,file.name))).filter(entry=>entry.scenario===scenario) : [];
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [command,...args] = process.argv.slice(2);
  let result;
  switch (command) {
    case "open":
      if (args.length!==3) throw Error("open BRIEF PROPOSAL REVIEW_DIRECTORY");
      result = openReview(loadPlan(args[0]),read(args[1]),args[2]);
      break;
    case "status":
      if (args.length!==1) throw Error("status REVIEW_DIRECTORY");
      result = readReview(args[0]);
      break;
    case "reply":
      if (args.length<4 || args.length>5) throw Error("reply BRIEF REVIEW_DIRECTORY ORIGINAL_REPLY user|user-example|simulated [INTERPRETATION]");
      result = recordReply(loadPlan(args[0]),args[1],args[2],args[3],args[4] ? read(args[4]) : undefined);
      break;
    case "remember":
      if (args.length!==4) throw Error("remember BRIEF REVIEW_DIRECTORY PREFERENCES_DIRECTORY CONSENT_JSON");
      result = rememberPreference(loadPlan(args[0]),readReview(args[1]),args[2],read(args[3]));
      break;
    case "preferences":
      if (args.length!==2) throw Error("preferences PREFERENCES_DIRECTORY launch|research|business");
      result = listPreferences(args[0],args[1]);
      break;
    default:
      throw Error("Use review.mjs open|status|reply|remember|preferences");
  }
  console.log(json(result).trimEnd());
}
