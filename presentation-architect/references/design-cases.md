# 演示设计案例与迁移规则

记录于 2026-11-15。项目用这些案例研究页面结构和运动行为。复用边界适用于对应来源，第三方图片须单独核验授权。

| 案例与出处 | 权利与使用方式 | 观察和可迁移模式 | 在本项目的应用 |
| --- | --- | --- | --- |
| [Apple WWDC24 Keynote](https://developer.apple.com/videos/play/wwdc2024/101/) · Apple Developer 的官方章节和演讲 | Apple 内容，未查到开放复用许可；仅引用链接，未分发视频、截图、商标或页面 | 按产品和主题切换章节，在进入细节之前用上位概念定锚。迁移时每页在标题处先给一句中心判断，让画面承担一个主要任务。 | 封面建立“遮挡后的风险”，之后用风险出现、识别、传递推动叙事。 |
| [Microsoft Morph 演示](https://support.microsoft.com/en-gb/powerpoint/training/use-the-morph-transition-in-powerpoint) · 官方行星示例与设置 | Microsoft 文档及演示素材，未查到可随本项目分发的素材许可；只引用并重做图形 | 同一物体跨页移动会保留读者的空间参照。固定不参与变化的场景，给跨页对象配对，转场时只推进一个因果环节。 | 第 2 至 4 页固定路口视角，`!!RiskSignalCore` 和外环在三个位置之间移动。 |
| [reveal.js Auto-Animate](https://revealjs.com/auto-animate/) · 官方交互演示与 API | [reveal.js 代码采用 MIT](https://github.com/hakimel/reveal.js/blob/master/LICENSE)。未复制网站素材或代码。 | 用显式标识配对跨场景对象，把同一区段的运动和新区段的开始区分开。 | 先验证 PowerPoint 的稳定对象名。以后可把通用对象 ID 映射到网页端的 `data-id`。 |
| [USDOT V2X 部署计划](https://www.its.dot.gov/research_areas/emerging_tech/pdf/Accelerate_V2X_Deployment_final.pdf) · 交通场景事实背景 | 仅引用文档信息。封面照片标明 iStock；原图和第三方内容不随项目打包。 | 先说明车辆、基础设施等节点间的信息传递，再设计可测的验证方案。 | 资料用于约束概念，路口、消息字段和试点指标为示意设计。没有使用案例中的效益数值。 |

## 原型中的资产

- `assets/intersection.svg` 是本项目原创路口示意图。交付包同时提供 SVG 源和嵌入 PowerPoint 的 PNG 派生图，供本项目修改和复用。没有第三方图库资产。
- 车辆、行人标记、线条、路侧单元和提示均为原生对象。导出的 PNG 和 PDF 是静态发布材料。没有在包里分发字体文件。
- 依赖只声明版本和官方下载来源。PptxGenJS 为 [MIT](https://github.com/gitbrent/PptxGenJS/blob/master/LICENSE)，TypeScript 为 [Apache-2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt)，pywin32 的许可声明与发布文件参见 [PyPI 项目页](https://pypi.org/project/pywin32/311/)。随依赖安装的第三方包各自保留许可证。

## 续写案例

增加案例时记录原始出处、具体页码或时间点、权利状态、可独立重做的模式、适用条件，以及迁移后可复测的行为。若授权未知，只记录研究结论和链接。
