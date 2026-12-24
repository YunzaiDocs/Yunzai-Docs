---
title: 上下文与多轮对话
icon: arrows-turn-to-dots
order: 4
tag:
  - 上下文
  - Context
  - 多轮对话
  - setContext
  - awaitContext
---

在实际功能中，经常需要机器人向用户提问、等待用户发送下一条（甚至连续多条）消息再继续执行——例如「猜数字游戏」「分步绑定账号」「确认是否删除数据」。

Yunzai 在 `plugin` 基类中原生内置了**上下文（Context）系统**，支持**回调方法式（`setContext`）**和**协程等待式（`awaitContext`）**两种多轮交互写法。

## 一、核心 API 与流转原理 <Badge text="存在差异" type="warning" vertical="middle" />

```mermaid
sequenceDiagram
    actor User as 用户
    participant Loader as 插件加载器
    participant Plugin as 你的插件实例

    User->>Loader: 第 1 轮：发送 "#猜数字"
    Loader->>Plugin: new Plugin() 并调用 startGame(e1)
    Plugin->>Loader: this.setContext("onGuess", isGroup, 60)<br/>保存旧事件 e1（可挂载自定义状态）
    Plugin-->>User: 回复「请输入 1~100 的数字」

    User->>Loader: 第 2 轮：发送 "42"（新事件 e2）
    Loader->>Plugin: new Plugin() 优先命中上下文 Hook<br/>注入 this.e = e2，调用 onGuess(e1)
    Note right of Plugin: 参数 context = 旧事件 e1<br/>this.e = 新事件 e2
    Plugin->>Loader: 猜对后调用 this.finish("onGuess", isGroup)
    Plugin-->>User: 回复「恭喜猜对啦！」
```

| 方法 | 参数与默认值 | 说明 |
| --- | --- | --- |
| `this.setContext(type, isGroup, time, timeout)` | `isGroup = false`, `time = 120`, `timeout = "操作超时已取消"` | 开启上下文：下一条匹配用户/群的消息到来时，执行本类的 `this[type](oldEvent)` 方法 |
| `this.getContext(type?, isGroup?)` | `type` 可选 | 读取当前保存的上下文对象；不传 `type` 时返回该会话键下的全部上下文映射 |
| `this.finish(type, isGroup?)` | `isGroup = false` | **手动结束上下文**并清除超时定时器（非常重要！忘了结束会一直拦截用户消息） |
| `await this.awaitContext(isGroup?, time?, timeout?)` | 同 `setContext` 后三个参数 | 以 `Promise` 方式等待下一条消息，收到时 resolve 为**新消息事件 `e`**，超时返回 `false` |

### `isGroup` 参数到底代表什么？

很多新手会误以为「只要在群里就应该传 `isGroup = true`」，其实不是！`isGroup` 决定的是**谁的下一条消息会触发上下文**：

- **`isGroup = false`（按用户隔离，最常用！）**：无论在私聊还是群聊，**只等待触发者本人**的下一条消息（其他人发言不会触发）。
- **`isGroup = true`（按群隔离）**：整个群里**任意群成员**发的下一条消息都会触发该上下文（适合「全群一起猜数字」「成语接龙」「抢答」等群体互动游戏！）。

## 二、新手最容易踩的 3 个大坑 <Badge text="高危易坑" type="danger" vertical="middle" />

### 坑 1：回调参数 `context` 是旧事件，新消息在 `this.e`！

当用户的下一条消息触发 `setContext("nextStep")` 注册的方法时：
- **方法的参数 `context`**：是你调用 `setContext()` 那一刻保存下来的**旧事件对象**。
- **`this.e`**：才是用户刚刚发来的**新消息事件对象**！

```js
async nextStep(context) {
  // [!code error] ❌ 错误：context.msg 是上一轮触发命令时的旧文本（比如 "#绑定"）！
  const wrong = context.msg

  // [!code ++] ✅ 正确：从 this.e 读取用户刚刚发送的新内容！
  const newMsg = this.e.msg
}
```

### 坑 2：不要把多轮状态存在 `this.xxx` 实例属性上！

由于加载器每次触发规则或上下文回调时都会 `new` 一个**新的插件实例**，你在第一轮写的 `this.answer = 42` 在下一轮回调里会变成 `undefined`！

**正确存状态的方式**：
1. 直接挂在 `setContext` 返回的旧事件对象 `e` 上（如 `e._answer = 42`，下一轮从 `context._answer` 读取）；
2. 或者存在模块顶层的 `Map` / `redis` 中。

### 坑 3：`finish()` 传入的 `isGroup` 必须与 `setContext()` 完全一致！

如果开启时写了 `this.setContext("guess", true)`，结束时却只写了 `this.finish("guess")`（默认 `false`），上下文键对不上，**上下文永远不会被清除**，会导致整个群被锁死直到超时！

## 三、Miao-Yunzai 与 TRSS-Yunzai 的上下文差异 <Badge text="存在差异" type="warning" vertical="middle" />

