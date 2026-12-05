"""Apply native motion and collect PowerPoint renders and text bounds."""
import argparse
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
for scripts in (HERE.parent / "scripts", HERE.parent / "demo" / "scripts"):
    if (scripts / "morph.py").is_file():
        sys.path.insert(0, str(scripts))
        break

from morph import patch, P, P14, P159
from powerpoint import connect, MSO_TRUE, MSO_FALSE, PPTX_FORMAT, PDF_FORMAT, FADE

ANIM_ON_PAGE_CLICK = 1
ANIM_WITH_PREVIOUS = 2
NS = {"p": P, "m": P159, "a": "http://schemas.openxmlformats.org/drawingml/2006/main"}


def package_check(deck, plan):
    with ZipFile(deck) as archive:
        if archive.testzip():
            raise ValueError("Corrupted PPTX")
        charts = [name for name in archive.namelist()
                  if name.startswith("ppt/charts/chart") and name.endswith(".xml")]
        assets = [name for name in archive.namelist()
                  if name.startswith("ppt/embeddings/") and name.endswith(".xlsx")]
        saved = []
        customized = []
        for index, page in enumerate(plan["pages"], 1):
            root = ET.fromstring(archive.read(f"ppt/slides/slide{index}.xml"))
            names = {node.get("name"): node.get("id") for node in root.findall(".//p:cNvPr", NS)}
            if not any(name.startswith("pa:") for name in names if name):
                raise ValueError(f"Slide {index} lost editable text")
            motion = page.get("motion", {})
            kind = motion.get("kind", "cut")
            delay = motion.get("titleDelayMs", 0)
            if kind == "morph":
                assert root.find(".//m:morph", NS) is not None
                if page.get("layout") == "scene":
                    scene = page["scene"]
                    paired = {"!!scene-image-"+scene["image"]["asset"],"!!scene-anchor-"+scene["anchor"]["id"]}
                    previous=ET.fromstring(archive.read(f"ppt/slides/slide{index-1}.xml"))
                    assert paired <= {node.get("name") for node in previous.findall(".//p:cNvPr", NS)}
                else:
                    paired = {"!!RainStreet", "!!RiskAnchor"}
                assert paired <= names.keys()
            elif kind == "fade":
                assert root.find(".//p:transition/p:fade", NS) is not None
            elif kind == "click":
                target = names["pa:reveal"]
                assert root.find(f"p:timing//p:animEffect/p:cBhvr/p:tgtEl/p:spTgt[@spid='{target}']", NS) is not None
            if kind in {"morph","fade"} and (delay or "durationMs" in motion):
                timed = next((node for node in root.findall(".//p:transition", NS)
                              if node.get(f"{{{P14}}}dur")), None)
                assert timed is not None, f"Missing saved duration on slide {index}"
                duration = int(timed.get(f"{{{P14}}}dur"))
                assert duration == motion.get("durationMs",1000), (index,duration)
                entry = {"slide":index,"kind":kind,"durationMs":duration}
                if delay:
                    effect = title_effect(root, names["pa:title"], delay, motion.get("titleFadeMs",220))
                    entry.update(effect)
                customized.append(entry)
            if kind != "click" and not delay and root.find("p:timing", NS) is not None:
                raise ValueError(f"Unexpected timeline on slide {index}")
            saved.append(kind)
        info = {"nativeCharts": len(charts), "editableWorkbooks": len(assets), "motion": saved}
        if customized:
            info["customTiming"] = customized
        return info


def title_effect(root, shape_id, delay, fade):
    timing = root.find("p:timing", NS)
    parent = {child: node for node in timing.iter() for child in node}
    for behavior in timing.findall(".//p:animEffect/p:cBhvr", NS):
        target = behavior.find("p:tgtEl/p:spTgt", NS)
        if target is None or target.get("spid") != shape_id:
            continue
        assert int(behavior.find("p:cTn", NS).get("dur")) == fade
        ancestor = parent[behavior]
        while ancestor in parent:
            if ancestor.tag == f"{{{P}}}cTn":
                gate = ancestor.find("p:stCondLst/p:cond", NS)
                if gate is not None and gate.get("delay") == str(delay) and gate.get("evt") is None:
                    return {"titleDelayMs":delay,"titleFadeMs":fade,"titleShape":"pa:title"}
            ancestor = parent[ancestor]
    raise ValueError("Could not verify the saved title entrance")


