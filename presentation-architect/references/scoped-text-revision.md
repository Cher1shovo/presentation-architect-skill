# Scoped HTML text edits

Use this shortcut after approval when the user gives one replacement for a slide title or text label in a shared-scene HTML deck. Start from the last approved `effective-brief.json`, not the original brief, an exported HTML file, or an unapproved variant. Do not reopen the motion choice.

1. Find the slide's `id` in `pages`. For a label, also find its `id` in that slide's `scene.labels`. Copy the exact current text to `before` and put only the agreed replacement in `after`. Do not infer the intended label when several match.
2. Save the edit as a UTF-8 JSON file. The title form is `{"page":"verify","element":"title","before":"Old title","after":"New title"}`. For a label, use `"element":"label"` and add `"label":"caption"` (replace both example IDs with the saved IDs). Do not add layout, data, or motion fields.
3. Run `node assets/expert/revise-text.mjs approved/effective-brief.json edit.json out/text-revision` with a new output path.
4. Compare `before.html` and `after.html` at audience size around the edited slide. Check that the new wording fits the existing text box and does not obscure evidence. The script makes no layout changes and does not test native PowerPoint. If text does not fit, propose wording or request approval for layout changes rather than auto-resizing.

The command stops if the original text differs, the target is absent, the replacement is blank or unchanged, or the brief is not a shared-scene deck. On a failed build, the original and destination stay unmodified; after fixing the cause, retry the same new path. On success, `text-report.json` records the exact edit, and `effective-brief.json` with its `media/` subfolder is the starting point for the next round. Keep them together.

If the user requests several changes, change one approved element at a time from each accepted result, or use the normal design review process. If they ask to revise underlying data, structure, layout, transition, or a legacy/native export, do not use this shortcut.
