---
title: Bot 与工具代理
icon: robot
order: 1
tag:
  - API
  - Bot
  - Utils
  - TRSS-Yunzai
---

全局对象 `Bot` 是两套框架差异最显著的核心对象：
- **TRSS-Yunzai**：`Bot` 为多账号多协议管理器（继承 `EventEmitter`），并通过 `Proxy` 代理了子账号 `Bot[self_id]` 与整个 `lib/util.js` 工具集。
- **Miao-Yunzai**：`Bot` 直接是单个 `icqq.Client` 实例，不包含 TRSS 扩展方法与 `lib/util.js` 代理。

::: warning 跨框架开发提醒
在事件处理函数内，优先使用 `e.reply()`、`e.bot`、`e.group`、`e.friend`、`e.member`；确需调用全局 `Bot` 扩展能力时，请先用 `Array.isArray(Bot.uin)` 或 `typeof Bot.xxx === "function"` 做判断！
:::

## 一、核心属性

| 属性 | 类型 | 兼容性 | 说明 |
| --- | --- | :---: | --- |
| `Bot.uin` | `BotUin`（TRSS 数组） / `number`（Miao） | <Badge text="存在差异" type="warning" /> | TRSS 下为增强数组（`Array.isArray(Bot.uin) === true`）；Miao 下为单个 QQ 号 |
| `Bot.fl` | `Map<id, FriendInfo>` | <Badge text="双框架通用" type="tip" /> | 好友列表 Map（TRSS 为所有在线子 Bot 聚合，含 `bot_id`） |
| `Bot.gl` | `Map<id, GroupInfo>` | <Badge text="双框架通用" type="tip" /> | 群列表 Map（TRSS 为所有在线子 Bot 聚合，含 `bot_id`） |
| `Bot.gml` | `Map<gid, Map<uid, MemberInfo>>` | <Badge text="双框架通用" type="tip" /> | 群成员列表嵌套 Map |
| `Bot.bots` | `Record<string, Client>` | <Badge text="TRSS 专有" type="info" /> | 所有在线子 Bot 实例映射表（也可直接 `Bot[self_id]` 访问） |
| `Bot.adapter` | `Adapter[]` | <Badge text="TRSS 专有" type="info" /> | 已注册协议适配器实例列表 |
| `Bot.stat` | `{ start_time: number, online: 0 \| 1 \| 2 }` | <Badge text="TRSS 专有" type="info" /> | 启动时间与运行状态（`0` 未启动、`1` 启动中、`2` 已启动） |
| `Bot.express` | `Express & { skip_auth: string[], quiet: string[] }` | <Badge text="TRSS 专有" type="info" /> | 内置 Express HTTP 服务实例 |
| `Bot.server` / `Bot.httpsServer` | `http.Server` | <Badge text="TRSS 专有" type="info" /> | HTTP / HTTPS 服务器实例 |
| `Bot.wss` / `Bot.wsf` | `WebSocketServer` / `Record<string, Function[]>` | <Badge text="TRSS 专有" type="info" /> | WebSocket 服务器与按路径分发的连接处理器映射 |
| `Bot.fs` / `Bot.url` | `Record<string, any>` / `string` | <Badge text="TRSS 专有" type="info" /> | 临时文件池与服务器外部访问 URL |

## 二、对象查找、列表与消息发送

| 方法签名 | 兼容性 | 说明 |
| --- | :---: | --- |
| `Bot.pickFriend(user_id, strict?)` | <Badge text="存在差异" type="warning" /> | 获取好友对象；TRSS 支持 `strict: true`（找不到返回 `false`），Miao 无 `strict` |
| `Bot.pickGroup(group_id, strict?)` | <Badge text="存在差异" type="warning" /> | 获取群对象；TRSS 支持 `strict: true` |
| `Bot.pickMember(group_id, user_id)` | <Badge text="双框架通用" type="tip" /> | 获取指定群的群成员对象 |
| `Bot.pickUser(user_id)` | <Badge text="双框架通用" type="tip" /> | 获取用户对象（TRSS 中为 `pickFriend` 的弃用别名，Miao 常用） |
| `Bot.getFriendArray() / getFriendList() / getFriendMap()` | <Badge text="TRSS 专有" type="info" /> | 聚合获取所有在线 Bot 的好友数组 / ID 列表 / Map |
| `Bot.getGroupArray() / getGroupList() / getGroupMap()` | <Badge text="TRSS 专有" type="info" /> | 聚合获取所有在线 Bot 的群数组 / ID 列表 / Map |
| `Bot.sendFriendMsg(bot_id, user_id, ...args)` | <Badge text="TRSS 专有" type="info" /> | 主动发送好友消息（`bot_id` 传空自动选 Bot；离线时等待上线） |
| `Bot.sendGroupMsg(bot_id, group_id, ...args)` | <Badge text="TRSS 专有" type="info" /> | 主动发送群消息（`bot_id` 传空自动选 Bot） |
| `Bot.sendMasterMsg(msg, bot_array?, sleep?)` | <Badge text="TRSS 专有" type="info" /> | 向所有（或指定）Bot 的主人发送通知消息 |
| `Bot.getTextMsg(filter?)` | <Badge text="TRSS 专有" type="info" /> | 等待下一条符合过滤条件（对象或断言函数）的文本消息 |
| `Bot.getMasterMsg()` | <Badge text="TRSS 专有" type="info" /> | 等待机器人主人发送的下一条文本消息 |
| `Bot.makeForwardMsg(nodes)` | <Badge text="TRSS 专有" type="info" /> | 构造合并转发 `node` 消息段（跨框架推荐 `common.makeForwardMsg`） |
| `Bot.makeForwardArray(msg, node?)` | <Badge text="TRSS 专有" type="info" /> | 将消息数组快捷包装为合并转发消息段 |
| `Bot.sendForwardMsg(sendFn, msg)` | <Badge text="TRSS 专有" type="info" /> | 使用指定发送函数分批发送转发消息 |

