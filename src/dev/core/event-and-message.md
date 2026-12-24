---
title: 事件对象 e、回复与消息段
icon: comments
order: 2
tag:
  - 事件对象
  - e.reply
  - segment
  - 消息段
---

事件对象 `e` 是插件与外界沟通的桥梁——用户发了什么文字、图片、@ 了谁、在哪个群聊里、怎么把结果回复回去，全部都围绕 `e` 与消息段 `segment` 展开。

## 一、事件对象 `e` 常用字段 <Badge text="存在差异" type="warning" vertical="middle" />

### 1.1 双框架通用的核心字段 <Badge text="双框架通用" type="tip" vertical="middle" />

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `e.post_type` | `"message" \| "notice" \| "request"` | 一级事件类型 |
| `e.message_type` | `"group" \| "private"` | 消息类型（仅消息事件） |
| `e.sub_type` | `string` | 子类型（如 `"normal"`、`"friend"`、`"increase"` 等） |
| `e.self_id` | `string \| number` | 收到此事件的机器人账号 ID |
| `e.user_id` | `string \| number` | 触发此事件的用户 ID |
| `e.group_id` | `string \| number` | 群号（仅群事件存在） |
| `e.group_name` | `string` | 群名称（部分协议可能为空） |
| `e.message_id` | `string \| number` | 当前消息的唯一 ID |
| `e.message` | `Array<MessageElem>` | 解析后的原始消息段数组 |
| `e.raw_message` | `string` | 原始消息字符串 |
| `e.msg` | `string` | 框架拼接并预处理过的纯文本内容（已去除首尾空白、标准化 `#` / `*`） |
| `e.img` | `string[] \| undefined` | 消息中所有图片的 URL 数组（无图片时为 `undefined`） |
| `e.at` | `string \| number \| undefined` | 消息中被 @ 的用户 ID（不包含 @ 机器人；多个 @ 以最后一个为准） |
| `e.atBot` | `boolean \| undefined` | 是否 @ 了机器人 |
| `e.hasAlias` | `boolean \| undefined` | 消息开头是否命中了群配置的机器人昵称前缀 `botAlias` |
| `e.isGroup` / `e.isPrivate` | `boolean \| undefined` | 是否群聊 / 是否私聊 |
| `e.isMaster` | `boolean` | 触发者是否为机器人主人 |
| `e.sender` | `{ user_id, nickname, card, ... }` | 发送者基础信息（访问子字段建议使用可选链 `e.sender?.card`） |
| `e.bot` / `e.group` / `e.friend` / `e.member` | 对象 | 当前事件对应的 Bot、群、好友、群成员操作对象 |
| `e.runtime` | `Runtime` | 当前事件的运行时辅助对象 |

### 1.2 双框架特有与差异字段（务必留意！）

| 字段 / 方法 | TRSS-Yunzai | Miao-Yunzai | 安全兼容建议 |
| --- | --- | --- | --- |
| **`e.self_id` / `user_id` / `group_id` 类型** | 多协议下可能是 **`string` 或 `number`**（如微信/频道/QQBot） | 基本始终为 **`number`** | 比较时统一用 `String(a) === String(b)`，不要盲目 `Number(id)`！ |
| **`e.reply_id`** | ✅ 收到引用消息时自动填充被引用消息 ID | ❌ 未在 `dealMsg` 中设置（ICQQ 使用 `e.source`） | 跨框架取引用消息请兼容 `e.getReply?.()` 与 `e.source` |
| **`e.getReply()`** | ✅ 有引用消息且适配器支持 `getMsg` 时自动绑定 | ⚠️ 取决于 ICQQ 事件对象或协议实现 | 调用前必须判断 `if (e.getReply)` |
| **`e.recall()`** | ✅ 有 `message_id` 且适配器支持 `recallMsg` 时自动绑定 | ❌ 无 `e.recall()` | 跨框架撤回原消息请用 `e.group?.recallMsg?.(e.message_id)` |
| **`e.file`** | 保留完整的消息段对象 `i` | 仅提取 `{ name: val.name, fid: val.fid }` | 读取 `e.file?.name` 安全，其他字段需判空 |
| **`e.adapter_id` / `e.adapter_name`** | ✅ 标识平台与适配器名称 | ❌ 不存在 | 仅作可选展示或日志调试，不要作为核心业务逻辑依赖 |
| **`e.isGuild`** | ❌ 不存在（频道走 `message.guild.channel`） | ✅ 频道事件时为 `true` | 不要依赖单一字段判断频道 |

