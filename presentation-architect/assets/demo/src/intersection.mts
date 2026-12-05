import type {Art, Deck, Slide} from "./layout.mts";
import {C, label} from "./layout.mts";

type Phase = "occlusion" | "edge" | "vehicle";
const cue: Record<Phase, [number, number]> = {
  occlusion: [691, 228], edge: [807, 354], vehicle: [371, 320]
};

export function drawIntersection(deck: Deck, slide: Slide, file: string, box: Art, phase: Phase, caption = true) {
  const sx = (x: number) => box.x + x * box.w / 1280;
  const sy = (y: number) => box.y + y * box.h / 760;
  const b = (x: number, y: number, w: number, h: number): Art =>
    ({x: sx(x), y: sy(y), w: w * box.w / 1280, h: h * box.h / 760});

  slide.addImage({
    path: file, ...box, objectName: "!!IntersectionBase",
    altText: "原创俯视路口示意图，显示出入口、车道和斑马线"
  });
  const rect = (name: string, dim: Art, fill: string, color = fill) => {
    slide.addShape(deck.ShapeType.roundRect, {
      ...dim, rectRadius: .04, fill: {color: fill}, line: {color, width: .8}, objectName: name
    });
  };
  const point = (name: string, dim: Art, fill: string, line: string, transparency = 0, width = 1) => {
    slide.addShape(deck.ShapeType.ellipse, {
      ...dim, fill: {color: fill, transparency}, line: {color: line, width}, objectName: name
    });
  };

  // Shared positions give each stage of the intersection a consistent point of view.
  rect("!!DeliveryVan", b(530, 278, 134, 49), "D9DDD3", C.white);
  rect("!!VanCab", b(626, 285, 26, 35), "698387");
  rect("!!ApproachingCar", b(319, 301, 81, 37), C.teal);
  rect("!!CarWindscreen", b(361, 306, 19, 27), "245B59");
  point("!!Pedestrian", b(684, 258, 14, 14), C.amber, C.amber);
  slide.addShape(deck.ShapeType.line, {...b(691, 273, 0, 21), line:{color:C.amber,width:2.3},objectName:"!!PedestrianBody"});
  slide.addShape(deck.ShapeType.line, {...b(683, 278, 16, 0), line:{color:C.amber,width:1.8},objectName:"!!PedestrianArms"});
  rect("!!RoadsideUnit", b(827, 330, 28, 28), "183944", C.teal);
  if (phase === "edge") {
    slide.addShape(deck.ShapeType.line, {...b(703, 252, 123, 81), line:{color:C.amber,width:1.4,dashType:"dash"},objectName:"SensingLink"});
  }
  if (phase === "vehicle") {
    slide.addShape(deck.ShapeType.line, {...b(400, 350, 432, 0),line:{color:C.amber,width:1.5,dashType:"dash",beginArrowType:"triangle"},objectName:"BroadcastLink"});
  }
  const [x, y] = cue[phase];
  point("!!RiskSignalHalo", b(x - 22, y - 22, 44, 44), C.amber, C.amber, 86, 2);
  point("!!RiskSignalCore", b(x - 7, y - 7, 14, 14), C.amber, C.amber);

  if (caption) {
    label(slide, "接近车辆", b(211, 207, 178, 42), {fontSize: 11, bold: true, color: C.teal, objectName:"!!CarLabel"});
    label(slide, "送货车", b(425, 402, 145, 42), {fontSize: 11, bold: true, objectName:"!!VanLabel"});
    label(slide, "横穿者", b(721, 172, 145, 42), {fontSize: 11, bold: true, color: C.amber, objectName:"!!WalkerLabel"});
    label(slide, "路侧单元", b(875, 285, 178, 42), {fontSize: 11, bold: true, color: C.teal, objectName:"!!RsuLabel"});
  }
}
