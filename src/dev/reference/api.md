---
title: 全局对象、Runtime 与内置工具 API
icon: code
order: 1
tag:
  - API
  - Bot
  - logger
  - common
  - Runtime
---

本章汇总 Yunzai 运行时提供的全局变量、核心工具函数与 `e.runtime` 接口，并清晰标注每个 API 在 **TRSS-Yunzai** 与 **Miao-Yunzai** 之间的兼容范围。

## 一、全局变量总表

以下 6 个对象由框架在启动时自动挂载到 `global`，无需 `import` 即可在插件中访问：

| 全局变量 | 兼容性 | 说明 |
| --- | --- | --- |
| `plugin` | <Badge text="双框架通用" type="tip" /> | 插件基类（也可显式 `import plugin from "../../lib/plugins/plugin.js"`） |
| `segment` | <Badge text="存在差异" type="warning" /> | 消息段构造器（基础段通用，扩展段差异见[消息段章节](../core/event-and-message.md#四、segment-消息段构造)） |
| `logger` | <Badge text="双框架通用" type="tip" /> | 日志输出与 Chalk 终端染色工具 |
| `redis` | <Badge text="双框架通用" type="tip" /> | `node-redis` v4 客户端实例 |
| `Renderer` | <Badge text="双框架通用" type="tip" /> | 渲染器基类（常规插件请用 `e.runtime.render()`） |
| `Bot` | <Badge text="存在差异" type="warning" /> | **架构完全不同**：Miao 为单个 `icqq.Client`，TRSS 为多账号管理 Proxy + `lib/util.js` 工具代理！ |

::: warning 以下模块不是全局变量！
`YAML`（`yaml`）、`lodash`、`schedule`（`node-schedule`）、`md5`、`moment` **均未挂载为全局变量**，使用时必须显式 `import`！
:::

## 二、`logger` 日志与终端染色 <Badge text="双框架通用" type="tip" vertical="middle" />

`logger` 封装了 `log4js` 日志等级与 `chalk` 终端色彩函数，是双框架最安全的日志接口：

```ts twoslash
// 日志等级输出
logger.trace("最细粒度追踪日志")
logger.debug("开发调试信息")
logger.info("常规运行信息")
logger.mark("重要业务标记（如命令执行）")
logger.warn("值得注意的警告")
logger.error("错误信息", new Error("示例异常"))
logger.fatal("严重致命错误")

// 结合内置 chalk 方法为终端文本上色
logger.info(`${logger.cyan("[MyPlugin]")} ${logger.green("加载成功")} ${logger.yellow("v1.0.0")}`)
```

## 三、全局 `Bot` 对象 API <Badge text="存在差异" type="warning" vertical="middle" />

::: caution 切勿把 TRSS 专有 `Bot.*` API 直接用于跨框架插件！
在 **Miao-Yunzai** 中，`global.Bot` 是单个 `icqq.Client` 实例；在 **TRSS-Yunzai** 中，`global.Bot` 是多账号管理器且通过 Proxy 代理了整个 `lib/util.js`。
:::

### 3.1 常见属性与对象查找对比

| API | TRSS-Yunzai | Miao-Yunzai | 说明 |
| --- | :---: | :---: | --- |
| `Bot.uin` | `BotUin`（增强数组，`Array.isArray(Bot.uin) === true`） | `number`（单个 QQ 号） | 可用 `Array.isArray(Bot.uin)` 可靠识别框架 |
| `Bot.fl` / `Bot.gl` / `Bot.gml` | ✅ 所有在线 Bot 的聚合 Map | ✅ 当前单账号的 Map | 好友列表、群列表、群成员列表 |
| `Bot.pickFriend(uid, strict?)` | ✅ 跨 Bot 查找（`strict: true` 找不到返回 `false`） | ✅ `icqq` 方法（不支持 `strict`） | 跨框架在事件中优先用 `e.friend` |
| `Bot.pickGroup(gid, strict?)` | ✅ 同上 | ✅ 同上 | 跨框架在事件中优先用 `e.group` |
| `Bot.pickMember(gid, uid)` | ✅ 同上 | ✅ 同上 | 跨框架在事件中优先用 `e.member` |
| `Bot.on / once / off` | ✅ `EventEmitter` 事件总线 | ✅ `icqq` 客户端事件 | 监听底层事件（一般插件直接写 `plugin` 即可） |

### 3.2 TRSS-Yunzai 专有 `Bot` 核心 API <Badge text="TRSS 专有" type="info" vertical="middle" />

以下方法**仅在 TRSS-Yunzai 中存在**，在 Miao-Yunzai 中调用会报错：

```ts twoslash
// 1. 主动发送消息（bot_id 传空字符串时自动选择可用 Bot，如果离线会等待上线）
await Bot.sendFriendMsg("", "12345678", "你好")
await Bot.sendGroupMsg("", "87654321", "群消息")
await Bot.sendMasterMsg("系统巡检完成")

// 2. 等待下一条符合条件的文本消息
const replyText = await Bot.getTextMsg({ self_id: "10000", user_id: "12345678" })
const masterText = await Bot.getMasterMsg()

// 3. 批量构造与发送合并转发消息
const forward = Bot.makeForwardArray(["第一条消息", "第二条消息"], {
  user_id: "10000",
  nickname: "Bot",
})

// 4. 列表查询（返回带 bot_id 的聚合数组/列表）
const friends = Bot.getFriendArray()
const groups = Bot.getGroupArray()

// 5. 系统控制与事件发射
// Bot.em("message.group.normal", event)  // 触发冒泡事件
// Bot.fileToUrl(buffer, { name: "a.png", time: 120000, times: 1 })
// Bot.restart() / Bot.exit() / Bot.redisExit()
```

### 3.3 TRSS-Yunzai 专有工具代理（`lib/util.js`） <Badge text="TRSS 专有" type="info" vertical="middle" />

TRSS 的 `Bot` Proxy 会把以下 `lib/util.js` 工具方法自动代理到 `Bot.*` 上（**Miao-Yunzai 均不存在**，跨框架插件请使用 Node.js 原生 API 或 `common`）：

| TRSS 专有方法 | 用途 | 跨框架通用替代方案 |
| --- | --- | --- |
| `Bot.makeLog(level, msg, id?)` | 格式化带对齐 ID 的日志 | `logger[level]("[MyPlugin]", msg)` |
| `Bot.sleep(ms, promise?)` | 异步休眠 / Promise 超时竞争 | `common.sleep(ms)` 或 `new Promise(r => setTimeout(r, ms))` |
| `Bot.mkdir(dir)` / `Bot.rm(file)` / `Bot.fsStat(path)` | 异步目录创建、删除、状态检查 | `node:fs/promises`（`fs.mkdir(..., { recursive: true })` / `fs.rm` / `fs.stat`） |
| `Bot.download(url, file, opts)` | 下载文件或写 Buffer | `common.downFile(url, file)` 或原生 `fetch` + `fs.writeFile` |
| `Bot.exec(cmd, opts)` / `Bot.cmdPath(cmd)` | 执行系统命令 / 查找可执行文件 | `node:child_process`（`exec` / `execFile`） |
| `Bot.Buffer(data, opts)` | 统一解析 URL / `file://` / `base64://` / `Buffer` | 自行封装转换工具 |
| `Bot.fileType(data, opts)` | 检测文件扩展名、MIME 与 MD5 | 插件自行引入 `file-type` 依赖 |
| `Bot.getMap(dir)` | 基于 LevelDB 的自动持久化 Map | Redis / JSON / SQLite |
| `Bot.getTimeDiff(t1, t2?)` | 格式化中文时间差（如 `1分20秒`） | 自行格式化 |
| `Bot.debounce(fn, time?)` | 异步防抖函数 | `lodash.debounce` |
| `Bot.promiseEvent(emitter, resolve, reject?, timeout?)` | 将一次性事件转为 Promise | `node:events` 的 `once()` |

## 四、`common` 通用工具模块 <Badge text="存在差异" type="warning" vertical="middle" />

导入方式：

```js
import common from "../../lib/common/common.js"
// 或在事件方法中直接通过 e.runtime.common 获取
```

| 方法 | 兼容性 | 说明与注意事项 |
| --- | --- | --- |
| `common.sleep(ms)` | <Badge text="双框架通用" type="tip" /> | 异步休眠指定毫秒数 |
| `common.downFile(url, savePath, opts?)` | <Badge text="双框架通用" type="tip" /> | 下载网络文件到本地路径，失败返回 `false` |
| `common.relpyPrivate(userId, msg, botId?)` | <Badge text="存在差异" type="warning" /> | 主动发私聊消息。**注意源码函数名就是拼错的 `relpyPrivate`！** Miao 仅能给好友发送，事件内私聊请优先用 `e.friend?.sendMsg()` |
| `common.makeForwardMsg(e, msgArr, dec?, msgsscr?)` | <Badge text="存在差异" type="warning" /> | 制作合并转发消息，请统一 `await` 调用；第 4 参数 `msgsscr` 仅 Miao 支持 |
| `common.mkdirs(dirname)` | <Badge text="高危易坑" type="danger" /> | **大坑**：TRSS 导出了 `common.mkdirs`，但 **Miao 的 `common.js` 虽然定义了该函数，最后一行 `export default` 却忘了导出它！** 跨框架创建目录请直接用 Node.js 原生 `fs.mkdirSync(dir, { recursive: true })`！ |

## 五、`e.runtime` 运行时对象 <Badge text="存在差异" type="warning" vertical="middle" />

每条事件进入插件前，框架都会初始化并注入 `e.runtime`（位于 `lib/plugins/runtime.js`）。

### 5.1 公共稳定能力 <Badge text="双框架通用" type="tip" vertical="middle" />

```js
e.runtime.e          // 当前事件对象
e.runtime.cfg        // 全局配置对象 cfg
e.runtime.common     // common 工具对象
e.runtime.puppeteer  // puppeteer 兼容截图对象
e.runtime.handler    // Handler 快捷入口：{ has, call, callAll }
await e.runtime.render(plugin, path, data, cfg) // 渲染 HTML 模板并截图
```

### 5.2 米游社 / 游戏插件相关能力 <Badge text="TRSS 中为可选" type="warning" vertical="middle" />

以下属性与方法依赖于 `plugins/genshin` 和 `plugins/miao-plugin`：

```js
e.runtime.user       // NoteUser 代理对象（当前用户游戏账号信息）
e.runtime.uid        // 当前绑定的游戏 UID
e.runtime.hasCk      // 是否绑定了米游社 Cookie
e.runtime.gsCfg      // genshin 配置工具
e.runtime.MysInfo    // MysInfo 类
e.runtime.NoteUser   // NoteUser 类
e.runtime.MysUser    // MysUser 类

await e.runtime.getMysInfo("all")     // 或 "cookie"
await e.runtime.getUid()
await e.runtime.getMysApi("all", {}, false)
e.runtime.createMysApi(uid, ck, {}, false)
```

::: warning TRSS-Yunzai 可选模块判空提醒
- **Miao-Yunzai** 强依赖 `genshin` 与 `miao-plugin`，上述属性通常可用。
- **TRSS-Yunzai** 将它们改为可选动态导入，如果用户没有安装 `genshin` 插件，以上属性全部为 `undefined`！

如果你的插件需要用到米游社接口，**务必在调用前做存在性校验**并给出清晰提示：

```js
if (!e.runtime.MysInfo) {
  await e.reply("该功能依赖 genshin 插件，请先安装后再使用~", true)
  return true
}
```
:::
