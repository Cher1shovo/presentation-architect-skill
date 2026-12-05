import {readFileSync} from "node:fs";

export const webMotion = new Map([
  ["push","morph"],["tracking","morph"],["fade","fade"],["lanes","fade"],["aperture","fade"]
]);

const text = value=>typeof value==="string" && value.trim().length>0;
const url = value=>text(value) && URL.canParse(value) && new URL(value).protocol==="https:";
const queries = list=>Array.isArray(list) && list.length>0 && list.every(text);

export function loadMotionResearch(path, proposal) {
  const record = JSON.parse(readFileSync(path,"utf8"));
  if (record.review!==proposal.id || record.from!==proposal.target.from || record.to!==proposal.target.to) {
    throw Error("Motion research must belong to this review and slide pair");
  }
  if (!["searched","limited"].includes(record.status) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(record.checkedOn ?? "") || !text(record.intent)) {
    throw Error("Record the research status, date and specific visual goal");
  }
  const limited = record.status==="limited";
  if (limited && !text(record.limit)) throw Error("Explain the research limitation");
  if (!limited && !(queries(record.queries?.visual) && queries(record.queries?.code))) {
    throw Error("Record both the visual searches and upstream code searches");
  }
  if (!Array.isArray(record.sources) || (!limited && !record.sources.length)) {
    throw Error("Record the source evidence");
  }
  const ids = new Set();
  for (const source of record.sources) {
    if (!text(source.id) || ids.has(source.id) || !text(source.name) || !url(source.demo) ||
        !["played","opened","blocked"].includes(source.demoStatus) || !url(source.code) ||
        !text(source.revision) || !text(source.license) || !url(source.licenseUrl) ||
        !text(source.dependencies) || !["idea","code","reviewed"].includes(source.use) || !text(source.observation)) {
      throw Error("Provide a demo, pinned upstream file, license, dependencies and a concrete observation for "+source.id);
    }
    if (source.use==="code" && !text(source.notice)) throw Error("Identify the notice retained with reused code");
    ids.add(source.id);
  }
  if (!limited && !record.sources.some(source=>source.demoStatus==="played")) {
    throw Error("Record at least one played reference or describe the playback limitation");
  }
  const candidates = record.candidates;
  if (!Array.isArray(candidates) || candidates.length!==proposal.options.length) {
    throw Error("Document the visual adaptation and native equivalent for each option");
  }
  for (const option of proposal.options) {
    const candidate = candidates.find(item=>item.id===option.id);
    if (!candidate || candidate.effect!==option.webEffect ||
        !text(candidate.adaptation) || !text(candidate.native) ||
        !Array.isArray(candidate.sources) || (!limited && !candidate.sources.length) ||
        candidate.sources.some(id=>!ids.has(id))) {
      throw Error("Connect option "+option.id+" to its verified sources, web effect and native treatment");
    }
  }
  return record;
}
