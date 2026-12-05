# Signature slide transitions

The default motion priority is the moment the viewer advances to the next slide. Design it with the composition of the two pages. Use the strongest movement at a change of chapter, scale, subject, or point of view. Give ordinary advances a coherent rhythm so the signature move has room to register. Follow the user's motion and format requirements.

Start with the [web motion formula](web-motion-formula.md) for HTML and consult the [pinned reference projects](web-motion-sources.md) for techniques worth testing.

## Search for a movement with a job

Describe the shot as two frames before searching. Name what has to stay recognizable, how the viewer should move between the frames, what should create the sense of impact, and where the eye should land. Then search by effect family, target runtime, and terms such as `live demo`, `source`, `GitHub`, or `license`.

When designing a new signature turn or replacing a weak one, use actual web searches before writing the options. Run a visual query for the motion you need and a separate query for implementations. Search generic terms if the brief contains private details. Play a relevant result, then open its upstream files and license at the revision you would use. A public demo is visual evidence. Reuse of code depends on the license and retained notices. When access is limited, record what you could open or play and continue with an honestly labeled local prototype.

| Effect family | Starting query | Where it can be strongest |
| --- | --- | --- |
| Shared object, camera push, or scale reveal | `shared element slide transition fullscreen demo source reveal.js` | A product hero becomes a detail view or a detail expands into a full scene. |
| Fullscreen mask, curtain, or peel | `site:github.com/codrops fullscreen curtain wipe peel page transition` | Reveal a chapter or a scene with a clear change of plane. |
| Kinetic typography | `kinetic typography page transition Codrops MIT live demo` | Turn a short chapter word or title into the transition itself. |
| WebGL texture or spatial effect | `WebGL ink dissolve displacement page transition three.js GitHub demo` | Reveal imagery where texture, depth, or material is part of the visual direction. |

Open the original demo and trigger the movement from the actual source state. Watch the launch, the highest impact moment, and the settled frame. Compare how the eye is guided, whether the transition retains orientation, and whether it gives the next composition a decisive landing. Pair the demo with the upstream repository and the license at the version or commit you would use. [Research and reuse](research-and-reuse.md) covers file, asset, and dependency terms.

## Starting points with demos and source

| Candidate | Open these | Judge it for |
| --- | --- | --- |
| Codrops Repeating Image Transition | [Demo](https://tympanus.net/Development/RepeatingImageTransition/) · [Pinned implementation](https://github.com/codrops/RepeatingImageTransition/blob/a7d59ac952d31ef7bb93ad74df749621da524484/js/index.js) · [MIT license](https://github.com/codrops/RepeatingImageTransition/blob/a7d59ac952d31ef7bb93ad74df749621da524484/LICENSE) | Staggering intermediate frames along a subject's path can make its direction visible. Compare the path cue with the readability of a single subject. |
| Codrops Kinetic Typography Page Transition | [Demo](https://tympanus.net/Development/KineticTypePageTransition/) · [Source](https://github.com/codrops/KineticTypePageTransition) · [MIT license](https://github.com/codrops/KineticTypePageTransition/blob/main/LICENSE) | Use the movement of a short word to introduce a new chapter. Check font rendering and rights for any included imagery separately. |
| Swiper Creative and Cube | [Official demos and example code](https://swiperjs.com/demos) · [Source](https://github.com/nolimits4web/swiper) · [MIT license](https://github.com/nolimits4web/swiper/blob/master/LICENSE) | Compare directional depth, stacking, and 3D movement in a slide-based experience. Verify the chosen demo's dependencies and skip unrelated commercial effects in the gallery. |

These are search seeds. When using one in a project, verify its chosen revision and every reused component. Capture the live demo link, source and license link, desired effect, and which part is being reused or recreated.

## Build a two-slide comparison in the right player

For a reusable local implementation, use the [A/B workbench](motion-workbench.md).
If the user wants to choose the signature move, use the playable comparison for a [design confirmation](design-conversation.md).

1. Choose the most important pair. Use the project's real title, imagery, and crop. Keep the start and finish comparable. Prototype two credible treatments, such as a large shared image sweeping into its final position and a textured mask revealing the same next slide.
2. Replay each candidate at normal speed. Choose the version with the strongest visual impact that still has a clear point of focus, purposeful motion, and a readable landing. Judge the start, peak, and settle in context with the nearby turns. Try a quieter version when neighboring pages compete for attention.
3. For a **web deck**, integrate the smallest compatible implementation in the existing slide or routing system. Verify that keyboard or click navigation advances one slide, rapid input and reverse navigation finish in a valid state, assets are ready for the reveal, and reduced-motion or unsupported devices have a usable fallback. Test on a representative target browser and hardware when possible.
4. For **PPTX**, translate the web effect's composition, timing, and focal path into native Morph or another PowerPoint transition. Verify the result in desktop slideshow mode. HTML, JavaScript, and WebGL implementations run in the web deck. Document the visual differences when a PPTX version approximates the browser effect.

Log the tested slide pair, reference, chosen treatment, reason, runtime, and playback result. State any unavailable observation. The signature transition is ready when the effect carries the intended visual impact and the presentation can continue cleanly.

## Save the search and build the comparison

Use the design review entry point with `motionResearch: true` for new motion. Its options pair a `webEffect` with a native choice. Use the [launch proposal](../assets/expert/reviews/launch-motion.json) and [completed source record](../assets/expert/reviews/launch-motion-sources.json) as examples. In the source project, these examples are in `expert/reviews`.

Run `workflow.mjs` with `--review` and `--research <record.json>`. A shared-scene brief generates HTML directly. Legacy scene files use `--web`. Before research, the workflow saves the prepared brief. After research, it stores the source record and builds the two playable options. Record `searched` when both searches and a playable reference are verified. Use `limited` with a reason when access prevents that verification. Include pinned source links, license, dependency notes, and the exact change each candidate makes. Give a credit or license file for reused code.

Run `node expert/motion-case.mjs <new-output>` at the project root to reproduce the example. With an unpacked Skill, run from `assets/demo` and use `../expert/motion-case.mjs`. The sample records a simulated decision so the comparison and resulting continuous show can both be reproduced. Confirm the native effect separately if the final format is PPTX.
