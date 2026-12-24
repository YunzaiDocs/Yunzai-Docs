---
title: 通知、请求与事件监听
icon: bell
order: 3
tag:
  - notice
  - request
  - accept
  - 事件监听
---

除了响应用户发来的聊天消息（`message`），Yunzai 插件还可以监听**群通知**（入群、退群、禁言、撤回、戳一戳、群文件上传等）和**系统请求**（好友申请、加群申请、拉群邀请等）。

## 一、事件分级与通配符匹配 <Badge text="双框架通用" type="tip" vertical="middle" />

Yunzai 采用以 `.` 分隔的三级事件命名规范：

| `post_type` | 一级 | 二级 | 三级 | 示例 |
| --- | --- | --- | --- | --- |
| 消息事件 | `post_type` | `message_type` | `sub_type` | `message.group.normal`、`message.private.friend` |
| 通知事件 | `post_type` | `notice_type` | `sub_type` | `notice.group.increase`、`notice.friend.recall` |
| 请求事件 | `post_type` | `request_type` | `sub_type` | `request.group.add`、`request.friend` |

### 匹配规则

1. **前缀层级匹配**：`event` 写得越短，监听范围越宽！
   - `event: "message"` → 匹配所有群聊与私聊消息
   - `event: "message.group"` → 仅匹配群聊消息
   - `event: "message.group.normal"` → 仅匹配普通群聊消息
2. **通配符 `*` 匹配**：`filtEvent()` 支持将某一级写成 `*`！
   - `event: "notice.*.recall"` → 同时监听 `notice.group.recall`（群撤回）和 `notice.friend.recall`（好友撤回）！

```mermaid
flowchart LR
    A["message.group.normal<br/>三级：最精确"] --> B["message.group<br/>二级：所有群消息"] --> C["message<br/>一级：所有消息"]
    D["notice.group.recall"] -. 通配匹配 .-> E["notice.*.recall<br/>群撤回 + 好友撤回"]
    F["notice.friend.recall"] -. 通配匹配 .-> E
```

::: info TRSS-Yunzai 事件冒泡机制 <Badge text="TRSS 专有" type="info" vertical="middle" />
在 TRSS-Yunzai 中，适配器调用 `Bot.em("message.group.normal", e)` 时会自动向上冒泡触发：
`message.group.normal` → `message.group` → `message`。

对于继承 `plugin` 的普通插件，你无需关心底层是否冒泡，只需正确填写 `super({ event: "..." })` 即可在 Miao 与 TRSS 双框架一致触发。
:::

## 二、`accept(e)` 方法的用法 <Badge text="双框架通用" type="tip" vertical="middle" />

通知（`notice`）和请求（`request`）事件没有聊天文本 `e.msg`，无法通过 `rule` 正则触发。此时需要在插件类中定义 `async accept(e)` 方法：

- 只要事件命中了插件的 `event` 配置（且未在群内被禁用），框架就会自动调用 `accept(e)`。
- 即使是 `message` 事件，如果插件定义了 `accept(e)`，它也会在所有 `rule` 正则匹配**之前**执行（常用于消息审计、违禁词拦截、全局数据统计）。

::: warning `accept(e)` 返回值注意事项
- 返回字符串 **`"return"`**：立刻中止该事件的后续所有处理（包括后面所有插件的 `accept` 和 `rule`）。
- 返回其他真值（如 `true`）：停止继续调用后续插件的 `accept()`，但仍会继续进入 `rule` 匹配阶段。
- **不返回（`undefined`）或返回 `false`**：正常放行，不影响其他插件。

因此编写普通的通知监听或统计类 `accept()` 时，**通常不要 `return true` 或 `return "return"`**，以免意外吞掉其他插件的通知监听！
:::

## 三、常用事件类型速查表

### 3.1 消息事件（`message`）

| 事件名 | 触发场景 |
| --- | --- |
| `message` | 所有消息（群聊 + 私聊） |
| `message.group` | 所有群聊消息 |
| `message.group.normal` | 普通群消息 |
| `message.private` | 所有私聊消息 |
| `message.private.friend` | 好友私聊消息 |
| `message.private.group` / `message.private.group_self` | 群临时会话（具体子类型随协议端而异） |
| `message.guild.channel` | 频道消息（TRSS 适配器常见） |

### 3.2 通知事件（`notice`）

