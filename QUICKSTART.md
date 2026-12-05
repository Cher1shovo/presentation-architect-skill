# Quickstart | 快速入门

Run these commands from the repository root with Node.js 24. No npm install is required for this HTML smoke test.

使用 Node.js 24，在仓库根目录执行以下命令。这个 HTML 流程不需要先执行 npm install。

```sh
node presentation-architect/assets/motion-lab/build.mjs lab presentation-architect/assets/motion-lab/scenes.json output/ab.html
node presentation-architect/assets/motion-lab/build.mjs deck presentation-architect/assets/motion-lab/scenes.json output/show.html
```

Open `output/ab.html` to compare transitions and `output/show.html` to play the deck offline. Use the controls or arrow keys.

打开 `output/ab.html` 对比两种转场，打开 `output/show.html` 离线放映。可以用页面控件或方向键。

## Regression tests | 回归测试

```sh
cd presentation-architect/assets/expert
node --test core.test.mjs motion-review.test.mjs retime-title.test.mjs review.test.mjs revise-text.test.mjs
```

Start any scoped edit from the approved storyboard, not the generated HTML. See [text revision](presentation-architect/references/scoped-text-revision.md) and [title timing](presentation-architect/references/scoped-title-timing.md).

局部修改从已批准的分镜开始，不直接改生成的 HTML。参见[文字修改](presentation-architect/references/scoped-text-revision.md)与[标题时序](presentation-architect/references/scoped-title-timing.md)。