### 1.3 判断群聊与私聊（`isGroup` / `isPrivate`）

当插件监听 `"message"` 时，通过 `if (e.isGroup)` 和 `if (e.isPrivate)` 可以清晰区分群聊和私聊，且在 VS Code 中同样会自动收窄补全出 `e.group`、`e.friend` 等专属属性：

```js twoslash
export class NarrowDemo extends plugin {
  constructor() {
    super({
      name: "场景区分示例",
      event: "message",
      rule: [{ reg: "^#身份$", fnc: "whoAmI" }],
    })
  }

  async whoAmI(e = this.e) {
    if (e.isGroup) {
      // 鼠标悬停：此处 e 已被自动收窄为群聊事件，可安全访问 e.group_id 与 e.group
      const name = e.sender?.card || e.sender?.nickname || String(e.user_id)
      await e.reply(`你在群 ${e.group_id} 中，群名片是：${name}`, true)
      return true
    }

    if (e.isPrivate) {
      // 此处 e 已被自动收窄为私聊事件，可安全访问 e.friend
      await e.reply(`你在私聊中，好友昵称：${e.friend?.nickname ?? e.user_id}`)
      return true
    }

    return false
  }
}
```

## 二、`e.reply` 详解 <Badge text="存在差异" type="warning" vertical="middle" />

公共函数签名：

