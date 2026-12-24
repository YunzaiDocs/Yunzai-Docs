---
title: 请求事件
icon: user-plus
order: 4
tag:
  - Event
  - RequestEvent
  - 好友申请
  - 加群申请
---

请求事件（`post_type: "request"`）用于处理需要机器人审批的外部请求，包括**好友申请、加群申请与拉机器人进群邀请**，通过插件类的 `accept(e)` 方法监听。

## 一、请求事件公共基类（`RequestEvent`）

所有请求事件共享以下字段与快捷审批方法：

| 字段 / 方法 | 类型 | 说明 |
| --- | --- | --- |
| `e.post_type` | `"request"` | 事件大类 |
| `e.request_type` | `"friend" \| "group"` | 请求类型 |
| `e.sub_type` | `"add" \| "single" \| "invite"` | 请求子类型 |
| `e.user_id` | `string \| number` | 申请人或邀请人账号 ID |
| `e.nickname` | `string` | 申请人昵称 |
| `e.flag` | `string` | 请求标识（底层协议用于审批的凭据） |
| `e.seq` | `number` | 请求序列号 |
| `e.time` | `number` | 请求时间戳 |
| `e.approve(yes?)` | `(yes?: boolean) => Promise<boolean>` | **快捷审批方法**：`true` 同意，`false` 拒绝（调用前建议检查 `typeof e.approve === "function"`） |

## 二、三大请求子事件明细

### 1. 好友申请：`request.friend`（`FriendRequestEvent`）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `e.request_type` | `"friend"` | 好友请求 |
| `e.sub_type` | `"add" \| "single"` | `"add"` 为常规好友申请；`"single"` 表示对方已将你加为单向好友 |
| `e.comment` | `string` | 验证附加消息（申请理由） |
| `e.source` | `string` | 申请来源（如群号、QQ 号搜索等，视协议端提供） |
| `e.age` / `e.sex` | `number` / `string` | 年龄与性别（部分协议可能为空） |

### 2. 加群申请：`request.group.add`（`GroupRequestEvent`）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `e.request_type` | `"group"` | 群请求 |
| `e.sub_type` | `"add"` | 加群申请 |
| `e.group_id` | `string \| number` | 目标群号 |
| `e.group_name` | `string` | 目标群名称 |
| `e.comment` | `string` | 入群验证问题回答 / 申请附言 |
| `e.inviter_id` | `number \| string \| undefined` | 若为他人邀请进群，此处为邀请人 ID |
| `e.tips` | `string` | 附加申请提示 |

### 3. 拉群邀请：`request.group.invite`（`GroupInviteEvent`）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `e.request_type` | `"group"` | 群请求 |
| `e.sub_type` | `"invite"` | 邀请机器人进群 |
| `e.group_id` | `string \| number` | 被邀请加入的群号 |
| `e.group_name` | `string` | 目标群名称 |
| `e.role` | `"owner" \| "admin" \| "member"` | 邀请人在目标群内的身份（视协议端提供） |

## 三、JavaScript 实战示例：主人拉群自动同意

```js twoslash
/** @augments {plugin<"request.group.invite">} */
export class AutoAcceptInvitePlugin extends plugin {
  constructor() {
    super({
      name: "自动同意主人拉群",
      dsc: "仅自动同意机器人主人发起的群邀请",
      event: "request.group.invite",
      priority: 5000,
    })
  }

  async accept() {
    const e = this.e
    if (!e.isMaster) {
      logger.info(`[拉群邀请] 忽略非主人 ${e.user_id} 邀请加入群 ${e.group_id}`)
      return
    }

    if (typeof e.approve === "function") {
      await e.approve(true)
      logger.mark(`[拉群邀请] 已自动同意主人 ${e.user_id} 邀请加入群 ${e.group_id}`)
    }
  }
}
```

::: warning 注意不要随意在 `accept()` 里 `return "return"`
请求事件的 `accept()` 执行完后保持无返回值（`undefined`）即可，避免意外拦截框架内置插件（如 `plugins/other/` 中的默认请求通知逻辑）。
:::
