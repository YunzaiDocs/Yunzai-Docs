---
title: Runtime / 配置 / 存储
icon: database
order: 3
tag:
  - API
  - Runtime
  - cfg
  - makeConfig
  - redis
  - logger
---

本章速查插件日常高频调用的运行时辅助对象（`e.runtime`）、配置系统（`cfg` / `makeConfig`）、存储（`redis`）、日志（`logger`）、通用工具（`common`）以及渲染器接口。

## 一、`e.runtime` 运行时对象（`lib/plugins/runtime.js`）

| 成员 | 类型 | 兼容性 | 说明 |
| --- | --- | :---: | --- |
| `e.runtime.e` | `Event` | <Badge text="通用" type="tip" /> | 当前事件对象引用 |
| `e.runtime.cfg` | `Cfg` | <Badge text="通用" type="tip" /> | 全局配置对象 |
| `e.runtime.common` | `Common` | <Badge text="通用" type="tip" /> | 通用工具模块 |
| `e.runtime.puppeteer` | `Renderer` | <Badge text="通用" type="tip" /> | Puppeteer 兼容截图封装 |
| `e.runtime.handler` | `{ has, call, callAll }` | <Badge text="通用" type="tip" /> | Handler 跨插件调用快捷入口 |
| `e.runtime.render(plugin, path, data?, cfg?)` | `Promise<boolean \| MessageRet \| ImageElem>` | <Badge text="通用" type="tip" /> | 渲染 `plugins/<plugin>/resources/<path>.html` 并截图；`cfg.retType` 支持 `"default"` / `"msgId"` / `"base64"`（返回 `segment.image`）；⚠️ **`cfg.recallMsg` 双边均未生效** |
| `e.runtime.user` / `uid` / `hasCk` | `Proxy` / `string` / `boolean` | <Badge text="TRSS 可选" type="warning" /> | 依赖 `genshin` 插件；TRSS 中未装时为 `undefined` |
| `e.runtime.gsCfg` / `MysInfo` / `NoteUser` / `MysUser` | 类 / 模块 | <Badge text="TRSS 可选" type="warning" /> | 依赖 `genshin` 插件，调用前务必判空 |
| `e.runtime.getMysInfo` / `getUid` / `getMysApi` / `createMysApi` | 异步 / 工厂方法 | <Badge text="TRSS 可选" type="warning" /> | 依赖 `genshin` 插件，调用前务必检查 `e.runtime.MysInfo` |

## 二、`cfg` 全局配置（`lib/config/config.js`）

```js
import cfg from "../../lib/config/config.js"
// 或通过 e.runtime.cfg 获取
```

| 成员 | 兼容性 | 说明 |
| --- | :---: | --- |
| `cfg.bot` / `cfg.other` / `cfg.redis` / `cfg.renderer` / `cfg.db` | <Badge text="双框架通用" type="tip" /> | 读取对应 YAML 配置 |
| `cfg.masterQQ` / `cfg.package` | <Badge text="双框架通用" type="tip" /> | 主人账号列表 / 根目录 `package.json` 对象 |
| `cfg.getOther()` / `cfg.getdefSet(name)` / `cfg.getConfig(name)` | <Badge text="双框架通用" type="tip" /> | 读取合并 `other`、默认配置与用户配置 |
| `cfg.getGroup(...)` | <Badge text="高危易坑" type="danger" /> | **参数不同！** TRSS 为 `cfg.getGroup(bot_id, group_id)`，Miao 为 `cfg.getGroup(group_id)` |
| `cfg.qq` | <Badge text="存在差异" type="warning" /> | TRSS 返回 `string[]`（Bot 账号列表）；Miao 返回 `number`（单 QQ 号） |
| `cfg.master` / `cfg.uin` / `cfg.server` / `cfg.group` / `cfg.getAllCfg(name)` | <Badge text="TRSS 专有" type="info" /> | TRSS Proxy 动态配置与按账号主人映射，Miao 不存在 |
| `cfg.pwd` / `cfg.notice` / `cfg.getNotice()` | <Badge text="Miao 专有" type="important" /> | Miao ICQQ 登录与通知配置，TRSS 不存在 |

## 三、`makeConfig` 插件配置（`lib/plugins/config.js`）

```js
import makeConfig from "../../lib/plugins/config.js"

const { config, configSave, configFile, watcher } = await makeConfig(
  name,          // 生成 config/<name>.yaml
  defaults = {}, // 默认配置（与已有 YAML 合并）
  keep = {},     // 强制覆盖保留的字段
  opts = {},     // { watch?: boolean, replacer?: (yamlStr) => string }
)
```

