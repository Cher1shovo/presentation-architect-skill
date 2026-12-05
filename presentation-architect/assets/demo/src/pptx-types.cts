import type PptxGenJS from "pptxgenjs";

export type Deck = InstanceType<typeof PptxGenJS>;
export type Slide = ReturnType<Deck["addSlide"]>;
export type TextOptions = PptxGenJS.TextPropsOptions;
