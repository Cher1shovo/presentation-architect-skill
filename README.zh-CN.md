[English](README.md) | [简体中文](README.zh-CN.md)

# Presentation Architect｜智能演示架构师

### 从构想到体验，从生成到精准表达。

**Presentation Architect** 是一个面向技术汇报、研究分享和项目展示的 Codex Skill。它把构想、研究资料和数据转化成可独立放映的交互式 HTML 演示，并保存分镜与已确认的设计决定，让初稿之后的修改有据可依。

[**下载 Skill 安装包（v2.3.7）**](https://github.com/Cher1shovo/presentation-architect-skill/releases/download/v2.3.7/presentation-architect-v2.3.7.zip) · [安装指南](#安装与使用) · [快速入门](QUICKSTART.md) · [MIT 许可证](LICENSE)

## ✨ 核心技术亮点

- 🎯 **精准局部修改。** 对于支持的 HTML 演示，可以只改一个标题、标签或标题出现前的等待时间，保留已选转场与其他页面。原文与预期不匹配时，文字修改会停止。
- 🔒 **设计决策与状态保留。** 在同一对页面上比较两种转场，将确认的效果与时序写入分镜。
- 🎬 **动画与交互编排。** 通过元素运动、逐步揭示和交互操作，让观众看清信息之间的关系。
- 🎞️ **动画参考库与 A/B 工作台。** 在可搜索的动效目录里按效果和使用场景找灵感，再用内置的 HTML 转场在同一对页面上比较表达效果。确认后把效果和时序存入分镜。目录里的外部项目是参考链接，不等于代码已内置。
- 🧠 **结构化内容与视觉架构。** 按受众和演示目标组织页面结构、信息层级与视觉表达。
- 🛠️ **可靠构建与异常恢复。** 在临时目录构建，成功后才交付。补齐缺失素材后可在同一目标位置重试。
- 🔄 **持续迭代与质量验证。** 从已批准的分镜继续修改，检查受影响的页面与相邻页面，并运行回归测试。

## 🧩 核心逻辑与架构

**整理材料 → 建立 JSON 分镜 → 比较并确认方案 → 构建离线 HTML → 从已批准的分镜继续修改**

| 层级 | 技术与职责 |
| --- | --- |
| Skill 工作流 | [SKILL.md](presentation-architect/SKILL.md) 和参考文档指导 Codex 规划与评审。 |
| 演示模型 | JSON 分镜记录页面与元素 ID、布局、素材和转场参数。 |
| 构建与修订 | Node.js 和 JavaScript ES Modules 生成 HTML，校验修改范围。 |
| 浏览器播放 | HTML、CSS 和 JavaScript 负责渲染、转场和键盘翻页，无需服务器。 |

## 安装与使用

1. [下载 Skill 安装包](https://github.com/Cher1shovo/presentation-architect-skill/releases/download/v2.3.7/presentation-architect-v2.3.7.zip)并解压，不用下载 GitHub 的「Source code」压缩包。
2. 将整个 `presentation-architect/` 文件夹复制到项目的 `.agents/skills/` 下。保留 `SKILL.md`、`assets/` 和 `references/`。
3. 确认 `.agents/skills/presentation-architect/SKILL.md` 存在，在 Codex 中打开项目并调用 `$presentation-architect`。随包的 HTML 构建工具使用 Node.js 24。

**第一次可以这样试：** 在确认一份基于分镜的 HTML 演示后，输入：「用 `$presentation-architect`，只把指定页的标题从『旧标题』改为『新标题』，已确认的转场、时序和其他页面都保持原样。」

查看[快速入门](QUICKSTART.md)了解离线构建和测试方法。公开版包含合成测试素材，不附课程课件或实验文件。详见[素材来源说明](ASSET-NOTES.md)。

## 🗺️ 后续更新

我会逐步扩充动画参考库和离线工作台，收录更多实用的开源动效。新增条目会注明可核实的来源与适用场景；确需复用代码时，先核对许可证和署名要求，再验证离线播放。

## 🏗️ 设计理念

生成初稿只是开始。保留演示背后的设计决定，才能在收到反馈后接着改，而不必推倒重来。

## 💡 我们的愿景

**它不只是生成演示文稿，更是在构建思想的表达方式。**
