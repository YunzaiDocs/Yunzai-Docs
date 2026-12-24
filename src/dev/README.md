---
title: 插件开发总览
icon: code
order: 0
tag:
  - 插件开发
  - TRSS-Yunzai
  - Miao-Yunzai
---

欢迎来到 **Yunzai-Bot 插件开发文档**！

Yunzai 拥有简洁直观的插件体系：只需一个 JavaScript / TypeScript 文件，就能为你的机器人增加指令响应、定时播报、图片渲染、多轮对话、跨插件协作甚至自定义平台适配器等丰富能力。

无论你是**刚接触编程的萌新**、**熟悉 JS/TS 的常规开发者**，还是**需要维护与迁移旧插件的进阶开发者**，都可以按需找到最适合自己的学习路线。

```component VPBanner
title: 5 分钟写出你的第一个 Yunzai 插件
content: 无需复杂脚手架，跟着指南快速体验命令匹配、富文本消息、通知监听与多轮交互。
logo: /assets/image/logo/js.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 立即快速上手
    link: ./guide/quick-start.md
  - text: 配置开发环境与类型提示
    link: ./guide/env.md
    type: default
```

## 关于 Miao-Yunzai 与 TRSS-Yunzai 的兼容性声明

::: caution 开发者必读：双框架差异预警
当前 Yunzai 社区存在两套主流核心实现：

