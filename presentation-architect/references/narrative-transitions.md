# Narrative transitions and saved revisions

Design the cover, key pair and evidence slide together when they share a visual idea. Start with what should become clear during the turn. Identify the subject audiences can follow, what expression changes and where the eye should land. Compare two real endpoints without playback. Each frame should still communicate its own view.

For a new key turn, do the two searches and record both the runnable visual reference and the pinned implementation. Compare the same pair and timing in two playable treatments. If a user decision materially changes the result, put the A/B in front of them with an observed recommendation. Accept a choice, a condition or delegation through [design conversation](design-conversation.md). Keep routine turns quiet and allocate reading time for the strongest landing.

## Shared storyboard

Use `assets/expert/briefs/visibility.json` for a five-slide instance and `assets/expert/briefs/threshold.json` for a different scene. `layout: "scene"` uses a 1600 × 900 artboard. Store image files in `media`, and give each page an image asset, a visible frame and image placement in the artboard. Store the title box, text, diagram shapes and speaker cues on the page. Keep the same actor IDs and an image-relative `scene.anchor` on adjacent slides where the viewer should follow that subject. `scene.revealOrigin` identifies an artboard-relative origin for a local reveal.

The destination page stores the approved `motion.webEffect`, native `motion.kind`, travel time, title delay and title fade. A researched selection stores its upstream links, revisions, license information, adapted behavior and anchor ID in `motion.research`. Native PowerPoint pairs the same editable images and shapes by name for Morph.

Keep each revision output and its sibling `media` folder. Open another review against that version's `effective-brief.json`. Declare the precise page or adjacent transition. For a timing adjustment, supply only the requested timing fields. The next process reads the prior effect and builds both replays from the incoming and revised versions. Start fresh research when choosing a new behavior. Existing legacy `--web scenes.json` projects still use their image configuration.

## Build the HTML show

From the extracted skill root, use Node.js to build the offline HTML. A shared-scene storyboard defaults to HTML when called without the native Python path. The complete case also runs the prescribed A selection, simulated page edit and cold-chain transfer.

```powershell
node assets/expert/workflow.mjs assets/expert/briefs/visibility.json ./web-show
node assets/expert/narrative-case.mjs ./replay
```

Open `web-show/show.html` or `replay/timing/after.html` directly. The full show has a **开始放映** button and an **F** shortcut. Use the arrow keys to move in either direction or click the stage to advance. Press **Esc** to return to the controls. In the lab, open `trial/options.html` for the two treatments, `timing/compare.html` for the title timing, or `transfer/options.html` for a change of subject. Page options produce separate `options/A/show.html` and `options/B/show.html` that open on the page up for review.

## Export PowerPoint on request

Install the locked Node dependencies when exporting PowerPoint. Pass the Python executable for native saving and rendering. The workflow also accepts `--format pptx` for the editable deck and `--format both` for both formats. A draft PPTX is a structural candidate where desktop PowerPoint is unavailable. See [Windows build](windows-build.md) for setup.

```powershell
Push-Location assets/demo
npm ci
Pop-Location
node assets/expert/narrative-case.mjs ./replay-native C:/path/to/venv/Scripts/python.exe
python assets/expert/narrative-native-check.py ./replay-native ./native-structure.json
```

The combined case writes the native deck to `timing/after/final.pptx`.

## Verify the show with the speaker

Write the words that trigger the turn and any staged silence in the storyboard. For the AI–V2X case, press Next after “驾驶员此时看不到行人”. During the motion let the audience follow the same ring and find the new sightline. Start the next explanation after that reveal, and pause for at least two seconds after the title before leaving the slide.

Play slides 2–5 in the browser at the target viewing size. Capture motion as well as the final slide. Record what moved through the middle, when the incoming heading became visible and how long the audience could read. Check returning from fullscreen and continuing from the same slide. When delivering PowerPoint, retain the cue in the speaker notes and test the native Morph and title fade on their own. Label scripted tests, design self-review and any independent audience observation with their actual provenance.
