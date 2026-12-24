---
title: TRSS-Yunzai 接入指南
icon: network-wired
tag:
  - TRSS-Yunzai
  - 接入平台
  - OneBot v11
  - 适配器
---

**TRSS-Yunzai** 采用应用端与协议端分离的多账号架构。启动后不会弹出任何账号登录框——这是正常现象，你可以先直接在终端通过**标准输入**体验，再按需接入一个或多个聊天平台协议端。

## 一、终端标准输入（无需账号直接体验）

在终端前台运行 `node .` 启动 TRSS-Yunzai，看到日志输出 `[标准输入] 已连接` 后，直接输入指令并回车即可交互（默认拥有主人权限）：

```text
#帮助
#安装guoba
```

::: info 为什么没有看到「标准输入已连接」？
使用 PM2 后台模式（`pnpm start`）或非交互式终端时，框架会自动跳过标准输入加载。需要终端交互请在前台执行 `node .`，或直接接入下方任意聊天平台。
:::

## 二、通过反向 WebSocket 接入协议端（主流方式）

TRSS-Yunzai 启动时会自动在内置 WebSocket 服务（默认端口 **`2536`**）上监听多个标准协议路径，终端日志会打印类似地址：

```text
连接地址：ws://localhost:2536/[GSUIDCore,OPQBot,ComWeChat,OneBotv11,Milky,Satori]
```

只需在你的协议端中开启 **反向 WebSocket（Reverse WebSocket / WebSocket 客户端）**，把对应的地址填进去即可完成连接！

::: caution 必读安全策略：跨机 / Docker / 反向代理必须配置鉴权！
新版 TRSS-Yunzai 默认执行严格的回环直连保护：
- **未配置 `auth` 时**：仅允许本机回环地址（`localhost` / `127.0.0.1`）直连。
- **局域网跨设备、Docker 跨容器、或经 Nginx 等反向代理连接时**：必须在 `config/config/server.yaml` 中配置 `auth` 凭据（公网部署强烈建议同时开启 HTTPS/WSS），并在协议端填写相同的 Token！

```yaml title="config/config/server.yaml"
url: http://localhost:2536
port: 2536
# 跨设备 / Docker / 反向代理访问必须启用以下鉴权配置：
auth:
  Authorization: Bearer 请替换为你的强随机Token # [!code focus]
```
:::

### 常用协议端配置参考

:::: tabs#trss-protocol

@tab OneBot v11（QQ 最常用）

支持 `OneBot v11` 标准的协议端均可直接连接地址 **`ws://localhost:2536/OneBotv11`**：

- **[NapCatQQ](https://napneko.github.io/)**：在 WebUI「网络配置」中新增 **WebSocket 客户端**，URL 填 `ws://localhost:2536/OneBotv11`，按需填入 Token 并启用即可。
- **[LLOneBot（LuckyLilliaBot）](https://github.com/LLOneBot/LuckyLilliaBot)**：打开设置启用 **反向 WebSocket**，添加连接地址 `ws://localhost:2536/OneBotv11`。
- **[Lagrange.OneBot](https://lagrangedev.github.io/Lagrange.Doc/v1/Lagrange.OneBot/)**：在 `appsettings.json` 的 `Implementations` 中添加：
  ```json
  {
    "Type": "ReverseWebSocket",
    "Host": "localhost",
    "Port": 2536,
    "Suffix": "/OneBotv11",
    "ReconnectInterval": 5000,
    "HeartBeatInterval": 5000,
    "AccessToken": ""
  }
  ```

@tab ComWeChat（微信）

运行 [ComWeChatBotClient](https://justundertaker.github.io/ComWeChatBotClient)，修改 `.env` 配置文件：

```python
websocket_type = "Backward"
websocket_url = ["ws://localhost:2536/ComWeChat"]
```

@tab GSUIDCore（早柚核心）

如果希望对接 [早柚核心（GsCore）](https://docs.sayu-bot.com/LinkBots/AdapterList.html)，将 GSUIDCore 连接地址配置为：

```text
ws://localhost:2536/GSUIDCore
```

@tab OPQBot

启动 [OPQBot](https://opqbot.com/) 时附加反向 WebSocket 参数：

```text
-wsserver ws://localhost:2536/OPQBot
```

::::

## 三、安装官方适配器插件（跨平台扩展）

除了内置的 WebSocket 协议标准，TRSS-Yunzai 还提供一系列官方适配器插件，安装后即可直接接入更多主流平台：

| 适配器插件 | 对应平台 | 说明 |
| --- | --- | --- |
| **[QQBot](https://gitee.com/TimeRainStarSky/Yunzai-QQBot-Plugin)** | QQ 开放平台官方机器人 | 合规稳定，支持官方按钮与 Markdown 模板 |
| **[ICQQ](https://gitee.com/TimeRainStarSky/Yunzai-ICQQ-Plugin)** | QQ（ICQQ 协议） | 传统协议实现（需自备可用签名服务） |
| **[WeChat](https://gitee.com/TimeRainStarSky/Yunzai-WeChat-Plugin)** | 微信 | 接入微信账号 |
| **[KOOK](https://gitee.com/TimeRainStarSky/Yunzai-KOOK-Plugin)** | KOOK（开黑啦） | 接入 KOOK 官方机器人 |
| **[Telegram](https://gitee.com/TimeRainStarSky/Yunzai-Telegram-Plugin)** | Telegram | 通过 BotFather Token 接入 |
| **[Discord](https://gitee.com/TimeRainStarSky/Yunzai-Discord-Plugin)** | Discord | 通过 Discord Developer Portal Bot Token 接入 |
| **[Route](https://gitee.com/TimeRainStarSky/Yunzai-Route-Plugin)** | 路由转发 | 多实例 / 协议路由转发 |

> 各适配器详细配置指令请查阅对应仓库的 `README.md`。

## 四、最后一步：设置机器人主人

账号成功连上 TRSS-Yunzai 后，请立刻绑定主人权限：

1. 使用你的个人主账号，在私聊或群里向机器人发送 **`#设置主人`**。
2. 查看 TRSS-Yunzai 的运行终端（或 `pnpm log`），日志中会输出一串临时验证码。
3. 把该验证码原样发给机器人，收到「设置主人成功」回复即大功告成！

::: tip 下一步
账号上线且绑定主人后，回到 [快速上手 / 插件安装与管理](../get-started/plugins.md) 为你的机器人装上更多好玩实用的插件吧！
:::
