import type {Deck, Slide, TextOptions} from "./pptx-types.cts";
export type {Deck, Slide} from "./pptx-types.cts";
export type Art = { x: number; y: number; w: number; h: number };

export const C = {
  bg: "101D27", white: "F2F3EB", muted: "B2C6CA", line: "405B62",
  teal: "80E3CF", deep: "16313A", amber: "FFC074", ink: "0E2329"
};
const font = "Microsoft YaHei";

export function label(slide: Slide, value: string, box: Art, style: TextOptions = {}) {
  slide.addText(value, {
    ...box, margin: 0, fontFace: font, fontSize: 17, color: C.white,
    valign: "middle", ...style
  });
}

export function rule(deck: Deck, slide: Slide, x: number, y: number, w: number, color = C.line) {
  slide.addShape(deck.ShapeType.line, { x, y, w, h: 0, line: {color, width: 1} });
}

export function shell(deck: Deck, slide: Slide, page: number, section: string) {
  slide.background = {color: C.bg};
  label(slide, section, {x: .76, y: .37, w: 7, h: .25}, {fontSize: 11, bold: true, color: C.teal});
  rule(deck, slide, .76, 7.02, 11.82);
  label(slide, "AI‑V2X  /  路口协同感知", {x: .76, y: 7.1, w: 6, h: .23}, {fontSize: 10, color: C.muted});
  label(slide, `0${page} / 05`, {x: 11.57, y: 7.1, w: 1, h: .23}, {align: "right", fontSize: 10, color: C.muted});
}

export function title(slide: Slide, heading: string, detail: string) {
  label(slide, heading, {x: .76, y: .74, w: 11.82, h: .62}, {fontSize: 33, bold: true});
  label(slide, detail, {x: .78, y: 1.51, w: 11.7, h: .30}, {fontSize: 15, color: C.muted});
}
