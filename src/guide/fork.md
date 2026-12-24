---
title: Miao-Yunzai 与 TRSS-Yunzai 对比
icon: code-branch
sidebar: false
tag:
  - Miao-Yunzai
  - TRSS-Yunzai
  - 分支对比
  - 选型指南
---

当前 Yunzai-Bot 社区中，最常见的两个主流核心分支分别是 **[Miao-Yunzai](https://github.com/yoimiya-kokomi/Miao-Yunzai)** 与 **[TRSS-Yunzai](https://github.com/TimeRainStarSky/Yunzai)**。

两者源自同一代 Yunzai v3 架构，保留了相通的插件体验，但在底层协议、多账号能力与运维方式上已分化出明显差异。本章帮助你快速看懂两者的异同并做出合适选择。

## 一、历史渊源

- **Yunzai-Bot v3（原版）**：由 [Le-niao（乐神）](https://gitee.com/Le-niao/Yunzai-Bot) 创建，奠定了基于 Node.js 的插件体系与渲染机制，目前原仓库已停止维护。
- **Miao-Yunzai（喵崽）**：由 [yoimiya-kokomi（喵喵）](https://github.com/yoimiya-kokomi/Miao-Yunzai) 基于原版 v3 改造维护。引入 `icqq` 替代停更的 `oicq`、优化数据结构，并与 `miao-plugin` 深度整合。
- **TRSS-Yunzai（时雨崽）**：由 [TimeRainStarSky（时雨◎星空）](https://github.com/TimeRainStarSky/Yunzai) 基于 Miao-Yunzai 深度重构而来。彻底解耦了应用端与协议端，原生支持**多账号、多平台协议适配器**与**终端标准输入**，并对核心性能与依赖做了持续现代化升级。

## 二、核心差异全景对比

| 对比维度 | TRSS-Yunzai <Badge text="主流推荐" type="tip" /> | Miao-Yunzai <Badge text="经典分支" type="important" /> |
| --- | --- | --- |
| **底层架构** | 应用端与协议端解耦（内置 HTTP / WebSocket 服务 + 适配器） | 内置 `icqq.Client` 单账号 QQ 客户端 |
| **账号数量** | ✅ 原生支持同时登录管理多个账号 | ❌ 单账号 |
| **支持平台** | OneBot v11（NapCat / LLOneBot / Lagrange）、Milky、Satori、QQBot、微信、Telegram、Discord、KOOK、频道、stdin 等 | 主要支持 QQ（通过 ICQQ 登录） |
| **是否需要 ICQQ 签名** | 接入 OneBot v11 / 官方 QQBot 时**不需要** | **必需**自备可用签名 API |
| **内置前置依赖** | 无强制插件依赖（`genshin` / `miao-plugin` 均可选安装） | **必须安装 `miao-plugin`** |
| **无账号终端调试** | ✅ 原生支持 `stdin` 标准输入直接交互 | 仅支持 `skip_login` 跳过登录或测试脚本 |
| **维护活跃度** | 持续活跃迭代，提供一键脚本、Docker 与 Windows 安装器 | 低频维护，结构保持稳定 |
| **内置扩展 API** | 提供大量 `Bot.*` 工具代理、HTTP/WS 路由、临时文件 URL、热更新资源回收 | 贴近 ICQQ 原生对象，支持 `#yunzai` 导入别名 |

## 三、如何选择？

### 如果你是部署用户

- **选择 TRSS-Yunzai（绝大多数用户首选）**：
  - 希望搭配 **NapCatQQ / LLOneBot / Lagrange** 等现代 OneBot v11 协议端或官方 **QQBot** 稳定运行；
  - 有多账号同时挂机，或接入微信、Telegram、Discord、KOOK 等跨平台需求；
  - 希望使用 [TRSS Script](https://trss.me/) 一键脚本、Windows 安装程序或 Docker 快速部署。
- **选择 Miao-Yunzai**：
  - 手头已有长期稳定的 ICQQ 签名服务，只需挂单个 QQ 账号，且重度依赖某些仅面向 Miao 编写的旧版插件。

### 如果你是插件开发者

为了让你的插件同时服务两个分支的用户，避免写出“在自己环境能跑、换个框架直接报错”的插件，请重点关注以下高频差异：
1. **定时任务**务必在 `super()` 之后赋值给 `this.task`（Miao 构造器会清空 `super({ task })` 中的 `name`）。
2. **不要使用 `#yunzai` 别名**（TRSS 不支持），统一用相对路径或全局对象。
3. **不要直接裸调 TRSS 专有 `Bot.*` 工具方法**（如 `Bot.makeLog` / `Bot.sleep` / `Bot.sendMasterMsg` / `Bot.fileToUrl`）。
4. 完整 15+ 项源码级差异对照、通用兼容层代码与双向迁移清单，请直接查阅 [Miao 与 TRSS 差异全景及迁移指南](../dev/reference/compat.md)。

## 四、快速出发

<div class="vp-card-container">

```component VPCard
title: 安装部署 Yunzai-Bot
desc: 查看一键脚本、Windows 安装器、Docker 与手动安装详细教程。
link: ../get-started/install.md
```

```component VPCard
title: TRSS-Yunzai 平台接入指南
desc: 快速配置 NapCat / LLOneBot 反向 WebSocket 与官方适配器。
link: ../trss/login.md
```

```component VPCard
title: Miao-Yunzai ICQQ 登录指南
desc: 查看 Miao-Yunzai 首次启动交互登录与滑块验证说明。
link: ../miao/login.md
```

```component VPCard
title: 开发者：双框架差异与兼容指南
desc: 源码级排雷表、通用兼容层 platform.js 与双向迁移清单。
link: ../dev/reference/compat.md
```

</div>
