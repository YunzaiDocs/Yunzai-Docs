---
title: 消息事件
icon: comments
order: 2
tag:
  - Event
  - MessageEvent
  - 群聊
  - 私聊
---

消息事件（`post_type: "message"`）是最常用的事件类型，支持通过 `rule` 正则规则或 `accept()` 钩子监听。

## 一、事件名称列表

| `event` 监听值 | `message_type` | `sub_type` | 说明 |
| --- | --- | --- | --- |
| `message` | 任意 | 任意 | 同时监听群聊与私聊消息（默认） |
| `message.group` | `"group"` | 任意 | 所有群聊消息 |
| `message.group.normal` | `"group"` | `"normal"` | 普通群聊消息 |
| `message.group.anonymous` | `"group"` | `"anonymous"` | 群匿名消息 |
| `message.private` | `"private"` | 任意 | 所有私聊消息 |
| `message.private.friend` | `"private"` | `"friend"` | 好友私聊消息 |
| `message.private.group` / `group_self` | `"private"` | `"group"` / `"group_self"` | 群临时会话（子类型因协议端而异） |
| `message.guild.channel` | `"guild"` | `"channel"` | 频道消息（TRSS 适配器常见） |

## 二、消息事件专用字段

除继承 [事件基类](./base.md) 的全部字段外，消息事件还包含以下核心属性：

| 字段 | 类型 | 兼容性 | 说明 |
| --- | --- | :---: | --- |
| `e.message_id` | `string \| number` | <Badge text="通用" type="tip" /> | 当前消息唯一 ID（用于引用、撤回） |
| `e.msg` | `string` | <Badge text="通用" type="tip" /> | 框架自动拼接所有 `text` / `xml` / `json` 段并清理首尾空白后的文本（`rule.reg` 实际匹配它！） |
| `e.raw_message` | `string` | <Badge text="通用" type="tip" /> | 原始消息文本 |
| `e.message` | `Array<MessageElem>` | <Badge text="通用" type="tip" /> | 扁平消息段数组（见下方消息段结构） |
| `e.img` | `string[] \| undefined` | <Badge text="通用" type="tip" /> | 消息中包含的所有图片 URL 数组（无图时为 `undefined`） |
| `e.at` | `string \| number \| undefined` | <Badge text="通用" type="tip" /> | 消息中被 `@` 的用户 ID（不含 `@机器人`；多个 `@` 以最后一个为准） |
| `e.atBot` | `boolean \| undefined` | <Badge text="通用" type="tip" /> | 消息中是否 `@` 了当前机器人 |
| `e.hasAlias` | `boolean \| undefined` | <Badge text="通用" type="tip" /> | 群聊中消息是否以 `group.yaml` 配置的 `botAlias` 开头（命中后框架已从 `e.msg` 中剥离该前缀） |
| `e.file` | `FileElem \| undefined` | <Badge text="存在差异" type="warning" /> | 接收到的文件段（TRSS 保留完整对象，Miao 仅提取 `{ name, fid }`） |
| `e.sender` | `SenderInfo` | <Badge text="通用" type="tip" /> | 发送者信息：`{ user_id, nickname, card, role?, title? }`（建议使用可选链 `e.sender?.card`） |
| `e.reply_id` | `string \| undefined` | <Badge text="TRSS 专有" type="info" /> | 当用户引用回复了某条消息时，自动提取被引用消息的 ID（Miao 中位于 `e.source`） |
| `e.getReply()` | `() => Promise<Message>` | <Badge text="存在差异" type="warning" /> | 获取被引用的原消息内容（调用前务必判断 `if (e.getReply)`） |
| `e.recall()` | `() => Promise<boolean>` | <Badge text="TRSS 专有" type="info" /> | 撤回当前这条消息（Miao 中请用 `e.group?.recallMsg?.(e.message_id)`） |
| `e.game` / `e.isGs` / `e.isSr` | `string` / `boolean` | <Badge text="通用" type="tip" /> | 游戏命令前缀识别标记（`"gs"` / `"sr"` / `"zzz"`） |

### 群聊与私聊独有字段

:::: tabs#msg-type

@tab 群聊消息（GroupMessageEvent）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `e.isGroup` | `true` | 群聊标记 |
| `e.group_id` | `string \| number` | 群号 |
| `e.group_name` | `string` | 群名称（部分协议可能为空） |
| `e.group` | `Group` | 当前群操作对象 |
| `e.member` | `Member` | 发送者在当前群的成员对象（`is_owner` / `is_admin` / `card` / `mute` 等） |
| `e.atall` | `boolean \| undefined` | 是否 `@全体成员`（视协议支持） |

@tab 私聊消息（PrivateMessageEvent）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `e.isPrivate` | `true` | 私聊标记 |
| `e.friend` | `Friend` | 当前好友操作对象（`nickname` / `sendMsg` / `getAvatarUrl` 等） |
| `e.from_id` / `e.to_id` | `string \| number` | 发送者与接收者 ID（部分协议提供） |

::::

## 三、接收消息段 `e.message` 扁平格式

Yunzai 内部 `e.message` 统一采用**扁平对象格式**（注意区别于 OneBot v11 原生的嵌套 `data` 字段）：

| `seg.type` | 常用字段 | 框架自动提取到 |
| --- | --- | --- |
| `"text"` | `seg.text` | 拼接至 `e.msg` |
| `"image"` | `seg.url`、`seg.file` | 追加至 `e.img[]` |
| `"at"` | `seg.qq`、`seg.text` | 写入 `e.atBot` 或 `e.at` |
| `"reply"` | `seg.id` | 写入 `e.reply_id` 与 `e.getReply`（TRSS） |
| `"file"` | `seg.name`、`seg.fid` / `seg.url` | 写入 `e.file` |
| `"face"` | `seg.id`、`seg.text` | —（需遍历 `e.message` 读取） |
| `"json"` / `"xml"` | `seg.data` | 拼接至 `e.msg` |

## 四、JavaScript 实战示例

```js twoslash
export class MsgInspectPlugin extends plugin {
  constructor() {
    super({
      name: "消息解析示例",
      event: "message",
      priority: 5000,
      rule: [{ reg: "^#解析$", fnc: "parse" }],
    })
  }

  async parse(e = this.e) {
    // 1. 提取所有被 @ 的人（支持一次 @ 多人）
    const atUsers = (e.message || [])
      .filter(seg => seg.type === "at" && String(seg.qq) !== String(e.self_id))
      .map(seg => seg.qq)

    // 2. 兼容读取引用消息（若存在）
    let quotedText = "无"
    if (typeof e.getReply === "function") {
      const replyMsg = await e.getReply().catch(() => null)
      if (replyMsg?.raw_message) quotedText = replyMsg.raw_message
    }

    await e.reply([
      `文本内容：${e.msg}`,
      `图片数量：${e.img?.length ?? 0}`,
      `被 @ 列表：${atUsers.length ? atUsers.join(", ") : "无"}`,
      `引用消息：${quotedText}`,
    ].join("\n"), true)
    return true
  }
}
```
