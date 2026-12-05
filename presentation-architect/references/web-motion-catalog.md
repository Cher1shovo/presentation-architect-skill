# Web motion catalog

Search the catalog by what the animation must communicate. For instance, try **遮罩** for a reveal from a specific place or **文字** when a chapter word itself should carry the move. Each entry links to an upstream reference, a pinned commit and the project's license file. Its adaptation note gives one way to use the technique in a presentation.

```powershell
node assets/motion-lab/catalog.mjs "遮罩" --limit 8
node assets/motion-lab/catalog.mjs --html motion-catalog.html
```

From the source checkout use `motion-lab/catalog.mjs`. Open the generated HTML to filter by direction, project type or playback status. Search accepts names, repository names and terms in the adaptation notes. The catalog itself opens offline.

For a new signature move, choose a small set that offers different ways to express the reveal. Check the actual examples and match the subject, entry point and timing to the slides. Record the pinned file or demo, dependencies and what you will adapt. Use the [motion formula](web-motion-formula.md) to compare both treatments at normal speed. Use the [source review process](research-and-reuse.md) before adopting files or assets.

## Read the evidence

- **已实播** records an observed playback. See the [five detailed examples](web-motion-sources.md) and the catalog's two earlier observations for Repeating Image Transition and JuxtaposeJS.
- **待实播** records a pinned source and checked license. The reference link is an example or official usage page. Where the preferred URL was unavailable during collection, the catalog links to upstream instructions.

## Add a project

Update [motion-catalog.json](../assets/motion-lab/motion-catalog.json). Check the canonical repository and its license at the pinned commit. Add one entry per upstream project. Describe how one of its techniques fits an actual slide transition, gesture or visual explanation. Update playback status and the observation when you test the example. Rebuild the HTML and search for the new entry.