```js
const res = await e.reply(msg, quote = false, data = {})
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `msg` | `string \| MessageElem \| Array<string \| MessageElem>` | 发送内容：纯文本、单个消息段，或混合数组 |
| `quote` | `boolean` | 是否引用回复原消息（默认 `false`） |
| `data.at` | `boolean \| string \| number` | 群聊中是否在消息开头插入 `@`：`true` 表示 @ 触发者，也可传指定用户 ID |
| `data.recallMsg` | `number` | 延迟撤回秒数（`0` 表示不撤回；常见有效范围 `0 ~ 120`） |

::: caution 必读：TRSS 与 Miao 在 `e.reply` 上的三大行为差异！

1. **`data.recallMsg` 撤回范围不同** <Badge text="高危易坑" type="danger" vertical="middle" />
   - **Miao-Yunzai**：只撤回**机器人发出的回复消息** `res.message_id`。
   - **TRSS-Yunzai**：不仅撤回机器人发出的 `res.message_id`，**还会同时调用 `recallMsg(e.message_id)` 撤回用户发出的原消息**（前提是机器人有权限撤回群员消息）！
   - **兼容对策**：如果只想撤回机器人自己的消息、绝不想误撤用户发言，请不要传 `recallMsg`，改为手动延时撤回 `res.message_id`：
     ```js
     const res = await e.reply("这条消息 10 秒后自动撤回（不撤回原消息）")
     if (res?.message_id) {
       const recall = e.group?.recallMsg?.bind(e.group) || e.friend?.recallMsg?.bind(e.friend)
       if (recall) setTimeout(() => recall(res.message_id), 10_000)
     }
     ```

2. **发送失败时的返回值不同** <Badge text="高危易坑" type="danger" vertical="middle" />
   - **Miao-Yunzai**：捕获异常后返回 `undefined`（falsy），且当 `cfg.bot.sendmsg_error` 开启时会通知主人。
   - **TRSS-Yunzai**：捕获异常后返回 `{ error: [err] }`——**这是一个普通对象，在 JS 中是 truthy！**
   - **错误写法**：`if (!res)` 在 TRSS 下会漏判失败！
   - **正确写法**：
     ```js
     const res = await e.reply("发送测试")
     if (!res || res.error) {
       logger.warn("消息发送失败：", res?.error)
     }
     ```

3. **`data.at` 实现差异**
   - Miao 会自动查询被 @ 者的群名片并截断前 10 个字传给 `segment.at(at, text)`；TRSS 直接插入 `segment.at(at)`。
   - `data.at: "all"` 在 TRSS 中会生成 `segment.at("all")`，是否生效取决于具体适配器与群权限。
:::

## 三、会话对象操作与能力检测 <Badge text="双框架通用" type="tip" vertical="middle" />

相比直接操作全局 `Bot`，在插件方法中优先使用当前事件自带的会话对象 `e.group`、`e.friend`、`e.member`、`e.bot`，这样既天然支持 TRSS 多账号，又无缝兼容 Miao 单账号！

```js
// 向当前群 / 好友主动追加消息
await e.group?.sendMsg("追加一条群消息")
await e.friend?.sendMsg("追加一条好友消息")
await e.member?.sendMsg?.("发送临时会话（视协议支持）")
```

::: important 多协议黄金准则：永远做能力检测（Feature Detection）
在 TRSS-Yunzai 中，你的插件可能同时跑在 OneBot v11、Milky、QQBot、微信、Telegram、Discord、stdin 等多种适配器上。并非所有平台都支持禁言、改群名、发群文件、戳一戳！

调用任何扩展操作前，**务必先判断方法是否存在，并对失败进行容错**：

```js
if (typeof e.group?.muteMember === "function") {
  await e.group.muteMember(targetId, 60)
} else {
  await e.reply("当前平台或协议端不支持禁言操作")
}
```
:::

## 四、`segment` 消息段构造 <Badge text="存在差异" type="warning" vertical="middle" />

`segment` 已由框架挂载为全局变量 `global.segment`，用于构造非纯文本消息。

### 4.1 公共常用消息段 <Badge text="双框架通用" type="tip" vertical="middle" />

以下方法在 TRSS-Yunzai 与 Miao-Yunzai 中均为核心可用方法（部分媒体发送仍受协议端限制）：

| 方法 | 说明 | 示例 |
| --- | --- | --- |
| 纯字符串 | **文本直接写字符串即可**，无需调用 `segment.text()` | `"你好世界"` |
| `segment.image(file, name?)` | 图片消息，支持 URL、本地路径（`file://...`）、`Buffer`、`base64://...` | `segment.image("https://example.com/a.png")` |
| `segment.at(qq, name?)` | 提及（@）指定用户；`"all"` 表示全体（视权限与协议） | `segment.at(e.user_id)` |
| `segment.reply(id, ...)` | 引用回复指定 `message_id` | `segment.reply(e.message_id)` |
| `segment.record(file, name?)` | 语音消息（通常需 silk/amr/mp3 与 ffmpeg 环境） | `segment.record("./voice.mp3")` |
| `segment.video(file, name?)` | 视频消息 | `segment.video("./demo.mp4")` |

::: caution 避坑：TRSS-Yunzai 没有 `segment.text()`！
不要习惯性地写 `segment.text("你好")`！TRSS 内置的 `lib/modules/oicq/index.js` **没有提供 `segment.text`**，直接传字符串 `"你好"` 即可（既简短又双框架通用）。
:::

### 4.2 框架专属扩展消息段对比

:::: tabs#framework

@tab TRSS-Yunzai 扩展段

TRSS 内置 `lib/modules/oicq/index.js` 额外提供以下消息段构造器（具体能否发出取决于适配器支持，如 QQBot / OneBot）：

