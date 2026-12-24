---
title: 5 分钟快速上手
icon: play
order: 2
tag:
  - 快速上手
  - 入门
  - 示例
---

本章用最直观的代码示例，带你 5 分钟内跑通 Yunzai 插件最常用的五大能力：**消息命令、富文本回复、通知监听、多轮对话、定时任务**。

::: tip 交互式类型提示
本文档中支持类型检查的代码块已启用 **Twoslash**。将鼠标悬停在 `plugin`、`this.e`、`segment`、`redis`、`Bot` 等符号上，即可直接查看它们的真实类型与说明！
:::

## 准备工作：新建一个单文件插件

Yunzai 自带一个专门放临时/测试单文件插件的目录：`plugins/example/`。

在该目录下新建一个文件 `plugins/example/hello.js`（文件名随意，必须以 `.js` 结尾）：

::: tip 单文件插件支持热更新
`plugins/example/` 目录下没有 `index.js`，因此框架会自动监听该目录下所有一级 `.js` 文件的**新增、修改与删除**。你保存文件后，等待几秒观察控制台日志即可自动重载，无需频繁重启！

（详细加载与热更新规则请见 [插件加载、生命周期与热更新](../basics/lifecycle.md)。）
:::

## 1. 第一个命令插件：问候与富文本消息 <Badge text="双框架通用" type="tip" vertical="middle" />

将下面的代码复制到 `plugins/example/hello.js` 中并保存：

```js twoslash
export class HelloPlugin extends plugin {
  constructor() {
    super({
      name: "打招呼示例",
      dsc: "演示命令匹配与多种消息发送方式",
      event: "message", // 监听所有消息（含群聊与私聊）
      priority: 5000,   // 优先级，数字越小越先执行
      rule: [
        {
          reg: "^#打招呼$", // 正则表达式：精确匹配「#打招呼」
          fnc: "sayHello",  // 匹配成功后执行的类方法名
          log: true,        // 是否在控制台打印执行日志
        },
      ],
    })
  }

  /**
   * 命令执行方法：参数 e 就是当前消息事件对象
   * @param {typeof this.e} e
   */
  async sayHello(e) {
    // 1. 回复纯文本消息
    await e.reply("这是一条纯文本消息~")

    // 2. 回复单张网络图片
    await e.reply(segment.image("https://t.alcy.cc/xhl"))

    // 3. 组合发送（文本 + @发送者 + 图片）
    await e.reply([
      segment.at(e.user_id),
      " 早上好！\n", // 使用 \n 换行
      "今天也要开开心心写代码呀~",
      segment.image("https://t.alcy.cc/xhl"),
    ])

    // 4. 引用原消息回复，附加 @，并在 10 秒后自动撤回
    await e.reply("这条消息会在 10 秒后自动撤回", true, {
      at: true,
      recallMsg: 10,
    })

    // 返回 true 表示已处理完成，阻止继续匹配后面的插件
    return true
  }
}
```

保存后，向你的机器人（或在 TRSS 控制台的 `stdin`）发送 `#打招呼`，就能看到回复啦！

::: warning Miao-Yunzai / TRSS-Yunzai 差异提醒：自动撤回行为不同
在 `e.reply(msg, quote, { recallMsg: 10 })` 中：
- **Miao-Yunzai**：10 秒后**仅撤回机器人发出的回复消息**。
- **TRSS-Yunzai**：10 秒后会**同时尝试撤回机器人回复的消息与用户触发的原消息**！

