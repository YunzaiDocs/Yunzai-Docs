---
title: 关于本站
icon: circle-info
sidebar: false
tag:
  - 关于
  - 致谢
  - 开源社区
---

## 写在前面：本站为何诞生

如果你曾用过 Yunzai-Bot，或许也有过和我相似的经历：

刚入坑的时候，面对 GitHub、Gitee 上散落各处的仓库 README、已经过时的贴吧/博客教程，以及 QQ 群里一闪而过的聊天记录，常常为了一个环境报错、一行配置缩进，或者“为什么这个插件在 TRSS 能跑在 Miao 就报错”而翻遍全网、反复碰壁。

Yunzai 社区一直是一个充满活力与热爱的开源社区，有无数热心的开发者分享了令人惊艳的插件与工具，但长期以来，整个生态一直缺少一份**系统、统一、持续维护的“官方文档”**。

我本身只是一名普通的 **Yunzai 用户**，也是这片开源社区的受益者。搭建这个站点的初衷其实非常简单、也很纯粹：

> **希望能亲手填补 Yunzai 长期缺少官方文档的这份空白，把自己走过的弯路整理成后来人的路标，作为一名普通的用户与社区贡献者，为这个陪伴过我的社区做出一点微薄但长久的贡献。**

哪怕这里的某一页教程、某一条避坑提醒，能帮一位素未谋面的萌新少熬一个夜晚、顺利跑起自己的第一台机器人，或者帮一位刚起步的开发者写出他的第一个插件，这个站点存在的意义就已经实现了。

## 本站定位

