"""Check PowerPoint's saved object model and timing across the two revision rounds."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from zipfile import ZipFile

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
}


def load_page(deck, number, group="slides/slide"):
    return ET.fromstring(deck.read(f"ppt/{group}{number}.xml"))


def signature(node):
    if node is None:
        return None
    return (node.tag, sorted(node.attrib.items()), node.text,
            [signature(child) for child in node if not child.tag.endswith("}creationId")])


def editable_objects(root):
    tree = root.find("p:cSld/p:spTree", NS)
    return {node.find(".//p:cNvPr", NS).get("name"): node
            for node in tree if node.tag.split("}")[-1] in {"sp", "pic", "cxnSp"}}


def phrase(node):
    return "/".join(fragment.text or "" for fragment in node.findall(".//a:t", NS))


def matches(left, right, except_title=False):
    a, b = editable_objects(left), editable_objects(right)
    assert a.keys() == b.keys()
    for name, item in a.items():
        if except_title and name == "pa:title":
            continue
        assert signature(item) == signature(b[name]), name


def rendered(directory):
    report = json.loads((directory / "inspection.json").read_text(encoding="utf-8"))
    assert report["findings"] == [], report["findings"]
    return report


def verify(run):
    before, after, page = [run / folder for folder in ("timing/before", "timing/after", "page/after")]
    inspections = [rendered(directory) for directory in (before, after, page)]
    timings = [inspection["package"]["customTiming"][0] for inspection in inspections]
    assert [timing["titleDelayMs"] for timing in timings] == [240, 390, 390]
    assert all(timing["kind"] == "morph" and timing["durationMs"] == 1550 and
               timing["titleFadeMs"] == 220 for timing in timings)
    with (ZipFile(before / "final.pptx") as original, ZipFile(after / "final.pptx") as revised,
          ZipFile(page / "final.pptx") as page_edit):
        def images(deck):
            return sorted(sha256(deck.read(name)).hexdigest() for name in deck.namelist()
                          if name.startswith("ppt/media/"))

        assert images(original) == images(revised) == images(page_edit)
        for index in range(1, 6):
            left, right, last = [load_page(deck, index) for deck in (original, revised, page_edit)]
            matches(left, right)
            matches(right, last, except_title=index == 5)
            if index == 5:
                assert phrase(editable_objects(right)["pa:title"]) == "试点验证"
                assert phrase(editable_objects(last)["pa:title"]) == "试点测量"
            assert signature(right.find("p:timing", NS)) == signature(last.find("p:timing", NS))
            if index != 4:
                assert signature(left.find("p:timing", NS)) == signature(right.find("p:timing", NS))
            if index in (3, 4):
                objects = editable_objects(right)
                assert {"pa:title", "!!scene-image-road", "!!scene-vehicle",
                        "!!scene-van", "!!scene-person", "!!scene-anchor-pedestrian"} <= objects.keys()
        notes3 = phrase(load_page(revised, 3, "notesSlides/notesSlide"))
        notes4 = phrase(load_page(revised, 4, "notesSlides/notesSlide"))
        assert "驾驶员此时看不到行人" in notes3 and "按下一页" in notes3
        assert "至少两秒" in notes4
        editable = [len(editable_objects(load_page(revised, n))) for n in range(1, 6)]
    transfer = rendered(run / "transfer/after")["package"]["customTiming"][0]
    assert transfer == {"slide": 2, "kind": "fade", "durationMs": 1200,
                        "titleDelayMs": 240, "titleFadeMs": 220, "titleShape": "pa:title"}
    png = lambda directory, n: (directory / "renders" / f"slide-{n:02d}.png").read_bytes()
    static_timing = [n for n in range(1, 6) if png(before, n) == png(after, n)]
    static_page = [n for n in range(1, 6) if png(after, n) == png(page, n)]
    assert static_timing == [1, 2, 3, 4, 5]
    assert static_page == [1, 2, 3, 4]
    return {"powerPoint":inspections[1]["powerPointVersion"], "timings":timings,
            "editableObjectsBySlide":editable, "scopedChanges":"slide 4 delay and slide 5 title",
            "identicalNativeRenderSlides":{"timing":static_timing, "page":static_page},
            "notes": {"slide3":notes3, "slide4":notes4}, "transfer":transfer, "renderFindings":[]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path)
    parser.add_argument("report", type=Path)
    args = parser.parse_args()
    report = verify(args.run)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print("PASS: native timing, scoped objects and speaker notes verified")
