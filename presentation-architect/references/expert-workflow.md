# Expert decision and production workflow

Start from the audience's next thought. Extract claims and their relationships, then decide what the audience sees first, what proves the claim, and what they can do next. A mechanism may need a diagram, a comparison may need shared axes, and an image may carry a concept faster than either. Test the choice against the audience and room. For every significant decision, record the task and constraint, chosen treatment, observable basis, alternative and trade-off, unresolved uncertainty, confidence, and a way to check the result. A clear decision record is enough.

For HTML delivery, follow the [shared storyboard and browser workflow](narrative-transitions.md). Use the browser for choices about rhythm, legibility and the audience's experience. The Windows commands below support tasks that request an editable PPTX or native playback.

| Module | Responsibility and output |
| --- | --- |
| A. Slide Storyboard | The agent builds the narrative and authors a brief. `storyboard.mjs` validates source references, page roles, rationale, decisions, and transition continuity and exports `decision.json`. |
| B. Native Animation Engine | `render.mjs` makes an editable PPTX. `native.py` uses the existing Morph patcher and PowerPoint automation for save, native click reveal, and supported transition verification. |
| C. Visual Quality Inspector | The agent observes browser playback at audience size. For PowerPoint delivery, inspect the native text bounds, renders and actual slideshow as well. |
| D. Design Knowledge System | [Indexed knowledge](expert-knowledge.md), [design cases](design-cases.md), and the adjacent design, source and motion guides provide evidence and decision boundaries. |
| E. Autonomous Refinement | `workflow.mjs` and `refinement.mjs` rebuild eligible summary overflows, keep the repaired version when the measured defect improves without introducing findings or replacing native structures, and report remaining issues for judgment. |
| F. Benchmark Suite | `suite.mjs`, `core.test.mjs`, and `compare.py` check decisions, the three scenario briefs, native structures and regression evidence. |
| G. System Evolution Engine | [Evolution method](evolution.md) uses baseline and candidate runs plus a versioned approval/rollback decision. |

For an important design choice or targeted revision, [save and resume a review](design-conversation.md). Pass `--review DIRECTORY` to the same workflow entry point. A waiting review builds independent A/B previews. A resolved review saves the effective brief, before/after deliverables and the original input in its handoff.

## Handling ambiguity

| Situation | Action |
| --- | --- |
| Styling detail is reversible and cheap | Pick a contextual default and run a visual check. |
| Two coherent directions change the audience's experience | Compare the same significant page or the same start and landing frames. State what wins for this brief. |
| Motion or a rendering capability is unverified | Run a small test in the real player. Keep a static or restrained fallback ready. |
| Evidence or assets are insufficient | Match the visual claim to the evidence, label the assumption or illustrative material, and record what would resolve it. |
| User-only information changes the conclusion, format, or visual direction | Ask one focused question with a recommendation where practical. Work on independent pieces. |
| The operation needs authorization | Obtain the missing authorization before applying it. |

The rule function in `storyboard.mjs` validates explicitly declared issues. The agent identifies the issues, writes and weighs the options, and asks the user when required. The helper does not generate plans from raw material or infer taste. Where the user asks to confirm, wait before spreading the chosen style or transition through the deck.

## Windows and portable commands

The following commands assume a shell at `assets/demo` in the unpacked Skill. At the project root, use `expert` in place of `../expert`. Install Node.js, run `npm ci` in the demo directory, and follow [Windows build](windows-build.md) for the Python environment (pywin32) and desktop PowerPoint. Use Python 3.10 or later. Choose fresh output directories.

```powershell
node --test ../expert/core.test.mjs
node ../expert/suite.mjs ./benchmark-out ./.venv/Scripts/python.exe
node ../expert/workflow.mjs ../expert/briefs/launch.json ./work-out ./.venv/Scripts/python.exe
node ../expert/suite.mjs ./draft-out
node ../motion-lab/build.mjs gallery ../motion-lab/optics.json ./transition-gallery.html
node --test ../expert/core.test.mjs ../expert/review.test.mjs
node ../expert/replay-case.mjs ./review-demo ./.venv/Scripts/python.exe
./.venv/Scripts/python.exe ../expert/check-revision.py ./review-demo ./revision-check.json
```

`workflow.mjs` writes `handoff.json` with the selected directory, findings and edits. In native mode review the selected `final.pptx`, `final.pdf`, `renders/`, `decision.json`, and `inspection.json`. The draft-only command creates a PPTX and a decision record without the PowerPoint save, measured inspection, PDF, or playback. Open the final PPTX in slideshow mode. Check the trigger and landing, replay a key turn, then review surrounding pages and reading time.

For a brief of your own, copy a fixture in `briefs/`. A source entry can contain a public HTTPS `url`, or a short local `origin` with a document title and page or section. Use descriptions safe to include in the slide notes. The seven implemented page layouts form a starting toolkit. The launch, scatter and commercial chart fixtures have domain-specific art and data in `render.mjs` and `data.mjs`; replace those when creating a new topic. Keep established tooling for other authoring needs or extend a layout. Use the static draft only as fallback evidence when native verification is unavailable.
