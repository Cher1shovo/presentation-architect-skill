# Assets, references, and runtime

| Reference | Version / license | Used in the workbench |
| --- | --- | --- |
| [Codrops Repeating Image Transition](https://tympanus.net/Development/RepeatingImageTransition/) | [Pinned JS](https://github.com/codrops/RepeatingImageTransition/blob/a7d59ac952d31ef7bb93ad74df749621da524484/js/index.js) · [MIT](https://github.com/codrops/RepeatingImageTransition/blob/a7d59ac952d31ef7bb93ad74df749621da524484/LICENSE) | Informed the staggered guide outlines in `tracking`. We use one shared image and original outline geometry. |
| [Codrops Image Layer Animations](https://tympanus.net/Development/LayersAnimation/index.html) | [Pinned Demo 1 JS](https://github.com/codrops/LayersAnimation/blob/fec671735be6aa68949a5fabcda1967658afc717/js/demo1/index.js) · [MIT](https://github.com/codrops/LayersAnimation/blob/fec671735be6aa68949a5fabcda1967658afc717/LICENSE) | Informed the reveal order in `lanes`. Original geometry clips the incoming scene across three bands. |
| [reveal.js Auto-Animate](https://revealjs.com/auto-animate/) | Example concept in official documentation; repository [5.2.1](https://github.com/hakimel/reveal.js/tree/5.2.1), [MIT](https://github.com/hakimel/reveal.js/blob/5.2.1/LICENSE) | Informed the shared image identity from one state to the next. The implementation directly interpolates the original image's frame, crop, and marker. |
| [Codrops Interlude](https://github.com/codrops/interlude) · [gallery](https://interlude.crnacura.workers.dev/) | Reviewed commit [9754ce5](https://github.com/codrops/interlude/tree/9754ce545a1528fdb73f7e10fdcceb29527d094f), [MIT](https://github.com/codrops/interlude/blob/9754ce545a1528fdb73f7e10fdcceb29527d094f/LICENSE) | Informed the full-page reveal and its relationship to the preceding frame. The workbench uses its own CSS mask and bright diagonal edge. No Astro, GSAP or Three.js code or imagery is bundled. |
| [Microsoft PowerPoint Morph](https://support.microsoft.com/en-gb/powerpoint/morph-transition-tips-and-tricks) | Official behavior reference | Matches the native picture and ring by named identity. PPTX authoring uses existing [PptxGenJS 4.0.1](https://github.com/gitbrent/PptxGenJS/blob/v4.0.1/LICENSE) and [pywin32 311](https://pypi.org/project/pywin32/311/) only for the Windows sample. |

The HTML uses no external runtime package or network resource. Source builds use Node.js. Browser verification uses Playwright with local Microsoft Edge; end users open the generated HTML without either build or test dependency.

`signature-effects.js` implements the aperture, prism and slit treatments as original browser code. The gallery's assets come from the same workbench and the source embeds them locally.

- `media/intersection.jpg` is a synthetic schematic made for the public edition. It does not depict or document a real intersection.
- `media/blind-zone.svg` and `media/optics.svg` are original vector illustrations authored for this project. `光的折面` is a fictional exhibition example.
- Scenario terminology refers to the [USDOT National V2X Deployment Plan](https://www.its.dot.gov/research_areas/emerging_tech/pdf/Accelerate_V2X_Deployment_final.pdf). The deck uses no measured trial or effectiveness figures.
