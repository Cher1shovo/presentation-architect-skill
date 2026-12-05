import {copyFileSync,mkdirSync,realpathSync,writeFileSync} from "node:fs";
import {dirname,extname,join,resolve} from "node:path";

const identifier = /^[a-z][a-z0-9-]*$/;
const color = value=>typeof value==="string" && /^[a-f0-9]{6}$/i.test(value);
const points = (value,count)=>Array.isArray(value) && value.length===count && value.every(Number.isFinite);
const box = value=>points(value,4) && value[2]>0 && value[3]>0;
const roles = new Set(["series","body","foot","signal","column"]);
export const sharedScene = plan=>plan.pages.every(page=>page.layout==="scene");

function validMark(mark) {
  const validLocation=mark.kind==="line"
    ? points(mark.from,2) && points(mark.to,2) && mark.width>0
    : ["rect","ellipse"].includes(mark.kind) && box(mark.box);
  return identifier.test(mark.id ?? "") && validLocation &&
    (mark.color===undefined || color(mark.color)) && (mark.fill===undefined || color(mark.fill)) &&
    (mark.alpha===undefined || (Number.isFinite(mark.alpha) && mark.alpha>=0 && mark.alpha<=1));
}

export function validateScene(plan,page) {
  const scene=page.scene;
  if (!scene || !["ink","ivory"].includes(scene.palette) || !box(scene.title?.box) ||
      !Number.isFinite(scene.title.size) || scene.title.size<=0 ||
      !Array.isArray(scene.labels) || !Array.isArray(scene.marks)) {
    throw Error("Provide a shared scene with a palette, title placement, labels and diagram objects");
  }
  const {asset,frame,placement}=scene.image ?? {};
  if (scene.image && (!identifier.test(asset??"") || !plan.media?.[asset] || !box(frame) || !box(placement))) {
    throw Error("A shared image needs a declared asset, visible frame and image placement");
  }
  if (scene.anchor && (!scene.image || !identifier.test(scene.anchor.id ?? "") ||
    !points(scene.anchor.at,2) || scene.anchor.at.some(number=>number<0 || number>1) ||
    !Number.isFinite(scene.anchor.size) || scene.anchor.size<=0 || !color(scene.anchor.color) ||
    (scene.anchor.alpha!==undefined && (!Number.isFinite(scene.anchor.alpha) ||
      scene.anchor.alpha<0 || scene.anchor.alpha>1)))) {
    throw Error("A shared anchor needs an ID, position in the image and visible styling");
  }
  if (scene.revealOrigin && (!points(scene.revealOrigin,2) ||
    scene.revealOrigin.some(value=>value<0 || value>1))) {
    throw Error("Place the reveal origin inside the slide");
  }
  const marks=scene.marks.map(mark=>mark.id);
  const labels=scene.labels.map(label=>label.id);
  if (new Set(marks).size!==marks.length || new Set(labels).size!==labels.length ||
    scene.marks.some(mark=>!validMark(mark)) || scene.labels.some(label=>
      !identifier.test(label.id ?? "") || !roles.has(label.role) || typeof label.text!=="string" ||
      !box(label.box) || !Number.isFinite(label.size) || label.size<=0 ||
      (label.color!==undefined && !color(label.color)))) {
    throw Error("Check scene object names, text or diagram geometry");
  }
}

export function sceneText(page) {
  return [{id:"title",role:"title",text:page.title,...page.scene.title},...page.scene.labels];
}

export function sceneAssets(plan,brief) {
  return Object.fromEntries(Object.entries(plan.media ?? {}).map(([id,asset])=>{
    if (!identifier.test(id) || typeof asset.path!=="string" ||
        ![".png",".jpeg",".jpg"].includes(extname(asset.path).toLowerCase())) {
      throw Error("Use a named PNG or JPEG asset");
    }
    return [id,realpathSync(resolve(dirname(brief),asset.path))];
  }));
}

export function savePortableBrief(target,plan,source) {
  if (!plan.media) {
    writeFileSync(target,JSON.stringify(plan,null,2)+"\n");
    return;
  }
  const revised=structuredClone(plan);
  const media=join(dirname(target),"media");
  mkdirSync(media,{recursive:true});
  for (const [id,input] of Object.entries(sceneAssets(plan,source))) {
    const extension=extname(input).toLowerCase();
    const name=id+extension;
    copyFileSync(input,join(media,name));
    revised.media[id].path="media/"+name;
  }
  writeFileSync(target,JSON.stringify(revised,null,2)+"\n");
}

export function sceneDeck(plan,brief) {
  const files=sceneAssets(plan,brief);
  return {title:plan.title,sequence:plan.pages.slice(1).map(()=>({effect:"fade",ms:0})),
    slides:plan.pages.map(page=>{
      const {palette,image,anchor,marks,revealOrigin}=page.scene;
      return {id:page.id,theme:palette,marks,anchor,revealOrigin,
        ...(image ? {media:files[image.asset],alt:plan.media[image.asset].alt,
          shot:{frame:image.frame,image:image.placement,shade:0}} : {}),
        ...(anchor ? {marker:anchor.at} : {}),
        text:sceneText(page).map(({id,role,text,box,size,color})=>
          [role,text,box[0],box[1],box[2],size,{id,height:box[3],color}])
      };
    })};
}
