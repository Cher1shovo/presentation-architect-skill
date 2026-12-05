"""Save and export the two-slide native Morph sample through PowerPoint."""

import argparse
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

from morph import MC, P, P159, patch
from powerpoint import MSO_FALSE, MSO_TRUE, PPTX_FORMAT, connect


def verify(file):
    ns = {"p": P, "a": "http://schemas.openxmlformats.org/drawingml/2006/main", "m": P159, "mc": MC}
    positions = []
    with ZipFile(file) as package:
        assert package.testzip() is None
        for index in (1, 2):
            slide = ET.fromstring(package.read(f"ppt/slides/slide{index}.xml"))
            picture = next(pic for pic in slide.findall(".//p:pic", ns)
                           if pic.find("p:nvPicPr/p:cNvPr", ns).get("name") == "!!IntersectionPhoto")
            positions.append(picture.find("p:spPr/a:xfrm/a:ext", ns).get("cx"))
            assert len(slide.findall(".//a:t", ns)) >= 3
            assert picture.find("p:blipFill/a:srcRect", ns) is not None
        assert slide.find(".//m:morph", ns).get("option") == "byObject"
        assert slide.find(".//mc:Fallback/p:transition/p:fade", ns) is not None
        assert positions[0] != positions[1]
    print("PPTX PASS: native editable text, matched picture and crop, two sizes, Morph and Fade fallback.")


def publish(draft, output, evidence):
    draft, output, evidence = (x.resolve() for x in (draft, output, evidence))
    if draft == output or output.exists():
        raise ValueError("Use a new output path for the PowerPoint sample.")
    output.parent.mkdir(parents=True, exist_ok=True)
    evidence.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as folder:
        patched = Path(folder) / "motion-patched.pptx"
        patch(draft, patched, [2])
        app = connect()
        deck = app.Presentations.Open(str(patched), MSO_TRUE, MSO_TRUE, MSO_FALSE)
        try:
            deck.SaveAs(str(output), PPTX_FORMAT)
            for index in (1, 2):
                deck.Slides.Item(index).Export(str(evidence / f"pptx-{index}.png"), "PNG", 1600, 900)
            print(f"PowerPoint saved and exported {deck.Slides.Count} slides.")
        finally:
            deck.Saved = MSO_TRUE
            deck.Close()
    verify(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("draft", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    publish(args.draft, args.output, args.evidence)
