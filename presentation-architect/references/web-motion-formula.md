# Web motion formula

**Signature turn = traceable anchor × meaningful reveal × contrast with the preceding beat.**  
**关键翻页＝可追踪的锚点 × 有意义的揭晓 × 相邻段落的反差。**

Use the formula to diagnose a transition. Check whether the audience can follow the subject, explain what changed and recall the landing. Pace and technical performance are separate checks.

| Part | Design choice | What to verify |
| --- | --- | --- |
| Anchor | Choose the object, position, color or word that connects the two pages. Give a shared object a stable ID. | The same subject is identifiable at the start, during the action and at the end. |
| Reveal | Pick one change the audience should understand, such as a different point of view, a hidden relationship or a change of scale. Use the shape or position that explains it to determine how the action begins. | The new relationship can be described before reading the headline. A still or reduced-motion view conveys the same relationship. |
| Contrast | Choose one dominant change in scale, light, direction or spatial depth. Keep the nearby turns restrained enough for the contrast to register. | The focal point draws the eye and lands cleanly. Secondary effects can be removed if they compete with the reveal. |

## Time the turn

Lay out **cue → main action → reveal → settle**. A brief movement or light change can establish the direction. The anchor leads the main action. Let the relevant evidence appear, then give the headline and the reader their turn. Keep the landing still until the presenter advances. Use a short cut or fade where the next page mainly serves as a reading surface.

`total scripted time = cue + move/reveal + viewing beat + title entrance` when those segments run in sequence. A starting sketch for a single short turn could be 100 + 700 + 180 + 200 ms. Treat those values as a prototype. Test the real content at speaking speed and adjust the interval during which the audience should look at the image. If phases overlap, name their actual start and end times on the same timeline. Use easing to give a long move a distinct acceleration and landing. Test a restrained spring for material that would naturally settle, such as a panel snapping into place.

## Choose an effect by what it explains

- **Same subject, new position or scale.** Use shared-element motion or a matched crop. Use stable IDs, preserve orientation and let the text stay readable. [reveal.js Auto-Animate](https://revealjs.com/auto-animate/) · [Motion layout and transforms](https://motion.dev/docs/react-layout-animations)
- **One cause reveals a hidden state.** Begin a mask or lighting change at the source of that state. Reveal the significant region first and match the accent to the content. [Codrops layered masks](https://tympanus.net/Development/LayersAnimation/index.html)
- **Several pieces explain one sequence.** Give each piece its own cue on one timeline. Stagger the evidence according to its logical order. [Anime.js timeline](https://animejs.com/documentation/timeline/)
- **A new chapter genuinely needs a different visual world.** Use a cover, directional peel or a surface treatment whose material supports the subject. Check whether the lighter implementation preserves the intended reveal. [Interlude project](https://github.com/codrops/interlude)

For an important new turn, compare credible references from different effect families. Search separately for playable examples and upstream source. Record what the reference actually does, the pinned source and license, and the one behavior to adapt. Build the effect around the slide's own subject and viewpoint. Use the [reference index](web-motion-sources.md) and [design review](design-conversation.md).

## Make smoothness observable

1. **Prepare the next state.** Load and decode large assets before the cue when practical. Keep the shared subject ready throughout the action. Play the first attempt as well as a warm replay.
2. **Use predictable rendering work.** Favor `transform` and `opacity` for movement and visibility. Reuse loaded layers and update UI text only when its value changes. Profile large masks, filters or canvas effects on the rendering target. Browser traces can distinguish JavaScript, layout and paint. [web.dev CSS animation guide](https://web.dev/articles/animations-guide) · [Rendering pipeline](https://web.dev/articles/rendering-performance)
3. **Advance by elapsed time.** Drive a manual timeline with the `requestAnimationFrame` timestamp. Keep navigation single-step, decide how a running effect accepts or rejects new input, and settle correctly after replay, back, resize or fast keys. Verify a reduced-motion view with the same final information. [MDN frame callbacks](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) · [MDN reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)
4. **Compare on the same player and viewport.** Capture start, peak and landing, then play the whole sequence at normal speed. For a technical comparison, note the idle frame interval, the 95th percentile interval during motion and conspicuously long intervals across repeated runs. At 60 Hz a nominal interval is about 16.7 ms. Use the measured cadence for the test environment. Callback intervals give a diagnostic signal. Verify visible performance and dropped frames on the actual presentation device. [web.dev rendering performance](https://web.dev/articles/rendering-performance)

The optional profiler takes an existing A/B HTML file. Use a Playwright install or point `PA_PLAYWRIGHT` to the available package. Run it with Edge in the test environment.

```powershell
node assets/expert/narrative-case.mjs ./motion-case
node assets/motion-lab/profile-browser.mjs ./motion-case/trial/options.html ./frame-profile.json
```

## Decide with the actual deck

For 《视野之外》 slides 3–4, the pedestrian is the anchor. The orange sightline stops at a delivery van and the lime sightline connects from the roadside device. A follows the same pedestrian and preserves the sense of place. B opens a mask from the device using the landmark's lime accent. Fade the old title early so the expanding mask crosses a clear area. Keep markers inside their own slide layers so the old ring can disappear as the new view covers it. The shared endpoints and identical cue lengths isolate the mechanism. Prefer A for continuous orientation and B when the new observation point should command the entrance. The separate timing comparison shows the 240 and 390 ms title waits.

Keep the chosen variant's start, contact and landing frames plus the reason it serves the audience. Use A/B to decide which creative idea is clearer and use performance evidence to find rendering problems. Call out the player, machine and sample when reporting a measurement.
