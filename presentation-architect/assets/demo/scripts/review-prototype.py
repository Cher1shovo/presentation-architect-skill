"""Create a proof sheet and validate the prototype PDF and playback evidence."""

import argparse
from pathlib import Path

from PIL import Image, ImageDraw
from pypdf import PdfReader


def build_overview(previews: Path) -> None:
    canvas = Image.new("RGB", (1460, 1340), "#091016")
    labels = ImageDraw.Draw(canvas)
    for idx in range(5):
        file = previews / f"slide-{idx + 1:02}.png"
        with Image.open(file) as source:
            if source.size != (1600, 900):
                raise ValueError(f"Unexpected render size for {file.name}")
            page = source.convert("RGB").resize((700, 394), Image.Resampling.LANCZOS)
        x = 20 + (idx % 2) * 720
        y = 18 + (idx // 2) * 440
        canvas.paste(page, (x, y))
        labels.text((x, y + 403), f"{idx + 1:02d} / AI-V2X", fill="#c5d5d8")
    canvas.save(previews / "overview.jpg", quality=94)


def verify_pdf(previews: Path) -> None:
    pdf = PdfReader(previews / "AI-V2X.pdf")
    titles = [
        "遮挡后的风险", "一辆送货车挡住了横穿者", "路侧感知补足车辆的视野",
        "车端收到与本车轨迹相关的告警", "试点先验证告警是否值得信任",
    ]
    if len(pdf.pages) != len(titles):
        raise ValueError("Expected a five-page PDF")
    for page, title in zip(pdf.pages, titles):
        normalized = "".join(page.extract_text().split())
        if title not in normalized:
            raise ValueError(f"Missing PDF text: {title}")
    print("PASS five-page PDF with all Chinese titles extractable")


def verify_playback(evidence: Path) -> None:
    shots = [
        "02-start", "02-to-03-mid", "03-end", "03-to-04-mid",
        "04-before-click", "04-after-click",
    ]
    # Expected signal center coordinates from the captured 1536 x 864 show.
    centers = [(570, 394), (627, 456), (651, 482), (437, 465), (346, 458), (346, 458)]
    counts = []
    for name, (x, y) in zip(shots, centers):
        with Image.open(evidence / f"{name}.jpg") as shot:
            if shot.size != (1536, 864):
                raise ValueError(f"Unexpected evidence size for {name}")
            frame = shot.convert("RGB")
        pixels = [frame.getpixel((cx, cy)) for cx in range(x - 3, x + 4) for cy in range(y - 3, y + 4)]
        amber = sum(r > 180 and 104 < g < 225 and b < 153 for r, g, b in pixels)
        if amber < 18:
            raise ValueError(f"Amber marker missing at expected intermediate position in {name}")
        if name.startswith("04-"):
            card = frame.crop((1024, 670, 1449, 756))
            count = 0
            for iy in range(card.height):
                for ix in range(card.width):
                    r, g, b = card.getpixel((ix, iy))
                    count += r > 165 and 92 < g < 231 and b < 145
            counts.append(count)
    if counts[0] > 20 or counts[1] < 500:
        raise ValueError(f"Expected alert text to appear after click, got {counts}")
    print(f"PASS screenshots: both intermediate positions and click reveal (amber pixels {counts})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("previews", type=Path)
    parser.add_argument("--playback", type=Path)
    args = parser.parse_args()
    verify_pdf(args.previews)
    build_overview(args.previews)
    if args.playback:
        verify_playback(args.playback)
