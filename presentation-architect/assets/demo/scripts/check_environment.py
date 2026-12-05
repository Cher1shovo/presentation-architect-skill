"""Test the project runtime and optionally Microsoft PowerPoint COM."""

import argparse
import importlib.metadata
from pathlib import Path
import sys
from tempfile import mkdtemp
import winreg
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import pythoncom
from win32com.client import dynamic

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
}
OFFICE_CLSID = "{91493441-5A91-11CF-8700-00AA0060263B}"


def inspect_deck(file: Path, animated: bool = False) -> None:
    with ZipFile(file) as package:
        damaged = package.testzip()
        if damaged:
            raise ValueError(f"Damaged package member: {damaged}")
        slide = ET.fromstring(package.read("ppt/slides/slide1.xml"))
        slides = ET.fromstring(package.read("ppt/presentation.xml"))
    if len(slides.findall("p:sldIdLst/p:sldId", NS)) != 1:
        raise ValueError("The smoke deck must have exactly one slide")
    shapes = slide.findall("p:cSld/p:spTree/p:sp", NS)
    native = {
        shape.find("p:nvSpPr/p:cNvPr", NS).attrib["name"]: shape
        for shape in shapes
    }
    run = native["SmokeSubtitle"].find(".//a:t", NS)
    if run is None or run.text != "Node.js / TypeScript / PptxGenJS":
        raise ValueError("Expected editable text is missing")
    if native["SmokeAccent"].find("p:spPr/a:prstGeom", NS) is None:
        raise ValueError("Expected native geometry is missing")
    if animated:
        inspect_click_animation(slide, native)
    print(f"PPTX package and native slide objects OK: {file.name}", flush=True)


def inspect_click_animation(slide: ET.Element, native: dict[str, ET.Element]) -> None:
    timing = slide.find("p:timing", NS)
    if timing is None:
        raise ValueError("PowerPoint saved no animation timing")
    trigger_id = native["SmokeTrigger"].find("p:nvSpPr/p:cNvPr", NS).attrib["id"]
    target_id = native["SmokeSubtitle"].find("p:nvSpPr/p:cNvPr", NS).attrib["id"]
    click = timing.find(
        f".//p:cond[@evt='onClick']/p:tgtEl/p:spTgt[@spid='{trigger_id}']", NS
    )
    fade = timing.find(
        f".//p:animEffect[@filter='fade']/p:cBhvr/p:tgtEl/p:spTgt[@spid='{target_id}']", NS
    )
    if click is None or fade is None:
        raise ValueError("Expected button click and subtitle fade were not persisted")
    print("Native timing OK: button click targets subtitle fade", flush=True)


def registered_servers() -> list[str]:
    key_path = f"CLSID\\{OFFICE_CLSID}\\LocalServer32"
    servers = []
    for view in (winreg.KEY_WOW64_64KEY, winreg.KEY_WOW64_32KEY):
        try:
            with winreg.OpenKey(
                winreg.HKEY_CLASSES_ROOT, key_path, access=winreg.KEY_READ | view
            ) as key:
                command, _ = winreg.QueryValueEx(key, None)
        except FileNotFoundError:
            continue
        if command and command not in servers:
            servers.append(command)
    return servers


def power_point_smoke(file: Path) -> None:
    # Late binding keeps pywin32 from generating wrappers in a global cache.
    dispatch = pythoncom.CoCreateInstance(
        OFFICE_CLSID, None, pythoncom.CLSCTX_LOCAL_SERVER, pythoncom.IID_IDispatch
    )
    app = dynamic.Dispatch(dispatch)
    install_dir = Path(app.Path)
    if not (install_dir / "POWERPNT.EXE").is_file():
        raise RuntimeError(f"COM returned a different application: {app.Name} ({app.Path})")
    print(f"Microsoft PowerPoint COM connected: {app.Name} {app.Version}", flush=True)

    output = Path(mkdtemp(prefix="powerpoint-smoke-", dir=file.parent))
    editable = output / "animated.pptx"
    png = output / "slide-01.png"
    pdf = output / "environment-smoke.pdf"
    # PowerPoint opens an untitled copy. The original sample stays on disk.
    deck = app.Presentations.Open(str(file), 0, -1, 0)
    try:
        slide = deck.Slides.Item(1)
        target = slide.Shapes.Item("SmokeSubtitle")
        trigger = slide.Shapes.Item("SmokeTrigger")
        sequence = slide.TimeLine.InteractiveSequences.Add()
        # MsoAnimEffectFade=10 and MsoAnimTriggerOnShapeClick=4.
        effect = sequence.AddTriggerEffect(target, 10, 4, trigger)
        effect.Timing.Duration = 0.45
        if effect.Timing.TriggerType != 4:
            raise RuntimeError("The click trigger was not accepted by PowerPoint")
        deck.SaveAs(str(editable), 24)  # ppSaveAsOpenXMLPresentation
        slide.Export(str(png), "PNG", 1600, 900)
        deck.SaveCopyAs(str(pdf), 32)  # ppSaveAsPDF
    finally:
        deck.Saved = -1
        deck.Close()

    inspect_deck(editable, animated=True)
    with png.open("rb") as stream:
        if stream.read(8) != b"\x89PNG\r\n\x1a\n":
            raise ValueError("PowerPoint did not produce a valid PNG header")
    with pdf.open("rb") as stream:
        if stream.read(5) != b"%PDF-":
            raise ValueError("PowerPoint did not produce a valid PDF header")
    print(f"Animation written and PNG/PDF exported: {output}", flush=True)
    print("Playback check: open animated.pptx, start slide show, click Reveal subtitle.")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pptx", type=Path)
    parser.add_argument("--run-powerpoint", action="store_true")
    args = parser.parse_args()

    print(f"Python {sys.version.split()[0]} / pywin32 {importlib.metadata.version('pywin32')}")
    file = args.pptx.resolve(strict=True)
    inspect_deck(file)
    servers = registered_servers()
    print(f"PowerPoint.Application registered servers: {servers or '(none found)'}")
    installed = any("powerpnt.exe" in command.casefold() for command in servers)
    if not installed:
        print("Microsoft PowerPoint COM server was not found.")
        return 2 if args.run_powerpoint else 0
    if args.run_powerpoint:
        power_point_smoke(file)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
