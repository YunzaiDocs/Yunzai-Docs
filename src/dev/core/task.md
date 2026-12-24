---
title: 定时任务
icon: clock
order: 5
tag:
  - 定时任务
  - task
  - cron
  - 兼容性
---

Yunzai 内置了基于 `node-schedule` 的定时任务调度器，只需在插件类上配置 `this.task`，框架就会在启动加载完成后自动按 Cron 表达式定期执行你的代码（如每日早安播报、定时推送提醒、定期清理临时文件等）。

## 一、双框架最高危兼容性警告 <Badge text="高危易坑" type="danger" vertical="middle" />

::: caution 必读：为什么很多定时任务在 Miao-Yunzai 里完全不执行？
这是新手和老手都最常中招的 **TRSS vs Miao 隐形大坑**！请看两套框架的源码真相：

1. **大坑一：`super({ task: ... })` 在 Miao-Yunzai 中会清空 `name` 并破坏数组！**
   Miao-Yunzai 的 `lib/plugins/plugin.js` 构造函数直接硬编码了：
   ```js
   // Miao-Yunzai 源码（lib/plugins/plugin.js）
   this.task = {
     name: "",             // [!code error] 你传入 super() 的 name 被强行覆盖成了空字符串！
     fnc: task.fnc || "",  // [!code error] 传数组也会在这里丢失！
     cron: task.cron || "",
   }
   ```
   紧接着 Miao-Yunzai 的 `loader.js` 收集任务时检查的是 `if (i.cron && i.name)`！因为 `name` 变成了 `""`，**你在 `super()` 里写的定时任务在 Miao-Yunzai 里会被直接静默丢弃，连报错都没有！**

2. **大坑二：`fnc` 必须是函数，绝不能写字符串方法名！**
   部分早年旧教程会教你写 `fnc: "morningReport"`（字符串）。但无论当前 TRSS-Yunzai 还是 Miao-Yunzai，执行任务时都是直接调用 `await i.fnc()`——**传字符串会直接报 `TypeError: i.fnc is not a function`**！

3. **大坑三：`log` 字段默认值相反！**
   - **TRSS-Yunzai**：默认输出 `mark` 日志，只有显式设 `log: false` 才降为 `debug`。
   - **Miao-Yunzai**：默认**不输出**日志，只有显式设 `log: true` 才输出 `mark` 日志。
:::

## 二、唯一推荐的跨框架安全写法 <Badge text="双框架通用" type="tip" vertical="middle" />

记住口诀：**`super()` 后赋 `this.task`，必填 `name` + 6 位 `cron` + 函数型 `fnc` + 显式 `log`！**

::: tabs#task-count

@tab 单个定时任务

```js twoslash
export class DailyMorningPlugin extends plugin {
  constructor() {
    super({
      name: "每日早报",
      dsc: "每天早上 8 点执行定时任务",
      event: "message",
      priority: 5000,
      rule: [
        { reg: "^#手动早报$", fnc: "morningTask", permission: "master" },
      ],
    })

    // ✅ 在 super() 之后直接赋值 this.task，TRSS 与 Miao 100% 兼容！
    this.task = {
      name: "每日早报推送",          // 必须非空，否则 Miao 不收集
      cron: "0 0 8 * * *",         // 6 位 cron：每天 08:00:00
      fnc: async () => {
        await this.morningTask()
      },                           // 必须是返回 void / Promise<void> 的函数
      log: true,                   // 显式指定日志开关，行为更统一
    }
  }

  /**
   * 注意：后台定时触发时没有消息事件，e 为 undefined！
   * @param {typeof this.e} [e]
   */
  async morningTask(e) {
    const content = `早上好！现在是 ${new Date().toLocaleString()}`

    // 如果是通过命令手动触发的，直接回复当前会话
    if (e?.reply) {
      await e.reply(content)
      return true
    }

    // 后台定时触发时的逻辑
    logger.mark(`[每日早报] 定时执行：${content}`)
  }
}
```

@tab 多个定时任务（数组写法）

在 `super()` 之后将 `this.task` 赋值为数组，两套框架的 `collectTask()` 均原生支持遍历数组：

```js twoslash
export class MultiTaskPlugin extends plugin {
  constructor() {
    super({
      name: "多定时任务示例",
      dsc: "同一个插件注册多个定时任务",
    })

    // ✅ 在 super() 之后赋值数组，双框架均支持
    this.task = [
      {
        name: "整点报时",
        cron: "0 0 * * * *",
        fnc: () => this.hourlyTick(),
        log: false,
      },
      {
        name: "每日零点清理临时缓存",
        cron: "0 0 0 * * *",
        fnc: () => this.cleanCache(),
        log: true,
      },
    ]
  }

  async hourlyTick() {
    logger.debug(`[整点报时] 当前时间：${new Date().getHours()}:00`)
  }

  async cleanCache() {
    logger.mark("[清理缓存] 每日零点清理完成")
  }
}
```

:::

## 三、6 位 Cron 表达式详解

Yunzai 使用 `node-schedule` 的 **6 位 Cron 表达式**（秒级精度），从左到右依次为：

