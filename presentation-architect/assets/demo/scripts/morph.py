"""Write a tested, narrowly scoped Morph transition to specific PPTX slides."""

import argparse
from pathlib import Path
from xml.dom import minidom
from zipfile import ZipFile

P = "http://schemas.openxmlformats.org/presentationml/2006/main"
P159 = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"
P14 = "http://schemas.microsoft.com/office/powerpoint/2010/main"
MC = "http://schemas.openxmlformats.org/markup-compatibility/2006"

TRANSITION = """<mc:AlternateContent xmlns:mc="{mc}" xmlns:p="{p}">
  <mc:Choice {namespace} Requires="{requires}">
    <p:transition p14:dur="{duration}" advClick="1">
      {effect}
    </p:transition>
  </mc:Choice>
  <mc:Fallback>
    <p:transition spd="med" advClick="1"><p:fade/></p:transition>
  </mc:Fallback>
</mc:AlternateContent>"""


def insert_transition(xml: bytes, kind: str = "morph", duration: int = 1000) -> bytes:
    document = minidom.parseString(xml)
    root = document.documentElement
    if root.namespaceURI != P or root.localName != "sld":
        raise ValueError("Expected a PresentationML slide")
    for child in root.childNodes:
        if child.nodeType == child.ELEMENT_NODE and (
            child.localName == "transition"
            or (
                child.namespaceURI == MC
                and child.getElementsByTagNameNS(P, "transition")
            )
        ):
            raise ValueError("Input already contains a transition")
    namespaces = f'xmlns:p14="{P14}"'
    if kind == "morph":
        namespaces += f' xmlns:p159="{P159}"'
        requires, effect = "p159", '<p159:morph option="byObject"/>'
    elif kind == "fade":
        requires, effect = "p14", "<p:fade/>"
    else:
        raise ValueError(f"Unsupported transition: {kind}")
    if not isinstance(duration, int) or duration <= 0:
        raise ValueError("The transition duration must be a positive integer in milliseconds")
    markup = TRANSITION.format(mc=MC, p=P, namespace=namespaces, requires=requires,
                               effect=effect, duration=duration)
    transition = document.importNode(minidom.parseString(markup).documentElement, True)
    after = [
        child for child in root.childNodes if child.nodeType == child.ELEMENT_NODE
        and child.namespaceURI == P and child.localName in {"timing", "extLst"}
    ]
    if after:
        root.insertBefore(transition, after[0])
    else:
        root.appendChild(transition)
    return document.toxml(encoding="utf-8")


def patch(source: Path, destination: Path, slides: list[int], *, specs=None) -> None:
    if source.resolve() == destination.resolve():
        raise ValueError("Use separate input and output files")
    paths = {f"ppt/slides/slide{index}.xml": (specs or {}).get(index, {}) for index in slides}
    with ZipFile(source) as original:
        missing = paths.keys() - set(original.namelist())
        if missing:
            raise ValueError(f"Slides are missing: {', '.join(sorted(missing))}")
        replacements = {
            name: insert_transition(original.read(name), **config) for name, config in paths.items()
        }
        with ZipFile(destination, "w") as result:
            for entry in original.infolist():
                data = replacements[entry.filename] if entry.filename in replacements else original.read(entry)
                result.writestr(entry, data)
    print(f"OOXML transitions authored on slides {slides} with Fade fallback")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("slides", type=int, nargs="+")
    args = parser.parse_args()
    patch(args.source, args.destination, args.slides)
