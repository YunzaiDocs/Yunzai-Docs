---
title: 事件信息
icon: bolt
order: 0
tag:
  - Event
  - 事件信息
  - 参考
---

本章参考标准事件驱动模型，集中列出 **Yunzai-Bot** 插件开发中所有核心事件对象（`e`）的继承结构、监听名称、属性字段与方法，并对 **TRSS-Yunzai** 与 **Miao-Yunzai** 的差异字段做出特别标注。

::: tip 如何使用本参考？
- 不知道某个事件怎么写监听代码？先看教程 [通知、请求与事件监听](../dev/core/notice-and-request.md)。
- 写代码时想速查 `e` 上有哪些属性、某个通知事件带什么字段？直接查下面 4 个精简专题页！
:::

## 一、事件体系总览

```mermaid
flowchart TD
    BASE["事件公共基类 CustomEvent<br/>self_id / user_id / bot / isMaster / reply() / runtime"]
    BASE --> MSG["消息事件 MessageEvent<br/>message.*"]
    BASE --> NTC["通知事件 NoticeEvent<br/>notice.*"]
    BASE --> REQ["请求事件 RequestEvent<br/>request.*"]

    MSG --> MSG_G["群聊消息 message.group.*"]
    MSG --> MSG_P["私聊消息 message.private.*"]
    MSG --> MSG_C["频道消息 message.guild.channel"]

    NTC --> NTC_G["群通知 notice.group.*<br/>入群 / 退群 / 撤回 / 禁言 / 戳一戳等"]
    NTC --> NTC_F["好友通知 notice.friend.*<br/>增减好友 / 撤回 / 戳一戳"]

    REQ --> REQ_F["好友申请 request.friend"]
    REQ --> REQ_GA["加群申请 request.group.add"]
    REQ --> REQ_GI["群邀请 request.group.invite"]
```

## 二、事件分类导航

<div class="vp-card-container">

```component VPCard
title: 事件基类（Base）
desc: 所有事件共享的公共字段、e.reply() 回复签名、会话对象（group / friend / member / bot）与双框架差异。
link: ./base.md
```

```component VPCard
title: 消息事件（Message）
desc: 群聊、私聊与频道消息事件的全部属性（e.msg / e.img / e.at / e.file / e.reply_id）及扁平消息段结构。
link: ./message.md
```

```component VPCard
title: 通知事件（Notice）
desc: 群成员增减、撤回、禁言、管理变更、戳一戳、打卡、转让与好友通知事件的字段速查。
link: ./notice.md
```

```component VPCard
title: 请求事件（Request）
desc: 好友申请、加群申请与拉群邀请事件的字段、e.approve() 审批方法与协议端兼容写法。
link: ./request.md
```

</div>

## 三、常用 `event` 监听名称速查表

在插件构造函数 `super({ event: "..." })` 或规则 `rule: [{ event: "..." }]` 中，支持按 `.` 分层和 `*` 通配符监听：

| `event` 名称 | 触发方式 | 说明 | 兼容性 |
| --- | --- | --- | :---: |
| `message` | `rule` / `accept` | 所有消息（群聊 + 私聊） | <Badge text="通用" type="tip" /> |
| `message.group` | `rule` / `accept` | 所有群聊消息 | <Badge text="通用" type="tip" /> |
| `message.group.normal` | `rule` / `accept` | 普通群聊消息 | <Badge text="通用" type="tip" /> |
| `message.private` | `rule` / `accept` | 所有私聊消息 | <Badge text="通用" type="tip" /> |
| `message.private.friend` | `rule` / `accept` | 好友私聊消息 | <Badge text="通用" type="tip" /> |
| `message.guild.channel` | `rule` / `accept` | 频道子频道消息 | <Badge text="TRSS 适配器" type="info" /> |
| `notice.group.increase` | `accept` | 新成员进群 | <Badge text="通用" type="tip" /> |
| `notice.group.decrease` | `accept` | 群成员退群或被踢 | <Badge text="通用" type="tip" /> |
| `notice.group.recall` | `accept` | 群消息撤回 | <Badge text="通用" type="tip" /> |
| `notice.group.ban` | `accept` | 群禁言 / 解除禁言 | <Badge text="通用" type="tip" /> |
| `notice.group.admin` | `accept` | 群管理员变动 | <Badge text="通用" type="tip" /> |
| `notice.group.poke` | `accept` | 群内戳一戳 | <Badge text="视协议端" type="warning" /> |
| `notice.friend.increase` | `accept` | 新增好友 | <Badge text="通用" type="tip" /> |
| `notice.friend.recall` | `accept` | 好友撤回消息 | <Badge text="通用" type="tip" /> |
| `notice.*.recall` | `accept` | 通配：同时监听群撤回与好友撤回 | <Badge text="通用" type="tip" /> |
| `request.friend` | `accept` | 收到好友申请 | <Badge text="通用" type="tip" /> |
| `request.group.add` | `accept` | 收到加群申请 | <Badge text="通用" type="tip" /> |
| `request.group.invite` | `accept` | 收到拉机器人进群邀请 | <Badge text="通用" type="tip" /> |