::: caution 双框架重要差异：群聊慎用 `awaitContext(true)`！
| 差异点 | TRSS-Yunzai | Miao-Yunzai |
| --- | --- | --- |
| **上下文隔离键 `conKey`** | `${name}.${self_id}.${group_id \| user_id}`（**含 `self_id`**，多账号互不干扰） | `${name}.${group_id \| user_id}`（不含 `self_id`） |
| **重复调用 `setContext`** | 自动清除旧超时定时器，并将旧的 `awaitContext` Promise resolve 为 `false` | 直接覆盖对象，**不会清理旧定时器**，旧超时到达时可能误删新上下文 |
| **`awaitContext(true)` 群聊结束清理** | ✅ 已修复：`resolveContext` 遍历 `[false, true]` 正确清理群上下文 | ❌ **存在已知缺陷**：`resolveContext()` 仅调用了 `this.finish("resolveContext")`（未传 `isGroup`），导致群聊 `awaitContext(true)` 完成后不会清除群上下文！ |

**跨框架安全建议**：
- 个人单人多轮交互（`isGroup = false`）：`setContext` 与 `awaitContext` 在双框架下均工作良好。
- 全群多人共享多轮交互（`isGroup = true`）：**跨框架请务必使用 `setContext` + 显式 `this.finish(type, true)`**，不要在 Miao-Yunzai 中使用 `awaitContext(true)`！
:::

## 四、实战示例

### 示例 1：`setContext` 模式 —— 全群猜数字游戏 <Badge text="双框架通用" type="tip" vertical="middle" />

```js twoslash
export class GuessNumberPlugin extends plugin {
  constructor() {
    super({
      name: "猜数字游戏",
      dsc: "演示 setContext 全群多轮交互与状态传递",
      event: "message",
      priority: 5000,
      rule: [{ reg: "^#猜数字$", fnc: "startGame" }],
    })
  }

  async startGame(e = this.e) {
    const isGroup = Boolean(e.isGroup)

    // 把游戏状态存到当前事件对象上（下一轮通过 context 参数取回）
    const ctx = this.setContext("onGuess", isGroup, 60, "60 秒到了还没猜中，游戏结束！")
    ctx._answer = Math.floor(Math.random() * 100) + 1
    ctx._tries = 0

    await e.reply("我心里想了一个 1 ~ 100 的整数，快来猜猜看吧！（发送「取消」可退出）")
    return true
  }

  /**
   * context 是 startGame 时的旧事件（保存着 _answer 和 _tries）
   * this.e 是用户刚刚发来的新消息事件
   * @param {any} context
   */
  async onGuess(context) {
    const e = this.e
    const isGroup = Boolean(e.isGroup)
    const text = (e.msg || "").trim()

    if (text === "取消" || text === "#退出") {
      this.finish("onGuess", isGroup)
      await e.reply(`已结束游戏，正确答案是 ${context._answer}。`)
      return true
    }

    const num = Number.parseInt(text, 10)
    if (Number.isNaN(num)) {
      // 返回 "continue"：不拦截普通聊天，让这条消息继续交给其他插件处理！
      return "continue"
    }

    context._tries += 1

    if (num === context._answer) {
      this.finish("onGuess", isGroup)
      await e.reply(`🎉 恭喜猜对啦！答案就是 ${context._answer}，一共猜了 ${context._tries} 次！`, true)
      return true
    }

    await e.reply(num < context._answer ? "太小了，往大点猜~" : "太大了，往小点猜~", true)
    return true
  }
}
```

::: tip 绝妙技巧：返回 `"continue"` 不干扰正常聊天
在上面的 `onGuess` 里，如果群友只是在正常聊天（发的不是数字），上下文方法返回字符串 **`"continue"`**（TRSS 与 Miao 均支持），加载器就会跳过当前上下文并把这条消息正常放行给后续插件！这让全群游戏的体验大大提升。
:::

### 示例 2：`awaitContext` 模式 —— 线性问答确认（个人会话）

对于个人（`isGroup = false`）的连续追问，使用 `await this.awaitContext(false, 60)` 可以像写同步代码一样线性编写，逻辑非常直观：

```js twoslash
export class ConfirmActionPlugin extends plugin {
  constructor() {
    super({
      name: "二次确认示例",
      event: "message",
      priority: 5000,
      rule: [{ reg: "^#清空缓存$", fnc: "askClear", permission: "master" }],
    })
  }

  async askClear(e = this.e) {
    await e.reply("确认要清空插件缓存吗？请在 30 秒内回复「确认」继续，回复其他内容取消。", true)

    // 等待触发者本人（isGroup = false）的下一条消息，最多等 30 秒
    const next = await this.awaitContext(false, 30, "超时未确认，已自动取消操作。")
    if (!next) {
      // 注意：awaitContext 超时时只会 resolve(false)，不会自动回复超时文案！
      await e.reply("超时未确认，已自动取消操作。", true)
      return true
    }

    if (next.msg.trim() === "确认") {
      await next.reply("✅ 缓存已清空！", true)
    } else {
      await next.reply("已取消清空操作。", true)
    }
    return true
  }
}
```

::: info 细节提醒：`awaitContext` 超时不会自动回复消息
查阅双框架源码可见：超时触发时如果存在 `SymbolResolve`（即通过 `awaitContext` 创建的），框架只执行 `resolve(false)`，**不会自动帮你发送 `timeout` 提示语**。因此使用 `awaitContext` 时，请在 `if (!next)` 分支里手动提示用户已超时。
:::