def inspect_slide(slide, width, height):
    findings = []
    for index in range(1, slide.Shapes.Count + 1):
        shape = slide.Shapes.Item(index)
        name = shape.Name
        if not name.startswith("pa:") or not shape.HasTextFrame:
            continue
        box = shape.TextFrame2
        if not box.HasText:
            continue
        text = box.TextRange
        # BoundHeight is measured by Office after native layout at the saved font/size.
        bounds = (float(text.BoundWidth), float(text.BoundHeight))
        excess_w = bounds[0] - float(shape.Width)
        excess_h = bounds[1] - float(shape.Height)
        if max(excess_w,excess_h) > 3:
            findings.append({"slide": slide.SlideIndex, "shape": name, "kind": "text-overflow",
                             "text": " / ".join(text.Text.splitlines()),
                             "pointOverrun": [round(excess_w,2), round(excess_h,2)]})
        if min(shape.Left,shape.Top) < -2 or shape.Left+shape.Width > width+2 or shape.Top+shape.Height > height+2:
            findings.append({"slide": slide.SlideIndex, "shape": name, "kind": "off-slide"})
    return findings


def native_build(brief, out):
    plan = json.loads(brief.read_text(encoding="utf-8"))
    source = out / "draft.pptx"
    saved = out / "final.pptx"
    previews = out / "renders"
    previews.mkdir(exist_ok=True)
    motions = {idx:p.get("motion",{}) for idx,p in enumerate(plan["pages"],1)}
    turns = {idx:{"kind":motion["kind"],"duration":motion.get("durationMs",1000)}
             for idx,motion in motions.items() if motion.get("kind") in {"morph","fade"}}
    app = connect()
    with TemporaryDirectory(dir=out) as scratch:
        if turns:
            patched = Path(scratch) / "patched.pptx"
            patch(source, patched, list(turns), specs=turns)
            source = patched
        deck = app.Presentations.Open(str(source), MSO_TRUE, MSO_TRUE, MSO_FALSE)
        try:
            for index,motion in motions.items():
                delay = motion.get("titleDelayMs",0)
                if motion.get("kind") != "click" and not delay:
                    continue
                click = motion.get("kind") == "click"
                name = "pa:reveal" if click else "pa:title"
                trigger = ANIM_ON_PAGE_CLICK if click else ANIM_WITH_PREVIOUS
                slide = deck.Slides.Item(index)
                effect = slide.TimeLine.MainSequence.AddEffect(slide.Shapes.Item(name), FADE, 0, trigger)
                effect.Timing.Duration = .35 if click else motion.get("titleFadeMs",220)/1000
                if delay:
                    effect.Timing.TriggerDelayTime = delay/1000
                assert effect.Timing.TriggerType == trigger
            deck.SaveAs(str(saved), PPTX_FORMAT)
        finally:
            deck.Saved = MSO_TRUE
            deck.Close()

    deck = app.Presentations.Open(str(saved), MSO_TRUE, MSO_FALSE, MSO_FALSE)
    issues = []
    try:
        slide_width, slide_height = deck.PageSetup.SlideWidth, deck.PageSetup.SlideHeight
        for index in range(1, deck.Slides.Count + 1):
            slide = deck.Slides.Item(index)
            issues.extend(inspect_slide(slide, slide_width, slide_height))
            slide.Export(str(previews / f"slide-{index:02d}.png"), "PNG", 1600, 900)
        deck.SaveCopyAs(str(out / "final.pdf"), PDF_FORMAT)
    finally:
        deck.Close()
    result = {"nativeApp": str(app.Name), "powerPointVersion": str(app.Version),
              "deck": plan["title"], "slides": len(plan["pages"]),
              "package": package_check(saved, plan), "findings": issues}
    (out / "inspection.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(result, ensure_ascii=True))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("brief",type=Path)
    parser.add_argument("output",type=Path)
    args = parser.parse_args()
    native_build(args.brief.resolve(),args.output.resolve())
