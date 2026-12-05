# Windows build and review

The bundled project under `assets/demo/` uses Node.js 24, TypeScript, PptxGenJS, Windows Python 3.12, and pywin32. The single-command path generates a five-slide AI-V2X fixture for testing the PowerPoint pipeline. For a new deck, use the smaller scripts as needed after setting art direction and motion. Resolve script paths relative to this skill's directory, and copy the demo to a writable project before installing and building.

```powershell
.\scripts\setup.ps1
.\scripts\build-prototype.ps1 -Destination .\build
```

Install from the pinned lock file and requirements. The runtime probe is `scripts/check-environment.ps1`. Use `-PowerPoint` for the prebuilt one-slide test. Use `-StaticOnly` on `build-prototype.ps1` when Microsoft PowerPoint COM is unavailable. The latter produces a structural candidate under `.build`. Test the finished interactive version separately once desktop PowerPoint is reachable.

## Authoring split

- `src/build-prototype.mts` assembles slides. `layout.mts` owns shared typography and page layout and `intersection.mts` owns the scene, with consistent object names across adjacent slides. The embedded PNG can be replaced in PowerPoint. Diagram objects over it are editable.
- `scripts/morph.py <base.pptx> <candidate.pptx> <destination-slide> ...` authors object Morph with a Fade fallback on fresh slides that have no existing transition. Use identical `!!name` values for a same-type pair and keep each name unique per slide. Confirm the desired result when PowerPoint saves the file again.
- `scripts/powerpoint.py <candidate.pptx> <final.pptx> --preview <folder> --trigger <slide> <animated-shape> <button-shape>` opens an isolated copy, adds native shape-click Fade, saves, reopens, and exports PNG and PDF. Pass names from the Selection Pane. The script checks that COM actually returns Microsoft PowerPoint.
- `verify-prototype.py` is the structural acceptance test for this specific example. A different deck needs its own counts, named objects, and transition assertions.

## Review sequence

Use [Visual and playback review](review-gates.md) to judge the rendition. For the bundled fixture, PowerPoint exports the complete alert in PNG and PDF. To verify the runtime, open the final saved file and run the show. Advance from page 2 through page 4. The amber ring moves from the pedestrian to the roadside unit, then to the car. The alert is initially hidden on page 4. Click **查看车端提示**, verify the alert appears, then advance to page 5.

If the deck is delivered with proofs, save the relevant frames from the presentation window, including intermediate motion or before and after a click. Record the Office build for PowerPoint-specific claims.

[Morph naming](https://support.microsoft.com/en-gb/powerpoint/morph-transition-tips-and-tricks) · [OOXML extension](https://learn.microsoft.com/en-us/openspecs/office_standards/ms-pptx/22ebe6b5-2ade-43d9-977a-98fa194725c2) · [COM click effects](https://learn.microsoft.com/en-us/office/vba/api/powerpoint.sequence.addtriggereffect)
