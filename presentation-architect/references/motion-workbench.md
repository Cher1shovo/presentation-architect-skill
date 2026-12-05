# A/B workbench and sequence review

Use the workbench for briefs where slide-to-slide motion matters. It builds standalone HTML and runs on local files. The A/B player compares a shared image moving between crops with a diagonal mask. The effects gallery lets you try three further treatments with fixed start and end frames. For the design formula and browser profiling command, see [web motion](web-motion-formula.md).

## Run it

Find `assets/motion-lab/` next to `assets/demo/` in the installed skill. Copy `motion-lab` to a writable project. Run the following from that folder with Node.js 24, or another Node version your project already verifies:

```powershell
node build.mjs lab scenes.json out/ab.html
node build.mjs deck scenes.json out/show.html
node build.mjs lab optics.json out/transfer.html
node build.mjs gallery optics.json out/transition-gallery.html
```

Open the resulting HTML directly. A/B, 初稿, play, replay, and the slider are available in lab mode. In a deck use **开始放映** or **F** for the audience view and **Esc** to return. Use the arrow keys or the onscreen navigation, or click the audience stage to advance. Copy a config and replace the content for a new project. Coordinates use a 1600 × 900 stage. For a shared storyboard and saved revisions, use the [narrative workflow](narrative-transitions.md).

| Config field | Meaning |
| --- | --- |
| `slides[]` | Unique `id`, `theme` (paper, dark, lilac, indigo), `text` rows, optional `media`, `shot`, `marker`, and `alt`. |
| `text[]` | `[role, value, x, y, width, fontSize]`. Roles are series, title, body, foot, signal, rule, or column. Use line breaks in the string. |
| `shot` | `frame: [x,y,w,h]` for the visible crop, `image: [x,y,w,h]` for the full placed image, and `shade` in 0–1 for readability over a photo. |
| `compare` | Two zero-based indices using the same media file. A and B share the exact initial and final states. `marker`, when used on both, is a pair of normalized image coordinates. |
| `sequence` | An effect and duration in milliseconds for each adjacent pair. Use `fade`, `push`, `curtain`, `aperture`, `prism`, or `slit`. Push needs shared media. Optional `color` sets the reveal accent. Optional normalized `anchor` sets the aperture center or the slit height. |

- **Aperture** opens from a meaningful object or point with a soft edge. Try it when a detail leads to a fuller view.
- **Prism** reveals angled segments successively. Try it when the subject contains a strong geometric cue and the turn introduces a new composition.
- **Slit** opens from a thin line and settles across the frame. Try it for a chapter or contrast with a natural horizontal axis.

These three effects run in the HTML player. For a PPTX delivery, prototype an equivalent native continuity or reveal and check it on the target PowerPoint installation.

For verified Windows PowerPoint builds, keep the skill's demo and workbench as siblings and set up the dependencies under `assets/demo` first. Build a draft with `node build-powerpoint.mjs out/draft.pptx`. Run `publish-powerpoint.py out/draft.pptx out/native.pptx out/evidence` with the demo's Python environment. The helper is tailored to the supplied rain-intersection pair. Review the result in desktop slideshow mode.

## Choose and refine

1. Pick the pair that deserves the most impact. Use the actual copy, crop, and visual anchor. Hold both end states fixed and play A and B normally. Inspect a middle frame when the problem needs diagnosis. Choose the stronger candidate and write one reason tied to a visible feature.
2. Improve one observable weakness. A common test is whether outgoing and incoming titles collide while both are visible. Move the outgoing title earlier and the incoming title later, then check the frame during real playback. Keep the comparison files or evidence in the project when requested.
3. Plan the sequence with one row per turn: **from → to, job, intensity, anchor, effect, how the next page settles**. Play the whole sequence. If an early move announces a climax too soon, reduce competing intensity or give that page a quieter transition. Rebuild and replay at normal speed.
4. Test with a different subject when validating reuse. Stable endpoints let you compare motion in a new visual language, while the subject guides whether a push, spatial cut, or mask is preferred.
5. Test forward/back, fast input, replay, pause and seek as relevant. Test reduced motion and check the deck can finish after the signature move. Record visual choice, browser playback and native playback separately. A valid package confirms file integrity. Playback evidence confirms what happened on screen.
