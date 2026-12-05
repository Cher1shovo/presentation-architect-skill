"""Compare actual baseline and candidate runs from the native benchmark."""
import argparse
import json
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

SCENARIOS = ("launch", "research", "business")
NS = {"p": "http://schemas.openxmlformats.org/presentationml/2006/main",
      "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
      "c": "http://schemas.openxmlformats.org/drawingml/2006/chart"}


def slide_text(archive, index):
    page = ET.fromstring(archive.read(f"ppt/slides/slide{index}.xml"))
    content = {}
    for shape in page.findall(".//p:sp", NS):
        key = shape.find("p:nvSpPr/p:cNvPr", NS).get("name")
        if key.startswith("pa:"):
            content[key] = "".join(node.text or "" for node in shape.findall(".//a:t", NS))
    return content


def plot_scale(archive):
    scales = []
    for name in sorted(archive.namelist()):
        if not name.startswith("ppt/charts/chart") or not name.endswith(".xml"):
            continue
        chart = ET.fromstring(archive.read(name))
        axes = []
        for axis in chart.findall(".//c:valAx/c:scaling", NS):
            axes.append({child.tag.rsplit("}",1)[-1]: child.get("val") for child in axis})
        scales.append(axes)
    return scales


def chart_values(archive):
    series_by_chart = []
    for name in sorted(archive.namelist()):
        if not name.startswith("ppt/charts/chart") or not name.endswith(".xml"):
            continue
        chart = ET.fromstring(archive.read(name))
        series_by_chart.append([
            [(point.tag, point.text) for point in series.findall(".//c:pt/c:v", NS)]
            for series in chart.findall(".//c:ser", NS)
        ])
    return series_by_chart


def compare(base, current):
    result = {}
    for scenario in SCENARIOS:
        a, b = base / scenario, current / scenario
        old = json.loads((a / "inspection.json").read_text(encoding="utf-8"))
        new = json.loads((b / "inspection.json").read_text(encoding="utf-8"))
        assert (a / "decision.json").read_bytes() == (b / "decision.json").read_bytes(), scenario
        assert old["slides"] == new["slides"]
        assert old["package"] == new["package"], scenario
        old_overflows = [e for e in old["findings"] if e["shape"].startswith("pa:item-")
                         and e["kind"] == "text-overflow"]
        assert old_overflows, f"Failed to reproduce the label defect for {scenario}"
        assert not new["findings"], (scenario, new["findings"])
        with ZipFile(a / "final.pptx") as before, ZipFile(b / "final.pptx") as after:
            for number in range(1, new["slides"] + 1):
                assert slide_text(before, number) == slide_text(after, number), (scenario,number)
            a_scale,b_scale=plot_scale(before),plot_scale(after)
            assert a_scale == b_scale
            assert chart_values(before) == chart_values(after), scenario
            if scenario == "research":
                assert len(a_scale) == 4 and all(x == a_scale[0] for x in a_scale)
                bounds = {(axis.get("min"), axis.get("max")) for axis in b_scale[0]}
                assert bounds == {("2", "20"), ("2", "14")}, bounds
        result[scenario] = {"baselineOverflow": old_overflows,
                            "candidateFindings": new["findings"],"preservedText": True,
                            "preservedChartValues": True,
                            "preservedNativeObjects": new["package"]}
    return result


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline",type=Path)
    parser.add_argument("candidate",type=Path)
    parser.add_argument("record",type=Path)
    args=parser.parse_args()
    evidence=compare(args.baseline,args.candidate)
    args.record.write_text(json.dumps(evidence,ensure_ascii=False,indent=2),encoding="utf-8")
    print("PASS: three native overflow reproductions corrected; text, chart values/scales, and motion preserved.")