```text
* * * * * *
│ │ │ │ │ └─ 星期 (0 - 7，0 和 7 都代表星期日)
│ │ │ │ └─── 月份 (1 - 12)
│ │ │ └───── 日期 (1 - 31)
│ │ └─────── 小时 (0 - 23)
│ └───────── 分钟 (0 - 59)
└─────────── 秒钟 (0 - 59)
```

### 常用 Cron 速查表

| 表达式 | 含义 |
| --- | --- |
| `*/10 * * * * *` | 每 10 秒执行一次 |
| `0 */5 * * * *` | 每 5 分钟执行一次（第 0 秒） |
| `0 0 * * * *` | 每小时整点执行 |
| `0 0 8 * * *` | 每天 08:00:00 执行 |
| `0 30 9,18 * * *` | 每天 09:30 和 18:30 各执行一次 |
| `0 0 9 * * 1-5` | 每周一至周五 09:00:00 执行 |
| `0 0 0 1 * *` | 每月 1 号零点执行 |

::: details TRSS 与 Miao 对 Cron 字符串的细微处理差异
- **TRSS-Yunzai**：会对 `cron` 按空白切分并截取前 6 段（`.split(/\s+/).slice(0, 6).join(" ")`），且如果多个任务的 `[name(cron)]` 完全相同，TRSS 会**跳过重复任务并打印警告**。
- **Miao-Yunzai**：直接原样把 `cron` 传给 `node-schedule`，不做重复去重检查。

**建议**：统一写规范的 6 段 Cron，且为每个任务取全局辨识度高的 `name`（例如 `"my-plugin:每日早报"`），避免撞名！
:::

## 四、在定时任务中主动发送消息 <Badge text="存在差异" type="warning" vertical="middle" />

定时任务是后台静默触发的，**没有 `e` 和 `this.e`**，不能调用 `this.reply()`！必须通过 `Bot` 对象主动向指定群或好友推送消息。

::: warning 注意：TRSS 与 Miao 主动发消息的 API 不同！
TRSS-Yunzai 提供 `Bot.sendGroupMsg(botId, groupId, msg)`、`Bot.sendFriendMsg(...)` 和 `Bot.sendMasterMsg(msg)`；**这些方法在 Miao-Yunzai 上全部不存在！**
:::

::: tabs#framework

@tab 双框架通用封装（推荐）

通过 `Array.isArray(Bot.uin)` 判断当前运行在 TRSS 还是 Miao，一套代码通吃两套框架：

```js
import cfg from "../../lib/config/config.js"

const isTRSS = () => Array.isArray(Bot.uin)

/** 双框架兼容：主动发送群消息 */
export async function pushGroupMsg(groupId, msg, botId = "") {
  try {
    if (isTRSS()) {
      return await Bot.sendGroupMsg(botId, groupId, msg)
    }
    const bot = (botId && Bot[botId]) || Bot
    return await bot.pickGroup(Number(groupId) || groupId).sendMsg(msg)
  } catch (err) {
    logger.error(`[定时推送] 发送群 ${groupId} 失败：`, err)
    return false
  }
}

/** 双框架兼容：主动发送消息给主人 */
export async function pushMasterMsg(msg) {
  try {
    if (isTRSS() && typeof Bot.sendMasterMsg === "function") {
      return await Bot.sendMasterMsg(msg)
    }
    const firstMaster = cfg.masterQQ?.[0]
    if (!firstMaster) return false
    return await Bot.pickUser(Number(firstMaster) || firstMaster).sendMsg(msg)
  } catch (err) {
    logger.error("[定时推送] 通知主人失败：", err)
    return false
  }
}
```

@tab 仅 TRSS-Yunzai

```js twoslash
// 传空字符串自动选择可用 Bot，也可显式指定 bot_id（多账号推荐显式指定）
await Bot.sendGroupMsg("", "123456789", "大家早上好！")
await Bot.sendFriendMsg("", "987654321", "每日提醒来啦~")
await Bot.sendMasterMsg("每日巡检完成，一切正常")
```

@tab 仅 Miao-Yunzai

```js
// Miao 的全局 Bot 即单个 icqq.Client 实例
await Bot.pickGroup(123456789).sendMsg("大家早上好！")
await Bot.pickUser(987654321).sendMsg("每日提醒来啦~")
```

:::

## 五、定时任务编写避坑清单

- **务必 `try / catch`**：虽然框架执行 `i.fnc()` 外层有异常捕获，但在批量循环推送多个群时，自己捕获单群异常才能避免因为一个群退群/被禁言导致后面几十个群全部漏发！
- **群发务必加延迟（防风控）**：向多个群推送消息时，每发一个群请 `await sleep(2000)` 甚至加一点随机抖动，避免瞬间并发发消息触发平台风控。
- **动态任务记得管理句柄**：如果要在运行时动态用 `node-schedule` 创建/取消任务，建议在模块级维护任务引用，并在 TRSS 中通过 `this.addCleanup?.(() => job.cancel())` 清理，防止热更新产生幽灵任务。
