---
title: 接入聊天平台
icon: link
order: 6
tag:
  - 适配器
  - 平台接入
  - OneBot v11
  - 登录
---

安装并启动 Yunzai-Bot 之后，下一步就是将它连接到你的 QQ、微信、QQ 频道、Telegram、Discord 等聊天平台，让机器人正式在群聊和私聊中响应消息。

## 一、两套框架的接入原理区别

```mermaid
flowchart LR
    subgraph TRSS["TRSS-Yunzai（推荐：应用端与协议端解耦）"]
        direction LR
        P1["NapCatQQ / LLOneBot / Lagrange<br/>(OneBot v11 / Milky 等协议端)"] -- "反向 WebSocket<br/>ws://localhost:2536/OneBotv11" --> T["TRSS-Yunzai 核心"]
        P2["官方适配器插件<br/>QQBot / Telegram / Discord / KOOK"] --> T
        P3["终端标准输入 stdin"] --> T
    end

    subgraph Miao["Miao-Yunzai（内置单账号客户端）"]
        direction LR
        M["Miao-Yunzai 核心<br/>内置 ICQQ"] -- "QQ 账密 + 签名 API" --> QQ["QQ 服务器"]
    end
```

| 特性 | TRSS-Yunzai | Miao-Yunzai |
| --- | --- | --- |
| **接入方式** | 外部协议端通过反向 WebSocket 连接，或安装对应平台适配器插件 | 启动时直接通过内置 `ICQQ` 登录 QQ 账号 |
| **多账号 / 跨平台** | ✅ 原生支持同时挂载多个 QQ 及不同聊天平台账号 | ❌ 仅支持单 QQ 账号 |
| **是否需要自备 ICQQ 签名** | 使用 OneBot v11（如 NapCatQQ / LLOneBot）或官方 QQBot 时**无需折腾 ICQQ 签名** | **必须**自行配置可用的签名 API |

## 二、选择你使用的框架查看详细接入教程

<div class="vp-card-container">

```component VPCard
title: TRSS-Yunzai 接入指南（推荐）
desc: 涵盖标准输入交互、OneBot v11（NapCatQQ / LLOneBot / Lagrange）对接、server.yaml 鉴权配置、官方适配器与 #设置主人。
logo: /logo.png
link: ../trss/login.md
```

```component VPCard
title: Miao-Yunzai 登录指南
desc: 涵盖 ICQQ 初次交互引导登录、签名 API 配置、滑块人机验证、设备短信验证与常见错误码排查。
logo: /logo.png
link: ../miao/login.md
```

</div>

::: tip 接入成功后别忘了绑定主人！
- **TRSS-Yunzai**：账号上线后，用你的大号向机器人发送 `#设置主人`，然后把控制台日志里打印出的验证码发给机器人即可完成绑定。
- **Miao-Yunzai**：首次登录引导时输入的主人 QQ 会自动写入 `config/config/other.yaml` 的 `masterQQ` 中，后续也可随时修改该文件。
:::
