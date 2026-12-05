# Design conversation and confirmation

Use this workflow when one decision can visibly change the deck. Start with the brief, supplied visual references, existing choices, and any consented preferences for the same scenario. Choose reversible defaults. Ask one consequential question when the answer depends on the user. Choose freely when the user delegates.

## Prepare one decision

Show a playable pair of adjacent slides or two rendered versions of the same page. Keep the comparison controlled. Compare rhythm on equal framing, or compare framing on equal timing. Give a recommendation and identify an observable reason. For a vague comment such as “this feels cheap,” inspect the render and name a concrete visual issue before choosing what to test.

Author a proposal like [the launch example](../assets/expert/reviews/launch-turn.json). In the source checkout the example lives under the expert review fixtures. A proposal has an ID, a question, a target, a check, confirmation mode, a recommended option, and two labeled options. Each option states the visible reason and proposes only changes in its scope.

- Target a page by its stable ID. Target a forward turn by two adjacent IDs.
- Use required confirmation when the user asks to approve first or owns the missing decision. While the decision is pending, produce A/B, investigate sources, and prepare independent material. The workflow writes an awaiting-confirmation handoff and withholds the selected build.
- Use optional confirmation for a reversible preference. A provisional recommendation can be built with its status visible. An explicit delegation selects the recommended option and is recorded as delegation.
- Invite the user to pick A or B, add a condition, describe a change, or delegate. Use a small choice control if available, or ask in chat. Carry existing decisions into resumed work.

## Record and rebuild

For a shared-scene HTML brief, open the review on that storyboard and run the [HTML workflow](narrative-transitions.md) with `--review DIRECTORY`. Transition options are playable in one A/B page. Two page-design options open directly at the target slide in separate HTML files.

The commands below run from the project root. With an unpacked Skill, run from `assets/demo` and prefix the `expert` and `motion-lab` paths with `../`. Add the Windows Python path to the workflow command for editable, native PowerPoint plus render evidence.

```powershell
node expert/review.mjs open expert/briefs/launch.json expert/reviews/launch-turn.json ./project/review
node expert/workflow.mjs expert/briefs/launch.json ./project/pending --review ./project/review --web motion-lab/scenes.json
node expert/review.mjs status ./project/review
node expert/review.mjs reply expert/briefs/launch.json ./project/review "选 A，但慢一点" user
node expert/workflow.mjs expert/briefs/launch.json ./project/revised ./.venv/Scripts/python.exe --review ./project/review --web motion-lab/scenes.json
```

In a real chat use the user's verbatim reply. The CLI recognizes short A/B, “选 A，但慢一点,” and delegation. For arbitrary language, infer the meaning in context, then supply a validated interpretation JSON after the origin argument. The [worked interpretation](../assets/expert/reviews/launch-turn-reply.json) keeps the shared subject, specifies the Morph duration, and delays the native title. Use `user-example` for an example supplied by the user and `simulated` for automated inputs. If the requested visual treatment materially differs from the set of available options, show the new treatment before soliciting approval.

For a transition, use the optional web scenes file to generate playable A/B, before/after, and continuous previews. Map each targeted scene to its storyboard ID with `planId` when the IDs differ. For a page design, pending work builds the two option previews for the selected page. The edited deliverable keeps the relevant editable objects. Rebuild into a new output directory using the same review record to resume. For a later revision, open a new review against the last `effective-brief.json`.

## Check the output and preserve intent

Play the lead-in, edited turn, and next page at normal speed. Compare at a common elapsed time and inspect the final reading state. Check that the audience can still track the subject and that text remains legible. For PowerPoint timing, use the actual desktop player when available. Distinguish structure, native export, playback, and design judgment in the handoff.

The deterministic controls cover editable Morph/Fade timing, delayed title entrance, marked full-frame Morph zoom, supported summary layouts, and headline or number emphasis on the comparison layout. Other design changes can be authored by the agent within the supplied storyboard or presentation, with a source and visual comparison. The supplied previews are concept matches across formats with their own compositions.

## Save an approved preference

Prefer the current brief and scope. When the user explicitly asks to reuse a choice, create a consent JSON with `confirmed` set to true, the verbatim `consent`, `when`, `preference`, and an `example` path or reference. Run `review.mjs remember BRIEF REVIEW_DIRECTORY PREFERENCES_DIRECTORY CONSENT_JSON`. Check applicable entries with `review.mjs preferences PREFERENCES_DIRECTORY launch|research|business`. An explicitly confirmed user choice can enter the project directory; examples, simulated replies, and delegation stay within their runs.