如果不希望误撤用户消息，请查阅 [事件对象 `e`、回复与消息段](../core/event-and-message.md#二、e-reply-详解)。
:::

::: details 萌新小课堂：代码里的关键概念逐行拆解
- **`export class HelloPlugin extends plugin`**：导出一个继承自全局基类 `plugin` 的类。类名可自定义（建议大驼峰命名），同一个文件里也可以导出多个插件类。
- **`super({ ... })`**：调用父类构造函数，把插件的名称、监听事件、优先级和命令规则告诉框架。
- **`reg: "^#打招呼$"`**：正则表达式。`^` 表示消息开头，`$` 表示消息结尾，合起来就是“消息内容必须刚好是 `#打招呼`”。若想支持带参数，例如 `#打招呼 小明`，可以写成 `^#打招呼\\s*(.*)$` 或正则字面量 `/^#打招呼\s*(.*)$/`。
- **`async / await`**：发送消息、读写 Redis 都是异步网络操作，加上 `async` 和 `await` 可以保证按顺序执行并等待发送完成。
- **`return true`**：告诉框架“这条消息我已经处理完了，不用再传给优先级更低的插件”。如果你只是顺便检查一下、希望后续插件继续处理，则应 `return false`。
:::

## 2. 带参数的命令与权限控制 <Badge text="存在差异" type="warning" vertical="middle" />

实际开发中，命令往往带有参数，且某些敏感操作只允许主人或群管理员使用：

```js twoslash
export class EchoPlugin extends plugin {
  constructor() {
    super({
      name: "复读与权限示例",
      dsc: "提取命令参数并限制触发权限",
      event: "message",
      priority: 5000,
      rule: [
        {
          reg: /^#说\s+(.+)$/,
          fnc: "say",
        },
        {
          reg: "^#查看状态$",
          fnc: "status",
          permission: "master", // 仅机器人主人可触发
        },
      ],
    })
  }

  async say(e = this.e) {
    // 用正则提取参数部分
    const match = e.msg.match(/^#说\s+(.+)$/)
    const content = match?.[1]?.trim()
    if (!content) return false

    await e.reply(`你让我说：${content}`, true)
    return true
  }

  async status(e = this.e) {
    const mode = e.isGroup ? `群聊(${e.group_id})` : "私聊"
    await e.reply(`当前触发场景：${mode}\n当前触发者：${e.user_id}`)
    return true
  }
}
```

::: warning Miao-Yunzai / TRSS-Yunzai 差异提醒：权限规则细节
当 `permission` 设为 `"admin"` 或 `"owner"` 时：
- **TRSS-Yunzai**：`e.isMaster`（主人）会自动绕过所有权限检查，且 `admin` 包含群主和管理员。
- **Miao-Yunzai**：`e.isMaster` **不会**绕过 `admin` / `owner` 检查，且 `admin` 仅检查 `e.member.is_admin`（群主可能被拦截）。

如果希望「主人、群主或管理员都能用」，建议不依赖 `rule.permission`，而在方法内手动判断！详见 [插件基类、消息命令与权限](../core/plugin-and-rule.md#五、权限系统)。
:::

## 3. 监听群通知：新人进群欢迎 <Badge text="双框架通用" type="tip" vertical="middle" />

修改 `event` 字段并实现 `accept()` 方法，就可以监听入群、退群、戳一戳、加群请求等非消息事件：

```js twoslash
/** @augments {plugin<"notice.group.increase">} */
// ---cut---
export class WelcomePlugin extends plugin {
  constructor() {
    super({
      name: "进群欢迎",
      dsc: "新成员进群时发送欢迎语并附带防刷屏冷却",
      event: "notice.group.increase",
    })
  }

  /** 收到对应事件时会自动执行 accept 方法 */
  async accept() {
    // 忽略机器人自己进群
    if (String(this.e.user_id) === String(this.e.self_id)) return

    // 使用 Redis 做 30 秒冷却，防止批量拉人时刷屏
    const key = `my-plugin:welcome:${this.e.self_id}:${this.e.group_id}`
    if (await redis.get(key)) return
    await redis.set(key, "1", { EX: 30 })

    await this.reply([
      segment.at(this.e.user_id),
      " 欢迎新朋友加入本群！🎉",
    ])
  }
}
```

::: tip 细节好评：为什么要用 `String(...)` 比较 ID？
在 Miao-Yunzai 中 `user_id` / `self_id` 通常是数字（如 `123456`），而在 TRSS-Yunzai 的多协议环境中它们可能是字符串（如 `"123456"` 或 `"wxid_xxx"`）。统一转字符串比较，或避免写死纯数字假设，是跨框架开发的好习惯！
:::

## 4. 多轮对话：使用上下文（Context） <Badge text="双框架通用" type="tip" vertical="middle" />

想让机器人问一句话，然后等待用户下一条回复再继续处理？只需 `setContext()` 和 `finish()`：

```js twoslash
export class RepeatContextPlugin extends plugin {
  constructor() {
    super({
      name: "上下文复读示例",
      dsc: "引导用户输入内容并复读",
      event: "message",
      priority: 5000,
      rule: [
        {
          reg: "^#复读$",
          fnc: "askContent",
          permission: "master",
        },
      ],
    })
  }

  async askContent(e = this.e) {
    // 开启上下文：用户发下一条消息时会触发本类的 doRepeat 方法
    // 参数：方法名、是否群聊上下文、超时秒数、超时提示
    this.setContext("doRepeat", e.isGroup, 60, "太久没回复，已取消复读~")
    await e.reply("请在 60 秒内发送要复读的内容：", false, { at: true })
    return true
  }

  /**
   * 注意：参数 context 是触发 #复读 时的「旧事件」，新消息在 this.e 中！
   */
  async doRepeat() {
    // 拿到消息后立刻结束上下文，避免一直拦截用户发言
    this.finish("doRepeat", this.e.isGroup)
    await this.reply(this.e.message)
    return true
  }
}
```

## 5. 定时任务：每天准时问好 <Badge text="高危易坑" type="danger" vertical="middle" />

::: caution 双框架高危避坑：定时任务必须在 `super()` 之后赋值！
很多教程会把 `task` 直接写在 `super({ task: { ... } })` 里。**这在 TRSS-Yunzai 里能跑，但在 Miao-Yunzai 里会直接失效！**

原因：Miao-Yunzai 的 `plugin` 构造函数会重建 `this.task` 并强制把 `name` 置空为 `""`，而其加载器只收集 `i.cron && i.name` 的任务，导致任务被静默丢弃！

**请始终按下方推荐写法，在 `super()` 之后直接给 `this.task` 赋值，并确保 `fnc` 是函数而不是字符串！**
:::

```js twoslash
export class DailyTaskPlugin extends plugin {
  constructor() {
    super({
      name: "每日定时问好",
      dsc: "演示双框架通用的定时任务写法",
      event: "message",
      priority: 5000,
      rule: [
        { reg: "^#手动报时$", fnc: "sendNoonTip", permission: "master" },
      ],
    })

    // ✅ 在 super() 之后赋值，双框架 100% 兼容！
    this.task = {
      name: "每天中午问好",
      cron: "0 30 12 * * *", // 每天 12:30:00（6 位 cron：秒 分 时 日 月 周）
      fnc: async () => {
        await this.sendNoonTip()
      },
      log: true,
    }
  }

  /**
   * 注意：定时任务触发时没有 e，不能直接假设 this.e 存在
   * @param {typeof this.e} [e]
   */
  async sendNoonTip(e) {
    const text = "中午好呀，记得按时吃饭！🍱"
    if (e?.reply) {
      await e.reply(text)
      return true
    }

    // 后台定时任务主动推送日志（主动发群/好友消息详见定时任务章节）
    logger.mark(`[每日定时问好] ${text}`)
  }
}
```

::: info 6 位 Cron 表达式速记
Yunzai 采用 **6 位 Cron 表达式**，从左到右依次为：`秒 分 时 日 月 星期`

| 表达式 | 执行频率 |
| --- | --- |
| `*/10 * * * * *` | 每 10 秒执行一次 |
| `0 */5 * * * *` | 每 5 分钟执行一次 |
| `0 0 8 * * *` | 每天 08:00:00 执行 |
| `0 30 12 * * 1-5` | 每周一至周五 12:30:00 执行 |
:::

## 恭喜通关快速上手！

你已经掌握了单文件插件的基本写法。接下来，如果想把零散的小脚本升级为一个**结构清晰、支持配置文件、带精美渲染图、带锅巴网页设置且兼容双框架**的完整插件包，请继续阅读下一章的从零到一实战教程：

```component VPBanner
title: 实战：从零构建完整插件（CookBook）
content: 跟着步骤亲手打造一个规范的多文件插件包，打通工程结构、Redis 持久化、配置管理、图片渲染与锅巴后台。
logo: /logo.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 开始完整实战
    link: ./cookbook.md
```