## 三、事件总线、文件 URL 与进程控制

| 方法签名 | 兼容性 | 说明 |
| --- | :---: | --- |
| `Bot.on(event, fn)` / `Bot.once(event, fn)` / `Bot.off(event, fn)` | <Badge text="双框架通用" type="tip" /> | 注册与移除底层事件监听 |
| `Bot.em(name, data)` | <Badge text="TRSS 专有" type="info" /> | 预处理事件并按 `.` 逐级向上冒泡发射（`a.b.c → a.b → a`） |
| `Bot.prepareEvent(data)` | <Badge text="TRSS 专有" type="info" /> | 为原始适配器事件补全 `bot` / `group` / `friend` / `member` / `reply` |
| `Bot.fileToUrl(file, opts?)` | <Badge text="TRSS 专有" type="info" /> | 将本地路径或 `Buffer` 注册为带有效期（`time`）和次数限制（`times`）的临时 HTTP URL |
| `Bot.redisExit()` / `Bot.restart()` / `Bot.exit(code?)` | <Badge text="TRSS 专有" type="info" /> | 保存关闭 Redis / 重启框架 / 退出进程 |

## 四、TRSS `lib/util.js` 代理工具方法 <Badge text="TRSS 专有" type="info" vertical="middle" />

在 TRSS-Yunzai 中，调用以下工具方法会自动转发至 `lib/util.js`（**Miao-Yunzai 全部不存在**，如需兼容 Miao 请使用右列通用替代方案）：

### 日志与错误

| 方法签名 | 说明 | 跨框架通用替代 |
| --- | --- | --- |
| `Bot.makeLog(level, msg, id?, force?)` | 按等级与对齐 ID 格式化输出日志 | `logger[level]("[插件名]", msg)` |
| `Bot.makeLogID(id?)` | 格式化带颜色的日志 ID 前缀 | 字符串拼接 |
| `Bot.makeError(msg, ...obj)` | 构造带附加对象的 `Error` | `new Error(msg)` |
| `Bot.String(data, opts?)` / `StringOrNull` / `StringOrBuffer` / `Loging` | 安全序列化与 `util.inspect` 截断格式化 | `JSON.stringify` / `node:util` |

### 文件系统与网络

| 方法签名 | 说明 | 跨框架通用替代 |
| --- | --- | --- |
| `Bot.fsStat(path, opts?)` | 异步获取文件状态，不存在或出错返回 `false` | `fs.stat(path).catch(() => false)` |
| `Bot.mkdir(dir, opts?)` | 递归创建目录，返回布尔值 | `fs.mkdir(dir, { recursive: true })` |
| `Bot.rm(file, opts?)` | 删除文件或目录，返回布尔值 | `fs.rm(file, { recursive: true, force: true })` |
| `Bot.glob(pattern, opts?)` | 路径通配符匹配，返回匹配路径数组 | `fs.glob`（Node 22+） |
| `Bot.download(urlOrBuf, file?, opts?)` | 下载网络文件或将 Buffer 落盘，返回 `{ url, file, buffer }` | `common.downFile` 或原生 `fetch` |
| `Bot.Buffer(data, opts?)` | 统一将 URL / `base64://` / `file://` / `Buffer` 转为 `Buffer` | 自行封装解析 |
| `Bot.fileType({ file, name? }, opts?)` | 检测文件扩展名、MIME 与 MD5 | 自行引入 `file-type` 包 |

### 持久化、进程与异步工具

| 方法签名 | 说明 | 跨框架通用替代 |
| --- | --- | --- |
| `Bot.getMap(dir)` | 打开 LevelDB 并返回自动持久化的 `Map`（附带 `.db`） | `redis` / JSON / SQLite |
| `Bot.makeMap` / `setMap` / `delMap` / `importMap` | LevelDB 持久化 Map 辅助方法 | 同上 |
| `Bot.exec(cmd, opts?)` | 异步执行系统命令，返回 `{ error, stdout, stderr, raw }` | `node:child_process` `exec` |
| `Bot.cmdPath(cmd, opts?)` | 查找可执行文件路径（`where` / `command -v`），失败返回 `false` | 自行封装 |
| `Bot.cmdStart(cmd, args?, opts?)` | 以独立子进程启动命令 | `node:child_process` `spawn` |
| `Bot.sleep(ms, promise?)` | 异步休眠；传入 `promise` 时执行 `Promise.race` 超时竞争 | `common.sleep(ms)` |
| `Bot.debounce(fn, time?)` | 返回返回 Promise 的防抖包装函数（默认 `300ms`） | `lodash.debounce` |
| `Bot.getTimeDiff(t1?, t2?)` | 格式化中文耗时（如 `1分20秒`） | 自行格式化 |
| `Bot.promiseEvent(emitter, resolve, reject?, timeout?)` | 将一次性事件转为带超时的 Promise | `node:events` `once()` |
