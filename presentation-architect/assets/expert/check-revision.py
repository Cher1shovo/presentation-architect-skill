"""Verify the observed edits and preservation in native V2.2 before/after samples."""
import argparse
from collections import Counter
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from compare import NS, chart_values, plot_scale, slide_text

P14 = "{http://schemas.microsoft.com/office/powerpoint/2010/main}"
SCENARIOS = {"revision": 4, "launch-impact": 4, "business-impact": 2}
TYPES = {"sp","pic","graphicFrame","cxnSp","grpSp"}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def element(archive, number):
    return ET.fromstring(archive.read(f"ppt/slides/slide{number}.xml"))


def stable_xml(root):
    return (root.tag, sorted(root.attrib.items()), (root.text or "").strip(),
            [stable_xml(child) for child in root if child.tag.split("}")[-1] not in {"creationId","modId"}])


def shape_tree(root):
    return root.find("p:cSld/p:spTree",NS)


def shapes(root):
    return [(node.tag.split("}")[-1], node.find(".//p:cNvPr",NS).get("name"),stable_xml(node))
            for node in shape_tree(root) if node.tag.split("}")[-1] in TYPES]


def payloads(archive, prefix):
    return Counter(sha256(archive.read(name)).hexdigest() for name in archive.namelist() if name.startswith(prefix))


def workbook_parts(deck):
    books = []
    for name in sorted(deck.namelist()):
        if not (name.startswith("ppt/embeddings/") and name.endswith(".xlsx")):
            continue
        with ZipFile(BytesIO(deck.read(name))) as workbook:
            parts = {}
            for part in workbook.namelist():
                data = workbook.read(part)
                if part == "docProps/core.xml":
                    root = ET.fromstring(data)
                    for field in list(root):
                        if field.tag.split("}")[-1] in {"created","modified"}:
                            root.remove(field)
                    data = ET.tostring(root)
                parts[part] = sha256(data).hexdigest()
            books.append(parts)
    return books


def transition_duration(slide):
    return next((int(trans.get(P14+"dur")) for trans in slide.findall(".//p:transition",NS)
                 if trans.get(P14+"dur")),None)


def verify(out):
    result = {}
    for case,selected in SCENARIOS.items():
        case_dir = out / case
        a,b = case_dir / "before",case_dir / "after"
        before,after = read(a/"inspection.json"),read(b/"inspection.json")
        assert not before["findings"] and not after["findings"], (case,before["findings"],after["findings"])
        assert before["slides"] == after["slides"]
        static_matches = []
        with ZipFile(a/"final.pptx") as base, ZipFile(b/"final.pptx") as edited:
            assert payloads(base,"ppt/media/") == payloads(edited,"ppt/media/"),case
            assert chart_values(base) == chart_values(edited) and plot_scale(base) == plot_scale(edited),case
            assert workbook_parts(base) == workbook_parts(edited),case
            for i in range(1,after["slides"]+1):
                left,right = element(base,i),element(edited,i)
                assert slide_text(base,i) == slide_text(edited,i), (case,i,"text")
                if i != selected:
                    assert stable_xml(left) == stable_xml(right), (case,i,"scoped slide")
                if (a/"renders"/f"slide-{i:02d}.png").read_bytes() == (b/"renders"/f"slide-{i:02d}.png").read_bytes():
                    static_matches.append(i)
            assert all(i in static_matches for i in range(1,after["slides"]+1) if i!=selected), case
            l,r = element(base,selected),element(edited,selected)
            left,right = shapes(l),shapes(r)
            assert [(kind,name) for kind,name,_ in left] == [(kind,name) for kind,name,_ in right],case
            changes = [x[1] for x,y in zip(left,right) if x[2]!=y[2]]
            details = {"scope":selected,"staticallyIdenticalPng":static_matches,"changedShapes":changes,
                       "editableCharts":after["package"]["nativeCharts"],"workbooksPreserved":True}
            if case == "revision":
                assert not changes and selected in static_matches
                baseline = l.find(".//p:transition",NS)
                assert baseline.get("spd")=="slow" and transition_duration(r)==1550
                assert after["package"]["customTiming"] == [
                    {"slide":4,"kind":"morph","durationMs":1550,"titleDelayMs":240,"titleFadeMs":220,"titleShape":"pa:title"}
                ]
                details["nativeMotionBefore"] = {"preset":baseline.get("spd"),"explicitMs":transition_duration(l)}
                details.update(after["package"]["customTiming"][0])
            elif case == "launch-impact":
                assert changes==["!!RainStreet"],changes
                assert selected not in static_matches
                assert read(case_dir/"effective-brief.json")["pages"][3]["motion"]["zoom"]==1.14
            else:
                assert changes==["pa:scale"],changes
                assert selected not in static_matches
                assert after["package"]["motion"]==["cut"]*4
        result[case] = details
    alternate = read(out/"alternate"/"after"/"inspection.json")
    assert alternate["package"]["customTiming"] == [{"slide":4,"kind":"fade","durationMs":720}]
    result["alternate"] = {"nativeFadeMs":720}
    return result


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run",type=Path)
    parser.add_argument("report",type=Path)
    args = parser.parse_args()
    data = verify(args.run)
    args.report.write_text(json.dumps(data,indent=2)+"\n",encoding="utf-8")
    print("PASS: native timings and targeted visual changes verified; protected slides, charts and embedded files preserved.")
