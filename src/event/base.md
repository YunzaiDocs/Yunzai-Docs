---
title: 事件基类
icon: cube
order: 1
tag:
  - Event
  - CustomEvent
  - e.reply
---

所有消息、通知和请求事件在进入插件之前，都会经过框架的 `Bot.prepareEvent()`（TRSS）与 `PluginsLoader.dealEvent()` / `dealMsg()` 预处理，并注入一套公共字段与方法。

## 一、公共基础字段（`CustomEvent`）

| 字段 | 类型 | 兼容性 | 说明 |
| --- | --- | :---: | --- |
| `e.post_type` | `"message" \| "notice" \| "request"` | <Badge text="通用" type="tip" /> | 一级事件大类 |
| `e.sub_type` | `string` | <Badge text="通用" type="tip" /> | 三级事件子类型（如 `"normal"`、`"friend"`、`"increase"`） |
| `e.self_id` | `string \| number` | <Badge text="存在差异" type="warning" /> | 收到该事件的机器人账号 ID（TRSS 多协议可能是字符串，Miao 通常为数字） |
| `e.user_id` | `string \| number` | <Badge text="存在差异" type="warning" /> | 触发事件的用户 ID（比较请统一用 `String(a) === String(b)`） |
| `e.group_id` | `string \| number \| undefined` | <Badge text="通用" type="tip" /> | 群号（仅群聊相关事件存在） |
| `e.time` | `number` | <Badge text="通用" type="tip" /> | 事件时间戳（通常为秒级 Unix 时间戳） |
| `e.isGroup` | `boolean \| undefined` | <Badge text="通用" type="tip" /> | 是否为群事件（`message_type === "group"` 或 `notice_type === "group"`） |
| `e.isPrivate` | `boolean \| undefined` | <Badge text="通用" type="tip" /> | 是否为私聊事件（`message_type === "private"` 或 `notice_type === "friend"`） |
| `e.isMaster` | `boolean` | <Badge text="存在差异" type="warning" /> | 触发者是否为主人（TRSS 按 `cfg.master[self_id]` 且只读；Miao 按 `cfg.masterQQ`） |
| `e.logText` | `string` | <Badge text="通用" type="tip" /> | 框架拼接好的日志来源描述字符串 |
| `e.logFnc` | `string` | <Badge text="通用" type="tip" /> | 当前命中的插件与方法日志标识 |
| `e.runtime` | `Runtime` | <Badge text="通用" type="tip" /> | 当前事件的运行时辅助实例（含 `render`、`handler`、`cfg`、`common` 等） |
| `e.adapter_id` | `string` | <Badge text="TRSS 专有" type="info" /> | 平台适配器唯一标识符（如 `"OneBotv11"`、`"stdin"`） |
| `e.adapter_name` | `string` | <Badge text="TRSS 专有" type="info" /> | 平台适配器名称 |
| `e.isGuild` | `boolean \| undefined` | <Badge text="Miao 专有" type="important" /> | Miao-Yunzai 频道消息标记 |

## 二、会话与操作对象

在插件中操作当前账号、当前群或当前好友时，**优先使用 `e` 上挂载的上下文对象**，天然兼容 TRSS 多账号与 Miao 单账号：

| 对象 | 类型 | 存在场景 | 常用能力（调用扩展方法前请做存在性判断） |
| --- | --- | --- | --- |
| `e.bot` | `Client` | 所有事件 | 当前收到事件的 Bot 实例（`uin`、`fl`、`gl`、`pickGroup`、`pickFriend`） |
| `e.group` | `Group` | 群事件 | `sendMsg`、`recallMsg`、`muteMember`、`kickMember`、`setCard`、`setAdmin`、`makeForwardMsg`、`getMsg` |
| `e.friend` | `Friend` | 私聊/好友事件 | `sendMsg`、`recallMsg`、`getAvatarUrl`、`makeForwardMsg`、`getMsg` |
| `e.member` | `Member` | 群消息事件 | `is_owner`、`is_admin`、`card`、`nickname`、`mute`、`kick`、`poke`、`sendMsg` |

## 三、快速回复方法：`e.reply()` <Badge text="存在差异" type="warning" vertical="middle" />

框架会统一包装 `e.reply()`（插件基类的 `this.reply()` 即直接调用 `this.e.reply()`）：

```js
const res = await e.reply(msg, quote = false, data = {})
```

### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `msg` | `string \| MessageElem \| Array` | `""` | 发送内容：纯文本字符串、单个 `segment` 消息段，或混合数组 |
| `quote` | `boolean` | `false` | 是否引用回复当前消息 |
| `data.at` | `boolean \| string \| number` | `""` | 群聊中是否在开头插入 `@`：`true` 表示 `@e.user_id`，也可传指定用户 ID |
| `data.recallMsg` | `number` | `0` | 延迟撤回秒数（`0` 表示不撤回；常见有效范围 `0 ~ 120`） |

### 返回值 `MessageRet` 与双框架差异

| 字段 / 行为 | TRSS-Yunzai | Miao-Yunzai |
| --- | --- | --- |
| **成功返回值** | `{ message_id, ... }`（具体字段随适配器而异） | `{ message_id, seq, rand, time }` |
| **发送失败返回值** | 返回 `{ error: [err] }`（**truthy 对象！**） | 返回 `undefined`（falsy） |
| **`data.recallMsg` 行为** | **同时撤回机器人回复与用户原消息！** | 仅撤回机器人回复的消息 |

::: caution 跨框架安全判断发送结果
```js
const res = await e.reply("操作完成", true)
if (!res || res.error) {
  logger.warn("消息发送失败：", res?.error)
}
```
:::

## 四、快速示例

```js twoslash
export class BaseEventDemo extends plugin {
  constructor() {
    super({
      name: "事件基类字段演示",
      event: "message",
      rule: [{ reg: "^#事件信息$", fnc: "inspect" }],
    })
  }

  async inspect(e = this.e) {
    const lines = [
      `事件类型：${e.post_type}`,
      `Bot 账号：${e.self_id}`,
      `触发用户：${e.user_id}`,
      `是否主人：${e.isMaster ? "是" : "否"}`,
      `当前场景：${e.isGroup ? `群聊(${e.group_id})` : "私聊"}`,
    ]
    await e.reply(lines.join("\n"), true)
    return true
  }
}
```
