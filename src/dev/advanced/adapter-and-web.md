---
title: TRSS 专有：多账号、Web 服务与适配器
icon: server
order: 5
tag:
  - TRSS-Yunzai
  - 多账号
  - Express
  - WebSocket
  - Adapter
---

::: warning 适用范围声明：仅适用于 TRSS-Yunzai！
本章介绍的多 Bot 管理、临时文件 URL、内置 HTTP/WebSocket 服务器与自定义协议适配器均属于 **[TRSS-Yunzai](https://github.com/TimeRainStarSky/Yunzai) 专有架构能力**。<Badge text="TRSS 专有" type="info" vertical="middle" />

**Miao-Yunzai 不提供** `Bot.bots`、`Bot.adapter`、`Bot.express`、`Bot.wsf`、`Bot.fileToUrl()` 与 `Bot.em()`。如果你的插件需要同时支持 Miao-Yunzai，切勿在通用路径直接调用本章 API（请做好 `Array.isArray(Bot.uin)` 与方法存在性判断）。
:::

## 一、多账号架构与隔离规范

与 Miao-Yunzai 的单 `icqq.Client` 不同，TRSS-Yunzai 的全局 `Bot` 是一个**多账号多协议聚合管理器**（继承自 `EventEmitter` 并包裹了 `Proxy`）：

- `Bot.bots`：保存当前所有在线子 Bot 实例的对象（`Record<string, Client>`）。
- `Bot[e.self_id]`：通过 Proxy 直接按账号获取指定子 Bot 实例。
- `Bot.uin`：增强版数组（`Array.isArray(Bot.uin) === true`），同时兼容 `.toString()` / `.toJSON()`。
- `Bot.fl` / `Bot.gl` / `Bot.gml`：聚合了所有已连接子 Bot 的好友、群与群成员 Map。

```js twoslash
/**
 * ✅ 多账号场景下：始终通过 e.self_id 锁定当前机器人，不要依赖随机回退
 * @param {plugin["e"]} e
 */
function getSafeBot(e) {
  const bot = Bot[String(e.self_id)]
  if (!bot) {
    logger.warn(`Bot ${e.self_id} 当前不在线`)
    return null
  }
  return bot
}

// 遍历所有已连接机器人账号
for (const uin of Bot.uin) {
  const client = Bot[String(uin)]
  logger.info(`在线账号：${uin}，适配器：${client?.adapter?.name ?? "未知"}`)
}
```

### 多账号插件开发的 3 条底线
1. **不要依赖模糊查找**：若明确知道发给哪个账号的群，传 `Bot.sendGroupMsg(e.self_id, groupId, msg)`，而不要把 `bot_id` 留空让框架猜。
2. **状态键带 `self_id`**：Redis key、内存 `Map`、缓存文件均应包含 `e.self_id`。
3. **优先做能力检测，不要写死适配器名称**：用 `if (e.group?.sendFile)` 代替 `if (e.adapter_name === "OneBotv11")`，以便自动兼容未来新增的协议适配器！

## 二、临时文件 URL：`Bot.fileToUrl()`

部分协议端（如官方 QQBot、远程 WebHook 适配器）无法直接发送本地文件路径或大 Buffer，需要提供一个公网/内网可访问的 HTTP 下载地址。TRSS-Yunzai 内置了临时文件池 `Bot.fileToUrl()`：

```js
// 将 Buffer 或本地文件注册为临时 HTTP 链接
const url = await Bot.fileToUrl(fileBufferOrPath, {
  name: "result.png", // 下载文件名
  time: 120_000,      // 有效时长（毫秒），过期自动销毁
  times: 1,           // 允许访问次数（访问耗尽即失效）
})

logger.debug("生成临时文件地址成功")
```

::: caution 安全提醒
`Bot.fileToUrl()` 依赖 `config/config/server.yaml` 中的服务器公网 URL 配置，生成的链接可能附带访问鉴权参数。**请勿将临时链接明文记录到公开日志或分享给无关群聊！**
:::

## 三、挂载自定义 HTTP 路由与 WebSocket

TRSS-Yunzai 启动时会初始化一个全局 `express` 实例（`Bot.express`）与 `WebSocketServer`（`Bot.wss` + 路由分发映射 `Bot.wsf`）。插件可以直接复用它们提供 Webhook 回调、状态页或自定义接口，无需另起端口！

### 3.1 注册 Express HTTP 路由

```js
// 在插件 init() 中注册路由（注意路径加插件专属前缀防止撞车！）
export class WebHookPlugin extends plugin {
  constructor() {
    super({ name: "HTTP路由示例", rule: [] })
  }

  async init() {
    if (!Bot.express) return

    // 如果该接口需要允许免全局 Token 鉴权访问，需将路径加入 skip_auth
    // ⚠️ 仅对确需外部公开调用的回调开放，并务必自行做签名校验！
    Bot.express.skip_auth.push("/my-plugin/health")

    // 若不想在控制台打印该路由的频繁访问日志，可加入 quiet
    Bot.express.quiet.push("/my-plugin/health")

    Bot.express.get("/my-plugin/health", (req, res) => {
      res.json({
        ok: true,
        bots: Array.from(Bot.uin),
        uptime: Date.now() - Bot.stat.start_time,
      })
    })
  }
}
```

::: warning 公网暴露与安全规范
公开插件若向 `Bot.express` 注册路由，必须在 `README.md` 明确说明新增的接口路径、是否跳过框架鉴权以及潜在的公网暴露风险；任何写入型或管理型接口**绝对不可无鉴权直接暴露**！
:::

### 3.2 注册 WebSocket 路径（`Bot.wsf`）

```js
const wsPath = "my-plugin-ws"
Bot.wsf[wsPath] ??= []
Bot.wsf[wsPath].push((ws, req) => {
  logger.info(`[my-plugin] 收到 WebSocket 连接：${req.url}`)

  ws.on("message", raw => {
    logger.debug(`[my-plugin] 收到数据：${raw.toString()}`)
    ws.send(JSON.stringify({ ok: true }))
  })
})
```

客户端连接到 `ws://<host>:<port>/my-plugin-ws` 时，TRSS 会自动路由至上述回调函数。

## 四、自定义协议适配器（Adapter）开发

在 TRSS-Yunzai 中，所有聊天平台协议（OneBot v11、Milky、Satori、QQBot、微信、Telegram 等）都是以**适配器**的形式接入的。适配器文件通常位于 `plugins/adapter/`，或由独立适配器插件在加载时向 `Bot.adapter` 注册。

### 4.1 适配器核心职责

一个完整的适配器需要完成以下闭环：
1. **注册元数据与连接入口**：将适配器实例 `Bot.adapter.push(...)`，并在 `load()` 中绑定 `Bot.wsf[path]` 或主动发起连接。
2. **注册子 Bot 实例**：平台账号上线时，创建 `Bot[self_id]` 对象并向 `Bot.uin` 注册账号，实现 `pickFriend`、`pickGroup`、`pickMember`、`sendMsg`、`fl`、`gl`、`gml` 等接口，并触发 `Bot.em("connect.<self_id>", ...)` / `Bot.em("online.<self_id>", ...)`。
3. **标准化入站事件**：将上游平台消息转为 Yunzai 的**扁平消息段格式**（`{ type: "text", text: "..." }` 等），调用 `Bot.em(eventName, event)` 推入事件总线。
4. **转换出站消息**：在 `sendMsg` 中将插件传来的字符串与 `segment` 消息段转回上游平台协议格式发出。
5. **维护连接健壮性**：处理鉴权、心跳保活、断线重连与离线注销。

### 4.2 最小适配器骨架参考

```js
// plugins/adapter/MyProtocol.js（可对照官方最简示例 plugins/adapter/stdin.js 学习）
class MyProtocolAdapter {
  id = "MyProtocol"
  name = "自定义协议适配器"
  path = this.id

  load() {
    Bot.wsf[this.path] ??= []
    Bot.wsf[this.path].push((ws, req) => this.onConnect(ws, req))
  }

  onConnect(ws, req) {
    ws.on("message", raw => {
      let payload
      try {
        payload = JSON.parse(raw.toString())
      } catch {
        return
      }

      const selfId = String(payload.self_id)
      this.ensureBot(selfId, ws)

      // 构造标准扁平消息段事件
      const event = {
        adapter_id: this.id,
        adapter_name: this.name,
        self_id: selfId,
        post_type: "message",
        message_type: payload.group_id ? "group" : "private",
        sub_type: payload.group_id ? "normal" : "friend",
        user_id: String(payload.user_id),
        group_id: payload.group_id ? String(payload.group_id) : undefined,
        message_id: String(payload.message_id || Date.now()),
        sender: {
          user_id: String(payload.user_id),
          nickname: payload.nickname || String(payload.user_id),
          card: payload.card || "",
        },
        raw_message: payload.text || "",
        message: [{ type: "text", text: payload.text || "" }],
      }

      const eventName = event.group_id
        ? "message.group.normal"
        : "message.private.friend"

      // Bot.em 会自动执行 prepareEvent() 补充 e.bot/e.group/e.friend/e.reply 并逐级冒泡
      Bot.em(eventName, event)
    })
  }

  ensureBot(selfId, ws) {
    if (Bot[selfId]) return

    const sendRaw = (target, msg) => {
      ws.send(JSON.stringify({ self_id: selfId, target, msg }))
      return { message_id: String(Date.now()) }
    }

    Bot[selfId] = {
      adapter: this,
      uin: selfId,
      nickname: `Bot(${selfId})`,
      fl: new Map(),
      gl: new Map(),
      gml: new Map(),
      pickFriend: user_id => ({
        sendMsg: msg => sendRaw({ type: "private", user_id }, msg),
      }),
      pickGroup: group_id => ({
        sendMsg: msg => sendRaw({ type: "group", group_id }, msg),
        pickMember: user_id => ({
          sendMsg: msg => sendRaw({ type: "private", user_id }, msg),
        }),
      }),
    }

    if (!Bot.uin.includes(selfId)) Bot.uin.push(selfId)
    Bot.em(`connect.${selfId}`, { self_id: selfId })
  }
}

Bot.adapter.push(new MyProtocolAdapter())
```

::: tip 学习真实适配器实现
想编写生产级适配器，强烈建议直接阅读 TRSS-Yunzai 仓库中的源码作为范本：
- 最精简入门范本：[`plugins/adapter/stdin.js`](https://github.com/TimeRainStarSky/Yunzai/blob/main/plugins/adapter/stdin.js)
- 完整协议端范本：[`plugins/adapter/OneBotv11.js`](https://github.com/TimeRainStarSky/Yunzai/blob/main/plugins/adapter/OneBotv11.js)
:::