| 差异点 | TRSS-Yunzai | Miao-Yunzai |
| --- | --- | --- |
| **`opts.watch` 默认值** | 跟随 `cfg.bot.file_watch` | 默认 `true`（跨框架建议显式传入布尔值） |
| **`configSave()` 防抖延迟** | 约 `300ms`（`util.debounce`） | `5000ms`（`_.debounce(..., 5000)`） |

## 四、`redis` 数据库客户端 <Badge text="双框架通用" type="tip" vertical="middle" />

全局变量 `global.redis`（`node-redis` v4 客户端，所有操作均为异步）：

| 类别 | 常用方法签名 | 说明 |
| --- | --- | --- |
| **String** | `redis.get(key)` / `redis.set(key, val, { EX?: sec })` / `redis.del(key)` / `redis.exists(key)` / `redis.expire(key, sec)` | 基础键值与过期时间（`EX` 单位秒） |
| **计数** | `redis.incr(key)` / `redis.incrBy(key, num)` / `redis.decr(key)` | 原子自增自减 |
| **Hash** | `redis.hSet(key, field, val)` / `redis.hSet(key, obj)` / `redis.hGet(key, field)` / `redis.hGetAll(key)` / `redis.hDel(key, field)` | 结构化对象字段读写 |
| **List** | `redis.lPush(key, val)` / `redis.rPush(key, val)` / `redis.lRange(key, start, stop)` | 队列与日志列表 |
| **Set** | `redis.sAdd(key, member)` / `redis.sRem(key, member)` / `redis.sMembers(key)` / `redis.sIsMember(key, member)` | 去重集合 |
| **管道事务** | `const m = redis.multi(); m.incr(k1); m.incr(k2); await m.exec()` | 批量原子提交 |

## 五、`logger` 日志与终端染色 <Badge text="双框架通用" type="tip" vertical="middle" />

全局变量 `global.logger`（整合 `log4js` 与 `chalk`）：

- **日志输出**：`logger.trace(...)` / `logger.debug(...)` / `logger.info(...)` / `logger.mark(...)` / `logger.warn(...)` / `logger.error(...)` / `logger.fatal(...)`
- **文本染色**：`logger.red(str)` / `logger.green(str)` / `logger.yellow(str)` / `logger.blue(str)` / `logger.cyan(str)` / `logger.magenta(str)` / `logger.gray(str)` / `logger.bold(str)`

## 六、`common` 通用工具（`lib/common/common.js`）

```js
import common from "../../lib/common/common.js"
```

| 方法签名 | 兼容性 | 说明 |
| --- | :---: | --- |
| `common.sleep(ms)` | <Badge text="双框架通用" type="tip" /> | 异步等待指定毫秒数 |
| `common.downFile(url, savePath, opts?)` | <Badge text="双框架通用" type="tip" /> | 下载文件到本地（自动建父目录，失败返回 `false`） |
| `common.relpyPrivate(user_id, msg, bot_id?)` | <Badge text="存在差异" type="warning" /> | 主动发私聊（注意源码拼写即为 `relpyPrivate`；事件内私聊优先用 `e.friend?.sendMsg`） |
| `common.makeForwardMsg(e, msgArr, dec?, msgsscr?)` | <Badge text="存在差异" type="warning" /> | 制作转发消息，请统一 `await`；第 4 参数 `msgsscr` 仅 Miao 支持 |
| `common.mkdirs(dirname)` | <Badge text="高危易坑" type="danger" /> | **Miao 源码漏导出了 `mkdirs`！** 跨框架请用 `fs.mkdirSync(dir, { recursive: true })` |

## 七、`Renderer` 与 `puppeteer` 渲染接口 <Badge text="双框架通用" type="tip" vertical="middle" />

| 接口 | 说明 |
| --- | --- |
| `puppeteer.screenshot(name, data)` | 导入 `lib/puppeteer/puppeteer.js`；渲染单张截图并返回 `segment.image(buffer)` |
| `puppeteer.screenshots(name, data)` | 开启 `multiPage: true` 分片截取长图，返回图片消息段数组（失败返回 `false`） |
| `RendererLoader.getRenderer(name?)` | 导入 `lib/renderer/loader.js`；获取指定或默认渲染后端实例，调用 `renderer.render(name, data)` 直接返回原始 `Buffer` |
| `Renderer.dealTpl(name, data)` | 使用 `art-template` 将 `data.tplFile` 渲染为临时 HTML 并返回保存路径 |
