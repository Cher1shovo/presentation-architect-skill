import {readFileSync, mkdirSync, writeFileSync} from "node:fs";
import {dirname, extname, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const home = dirname(fileURLToPath(import.meta.url));
const types = {".jpeg":"image/jpeg", ".jpg":"image/jpeg", ".png":"image/png", ".svg":"image/svg+xml", ".webp":"image/webp"};
const modes = new Set(["lab", "deck", "gallery"]);
const effects = new Set(["fade","push","tracking","lanes","curtain","aperture","prism","slit"]);
const numberList = (values, length) => Array.isArray(values) && values.length === length && values.every(Number.isFinite);
const textRoles = new Set(["series","title","body","foot","signal","rule","column"]);
const themes = new Set(["paper","dark","indigo","lilac","ink","ivory"]);
const validColor = color => color === undefined || (typeof color === "string" && /^#[\da-f]{6}$/i.test(color));
const validShot = shot=>numberList(shot?.frame,4) && numberList(shot?.image,4) &&
  Number.isFinite(shot.shade) && shot.shade >= 0 && shot.shade <= 1;

function validCue(cue, from, to) {
  if (!cue || !effects.has(cue.effect) || !Number.isFinite(cue.ms) || cue.ms < 0 ||
    !validColor(cue.color) || (cue.anchor !== undefined &&
      (!numberList(cue.anchor,2) || cue.anchor.some(v => v < 0 || v > 1))) ||
    (["push","tracking"].includes(cue.effect) && (!from?.media || from.media !== to?.media))) return false;
  if (cue.travelMs === undefined) return cue.titleDelayMs === undefined && cue.titleFadeMs === undefined;
  return [cue.travelMs,cue.titleFadeMs].every(value=>Number.isFinite(value)&&value>0) &&
    Number.isFinite(cue.titleDelayMs) && cue.titleDelayMs >= 0 &&
    cue.travelMs+cue.titleDelayMs+cue.titleFadeMs === cue.ms;
}

function loadConfig(source, input, mode, draft) {
  const {slides, compare, curtainColor, variants, labLabel, recommended, startAt=0} = source;
  const sequence = draft ? source.draftSequence : source.sequence;
  if (typeof source.title !== "string" || !Array.isArray(slides) || slides.length < 2) {
    throw Error("Expected a title and at least two slides");
  }
  if (!Number.isSafeInteger(startAt) || startAt<0 || startAt>=slides.length) {
    throw Error("Start slide must be an index within the deck");
  }
  const ids = new Set();
  const media = Object.create(null);
  const mediaFiles = new Map();
  const embedded = slides.map(slide => {
    if (typeof slide.id !== "string" || ids.has(slide.id) || !themes.has(slide.theme)) {
      throw Error("Slides need unique IDs and a valid theme");
    }
    ids.add(slide.id);
    if (!Array.isArray(slide.text) || slide.text.some(line => !Array.isArray(line) ||
      !textRoles.has(line[0]) || typeof line[1] !== "string" || !numberList(line.slice(2,6),4) || line[4] <= 0)) {
      throw Error(`Invalid text layout for ${slide.id}`);
    }
    if (!slide.media) return slide;
    const file = resolve(dirname(input), slide.media);
    const type = types[extname(file).toLowerCase()];
    if (!type || !validShot(slide.shot) ||
      (slide.marker && !numberList(slide.marker,2))) throw Error(`Invalid media framing for ${slide.id}`);
    if (!mediaFiles.has(file)) {
      const id="image-"+(mediaFiles.size+1);
      mediaFiles.set(file,id);
      media[id]=`data:${type};base64,${readFileSync(file).toString("base64")}`;
    }
    return {...slide,media:mediaFiles.get(file)};
  });
  if (mode !== "deck" && (!numberList(compare,2) || compare.some(i => !Number.isInteger(i) || !slides[i]) ||
      compare[0] === compare[1])) throw Error("Select two different slides for comparison");
  if (mode === "lab" && !variants && (!embedded[compare[0]].media || embedded[compare[0]].media !== embedded[compare[1]].media)) {
    throw Error("A/B compares two different slides that use the same main image");
  }
  if (!validColor(curtainColor) || !Array.isArray(sequence) || sequence.length !== slides.length - 1 ||
    sequence.some((cue,i) => !validCue(cue,embedded[i],embedded[i+1]))) {
    throw Error("Specify a valid transition for each adjacent pair; push needs a shared image");
  }
  if (variants && (mode !== "lab" || !["A","B"].includes(recommended) ||
    !["A","B"].every(key=>{
      const item=variants[key];
      return typeof item?.label==="string" && item.label.trim() &&
        validCue(item.cue,embedded[compare[0]],embedded[compare[1]]) &&
        (item.shot===undefined || validShot(item.shot));
    }))) throw Error("Provide two playable comparison variants");
  return {title:source.title, slides:embedded, compare, sequence, curtainColor, mode, media, variants, labLabel, recommended, startAt};
}

const encode = value => JSON.stringify(value).replaceAll("<","\\u003c");
export function buildViewer({mode,input,out,draft=false,scenes,adjust=source=>source}) {
  if (!modes.has(mode)) throw Error("Usage: node build.mjs lab|deck|gallery scenes.json output.html");
  const path = resolve(input);
  const config = loadConfig(adjust(scenes??JSON.parse(readFileSync(path,"utf8"))),path,mode,draft);
  const template = readFileSync(resolve(home,"viewer.html"),"utf8");
  const slots = {STYLE:readFileSync(resolve(home,"viewer.css"),"utf8"),
    DATA:encode(config), PLAYER:["signature-effects.js","viewer.js"]
      .map(name => readFileSync(resolve(home,name),"utf8")).join("\n")};
  const html = template.replace(/<!-- (STYLE|DATA|PLAYER) -->/g, (_, key) => slots[key]);
  mkdirSync(dirname(resolve(out)),{recursive:true});
  writeFileSync(out,html);
  console.log(`${mode}: ${resolve(out)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode="lab",input=resolve(home,"scenes.json"),out=resolve(home,"ab.html"),option] = process.argv.slice(2);
  if (option && (option !== "--draft" || mode !== "deck")) throw Error("Only deck mode accepts --draft");
  buildViewer({mode,input,out,draft:option==="--draft"});
}
