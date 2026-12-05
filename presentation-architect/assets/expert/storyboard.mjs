import {readFileSync} from "node:fs";
import {webMotion} from "./motion-research.mjs";
import {validateScene} from "./shared-scenes.mjs";

export const layouts = new Set(["cover","diagram","photo","summary","metrics","scatter","business","scene"]);
const effects = new Set(["cut","morph","fade","click"]);
const audiences = new Set(["launch","research","business"]);
const confidence = new Set(["high","medium","low"]);

export function uncertainty(issue) {
  if (issue.authorization) return "authorize";
  if (issue.material && issue.userOnly) return "ask";
  if (issue.testable) return "test";
  if (issue.material && issue.alternatives > 1) return "compare";
  return issue.evidence === "weak" ? "assume-and-disclose" : "default";
}

function requireText(value, name) {
  if (typeof value !== "string" || !value.trim()) throw Error(`Missing ${name}`);
}
export function validate(plan) {
  const {brief, pages, sources, decisions} = plan;
  requireText(plan.title,"title");
  if (!audiences.has(brief?.kind)) throw Error("Choose launch, research, or business");
  for (const key of ["goal","audience","setting","constraints"]) requireText(brief[key],`brief.${key}`);
  if (!Number.isFinite(brief.minutes) || brief.minutes <= 0) throw Error("Set a positive run time");
  if (!Array.isArray(pages) || pages.length < 2) throw Error("Use at least two pages");
  if (!Array.isArray(decisions) || !decisions.length) throw Error("Record the decisions behind the design");
  for (const decision of decisions) {
    for (const key of ["question","choice","why","tradeoff","verification"]) requireText(decision[key],`decision.${key}`);
    if (!confidence.has(decision.confidence)) throw Error("Decision needs calibrated confidence");
    if (decision.issue) {
      const action = uncertainty(decision.issue);
      if (["ask","authorize"].includes(action) && !decision.resolved) {
        throw Error(`Awaiting ${action}: ${decision.question}`);
      }
    }
  }
  const ids = new Set();
  pages.forEach((p,i) => {
    for (const key of ["id","title","takeaway","role","rationale"]) requireText(p[key],`page ${i+1}.${key}`);
    if (ids.has(p.id) || !layouts.has(p.layout)) throw Error(`Duplicate ID or unknown layout: ${p.id}`);
    ids.add(p.id);
    if (!Array.isArray(p.sources) || !p.sources.length || p.sources.some(key => !sources?.[key])) {
      throw Error(`Missing evidence reference: ${p.id}`);
    }
    const kind = p.motion?.kind ?? "cut";
    if (!effects.has(kind)) throw Error(`Unknown motion for ${p.id}`);
    if (p.motion?.webEffect!==undefined && webMotion.get(p.motion.webEffect)!==kind) {
      throw Error(`Web effect disagrees with PowerPoint motion for ${p.id}`);
    }
    if (kind !== "cut") requireText(p.motion.reason,`motion reason on ${p.id}`);
    if (p.layout==="scene") validateScene(plan,p);
    if (kind === "morph") {
      const previous=pages[i-1];
      const shared=p.layout==="scene" && previous?.layout==="scene" &&
        p.scene.anchor?.id && p.scene.anchor.id===previous.scene.anchor?.id &&
        p.scene.image?.asset===previous.scene.image?.asset;
      const legacy=p.layout==="photo" && previous?.layout==="photo" && p.marker && p.marker===previous.marker;
      if (!shared && !legacy) throw Error("Morph needs adjacent views of the same image and a shared anchor");
    }
    if (kind === "click" && (p.layout !== "scatter" || !p.reveal)) throw Error("Click sample needs a scatter reveal");
    const {durationMs,titleDelayMs,titleFadeMs,zoom} = p.motion ?? {};
    const turn = ["fade","morph"].includes(kind) && i > 0;
    if (durationMs !== undefined && (!turn || !Number.isSafeInteger(durationMs) || durationMs <= 0)) {
      throw Error("A transition duration must be a positive number of milliseconds");
    }
    if (titleDelayMs !== undefined && (!turn || p.layout === "cover" ||
      !Number.isSafeInteger(titleDelayMs) || titleDelayMs < 0)) {
      throw Error("Title delay requires an incoming slide with an editable title");
    }
    if (titleFadeMs !== undefined && (titleDelayMs === undefined ||
      !Number.isSafeInteger(titleFadeMs) || titleFadeMs <= 0)) {
      throw Error("Title fade requires a specified delay and a positive duration");
    }
    if (zoom !== undefined && (kind !== "morph" || !p.full || !Number.isFinite(zoom) || zoom < 1)) {
      throw Error("Zoom requires a full-frame Morph landing and a scale of at least 1");
    }
    if (p.emphasis !== undefined && (p.layout !== "business" ||
      !["standard","number","headline"].includes(p.emphasis))) {
      throw Error("Number or headline emphasis requires a business comparison page");
    }
    if (p.layout === "summary" && (!Array.isArray(p.items) || p.items.length < 2 || p.items.length > 4 ||
      p.items.some(item => !item[0] || !item[1]))) throw Error("Summary needs two to four titled items");
    if (p.summaryLayout !== undefined && (p.layout !== "summary" ||
      !["columns","rows"].includes(p.summaryLayout))) throw Error("Invalid summary layout override");
  });
  for (const [key, source] of Object.entries(sources)) {
    requireText(source.title,`source ${key} title`);
    if (source.url !== undefined) {
      if (typeof source.url !== "string" || !source.url.startsWith("https://")) {
        throw Error(`Source ${key} needs an HTTPS source URL`);
      }
    } else {
      requireText(source.origin,`source ${key} local evidence description`);
    }
  }
  return plan;
}

export const loadPlan = path => validate(JSON.parse(readFileSync(path,"utf8")));
export function decisionSummary(plan) {
  return {brief:plan.brief, decisions:plan.decisions.map(d=>({
    question:d.question, strategy:d.issue ? uncertainty(d.issue) : "judgment",
    choice:d.choice, evidence:d.why, tradeoff:d.tradeoff,
    confidence:d.confidence, verification:d.verification
  })), pages:plan.pages.map((p,i)=>({
    page:i+1, id:p.id, role:p.role, takeaway:p.takeaway, layout:p.layout,
    rationale:p.rationale, motion:p.motion ?? {kind:"cut"}, sources:p.sources,
    ...(p.emphasis ? {emphasis:p.emphasis} : {})
  }))};
}
