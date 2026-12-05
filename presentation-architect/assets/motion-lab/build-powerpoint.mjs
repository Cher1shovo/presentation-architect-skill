import {createRequire} from "node:module";
import {readFileSync,mkdirSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";

const home = dirname(fileURLToPath(import.meta.url));
const local = createRequire(import.meta.url);
const bundled = createRequire(resolve(home,"../demo/package.json"));
let Pptx;
try { Pptx=local("pptxgenjs"); }
catch(error) {
  if (error.code !== "MODULE_NOT_FOUND") throw error;
  Pptx=bundled("pptxgenjs");
}
const output = process.argv[2];
if (!output) throw Error("Usage: node build-powerpoint.mjs draft.pptx");
const data = JSON.parse(readFileSync(resolve(home,"scenes.json"),"utf8"));
const deck = new Pptx();
deck.layout = "LAYOUT_WIDE";
deck.title = "盲区消失之前 · 关键翻页";
deck.author = "Presentation Architect";
const inches = px => px/120;
const rect = ([x,y,w,h]) => ({x:inches(x),y:inches(y),w:inches(w),h:inches(h)});

for (const index of data.compare) {
  const scene = data.slides[index];
  const slide = deck.addSlide();
  slide.background = {color:"1A1D17"};
  const [fx,fy,fw,fh]=scene.shot.frame;
  const [ix,iy,iw,ih]=scene.shot.image;
  slide.addImage({
    path:resolve(home,scene.media), ...rect([fx,fy,iw,ih]),
    sizing:{type:"crop",...rect([fx-ix,fy-iy,fw,fh])},
    objectName:"!!IntersectionPhoto", altText:scene.alt
  });
  if (scene.shot.shade) {
    slide.addShape(deck.ShapeType.rect,{
      ...rect([0,0,1600,900]),
      fill:{color:"0D100B",transparency:62},line:{transparency:100},objectName:"PhotoShade"});
  }
  if (scene.marker) {
    const [mx,my]=scene.marker;
    slide.addShape(deck.ShapeType.ellipse,{
      ...rect([ix+iw*mx-30,iy+ih*my-30,60,60]),fill:{color:"EDF59A",transparency:100},
      line:{color:"EDF59A",width:1.35},objectName:"!!AnchorRing"});
  }
  for (const [role,value,x,y,w,size] of scene.text) {
    const h = Math.round(size*1.2*(value.split("\n").length)+12);
    const color = role==="series" || role==="signal" ? "DFED92" : (role==="title" ? "F5F1E7":"D6D8C9");
    slide.addText(value,{
      ...rect([x,y,w,h]), fontSize:size*.56, fontFace:"Microsoft YaHei", color,
      margin:0, valign:"middle", bold:["series","title","signal"].includes(role), objectName:role
    });
  }
  slide.addNotes("画面为生成的概念插画，非真实路测。PPTX 以原生 Morph 重现同一图片的尺寸和构图变化。网页端的标题错峰与遮光曲线由独立时间轴控制。");
}
mkdirSync(dirname(resolve(output)),{recursive:true});
await deck.writeFile({fileName:resolve(output),compression:true});
