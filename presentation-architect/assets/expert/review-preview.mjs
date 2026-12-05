import {join} from "node:path";
import {buildViewer} from "../motion-lab/build.mjs";
import {targetPage} from "./review.mjs";
import {sceneDeck,sharedScene} from "./shared-scenes.mjs";

function turn(source,target) {
  const ids=source.slides.map(slide=>slide.planId??slide.id);
  const index=ids.indexOf(target.to);
  if (index<1 || ids[index-1]!==target.from) throw Error("Web scenes must map to the same adjacent slide IDs");
  return index;
}

function buildTurn(source,target,plan) {
  const index=turn(source,target);
  const slide=source.slides[index];
  const motion=plan.pages[targetPage(plan,target)].motion;
  if (!["morph","fade"].includes(motion?.kind)) return {index,cue:{effect:"fade",ms:0}};
  const cue={effect:motion.webEffect??(motion.kind==="morph"?"push":"fade"),
    ms:motion.durationMs??(source.sequence[index-1].ms||1000)};
  if (cue.effect==="aperture" && slide.revealOrigin) {
    cue.anchor=slide.revealOrigin;
    if (slide.anchor?.color) cue.color="#"+slide.anchor.color;
  }
  if (motion.titleDelayMs > 0 || motion.titleFadeMs !== undefined) {
    cue.travelMs=cue.ms;
    cue.titleDelayMs=motion.titleDelayMs;
    cue.titleFadeMs=motion.titleFadeMs??220;
    cue.ms+=cue.titleDelayMs+cue.titleFadeMs;
  }
  let shot;
  if (motion.zoom>1) {
    if (!slide.marker || !slide.shot) throw Error("Zoom preview requires a marked web scene");
    const [x,y,w,h]=slide.shot.image;
    const [a,b]=slide.marker;
    const zoom=motion.zoom;
    shot={...slide.shot,image:[x+w*a*(1-zoom),y+h*b*(1-zoom),w*zoom,h*zoom]};
  }
  return {index,cue,shot};
}

function viewerInput(input,brief,plan) {
  return sharedScene(plan) ? {input:brief,scenes:sceneDeck(plan,brief)} : {input};
}

function buildShow({input,brief,out,plan,target,startAt}) {
  buildViewer({mode:"deck",out,...viewerInput(input,brief,plan),adjust:source=>{
    plan.pages.slice(1).forEach((page,offset)=>{
      if (!page.motion?.webEffect && page.id!==target?.to && !sharedScene(plan)) return;
      const pair={kind:"transition",from:plan.pages[offset].id,to:page.id};
      const {index,cue,shot}=buildTurn(source,pair,plan);
      if (shot) source.slides[index].shot=shot;
      source.sequence[index-1]=cue;
    });
    return startAt===undefined ? source : {...source,startAt};
  }});
}

export function previewDeck(brief,out,plan,{input,startAt}={}) {
  buildShow({input,brief,out,plan,startAt});
}

export function previewReview(input,brief,out,original,proposal,result,{includeOptions=true}={}) {
  const target=proposal.target;
  const replay=(file,labLabel,options,recommended)=>buildViewer({
    mode:"lab",out:join(out,file),...viewerInput(input,brief,original),adjust:source=>{
      const index=turn(source,target);
      const variants=Object.fromEntries(options.map(option=>{
        const {cue,shot}=buildTurn(source,target,option.plan);
        return [option.id,{label:option.label,cue,shot}];
      }));
      return {...source,compare:[index-1,index],variants,labLabel,recommended};
    }
  });

  const files=[];
  if (includeOptions && target.kind==="transition") {
    replay("options.html","设计确认",result.options,proposal.recommended);
    files.push("options.html");
  }
  buildShow({input,brief,out:join(out,"before.html"),plan:original,target});
  files.push("before.html");
  if (result.plan) {
    if (target.kind==="transition") {
      replay("compare.html","修改前后",[
        {id:"A",label:"修改前",plan:original},{id:"B",label:"修改后",plan:result.plan}
      ],"B");
      files.push("compare.html");
    }
    buildShow({input,brief,out:join(out,"after.html"),plan:result.plan,target});
    files.push("after.html");
  }
  return files;
}
