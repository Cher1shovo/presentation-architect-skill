import type {Deck, Slide} from "./layout.mts";
import {C, label, rule, shell, title} from "./layout.mts";
import {drawIntersection} from "./intersection.mts";

import {resolve, dirname} from "node:path";
import {mkdirSync} from "node:fs";
import {createRequire} from "node:module";
const require = createRequire(import.meta.url);
const Pptx = require("pptxgenjs") as new () => Deck;

const project = resolve(import.meta.dirname, "..");
const image = resolve(project, "assets/intersection.png");
const road = {x:.76, y:2.04, w:7.76, h:4.608};
const source = "U.S. DOT, Saving Lives with Connectivity, National V2X Deployment Plan (2024). https://www.its.dot.gov/research_areas/emerging_tech/pdf/Accelerate_V2X_Deployment_final.pdf";
const simulation = "本页是原创场景示意，没有观测数据。背景插画由项目生成。";

function sidebar(deck: Deck, slide: Slide, eyebrow: string, heading: string, detail: string, bottom: string) {
  const x = 8.89;
  label(slide, eyebrow, {x,y:2.16,w:3.63,h:.28}, {fontSize:12,bold:true,color:C.amber});
  label(slide, heading, {x,y:2.63,w:3.69,h:1.00}, {fontSize:24,bold:true,breakLine:false});
  label(slide, detail, {x,y:3.92,w:3.68,h:.99}, {fontSize:15,color:C.muted,valign:"top"});
  if (bottom) {
    rule(deck, slide, x, 5.45, 3.69);
    label(slide, bottom, {x,y:5.65,w:3.68,h:.63}, {fontSize:13,bold:true,color:C.teal,valign:"top"});
  }
}

async function build() {
  const destination = resolve(process.argv[2] ?? resolve(project, "prototype", "ai-v2x-base.pptx"));
  mkdirSync(dirname(destination), {recursive: true});
  const deck = new Pptx();
  deck.layout = "LAYOUT_WIDE";
  deck.title = "AI-V2X · 车路协同感知";
  deck.subject = "遮挡路口告警场景与试点验证";
  deck.author = "Presentation Architect";

  {
    const s = deck.addSlide();
    s.background = {color:C.bg};
    drawIntersection(deck,s,image,{x:5.65,y:1.84,w:7.0,h:4.156},"occlusion",false);
    label(s,"车路协同感知",{x:.76,y:1.13,w:4.65,h:.38},{fontSize:16,bold:true,color:C.teal});
    label(s,"AI‑V2X",{x:.72,y:1.86,w:4.83,h:1.01},{fontSize:62,bold:true,charSpacing:-1});
    label(s,"让路口看见\n遮挡后的风险",{x:.77,y:3.17,w:4.60,h:1.51},{fontSize:30,bold:true});
    label(s,"以横穿者预警为例",{x:.79,y:5.15,w:4.64,h:.34},{fontSize:15,color:C.muted});
    rule(deck,s,.76,7.02,11.82);
    label(s,"车路协同设计原型",{x:.76,y:7.11,w:5,h:.22},{fontSize:10,color:C.muted});
    label(s,"01 / 05",{x:11.57,y:7.11,w:1,h:.22},{align:"right",fontSize:10,color:C.muted});
    s.addNotes([simulation, source].join("\n"));
  }
  {
    const s = deck.addSlide();
    shell(deck,s,2,"遮挡场景");
    title(s,"一辆送货车挡住了横穿者","接近车辆与横穿者之间存在视线遮挡。");
    drawIntersection(deck,s,image,road,"occlusion");
    sidebar(deck,s,"风险出现","驾驶员的视线\n被送货车挡住","横穿者已靠近斑马线。车辆的前向感知可能还没有发现对方。","此时，路侧设备拥有不同的观察角度。");
    s.addNotes([simulation,"讲解时用黄色圆点标示横穿风险。下一页演示路侧识别。",source].join("\n"));
  }
  {
    const s = deck.addSlide();
    shell(deck,s,3,"路侧感知");
    title(s,"路侧感知补足车辆的视野","路侧传感器跟踪横穿者，并在边缘侧生成风险事件。");
    drawIntersection(deck,s,image,road,"edge");
    sidebar(deck,s,"风险识别","识别横穿者\n并生成风险事件","事件记录位置、移动方向、时间戳和置信度，供接近车辆判断是否需要告警。","低置信度或过期事件应按试点规则丢弃。");
    s.addNotes([simulation,"2→3 用 Morph 将黄色信号从横穿者附近移到路侧单元。字段和丢弃策略为设计建议。",source].join("\n"));
  }
  {
    const s = deck.addSlide();
    shell(deck,s,4,"车端提示");
    title(s,"车端收到与本车轨迹相关的告警","车辆结合自身位置和轨迹，判断是否提示驾驶员。");
    drawIntersection(deck,s,image,road,"vehicle");
    sidebar(deck,s,"风险传递","把风险消息送到\n正在接近的车辆","车端校验消息是否新鲜，评估轨迹是否冲突，然后决定是否提示。","");
    const x = 8.89;
    label(s,"查看车端提示  →",{x,y:5.16,w:3.69,h:.45},
      {fontSize:14,bold:true,color:C.ink,fill:{color:C.teal},align:"center",margin:4,objectName:"AlertTrigger"});
    label(s,"前方可能有行人横穿，请减速。",{x,y:5.82,w:3.69,h:.75},
      {fontSize:13,bold:true,color:C.amber,fill:{color:C.deep},margin:10,objectName:"InVehicleAlert"});
    s.addNotes([simulation,"3→4 用 Morph 表达事件经路侧单元传到接近车辆。放映时点击右侧按钮显示车端提示。提示文案为示例。",source].join("\n"));
  }
  {
    const s = deck.addSlide();
    shell(deck,s,5,"试点验收");
    title(s,"试点先验证告警是否值得信任","用可复现的遮挡场景，对比仅靠车端感知与启用 V2X 的两组结果。");
    const criteria = [
      ["01","提前量","从告警出现到预定冲突点还有多少时间？","报告中位数和较差路况下的分布。"],
      ["02","检出与误报","哪些真实横穿被发现，哪些告警没有对应风险？","按车速、能见度和遮挡程度分组。"],
      ["03","过期与断链","消息过期或链路中断时，车辆如何处理？","复测抑制过期提示与恢复后的行为。"]
    ];
    criteria.forEach(([num,name,question,method],index) => {
      const y = 2.19 + index * 1.12;
      rule(deck,s,.77,y,11.78);
      label(s,num,{x:.78,y:y+.23,w:.8,h:.45},{fontSize:18,color:C.teal,bold:true});
      label(s,name,{x:1.69,y:y+.20,w:2.39,h:.49},{fontSize:22,bold:true});
      label(s,question,{x:4.29,y:y+.17,w:8.25,h:.38},{fontSize:16,bold:true});
      label(s,method,{x:4.29,y:y+.59,w:8.25,h:.28},{fontSize:12,color:C.muted});
    });
    rule(deck,s,.77,5.55,11.78);
    label(s,"先记录基线，再用试点数据设定可接受的告警门槛。",{x:.78,y:6.02,w:11.7,h:.43},{fontSize:17,color:C.teal,bold:true});
    s.addNotes(["本页是试点设计建议。没有实际部署数据，也没有预设行业通用门槛。",source].join("\n"));
  }
  await deck.writeFile({fileName:destination, compression:true});
  console.log(`Built 5 slides at ${destination}`);
}

build().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