- **[TRSS-Yunzai](https://github.com/TimeRainStarSky/Yunzai)**：多账号、多协议适配器架构，全局 `Bot` 为多账号管理器代理，内置 HTTP / WebSocket 服务与丰富的 `Bot.*` 工具扩展。
- **[Miao-Yunzai](https://github.com/yoimiya-kokomi/Miao-Yunzai)**：单 QQ（ICQQ）核心架构，全局 `Bot` 为 `icqq.Client` 实例，强依赖 `miao-plugin` 并提供 `#yunzai` 导入别名。

两者虽然保留了大量一致的插件基础接口，但在 **定时任务写法、权限校验、`e.reply` 撤回行为、全局 `Bot` API、配置读取、`#yunzai` 别名与消息段扩展** 上存在显著差异。若不注意，很容易在不知情的情况下写出仅在单边运行、另一边直接报错或静默失效的插件！
:::

为帮助你在写代码时第一时间避坑，本文档在**每个存在差异的章节与 API 处**都会使用统一徽章与警示框明确标注：

| 徽章标记 | 含义说明 |
| --- | --- |
| <Badge text="双框架通用" type="tip" vertical="middle" /> | TRSS-Yunzai 与 Miao-Yunzai 行为一致，可放心在双框架使用 |
| <Badge text="存在差异" type="warning" vertical="middle" /> | 双框架均提供该能力，但参数、返回值或边界行为不同，**请务必查看差异提示** |
| <Badge text="高危易坑" type="danger" vertical="middle" /> | 极易导致静默失效或运行时崩溃的典型陷阱，附有安全兼容方案 |
| <Badge text="TRSS 专有" type="info" vertical="middle" /> | 仅 TRSS-Yunzai 支持的特性或 API，在 Miao-Yunzai 中不可直接调用 |
| <Badge text="Miao 专有" type="important" vertical="middle" /> | 仅 Miao-Yunzai 支持的特性或别名，在 TRSS-Yunzai 中不可直接调用 |

> 想要一次性查阅全部差异对比、兼容封装与迁移清单？可直接跳转至 [Miao 与 TRSS 差异全景及迁移指南](./reference/compat.md)。

## 按你的水平选择学习路线

<div class="vp-card-container">

```component VPCard
title: 萌新 / 小白入门路线
desc: 零基础也能学会！从配置 VS Code 与智能类型提示开始，5 分钟跑通首个插件，再跟着实战教程做出完整功能。
logo: /assets/image/logo/js.png
link: ./guide/env.md
```

```component VPCard
title: 常规插件开发主线
desc: 系统掌握插件目录规范、加载机制、命令规则、事件消息段、多轮上下文、定时任务、配置持久化与图片渲染。
logo: /logo.png
link: ./core/plugin-and-rule.md
```

```component VPCard
title: 进阶开发与生态集成
desc: 深入 Handler 跨插件协作、锅巴 Web 可视化配置、TypeScript 完整工程化，以及 TRSS 多账号与适配器开发。
logo: /logo.png
link: ./advanced/
```

```component VPCard
title: 双框架兼容与 API 速查
desc: 查阅全局对象 API、TRSS-Yunzai-Types 类型指南、Miao 与 TRSS 差异排雷表、双向迁移检查清单及调试排坑。
logo: /logo.png
link: ./reference/compat.md
```

</div>

## 文档章节总览

| 分组 | 核心内容 | 适合读者 |
| --- | --- | --- |
| **[入门指南](./guide/)** | 开发环境与类型提示、5 分钟快速上手、从零构建完整插件（CookBook） | 萌新 / 小白 / 首次接触 Yunzai |
| **[规范与工程](./basics/)** | 插件目录结构、加载生命周期与热更新、`package.json` 与依赖、开发规范与 GPL-3.0 协议 | 所有插件开发者 |
| **[核心功能](./core/)** | 插件基类与规则权限、事件对象与消息段、通知请求监听、上下文多轮对话、定时任务 | 所有插件开发者 |
| **[进阶与生态](./advanced/)** | 配置与数据存储、HTML 渲染与截图、Handler 协作、锅巴 Web 配置、TRSS 服务与适配器 | 中高级开发者 |
| **[兼容与参考](./reference/)** | 全局对象速查、TypeScript 类型指南、Miao/TRSS 差异全景与迁移、调试与排坑 | 查询与维护参考 |
| **[事件信息](/event/)** / **[API 参考](/api/)** | 事件基类/消息/通知/请求完整字段表，以及 Globals / Bot / Plugin / Segment / Runtime / Guoba API 速查 | 随手查阅工具书 |

## 前置准备 <Badge text="非必需但推荐" type="note" vertical="middle" />

为了获得顺畅的开发体验，建议先准备好以下基础条件：

1. **了解基础 JavaScript 语法**：变量、函数、`async / await` 异步语法与 ES Module（`import / export`）。完全零基础可先速览 [MDN JavaScript 指南](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide) 或 [七天学会 NodeJS](https://nqdeng.github.io/7-days-nodejs/)。
2. **准备趁手的代码编辑器**：强烈推荐使用 [Visual Studio Code](https://code.visualstudio.com/)，配合 `@kaguyajs/trss-yunzai-types` 可获得近乎满血的代码补全与悬浮类型提示。
3. **本地可运行的 Yunzai 环境**：已在本地电脑或服务器部署好 TRSS-Yunzai 或 Miao-Yunzai（尚未安装请先查看 [快速上手 / 安装项目](../get-started/install.md)）。

## 相关开源仓库参考

<div class="vp-card-container">

```component VPCard
title: TRSS-Yunzai
desc: 多账号、多协议适配器架构的 Yunzai 核心仓库（TimeRainStarSky/Yunzai）
link: https://github.com/TimeRainStarSky/Yunzai
```

```component VPCard
title: Miao-Yunzai
desc: 经典 ICQQ 架构的 Miao-Yunzai 核心仓库（yoimiya-kokomi/Miao-Yunzai）
link: https://github.com/yoimiya-kokomi/Miao-Yunzai
```

```component VPCard
title: TRSS-Yunzai-Types
desc: 为 Yunzai 全局对象与插件提供 TypeScript / JSDoc 类型定义（KaguyaJs/TRSS-Yunzai-Types）
link: https://github.com/KaguyaJs/TRSS-Yunzai-Types
```

```component VPCard
title: Guoba-Plugin
desc: 锅巴插件，为 Yunzai 插件提供 Web 可视化后台管理与配置表单支持
link: https://github.com/guoba-yunzai/guoba-plugin
```

</div>

## 寻求帮助与技术交流

开发插件过程中如果遇到 API 疑问、兼容性问题或文档错漏，欢迎通过以下渠道交流反馈：

- **页面评论区**：在本项目任意文档页最下方评论区直接留言交流。
- **GitHub 讨论区**：前往 **[YunzaiDocs/Yunzai-Docs Discussions](https://github.com/YunzaiDocs/Yunzai-Docs/discussions)** 开一个讨论，方便贴出代码片段与报错堆栈。
- **QQ 交流群**：**[点击加入交流群](https://qm.qq.com/q/HTNoKwqB68)**（群号：**`964193559`**）。
