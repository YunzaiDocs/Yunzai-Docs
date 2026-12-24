---
title: 快速上手
icon: signs-post
order: 0
tag:
  - 快速上手
  - 安装教程
  - Yunzai-Bot
---

欢迎使用 **Yunzai-Bot**！本指南将带你从零开始完成 **环境准备 → 下载安装 → 启动运行 → 基础配置 → 接入聊天平台 → 安装插件** 的完整部署流程。

```component VPBanner
title: 想省事？先看看一键安装方式！
content: Linux / macOS / Termux 用户推荐使用 TRSS Script 一条龙安装；Windows 用户可使用官方安装程序或按本指南手动部署。
logo: /logo.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 立即安装项目
    link: ./install.md
  - text: 准备运行环境
    link: ./prepare.md
    type: default
```

## 一、部署全流程一览

无论选择哪种安装方式，完整跑通一个 Yunzai 机器人只需以下 6 步：

```mermaid
flowchart LR
    S1["1. 选版本<br/>TRSS / Miao"] --> S2["2. 装环境<br/>Node / Valkey / Git"]
    S2 --> S3["3. 下项目<br/>脚本 / Docker / 手动"]
    S3 --> S4["4. 启项目<br/>前台调试或 PM2 守护"]
    S4 --> S5["5. 接平台<br/>OneBot / 适配器 / ICQQ"]
    S5 --> S6["6. 装插件<br/>锅巴 / 各类社区插件"]
```

## 二、先做选择：TRSS-Yunzai 还是 Miao-Yunzai？

开始部署前，先根据自己的使用场景选择合适的核心版本：

| 对比维度 | TRSS-Yunzai <Badge text="主流推荐" type="tip" vertical="middle" /> | Miao-Yunzai <Badge text="经典分支" type="important" vertical="middle" /> |
| --- | --- | --- |
| **定位与架构** | 多账号、多协议适配器架构，持续高频维护 | 单 QQ（ICQQ）架构，低频维护，贴近原版 Yunzai 结构 |
| **支持平台** | OneBot v11（NapCat / LLOneBot / Lagrange）、QQBot、微信、Telegram、Discord、KOOK、频道、标准输入等 | 主要依赖 ICQQ 登录 QQ（需自备可用的签名 API） |
| **必装依赖插件** | 无强制依赖（`genshin` / `miao-plugin` / `TRSS-Plugin` 均可选） | **必须安装 `miao-plugin`** 才能正常启动 |
| **首次启动体验** | 启动后无登录弹窗，直接在终端标准输入交互，再接入外部协议端 | 启动后进入交互式 QQ 账密与滑块登录引导 |
| **适合人群** | **绝大多数新用户**、需要接入 NapCat/LLOneBot、多账号或跨平台用户 | 熟悉旧版 Miao 生态、已有稳定 ICQQ 签名服务的老玩家 |

::: tip 一句话选型建议
- **绝大多数萌新与新部署用户**：直接选择 **TRSS-Yunzai**（搭配 OneBot v11 协议端如 NapCatQQ / LLOneBot 或官方 QQBot，稳定省心且无需折腾 ICQQ 签名）。
- **只需要传统 ICQQ 单号且已有稳定签名**：可以选择 **Miao-Yunzai**。
:::

## 三、教程章节导航

<div class="vp-card-container">

```component VPCard
title: 1. 准备运行环境
desc: 硬件要求，以及 Windows / Linux / macOS / Android 下的 Node.js、Valkey/Redis、浏览器、pnpm 与 Git 安装。
link: ./prepare.md
```

```component VPCard
title: 2. 安装项目
desc: 涵盖一键脚本、Windows 官方安装器、Docker 容器与手动 Git 克隆四种安装方式，附多镜像源命令。
link: ./install.md
```

```component VPCard
title: 3. 启动与常用命令
desc: 前台调试、PM2 后台守护、开机自启，以及常用内置机器人管理指令速查。
link: ./command.md
```

```component VPCard
title: 4. 项目目录结构
desc: 交互式文件树拆解 Yunzai 根目录各文件夹职责，快速找到日志、配置、数据与插件位置。
link: ./structure.md
```

```component VPCard
title: 5. 基础配置与锅巴后台
desc: 理解默认配置与用户配置目录，学习用锅巴 Web 面板可视化修改设置或手动编辑 YAML。
link: ./config.md
```

```component VPCard
title: 6. 接入聊天平台
desc: 连接 OneBot v11（NapCat / LLOneBot / Lagrange）、官方适配器或 Miao ICQQ，完成账号上线与主人绑定。
link: ./platform.md
```

```component VPCard
title: 7. 插件安装与管理
desc: 了解插件包与单 JS 插件的区别、正确安装依赖的方法、一键更新与防倒卖避坑提醒。
link: ./plugins.md
```

```component VPCard
title: 8. 部署常见问题（FAQ）
desc: 集中解决 Node 版本异常、Redis 连不上、浏览器截图失败、Docker 鉴权被拒等高频报错。
link: ./faq.md
```

</div>

::: tip 想自己动手写插件？
完成部署并跑通机器人后，欢迎前往 [插件开发文档](../dev/)，从零开始打造属于你自己的 Yunzai 插件！
:::

::: info 安装过程中卡住了？需要帮助？
- 先查看 [8. 部署常见问题（FAQ）](./faq.md)，排查高频报错；
- 直接在**本页底部评论区**留言提问，或前往 [GitHub 讨论区](https://github.com/YunzaiDocs/Yunzai-Docs/discussions) 开一个新讨论；
- 也可加入交流群：**[点击加群](https://qm.qq.com/q/HTNoKwqB68)**（QQ 群号：**`964193559`**）。
:::
