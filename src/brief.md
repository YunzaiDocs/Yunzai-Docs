---
title: 项目简介
icon: book
sidebar: false
tag:
  - Yunzai-Bot
  - 项目简介
  - TRSS-Yunzai
  - Miao-Yunzai
---

**Yunzai-Bot（云崽）** 是一款基于 **Node.js** 的开源多功能聊天机器人框架。

它最初诞生于原神（Genshin Impact）玩家社群，用于查询游戏角色面板、抽卡记录与日常体力；随着社区持续演进与架构重构，如今的 Yunzai 已经成长为一个**支持多平台接入、拥有海量插件生态、兼具高颜值图片渲染与 Web 可视化管理**的通用聊天机器人体系。

```component VPBanner
title: 开源、免费、高度可扩展的聊天机器人生态
content: 无论是为群友搭建全能助手，还是用 JavaScript 快速开发专属机器人插件，Yunzai 都能助你几分钟上手。
logo: /logo.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 开始部署安装
    link: ./get-started/
  - text: 学习插件开发
    link: ./dev/
    type: default
```

## 一、核心特性

<div class="vp-card-container">

```component VPCard
title: 丰富的插件生态
desc: 支持零门槛单 JS 热更新脚本与完整插件包，社区覆盖游戏查询、群管风控、AI 对话、娱乐互动与工具推送。
link: ./get-started/plugins.md
```

```component VPCard
title: 多平台与多账号架构
desc: TRSS-Yunzai 原生支持 OneBot v11、QQBot、微信、Telegram、Discord、KOOK 等多协议与多账号同时在线。
link: ./get-started/platform.md
```

```component VPCard
title: 高颜值 HTML 图片渲染
desc: 内置模板引擎与 Puppeteer / Shotium 浏览器截图链路，将枯燥文字转化为精致直观的数据卡片与菜单。
link: ./dev/advanced/render.md
```

```component VPCard
title: Web 后台与便捷运维
desc: 配合锅巴插件（Guoba-Plugin）网页改配置，结合一键脚本、Docker 与 PM2 实现轻松部署和自动更新。
link: ./get-started/config.md
```

</div>

## 二、工作原理一览

Yunzai 采用清晰的**「协议接入层 ⇄ 核心调度层 ⇄ 插件与生态层」**三层协作架构，让功能插件无需关心底层聊天平台细节：

```mermaid
flowchart LR
    subgraph Platform["聊天平台与协议端"]
        direction TB
        P1["QQ（OneBot v11 / QQBot / ICQQ）"]
        P2["微信 / Telegram / Discord / KOOK"]
        P3["终端标准输入（stdin）"]
    end

    subgraph Core["Yunzai 核心引擎"]
        direction TB
        C1["事件分发 & 权限 / 冷却过滤"]
        C2["Valkey / Redis 数据与配置系统"]
        C3["HTML 模板与浏览器截图渲染器"]
    end

    subgraph Eco["插件与管理生态"]
        direction TB
        E1["内置系统插件（更新 / 状态 / 群管）"]
        E2["海量社区插件（游戏 / AI / 娱乐 / 工具）"]
        E3["锅巴 Web 可视化管理后台"]
    end

    Platform <--> Core <--> Eco
```

## 三、常见应用场景

- **🎮 游戏社群助手**：查询原神、崩坏：星穹铁道、绝区零等游戏角色面板、深渊战绩、抽卡分析与实时体力提醒。
- **🛡️ 智能群聊管理**：新人入群欢迎、入群口令自动审批、违禁词拦截与撤回、定时公告、群成员活跃统计。
- **🤖 AI 对话与资讯推送**：接入大语言模型实现群聊智能问答，定时抓取新闻早报、番剧/直播开播提醒与网页解析。
- **🛠️ 个人效率与二次开发**：基于现代 JavaScript（ESM）编写，几行代码即可扩展新指令，非常适合编程萌新练手与开发者定制私有工具。

## 四、版本演进与主流分支

Yunzai 发展至今经历了从原版 v3 到社区两大分支的演进：

```mermaid
flowchart LR
    V3["Yunzai-Bot v3 原版<br/>(Le-niao · 已归档停更)"] --> MIAO["Miao-Yunzai<br/>(yoimiya-kokomi · 单 QQ ICQQ 核心)"]
    MIAO --> TRSS["TRSS-Yunzai<br/>(TimeRainStarSky · 多账号多协议架构)"]
```

| 分支名称 | 维护状态 | 架构特点 | 适合人群 |
| --- | --- | --- | --- |
| **Yunzai-Bot v3（原版）** | <Badge text="已停更" type="note" /> | 最早期的经典版本（依赖已停更的 oicq） | 仅作历史参考，**不建议新部署** |
| **Miao-Yunzai** | <Badge text="低频维护" type="important" /> | 内置 ICQQ 登录单个 QQ，强依赖 `miao-plugin` | 已有稳定 ICQQ 签名服务、习惯旧版结构的玩家 |
| **TRSS-Yunzai** | <Badge text="活跃维护" type="tip" /> | 多账号多协议解耦架构，支持 OneBot v11（NapCat / LLOneBot）与多平台适配器 | **绝大多数新部署用户与跨平台多账号玩家（推荐）** |

> 想更深入了解两套分支的差异与选型建议？请阅读 [喵崽（Miao-Yunzai）与 TRSS-Yunzai 深度对比](./guide/fork.md)。

## 五、开源协议与使用须知

::: important GPL-3.0 开源免费声明
1. Yunzai-Bot 及主流分支均遵循 **GNU GPL-3.0** 开源协议，**项目完全免费，严禁任何形式的商业倒卖**。
2. 本项目**仅供学习交流与技术研究使用**，严禁将其用于广告轰炸、黑灰产或任何违反法律法规及平台服务条款的行为。
3. 基于 Yunzai 进程内加载的常规插件亦应遵守 GPL-3.0 开源规范（详见 [开发规范与开源协议](./dev/basics/standard.md#二、插件许可要求-gpl-3-0)）。
:::

## 六、接下来做什么？

<div class="vp-card-container">

```component VPCard
title: 我想部署一台自己的机器人
desc: 跟着「快速上手」完成环境准备、一键/手动安装、平台接入与插件管理。
link: ./get-started/
```

```component VPCard
title: 我想学习编写自己的插件
desc: 面向萌新与进阶开发者的全新开发教程，含 VS Code 类型提示、实战教程与双框架避坑指南。
link: ./dev/
```

```component VPCard
title: 查阅事件字段与 API 字典
desc: 精简清晰的事件信息表与 Globals / Bot / Plugin / Segment / Guoba API 速查。
link: ./api/
```

```component VPCard
title: 查看 Miao 与 TRSS 分支对比
desc: 全面对比两套主流分支的定位、协议生态、运维体验与选型建议。
link: ./guide/fork.md
```

</div>