```js twoslash
// 自定义任意扁平消息段：{ type: "poke", id: 1 }
const customSeg = segment.custom("poke", { id: 1 })

// 透传原生协议段：{ type: "raw", data }
const rawSeg = segment.raw({ type: "face", data: { id: "66" } })

// 官方机器人按钮（多行数组）：{ type: "button", data }
const btnSeg = segment.button([
  { text: "点我签到", callback: "#签到" },
])

// Markdown 消息（多用于官方 QQBot）：{ type: "markdown", data }
const mdSeg = segment.markdown("# 标题\n- 项目 1")

// 文件消息段：{ type: "file", file, name }
const fileSeg = segment.file("./data/report.pdf", "report.pdf")
```

  ::: warning 注意
  以上 5 个方法在 **Miao-Yunzai 中不可用**！
  :::

@tab Miao-Yunzai（ICQQ）特性

- Miao-Yunzai 的 `segment` 直接来自 `icqq`，支持 `segment.face(id)`、`segment.poke(id)`、`segment.share(...)`、`segment.json(data)`、`segment.xml(data)`、`segment.bface(...)` 等 QQ 专属段。
- Miao-Yunzai 在 `loader.js` 中显式把 `segment.button = () => ""` 置为空函数，**不会渲染按钮**，且没有 `segment.markdown`、`segment.raw`、`segment.custom`、`segment.file`。
- 在 TRSS-Yunzai 中，只有安装了 `ICQQ-Plugin` 才会动态挂载上述旧 ICQQ 消息段，且每次调用都会打印 `deprecate` 弃用警告。

@tab 跨框架安全发送文件/按钮示例

```js
// 发送文件：优先走会话对象的 sendFile，其次尝试 segment.file，否则提示不支持
async function sendFileCompat(e, file, name) {
  const target = e.group || e.friend
  if (typeof target?.sendFile === "function") {
    return await target.sendFile(file, name)
  }
  if (typeof segment.file === "function") {
    return await e.reply(segment.file(file, name))
  }
  await e.reply("当前框架或协议暂不支持发送文件")
  return false
}
```

::::

## 五、接收消息段（`e.message`）的结构说明 <Badge text="双框架通用" type="tip" vertical="middle" />

当你收到一条复杂消息（例如同时包含文字、多张图片、@ 和引用）时，除了直接用框架预解析好的 `e.msg`、`e.img`、`e.at`，也可以遍历 `e.message` 数组获取精确顺序与原始字段。

::: important 重要区别：Yunzai 内部采用「扁平消息段」
熟悉 OneBot v11 的开发者请注意：**Yunzai 内部 `e.message` 的元素是扁平结构，不是 OneBot 的 `{ type, data: { ... } }` 嵌套结构！**

```js
// ✅ Yunzai 内部实际格式（扁平字段）
e.message = [
  { type: "reply", id: "12345" },
  { type: "at", qq: "10001" },
  { type: "text", text: "看看这张图" },
  { type: "image", url: "https://example.com/pic.png" },
]
```

遍历提取所有被 @ 的人（包括多个 @）示例：

```js
const atList = (e.message || [])
  .filter(seg => seg.type === "at" && String(seg.qq) !== String(e.self_id))
  .map(seg => seg.qq)
```
:::

## 六、发送合并转发消息 <Badge text="存在差异" type="warning" vertical="middle" />

需要一次发出大量文本或多张图片时，使用合并转发消息可以大幅减少刷屏与风控风险：

```js
import common from "../../lib/common/common.js"

// 统一使用 await（Miao 中是 async 函数，TRSS 中视适配器可能返回 Promise 或对象）
const forwardMsg = await common.makeForwardMsg(
  e,
  [
    "第一条转发内容",
    ["第二条图文混合：", segment.image("https://example.com/a.png")],
  ],
  "点击查看详细结果",
)

await e.reply(forwardMsg)
```

::: warning `common.makeForwardMsg` 细微差异
- **Miao-Yunzai** 支持第 4 个参数 `msgsscr`（`true` 时伪装为发送者头像昵称，`false` 为机器人自己）；TRSS 仅接收前 3 个参数 `(e, msg, dec)`。
- 部分轻量适配器（如官方 QQBot、stdin）不支持原生合并转发，可能会被降级为多条普通消息发送。
:::
