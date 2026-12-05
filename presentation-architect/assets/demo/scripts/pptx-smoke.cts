import type PptxGenJS from "pptxgenjs";
import type { PathLike } from "node:fs";

const { mkdirSync } = require("node:fs") as typeof import("node:fs");
const { dirname, resolve } = require("node:path") as typeof import("node:path");

// NODE_PATH can point to bundled packages when the computer is offline.
const Pptx = require("pptxgenjs") as typeof PptxGenJS;

async function main(): Promise<void> {
  const file = resolve(process.argv[2] ?? "logs/environment-smoke.pptx");
  const destination: PathLike = dirname(file);
  mkdirSync(destination, { recursive: true });

  const deck = new Pptx();
  deck.layout = "LAYOUT_WIDE";
  deck.title = "Presentation Architect Environment Check";
  const slide = deck.addSlide();
  slide.background = { color: "101C2D" };
  slide.addText("Presentation Architect", {
    x: 0.8, y: 0.9, w: 11.6, h: 0.85, margin: 0,
    fontFace: "Aptos", fontSize: 42, bold: true, color: "FFFFFF"
  });
  slide.addShape(deck.ShapeType.rect, {
    x: 0.8, y: 2.2, w: 11.6, h: 0.045,
    fill: { color: "4DE6C1" }, line: { transparency: 100 },
    objectName: "SmokeAccent"
  });
  slide.addText("Node.js / TypeScript / PptxGenJS", {
    x: 0.8, y: 2.7, w: 11.6, h: 0.55, margin: 0,
    fontFace: "Aptos", fontSize: 23, color: "B9CBE1",
    objectName: "SmokeSubtitle"
  });
  slide.addText("Reveal subtitle", {
    x: 0.8, y: 4.25, w: 2.85, h: 0.62, margin: 0,
    align: "center", valign: "middle", fontFace: "Aptos", fontSize: 18,
    bold: true, color: "101C2D", fill: { color: "4DE6C1" },
    objectName: "SmokeTrigger"
  });
  await deck.writeFile({ fileName: file });
  console.log(`PptxGenJS ${deck.version} wrote ${file}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