- **开源公益社区文档站**：本站完全免费、无商业广告，所有文档源码遵循 **GPL-3.0** 协议公开托管于 [YunzaiDocs/Yunzai-Docs](https://github.com/YunzaiDocs/Yunzai-Docs)。
- **覆盖部署与开发全链路**：面向从零开始的部署用户、刚接触 JavaScript 的萌新，以及进阶插件开发者，提供安装部署、日常运维、插件开发、事件字典、API 速查与 **TRSS-Yunzai / Miao-Yunzai 双框架兼容指南**。
- **持续演进、欢迎共建**：Yunzai 与周边生态一直在更新，个人精力终究有限，如果你在阅读时发现错漏、过时内容，或者有更好的实践经验，非常欢迎通过 Issue 或 Pull Request 一起把这份文档打磨得更好！

```component VPBanner
title: 一起完善 Yunzai 社区文档
content: 每一处错别字修正、每一条排坑补充、每一篇优质示例，都是在为后来者点亮一盏灯。
logo: /logo.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 前往 GitHub 参与贡献
    link: https://github.com/YunzaiDocs/Yunzai-Docs
  - text: 返回首页
    link: /
    type: default
```

## 寻求帮助与社区交流

无论是在部署机器人时卡在某一步，还是编写插件时遇到疑难报错，抑或只是想对文档提出改进建议，都可以通过以下任意方式联系我们与社区交流：

1. **在本页面或对应文档页评论区留言**：本站文档页底部均已接入评论区，你在哪一页遇到疑问，直接滑到当页底部评论即可，方便针对具体章节直接沟通。
2. **在 GitHub 开一个讨论（Discussions）**：适合贴出较长的报错日志、环境信息或代码片段，前往 **[YunzaiDocs/Yunzai-Docs Discussions](https://github.com/YunzaiDocs/Yunzai-Docs/discussions)** 发起讨论，也方便后续遇到相同问题的同学搜索参考。
3. **加入 QQ 交流群**：点击 **[一键加入交流群](https://qm.qq.com/q/HTNoKwqB68)** 或在 QQ 中搜索群号 **`964193559`**，与更多 Yunzai 用户和开发者实时交流。

<div class="vp-card-container">

```component VPCard
title: GitHub Discussions 讨论区
desc: 在 GitHub 仓库开启新的讨论，分享报错日志、问题细节或功能建议。
link: https://github.com/YunzaiDocs/Yunzai-Docs/discussions
```

```component VPCard
title: 加入 QQ 交流群（964193559）
desc: 点击直接加入 Yunzai 文档交流群（群号：964193559），实时问答与技术交流。
link: https://qm.qq.com/q/HTNoKwqB68
```

</div>

::: tip 提问小贴士
为了让大家更快帮你定位问题，求助时建议顺手附上：**使用的框架（TRSS-Yunzai / Miao-Yunzai）、操作系统与 Node.js 版本、以及去除敏感信息后的完整报错日志**，也可以在提问前先查阅 [部署常见问题 FAQ](./get-started/faq.md) 与 [开发排坑指南](./dev/reference/debug-and-faq.md)。
:::

## 技术栈与开源主题

本站得以拥有流畅的阅读体验、实时类型悬浮提示（Twoslash）、交互式流程图（Mermaid）与文件树展示，离不开以下优秀开源项目：

<div class="vp-card-container">

```component VPCard
title: VuePress Theme Hope
desc: 本站采用的开源文档主题，由 Mr.Hope 及社区维护，提供了极佳的排版美学与丰富的 Markdown 增强组件。
link: https://theme-hope.vuejs.press/zh/
```

```component VPCard
title: VuePress v2
desc: 基于 Vue 3 与 Vite 的现代静态站点生成器，为本站提供轻快稳定的构建与访问性能。
link: https://v2.vuepress.vuejs.org/zh/
```

</div>

## 访问域名与多线路托管

为了保证不同地区和网络环境下的读者都能顺畅查阅文档，本站同时部署在 **腾讯云 EdgeOne、Vercel、Netlify** 三个托管平台，提供以下全部官方访问地址：

| 访问地址 | 托管平台 | 线路说明 |
| --- | --- | --- |
| **[www.yunzai-bot.com](https://www.yunzai-bot.com)** <Badge text="主站" type="tip" vertical="middle" /> | 主域名入口 | **首选主域名**，与 [Yunzai-Bot.com](https://yunzai-bot.com) 同源 |
| **[edgeone.yunzai-bot.com](https://edgeone.yunzai-bot.com)** | 腾讯云 EdgeOne | EdgeOne 加速线路，适合国内访问 |
| **[vercel.yunzai-bot.com](https://vercel.yunzai-bot.com)** | Vercel | Vercel 托管线路 |
| **[netlify.yunzai-bot.com](https://netlify.yunzai-bot.com)** | Netlify | Netlify 托管线路 |
| **[yzdoc.trss.me](https://yzdoc.trss.me)** | TRSS 社区域名 | 社区备用访问域名 |

## 域名赞助与特别鸣谢

这个小小的社区文档站能够稳定在线并被大家访问，离不开许多热心伙伴的无私支持：

- 衷心感谢 **[dndss](https://github.com/dndss)** 慷慨赞助提供 **`Yunzai-Bot.com`** 域名，让本站拥有了一个好记、专属且正式的“家”！
- 衷心感谢 **[TimeRainStarSky（时雨◎星空）](https://github.com/TimeRainStarSky)** 维护 TRSS-Yunzai 核心并提供 **`yzdoc.trss.me`** 域名支持！
- 感谢 **[Le-niao](https://gitee.com/Le-niao)**、**[yoimiya-kokomi](https://github.com/yoimiya-kokomi)** 以及所有为 Yunzai 生态默默付出的插件作者与社区伙伴！

### 致谢名单

> 感谢每一位曾为本站提供域名赞助、内容校对、代码提交、建议反馈与宣传分享的朋友（排名不分先后）：

| 名称 | GitHub / 主页 | 贡献 / 致谢说明 |
| --- | --- | --- |
| **dndss** | [github.com/dndss](https://github.com/dndss) | 赞助提供 `Yunzai-Bot.com` 域名及文档内容贡献 |
| **TimeRainStarSky** | [github.com/TimeRainStarSky](https://github.com/TimeRainStarSky) | 提供 `yzdoc.trss.me` 域名及 TRSS-Yunzai 核心维护 |
| **Mr.Hope** | [theme-hope.vuejs.press](https://theme-hope.vuejs.press/zh/) | 开源 `VuePress Theme Hope` 主题 |
<!-- 按下方格式复制新行即可继续添加致谢名单：
| **致谢者名称** | [主页链接](https://github.com/username) | 感谢事项说明 |
-->
