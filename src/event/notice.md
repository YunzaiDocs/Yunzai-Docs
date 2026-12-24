---
title: 通知事件
icon: bell
order: 3
tag:
  - Event
  - NoticeEvent
  - 群通知
  - 好友通知
---

通知事件（`post_type: "notice"`）表示群聊或好友关系中发生的状态变化（如新成员入群、消息撤回、禁言、戳一戳等）。由于通知事件不包含聊天文本，需通过插件类的 **`accept(e)`** 方法处理。

::: warning 跨协议字段完整性提醒
不同协议端（ICQQ、OneBot v11 各实现、Milky、Satori、QQBot、微信等）上报的通知事件种类与字段完整度并不相同。读取非核心字段时请**始终使用可选链与默认值**（例如 `e.operator_id ?? e.user_id`）。
:::

## 一、群通知事件（`notice.group.*`）

所有群通知事件都继承 `GroupNoticeEvent`，共享以下字段：

| 公共字段 | 类型 | 说明 |
| --- | --- | --- |
| `e.post_type` | `"notice"` | 事件大类 |
| `e.notice_type` | `"group"` | 通知类型 |
| `e.isGroup` | `true` | 群事件标记 |
| `e.group_id` | `string \| number` | 发生通知的群号 |
| `e.group` | `Group` | 当前群操作对象（可 `e.group?.sendMsg(...)`） |

### 群通知子事件明细表

| `event` 监听值 | `sub_type` | 触发场景 | 关键专用字段 |
| --- | --- | --- | --- |
| `notice.group.increase` | `"increase"` | 新成员加入群聊 | `e.user_id`（新成员 ID）、`e.nickname`（昵称） |
| `notice.group.decrease` | `"decrease"` | 成员主动退群或被踢 | `e.user_id`（离开成员）、`e.operator_id`（操作者；主动退群时等于 `user_id`）、`e.dismiss`（是否群解散）、`e.member?` |
| `notice.group.recall` | `"recall"` | 群消息被撤回 | `e.message_id`（被撤回消息 ID）、`e.user_id`（原发送者）、`e.operator_id`（执行撤回者）、`e.time` |
| `notice.group.ban` | `"ban"` | 群员被禁言或解除禁言 | `e.user_id`（被操作者）、`e.operator_id`（管理员）、`e.duration`（禁言秒数，`0` 为解禁） |
| `notice.group.admin` | `"admin"` | 群管理员任免变更 | `e.user_id`（变更成员）、`e.set`（`true` 设为管理，`false` 取消管理） |
| `notice.group.poke` | `"poke"` | 群内戳一戳 | `e.operator_id`（发起者）、`e.target_id`（被戳目标）、`e.action`（动作描述）、`e.suffix` |
| `notice.group.sign` | `"sign"` | 群打卡 | `e.user_id`、`e.nickname`、`e.sign_text`（打卡提示） |
| `notice.group.transfer` | `"transfer"` | 群主转让 | `e.operator_id`（原群主）、`e.user_id`（新群主） |
| `notice.group.upload` | `"upload"` | 群文件上传（常见于 OneBot v11） | `e.user_id`、`e.file`（文件信息对象） |

## 二、好友通知事件（`notice.friend.*`）

所有好友通知事件都继承 `FriendNoticeEvent`，共享以下字段：

| 公共字段 | 类型 | 说明 |
| --- | --- | --- |
| `e.post_type` | `"notice"` | 事件大类 |
| `e.notice_type` | `"friend"` | 通知类型 |
| `e.isPrivate` | `true` | 私聊事件标记 |
| `e.user_id` | `string \| number` | 对方账号 ID |
| `e.friend` | `Friend` | 好友操作对象 |

### 好友通知子事件明细表

| `event` 监听值 | `sub_type` | 触发场景 | 关键专用字段 |
| --- | --- | --- | --- |
| `notice.friend.increase` | `"increase"` | 新增好友 | `e.user_id`、`e.nickname` |
| `notice.friend.decrease` | `"decrease"` | 好友删除/减少 | `e.user_id`、`e.nickname` |
| `notice.friend.recall` | `"recall"` | 好友撤回消息 | `e.operator_id`、`e.message_id`、`e.time` |
| `notice.friend.poke` | `"poke"` | 私聊戳一戳 | `e.operator_id`、`e.target_id`、`e.action`、`e.suffix` |

## 三、通配符监听与 JavaScript 示例

利用 `*` 通配符可以用一个插件同时捕获群聊和私聊的撤回事件：

```js twoslash
/** @augments {plugin<"notice.group.decrease">} */
export class LeaveNoticePlugin extends plugin {
  constructor() {
    super({
      name: "退群播报示例",
      dsc: "区分群成员主动退群与被管理员踢出",
      event: "notice.group.decrease",
      priority: 5000,
    })
  }

  async accept() {
    const e = this.e
    // 忽略机器人自身退群
    if (String(e.user_id) === String(e.self_id)) return

    const kicked = e.operator_id && String(e.operator_id) !== String(e.user_id)
    const tip = kicked
      ? `成员 ${e.user_id} 已被管理员 ${e.operator_id} 移出本群。`
      : `成员 ${e.user_id} 离开了本群。`

    await this.reply(tip)
  }
}
```
