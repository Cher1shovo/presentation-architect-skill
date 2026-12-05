"""Check AI-V2X slide structure, Motion XML and exported PNG dimensions."""

import argparse
from pathlib import Path
from struct import unpack
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from morph import P, P159, MC

NS = {"p": P, "m": P159, "mc": MC,
      "a": "http://schemas.openxmlformats.org/drawingml/2006/main"}


def check(condition, message):
    if not condition:
        raise ValueError(message)


def motion_position(page):
    for shape in page.findall("p:cSld/p:spTree/p:sp", NS):
        meta = shape.find("p:nvSpPr/p:cNvPr", NS)
        if meta.get("name") == "!!RiskSignalCore":
            pos = shape.find("p:spPr/a:xfrm/a:off", NS)
            return int(pos.get("x")), int(pos.get("y"))
    raise ValueError("Missing !!RiskSignalCore")


def inspect(file, static_only):
    with ZipFile(file) as pptx:
        check(pptx.testzip() is None, "Corrupt ZIP member")
        presentation = ET.fromstring(pptx.read("ppt/presentation.xml"))
        check(len(presentation.findall("p:sldIdLst/p:sldId", NS)) == 5, "Expected exactly five slides")
        pages = [ET.fromstring(pptx.read(f"ppt/slides/slide{i}.xml")) for i in range(1, 6)]
    for n, page in enumerate(pages, 1):
        tree = page.find("p:cSld/p:spTree", NS)
        check(len(tree.findall("p:sp/p:txBody/a:p/a:r/a:t", NS)) >= 4, f"Slide {n} needs editable text")
        if n <= 4:
            check(tree.find("p:pic", NS) is not None, f"Slide {n} needs a replaceable illustration")
    positions = [motion_position(p) for p in pages[1:4]]
    check(len(set(positions)) == 3, "Expected three risk signal positions")
    for n in (3, 4):
        page = pages[n - 1]
        morph = page.find(".//m:morph", NS)
        check(morph is not None and morph.get("option") == "byObject", f"Slide {n} lost Morph")
        check(page.find(".//mc:Fallback/p:transition/p:fade", NS) is not None, f"Slide {n} lost Fade fallback")
    if not static_only:
        page = pages[3]
        objects = {obj.get("name"): obj.get("id") for obj in page.findall(".//p:cNvPr", NS)}
        click = page.find(f"p:timing//p:cond[@evt='onClick']/p:tgtEl/p:spTgt[@spid='{objects['AlertTrigger']}']", NS)
        effect = page.find(f"p:timing//p:animEffect[@filter='fade']/p:cBhvr/p:tgtEl/p:spTgt[@spid='{objects['InVehicleAlert']}']", NS)
        check(click is not None and effect is not None, "Slide 4 lost the native click fade")
    print(f"PASS {file.name}: 5 slides, native text and pictures, two Morph targets and Fade fallbacks")
    if not static_only:
        print("PASS native click on AlertTrigger targets InVehicleAlert")


def check_previews(preview, stem):
    for n in range(1, 6):
        data = (preview / f"slide-{n:02d}.png").read_bytes()
        check(data[:8] == b"\x89PNG\r\n\x1a\n" and unpack(">II", data[16:24]) == (1600, 900),
              f"Slide {n} PNG dimensions/signature are incorrect")
    check((preview / f"{stem}.pdf").read_bytes().startswith(b"%PDF-"), "Bad PDF signature")
    print("PASS five PowerPoint exports at 1600 x 900 and PDF header")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument("--preview", type=Path)
    parser.add_argument("--static-only", action="store_true")
    args = parser.parse_args()
    inspect(args.file, args.static_only)
    if args.preview:
        check_previews(args.preview, args.file.stem)
