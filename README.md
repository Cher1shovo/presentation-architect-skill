[English](README.md) | [简体中文](README.zh-CN.md)

# Presentation Architect

### From Ideas to Experiences. From Generation to Precision.

**Presentation Architect** is a Codex skill that turns ideas, research, and data into standalone, interactive HTML presentations. Built for technical briefings, academic talks, and project showcases, it keeps the storyboard and approved design decisions so you can refine the work after the first draft.

[**Download the Skill ZIP (v2.3.7)**](https://github.com/Cher1shovo/presentation-architect-skill/releases/download/v2.3.7/presentation-architect-v2.3.7.zip) · [Installation](#installation-and-use) · [Quickstart](QUICKSTART.md) · [MIT License](LICENSE)

## ✨ Core Technical Highlights

- 🎯 **Precision Editing.** In supported HTML decks, revise a single title, label, or title delay while preserving the chosen transition and unrelated slides. Text edits stop if the expected original wording does not match.
- 🔒 **Design State Preservation.** Compare two transitions on the same slide pair and save the approved effect and timing in the storyboard.
- 🎬 **Motion & Interaction Orchestration.** Use movement, staged reveals, and interactive controls to show relationships and guide the pace of the story.
- 🎞️ **Motion Library & A/B Workbench.** Browse a searchable catalog of motion references by effect and use case. Try the bundled HTML transitions on the same slide pair, compare how well they reveal the content, and save the approved treatment in the storyboard. Catalog entries point to upstream projects; they are not bundled implementations.
- 🧠 **Content & Visual Architecture.** Plan slide structure, information hierarchy, and visual treatment around the audience and presentation goal.
- 🛠️ **Reliable Build & Recovery.** Build in a temporary directory and deliver only after success. Fix a missing asset and retry without a partial build blocking the output path.
- 🔄 **Iterative Refinement & Validation.** Start from the approved storyboard, inspect the affected and neighboring slides, and run the regression suite.

## 🧩 Workflow & Architecture

**Source material → JSON storyboard → compare and approve → build offline HTML → revise from the approved storyboard**

| Layer | Technology and role |
| --- | --- |
| Skill workflow | [SKILL.md](presentation-architect/SKILL.md) and references guide Codex through planning and review. |
| Presentation model | A JSON storyboard records slide and element IDs, layouts, assets, and transitions. |
| Build and revision | Node.js and JavaScript ES modules generate HTML and check the revision scope. |
| Browser playback | HTML, CSS, and JavaScript render slides, transitions, and keyboard navigation without a server. |

## Installation and Use

1. [Download the Skill ZIP](https://github.com/Cher1shovo/presentation-architect-skill/releases/download/v2.3.7/presentation-architect-v2.3.7.zip) and extract it. You do not need GitHub’s “Source code” archive.
2. Copy the entire `presentation-architect/` folder into your project's `.agents/skills/` directory. Keep `SKILL.md`, `assets/`, and `references/` together.
3. Check that `.agents/skills/presentation-architect/SKILL.md` exists, then open the project in Codex and invoke `$presentation-architect`. The bundled HTML build tools use Node.js 24.

**First try:** After approving a storyboard-based HTML deck, ask: “Use `$presentation-architect` to change only the specified slide title from ‘[old title]’ to ‘[new title]’. Keep the approved transition, timing, and all other slides unchanged.”

See the [quickstart](QUICKSTART.md) for an offline build and tests. The public edition includes synthetic fixtures, not course slides or experiment files. See [asset provenance](ASSET-NOTES.md).

## 🗺️ Roadmap

I plan to expand the motion catalog and offline workbench with more useful open-source techniques. New entries should have a verifiable source and a clear use case. A reference becomes a bundled implementation only after its license and attribution requirements are checked and offline playback is verified.

## 🏗️ Design Philosophy

An AI-generated first draft should be the start of the work, not the only version you can control. Keep the decisions behind the deck so feedback can improve it without starting over.

## 💡 Our Vision

**It doesn't just generate presentations. It architects how ideas are communicated.**
