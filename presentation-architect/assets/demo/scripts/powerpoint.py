"""Add a native shape-click effect and export an editable PPTX on Windows."""

import argparse
from pathlib import Path

import pythoncom
from win32com.client import dynamic

OFFICE_CLSID = "{91493441-5A91-11CF-8700-00AA0060263B}"
MSO_TRUE = -1
MSO_FALSE = 0
PPTX_FORMAT = 24
PDF_FORMAT = 32
FADE = 10
ON_SHAPE_CLICK = 4


def connect():
    app = dynamic.Dispatch(pythoncom.CoCreateInstance(
        OFFICE_CLSID, None, pythoncom.CLSCTX_LOCAL_SERVER, pythoncom.IID_IDispatch
    ))
    if not (Path(app.Path) / "POWERPNT.EXE").is_file():
        raise RuntimeError(f"Expected Microsoft PowerPoint, got {app.Name}: {app.Path}")
    print(f"Connected to {app.Name} {app.Version}", flush=True)
    return app


def add_click_effect(deck, slide_number, target_name, trigger_name):
    slide = deck.Slides.Item(slide_number)
    target = slide.Shapes.Item(target_name)
    trigger = slide.Shapes.Item(trigger_name)
    sequence = slide.TimeLine.InteractiveSequences.Add()
    effect = sequence.AddTriggerEffect(target, FADE, ON_SHAPE_CLICK, trigger)
    effect.Timing.Duration = 0.45
    if effect.Timing.TriggerType != ON_SHAPE_CLICK:
        raise RuntimeError("The shape click trigger was not accepted")
    print(f"Slide {slide_number}: '{trigger_name}' triggers '{target_name}'", flush=True)


def publish(source, destination, animation, preview):
    source = source.resolve(strict=True)
    destination = destination.resolve()
    if source == destination:
        raise ValueError("Use separate input and output files")
    preview = preview.resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)
    preview.mkdir(parents=True, exist_ok=True)
    app = connect()
    deck = app.Presentations.Open(str(source), MSO_TRUE, MSO_TRUE, MSO_FALSE)
    try:
        add_click_effect(deck, *animation)
        deck.SaveAs(str(destination), PPTX_FORMAT)
        print("Saved with PowerPoint", flush=True)
    finally:
        deck.Saved = MSO_TRUE
        deck.Close()

    # Export from the actual published copy, reopening after the native save.
    deck = app.Presentations.Open(str(destination), MSO_TRUE, MSO_FALSE, MSO_FALSE)
    try:
        for index in range(1, deck.Slides.Count + 1):
            target = preview / f"slide-{index:02d}.png"
            deck.Slides.Item(index).Export(str(target), "PNG", 1600, 900)
        deck.SaveCopyAs(str(preview / f"{destination.stem}.pdf"), PDF_FORMAT)
        print(f"PowerPoint exported {deck.Slides.Count} PNGs and one PDF", flush=True)
    finally:
        deck.Close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--preview", type=Path, required=True)
    parser.add_argument("--trigger", nargs=3, metavar=("SLIDE", "TARGET", "BUTTON"), required=True)
    args = parser.parse_args()
    slide, target, button = args.trigger
    publish(args.source, args.output, (int(slide), target, button), args.preview)
