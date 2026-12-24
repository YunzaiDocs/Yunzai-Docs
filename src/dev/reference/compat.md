---
title: Miao 与 TRSS 差异全景及迁移指南
icon: code-compare
order: 3
tag:
  - Miao-Yunzai
  - TRSS-Yunzai
  - 兼容性
  - 迁移
---

虽然 **[Miao-Yunzai](https://github.com/yoimiya-kokomi/Miao-Yunzai)** 与 **[TRSS-Yunzai](https://github.com/TimeRainStarSky/Yunzai)** 源自同一代 Yunzai-Bot v3 血脉（甚至 `package.json` 版本号都写着 `3.1.3`），但两者的底层架构与大量细节已经显著分化。

本章汇总两套框架的**全量源码级差异对照表**、**可直接复用的跨框架兼容层模板**与**双向迁移检查清单**，帮助开发者避免在不知情的情况下写出单边崩溃或静默失效的插件！

## 一、底层架构差异总览

::: tabs#arch

@tab TRSS-Yunzai 架构

```mermaid
flowchart TD
    APP["app.js"] --> BOT["global.Bot = new Yunzai()<br/>多账号管理器 EventEmitter + Proxy"]
    BOT --> INIT["初始化配置 / 日志 / Redis"]
    BOT --> WEB["内置 HTTP / HTTPS / WebSocket 服务<br/>Bot.express / Bot.wss / Bot.wsf"]
    BOT --> PLG["PluginsLoader.load()<br/>加载插件与定时任务"]
    BOT --> LST["ListenerLoader.load()<br/>加载多协议适配器"]
    LST --> ADP["OneBot v11 / Milky / Satori / QQBot / stdin 等"]
    ADP --> SUB["注册多个子账号 Bot[self_id]"]
```

- **特点**：原生多账号、多平台协议；`Bot.uin` 为数组；`miao-plugin` / `genshin` 为可选插件；自带丰富的 `Bot.*` 扩展工具。
- **核心关注点**：ID 可能是字符串、不同适配器能力不齐、状态需按 `self_id` 隔离。

@tab Miao-Yunzai 架构

```mermaid
flowchart TD
    APP["app.js"] --> RUN["Yunzai.run()"]
    RUN --> CLI["new Yunzai(cfg.bot)<br/>继承自 icqq.Client（单 QQ 协议核心）"]
    CLI --> LST["ListenerLoader.load(bot)<br/>加载监听与插件"]
    LST --> LOGIN["bot.login(cfg.qq, cfg.pwd)<br/>登录单个 QQ 账号"]
    LOGIN --> GLOBAL["global.Bot = bot<br/>直接挂载单个 icqq.Client 实例"]
```

- **特点**：以单个 QQ / ICQQ 账号为核心；`Bot.uin` 是数字 QQ 号；强依赖 `miao-plugin` 和内置 `genshin` 模块；支持 `#yunzai` 快捷导入别名。
- **核心关注点**：无 TRSS 扩展 `Bot.*` 工具、无 HTTP/WS 服务、每条消息都会重新实例化全部插件类。

:::

## 二、全量差异排雷总表（按危险等级排序）

### 🔴 高危差异（极易导致静默失效或直接崩溃）

| 涉及领域 | TRSS-Yunzai 行为 | Miao-Yunzai 行为 | 双框架安全写法 |
| --- | --- | --- | --- |
| **定时任务 `task`** | `super({ task })` 支持对象或数组 | `super()` 构造器**强行清空 `name` 为 `""`**，导致 `collectTask()` 静默丢弃任务，且不认数组！ | **一律在 `super()` 之后写 `this.task = ...`**，必填非空 `name`、6 位 `cron` 与函数型 `fnc` |
| **`#yunzai` 导入别名** | ❌ **不支持**，直接报 `ERR_PACKAGE_IMPORT_NOT_DEFINED` | ✅ 支持 `import { Plugin } from "#yunzai"` | 统一用**相对路径**导入（`../../lib/plugins/plugin.js`）或全局 `plugin` |
| **全局 `Bot.*` 扩展工具** | ✅ 拥有 `Bot.makeLog`、`Bot.sleep`、`Bot.sendMasterMsg`、`Bot.sendGroupMsg`、`Bot.fileToUrl`、`Bot.download`、`Bot.exec`、`Bot.mkdir`、`Bot.getMap`、`Bot.em` 等 | ❌ **全部不存在**，调用直接 `TypeError: ... is not a function` | 日志用 `logger`，文件用 `node:fs/promises`，休眠用 `common.sleep`，主动发送走兼容封装 |
| **`cfg.getGroup()` 参数** | **`cfg.getGroup(bot_id, group_id)`**（2 个参数） | **`cfg.getGroup(group_id)`**（1 个参数） | 通过 `Array.isArray(Bot.uin)` 封装统一函数 |
| **Handler `call()` 空键保护** | ✅ 内部 `events[key] ?? []`，安全返回 `undefined` | ❌ 无空值保护，未注册 key 直接抛 `TypeError: not iterable` | 调用 `call()` 前**永远先 `if (e.runtime.handler.has(key))`** |
| **`common.mkdirs()`** | ✅ 正常导出 | ❌ **源码里漏导出了 `mkdirs`！** | 统一使用 Node.js 原生 `fs.mkdirSync(dir, { recursive: true })` |
| **`constructor()` 执行频次** | 启动时实例化 2 次，命中规则时实例化 | **每收到任意一条消息都把所有插件类 `new` 一次！** | `constructor()` 绝不写定时器、I/O、监听等任何副作用！ |

### 🟡 中危差异（导致逻辑错乱或部分用户报错）

| 涉及领域 | TRSS-Yunzai 行为 | Miao-Yunzai 行为 | 双框架安全写法 |
| --- | --- | --- | --- |
| **`e.reply` 的 `recallMsg`** | **同时撤回机器人回复与用户原消息！** | 仅撤回机器人回复的消息 | 不想误撤用户消息时，拿到 `res.message_id` 后自行 `setTimeout` 撤回 |
| **`e.reply` 发送失败返回值** | 返回 `{ error: [err] }`（**truthy 对象！**） | 返回 `undefined`（falsy） | 判失败写 `if (!res \|\| res.error)` |
| **`rule.permission`** | 主人绕过所有权限；`admin` 含群主与管理员 | **主人不绕过群权限**；`admin` 仅检 `is_admin`（不含群主）且校验 `member._info` | 群管理类命令限定 `message.group` 并在方法内手写 `e.isMaster \|\| e.member?.is_owner \|\| e.member?.is_admin` |
| **群聊 `awaitContext(true)`** | ✅ 已修复 `resolveContext` 正确清理群上下文 | ❌ 未传 `isGroup`，群聊 `awaitContext(true)` 后上下文可能清不掉 | 全群交互用 `setContext(..., true)` + 显式 `finish(..., true)` |
| **`segment` 消息段** | 有 `custom/raw/button/markdown/file`，无 `segment.text()`；仅装 `ICQQ-Plugin` 才兼容旧 ICQQ 段 | 来自 `icqq`，且强制 `segment.button = () => ""`，无 `markdown/raw/custom/file` | 文本直接用字符串；发送文件/按钮前检测方法存在性并降级 |
| **`#miao` 与米游社 `runtime`** | `miao-plugin` 和 `genshin` 为**可选插件**，`this.renderImg()` 和 `e.runtime.MysInfo` 可能不可用 | 强依赖 `miao-plugin` 与 `genshin` | 渲染用 `e.runtime.render()` + 自包含模板；用 `MysInfo` 前先判空 |
| **`e.reply_id` / `e.recall()`** | 自动解析 `reply` 段绑定 `e.reply_id`、`e.getReply()` 与 `e.recall()` | 不在 `dealMsg` 解析 `reply` 段，无 `e.recall()` | 做存在性检查并兼容 `e.source` / `e.group?.recallMsg` |
| **账号 / 群 ID 类型** | 可能是 `string` 或 `number` | 几乎总是 `number` | 比较统一用 `String(a) === String(b)` |

### 🟢 细节差异（规范配置即可轻松抹平）

| 涉及领域 | TRSS-Yunzai 行为 | Miao-Yunzai 行为 | 建议 |
| --- | --- | --- | --- |
| **`makeConfig()` 默认值** | `opts.watch` 跟随 `cfg.bot.file_watch`，保存防抖 `300ms` | `opts.watch` 默认 `true`，保存防抖 `5000ms` | 显式传 `{ watch: true }` 或 `{ watch: false }` |
| **定时任务 `log` 默认值** | 默认打 `mark`（`log: false` 降为 `debug`） | 默认不打（`log: true` 才打 `mark`） | 始终显式填写 `log: true` 或 `log: false` |
| **`cfg.qq` / `cfg.master` / `cfg.server`** | `cfg.qq` 是数组；有 `cfg.master`、`cfg.server`、`cfg.group`、`cfg.getAllCfg()` | `cfg.qq` 是数字；有 `cfg.pwd`、`cfg.notice`、`cfg.getNotice()` | 判断主人始终用 `e.isMaster`，少直接读底层 `cfg` 私有结构 |
| **内置 npm 依赖** | 自带 `express`、`level`、`file-type`、`shotium`、`dayjs`、`es-toolkit`；无 `icqq`、`inquirer` | 自带 `icqq`、`inquirer`；无 `express`、`level`、`file-type`、`shotium` | 除双边共有核心库外，其余依赖全部写入插件自己的 `package.json` |
| **热更新卸载清理** | 有 `addCleanup()`，重载自动清旧定时任务与 Handler | 无 `addCleanup()`，热更新不取消旧定时任务 | 用 `this.addCleanup?.(...)` 可选链调用 |

## 三、可直接复用的跨框架兼容层模板

**最佳实践**：不要把 `Array.isArray(Bot.uin)` 分支写得到处都是，而是集中封装在插件的 `model/platform.js` 中，业务代码只调用干净统一的接口！

```js
// plugins/my-plugin/model/platform.js
import cfg from "../../../lib/config/config.js"

export const platform = {
  /** 是否运行在 TRSS-Yunzai */
  get isTRSS() {
    return Array.isArray(Bot.uin)
  },

  /** 框架名称 */
  get name() {
    return this.isTRSS ? "TRSS-Yunzai" : "Miao-Yunzai"
  },

  /** 获取当前事件所属 Bot 实例 */
  getBot(e) {
    return e?.bot || (this.isTRSS ? Bot[e?.self_id] : Bot)
  },

  /** 兼容读取群配置 */
  getGroupConfig(e) {
    return this.isTRSS
      ? cfg.getGroup(e.self_id, e.group_id)
      : cfg.getGroup(e.group_id)
  },

  /** 兼容判断群管理权限（主人 / 群主 / 群管） */
  canManageGroup(e) {
    if (!e?.isGroup) return false
    if (e.isMaster) return true
    return Boolean(e.member?.is_owner || e.member?.is_admin)
  },

  /** 兼容仅撤回机器人自身回复的消息（不误撤用户原消息） */
  async replyAndRecallSelf(e, msg, quote = false, seconds = 30) {
    const res = await e.reply(msg, quote)
    if (!res || res.error) return res
    if (seconds > 0 && res.message_id) {
      const recall =
        e.group?.recallMsg?.bind(e.group) ||
        e.friend?.recallMsg?.bind(e.friend)
      if (recall) setTimeout(() => recall(res.message_id), seconds * 1000)
    }
    return res
  },

  /** 兼容主动发送群消息（适合定时任务等无事件场景） */
  async sendGroupMsg(groupId, msg, botId = "") {
    if (this.isTRSS) return await Bot.sendGroupMsg(botId, groupId, msg)
    const bot = (botId && Bot[botId]) || Bot
    return await bot.pickGroup(Number(groupId) || groupId).sendMsg(msg)
  },

  /** 兼容主动通知主人 */
  async sendMasterMsg(msg) {
    if (this.isTRSS && typeof Bot.sendMasterMsg === "function") {
      return await Bot.sendMasterMsg(msg)
    }
    const master = cfg.masterQQ?.[0]
    if (!master) return false
    return await Bot.pickUser(Number(master) || master).sendMsg(msg)
  },

  /** 兼容发送文件（不支持时优雅降级） */
  async sendFile(e, file, name) {
    const target = e.group || e.friend
    if (typeof target?.sendFile === "function") {
      return await target.sendFile(file, name)
    }
    if (typeof segment.file === "function") {
      return await e.reply(segment.file(file, name))
    }
    await e.reply("当前框架或协议端不支持发送文件")
    return false
  },
}
```

## 四、完整双框架兼容插件示范

```js
// plugins/portable-demo/index.js
import plugin from "../../lib/plugins/plugin.js"
import makeConfig from "../../lib/plugins/config.js"
import { platform } from "./model/platform.js"

const { config, configSave } = await makeConfig(
  "portable-demo",
  { enabled: true },
  {},
  { watch: true },
)

export class PortableDemo extends plugin {
  constructor() {
    super({
      name: "跨框架兼容示例",
      dsc: "同时兼容 TRSS-Yunzai 与 Miao-Yunzai",
      event: "message",
      priority: 5000,
      rule: [
        { reg: "^#兼容自检$", fnc: "check" },
        { reg: "^#切换兼容开关$", fnc: "toggle", permission: "master" },
      ],
    })

    // 定时任务写在 super() 之后，双框架 100% 生效
    this.task = {
      name: "portable-demo:每日巡检",
      cron: "0 0 9 * * *",
      fnc: () => this.dailyCheck(),
      log: true,
    }
  }

  async check(e) {
    if (!config.enabled) {
      await e.reply("功能已关闭", true)
      return true
    }

    const groupCfg = e.isGroup ? platform.getGroupConfig(e) : undefined
    const lines = [
      `运行框架：${platform.name}`,
      `Bot 账号：${e.self_id}`,
      `触发用户：${e.user_id}`,
      `会话场景：${e.isGroup ? `群聊(${e.group_id})` : "私聊"}`,
      `群前缀模式：${groupCfg?.onlyReplyAt ?? "不适用"}`,
    ]

    const res = await e.reply(lines.join("\n"), true)
    if (!res || res.error) {
      logger.warn("[portable-demo] 回复可能失败：", res?.error)
    }
    return true
  }

  async toggle(e) {
    config.enabled = !config.enabled
    await configSave()
    await e.reply(`已${config.enabled ? "开启" : "关闭"}兼容示例功能`, true)
    return true
  }

  async dailyCheck() {
    logger.mark(`[portable-demo] 在 ${platform.name} 上完成每日巡检`)
  }
}
```

## 五、双向迁移与发布检查清单

### 从 TRSS 插件迁移到支持 Miao-Yunzai

- [ ] 移除或封装 `Bot.sendFriendMsg` / `Bot.sendGroupMsg` / `Bot.sendMasterMsg`
- [ ] 将 `Bot.makeLog` / `Bot.sleep` / `Bot.download` / `Bot.exec` / `Bot.mkdir` / `Bot.rm` / `Bot.fileToUrl` 替换为 `logger`、`node:fs/promises`、`common` 或兼容层
- [ ] 将 `cfg.getGroup(e.self_id, e.group_id)` 改为兼容封装
- [ ] 不直接依赖 `cfg.server`、`cfg.master`、`Bot.bots`、`Bot.express`、`Bot.wsf`、`Bot.em`
- [ ] 对 `segment.button` / `markdown` / `raw` / `custom` / `file` 做能力检测和降级
- [ ] 将定时任务移至 `super()` 后赋值给 `this.task`，确保有 `name` 且 `fnc` 为函数
- [ ] 将 `Handler.call()` 改为先校验 `Handler.has()`
- [ ] 核查是否使用了 `express`、`level`、`file-type` 等 Miao 未内置依赖，按需加入 `package.json`

### 从 Miao 插件迁移到支持 TRSS-Yunzai

- [ ] 将所有 `import ... from "#yunzai"` 替换为相对路径或全局变量
- [ ] 不再假设 `Bot` 是唯一 `icqq.Client`，不直接访问 ICQQ 私有字段（如 `e.member._info`）
- [ ] 将 `cfg.getGroup(e.group_id)` 改为兼容封装
- [ ] 所有账号/群/用户 ID 比对改为兼容 `string | number`，Redis 与缓存 Key 加入 `e.self_id`
- [ ] 若用到了 `#miao`、`this.renderImg()` 或 `e.runtime.MysInfo`，改为自包含 `e.runtime.render()` 或做好可选判空
- [ ] 将 `common.mkdirs()`（如有）换为 `node:fs` 原生方法；对 `e.reply()` 失败判空增加 `res.error` 检查
- [ ] 对 `permission: "admin"` / `"owner"` 和 `recallMsg` 行为做复核
- [ ] 在至少两种不同 TRSS 适配器（如 OneBot v11 + stdin 或 QQBot）下实测降级逻辑

### 跨框架插件正式发布前自检

- [ ] 在 TRSS-Yunzai 与 Miao-Yunzai 上均完成启动、指令、私聊、群聊与权限测试
- [ ] 确认 `package.json` 已声明 `"type": "module"`、完整 `dependencies` 与 `"license": "GPL-3.0-only"`
- [ ] 确认已包含 `LICENSE` 文件与完善的 `README.md`（安装说明、指令说明、兼容声明、免责声明）
- [ ] 确认日志中未泄露任何 Cookie、Token、密钥或带鉴权参数的临时 URL
