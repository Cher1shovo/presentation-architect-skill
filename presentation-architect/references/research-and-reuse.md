# Research and reuse

## Search before locking the design or adding a dependency

Turn each unresolved choice into a research question. For example, ask “How can an audience follow three stages of a process on one canvas?” or “Which tools can produce editable connectors for desktop PowerPoint?” Name the target format, runtime, editability needs, and expected behavior. Use generic wording in public searches when the brief contains confidential material.

Start with the most relevant tracks:

| Need | Where and how to search | What to record |
| --- | --- | --- |
| Art direction or layout | Look for original decks, recorded presentations, and studio case studies. Search by communication task and composition, such as `product launch keynote diagram reveal` or `科学汇报 结论先行 数据对比 排版`. Open the original deck or video. | Page or timestamp, what directs attention, and what can transfer to this brief. |
| Motion or interaction | Look for original playback examples and the target application's documentation. Search by action and format, such as `PowerPoint Morph stable object name` or `reveal.js staged diagram reveal`. | The cue, what stays anchored, what moves, the effect on comprehension, and the formats that can reproduce it. |
| Reusable implementation | Look for a maintainer's repository, tagged release, package registry entry, and a small example using the needed API. Include platform and format in the query. | Exact version or commit, relevant paths, license, dependencies, and evidence that the implementation fits the target. |

Compare a small number of distinct candidates when the choice matters. Search results, galleries, and forks can help discover sources. Verify the claim or pattern against the original source. Stop when there is enough evidence to choose a direction and resume building. If browsing is unavailable, use the supplied material, local references, and available tools, and record which assumptions remain unverified.

## Decide what to borrow and what to reuse

- **Use a visual reference as a design pattern.** Identify the useful relationship, such as a fixed context that makes a moving object easy to follow. Recompose it using the user's subject. For actual images, icons, fonts, templates, or other material, check the terms for the specific asset and preserve the required credit.
- **Use code only after checking the exact source.** Inspect the tagged release or commit, the license that applies to the files, applicable notices, and important dependencies. A public repository or demo is a discovery source. Reuse permission comes from the applicable license. If permission or compatibility is unclear, choose a clearly licensed alternative or implement the idea independently. Keep code and asset licenses separate.
- **Choose a small integration.** Prefer a supported API or an existing compatible dependency. Check target OS, host application, runtime, output editability, and project constraints. Review external code and its execution or installation steps before running it. Pin the version or commit and keep required notices with distributed code. Verify the imported behavior in a small representative case before integrating it widely.

## Apply the finding to the requested format

Suppose the brief needs an editable PowerPoint diagram with one element that moves between scenes. Search both the design pattern and the output capability. [reveal.js Auto-Animate](https://revealjs.com/auto-animate/) demonstrates how stable object identity supports the web effect. For PowerPoint, [Microsoft's Morph guide](https://support.microsoft.com/en-gb/powerpoint/morph-transition-tips-and-tricks) documents a native matching convention, and [PptxGenJS interactive demos](https://gitbrent.github.io/PptxGenJS/demo/browser/) show editable slide objects. If using the PptxGenJS release from this project, check the [v4.0.1 license](https://github.com/gitbrent/PptxGenJS/blob/v4.0.1/LICENSE), then test the moving object in the final desktop slideshow. For a web deck, evaluate the release of reveal.js relevant to that deck and test its actual browser playback. Carry the design pattern between formats and use an implementation that runs in the chosen format.

Keep a short project record of the sources that shaped the output or supplied code and assets. Include source URL and location, the decision it informed, what was reused or independently built, version and license where applicable, and what was verified. Keep source links close to factual claims, and place notices where the license requires them. [GitHub licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) · [SPDX license list](https://spdx.org/licenses/)