| 事件名 | 触发场景 | 常见特有字段 |
| --- | --- | --- |
| `notice.group.increase` | 新成员进群 | `e.user_id`、`e.group_id` |
| `notice.group.decrease` | 成员退群 / 被踢 | `e.user_id`、`e.operator_id` |
| `notice.group.recall` | 群消息撤回 | `e.message_id`、`e.user_id`、`e.operator_id` |
| `notice.group.ban` | 群禁言 / 解禁 | `e.user_id`、`e.duration`（0 为解禁） |
| `notice.group.admin` | 群管理员变动 | `e.user_id`、`e.set`（`true` 设为管理） |
| `notice.group.poke` | 群内戳一戳 | `e.operator_id`、`e.target_id` |
| `notice.friend.increase` | 新增好友 | `e.user_id` |
| `notice.friend.recall` | 好友撤回消息 | `e.message_id`、`e.user_id` |
| `notice.friend.poke` | 私聊戳一戳 | `e.operator_id`、`e.target_id` |

### 3.3 请求事件（`request`）

| 事件名 | 触发场景 | 常见处理方法 |
| --- | --- | --- |
| `request.friend` | 收到好友申请 | `await e.approve?.(true)`（同意） / `false`（拒绝） |
| `request.group.add` | 收到加群申请 | `await e.approve?.(true)` |
| `request.group.invite` | 收到邀请机器人进群请求 | `await e.approve?.(true)` |

::: warning 多协议兼容性提醒
不同协议端（ICQQ、OneBot v11 各种实现、Milky、Satori、官方 QQBot、微信等）上报的通知/请求事件字段名称与完整性并不完全一致。例如部分协议端不支持戳一戳，或请求事件上没有 `e.approve` 方法。

**建议**：
1. 始终使用可选链读取字段（如 `e.operator_id ?? e.user_id`）。
2. 调用审批动作前检查 `if (typeof e.approve === "function")`。
:::

## 四、实战案例

### 案例 1：群戳一戳回应（带精准事件类型提示）

::: tabs#lang

@tab JavaScript（主流推荐）

```js twoslash
/** @augments {plugin<"notice.group.poke">} */
export class PokeReplyPlugin extends plugin {
  constructor() {
    super({
      name: "戳一戳回应",
      dsc: "被群友戳一戳时做出回应",
      event: "notice.group.poke",
      priority: 5000,
    })
  }

  async accept() {
    // 只响应戳机器人的事件（注意不同协议 ID 可能是 string 或 number）
    if (String(this.e.target_id) !== String(this.e.self_id)) return

    const replies = [
      "别戳啦，再戳要坏掉啦！",
      "干嘛戳我呀 (｡•́︿•̀｡)",
      "Ciallo～(∠・ω< )⌒★",
    ]
    const text = replies[Math.floor(Math.random() * replies.length)]
    await this.reply(text)
  }
}
```

@tab TypeScript

```ts twoslash
export class PokeReplyPlugin extends plugin<"notice.group.poke"> {
  constructor() {
    super({
      name: "戳一戳回应",
      dsc: "被群友戳一戳时做出回应",
      event: "notice.group.poke",
      priority: 5000,
    })
  }

  async accept() {
    // 只响应戳机器人的事件（注意不同协议 ID 可能是 string 或 number）
    if (String(this.e.target_id) !== String(this.e.self_id)) return

    const replies = [
      "别戳啦，再戳要坏掉啦！",
      "干嘛戳我呀 (｡•́︿•̀｡)",
      "Ciallo～(∠・ω< )⌒★",
    ]
    const text = replies[Math.floor(Math.random() * replies.length)]
    await this.reply(text)
  }
}
```

:::

### 案例 2：自动审核带口令的加群申请

```js
export class AutoApproveGroupPlugin extends plugin {
  constructor() {
    super({
      name: "自动审批加群",
      dsc: "验证入群口令并自动通过申请",
      event: "request.group.add",
      priority: 5000,
    })
  }

  async accept(e) {
    const comment = String(e.comment || "")
    logger.info(`[自动审批] 群 ${e.group_id} 收到用户 ${e.user_id} 申请：${comment}`)

    if (comment.includes("Yunzai暗号")) {
      if (typeof e.approve === "function") {
        await e.approve(true)
        logger.mark(`[自动审批] 已自动同意用户 ${e.user_id} 加入群 ${e.group_id}`)
      }
    }
  }
}
```

### 案例 3：使用 `accept()` 拦截全局消息（如敏感词过滤）

```js
export class WordFilterPlugin extends plugin {
  constructor() {
    super({
      name: "简易消息前置过滤",
      event: "message.group",
      priority: 100, // 靠前执行
    })
  }

  async accept(e) {
    if (e.isMaster) return // 不拦截主人

    if (e.msg && e.msg.includes("测试禁止词")) {
      await e.reply("检测到受限关键词，已中止后续指令响应。", true)
      // 返回字符串 "return" 阻止后续插件继续处理这条消息
      return "return"
    }
  }
}
```
