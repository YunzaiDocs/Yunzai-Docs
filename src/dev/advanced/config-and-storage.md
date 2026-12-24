---
title: 配置管理与数据存储
icon: database
order: 1
tag:
  - makeConfig
  - cfg
  - Redis
  - 存储
---

一个好用的插件需要把「用户可调整的开关与参数」和「运行时产生的数据」妥善持久化。本章介绍 Yunzai 内置的配置工具 `makeConfig`、全局配置 `cfg`、Redis 缓存以及本地数据库存储方案。

## 一、插件配置：`makeConfig()` <Badge text="存在差异" type="warning" vertical="middle" />

Yunzai 内置了开箱即用的配置工具 `lib/plugins/config.js`，支持自动创建 YAML 文件、合并默认值、防抖保存和热监听重载。

### 基本用法

```js
// 在 plugins/my-plugin/index.js 中（如在子目录请用 ../../../lib/plugins/config.js）
import makeConfig from "../../lib/plugins/config.js"

const { config, configSave, configFile, watcher } = await makeConfig(
  "my-plugin", // 将自动读写 Yunzai/config/my-plugin.yaml
  {
    enabled: true,
    apiUrl: "https://api.example.com",
    timeout: 30,
    allowGroups: [],
  },
  {},          // keep：强制覆盖保留的字段（用户修改也会被重置回这里的值）
  {
    watch: true, // ✅ 显式传入布尔值，统一双框架行为
  },
)

// 读取配置
if (config.enabled) {
  logger.info(`当前 API：${config.apiUrl}`)
}

// 修改并落盘保存
config.timeout = 60
await configSave()
```

### 参数说明

```js
makeConfig(name, config = {}, keep = {}, opts = {})
```

| 参数 | 说明 |
| --- | --- |
| `name` | 配置文件名，生成 `Yunzai/config/<name>.yaml`（同一 `name` 多次调用会返回同一份缓存引用） |
| `config` | 默认配置对象；若本地 YAML 已存在，会用 `lodash.merge` 把用户配置合并进来 |
| `keep` | 强制保留配置；会在合并用户配置**之后**再次 merge 覆盖，适合版本号等只读字段 |
| `opts.watch` | 是否用 `chokidar` 监听文件变更自动重载（5 秒防抖） |
| `opts.replacer` | 可选函数 `(yamlStr) => string`，用于在写入 YAML 前添加头部注释或自定义格式 |

::: warning Miao-Yunzai / TRSS-Yunzai 差异提醒
- **`opts.watch` 默认值不同**：Miao 未传时默认为 `true`；TRSS 未传时跟随 `cfg.bot.file_watch`。**跨框架建议始终显式传入 `{ watch: true }` 或 `{ watch: false }`！**
- **`configSave()` 防抖时长不同**：TRSS 使用 `util.debounce`（默认约 `300ms`）；Miao 使用 `_.debounce(..., 5000)`（**5 秒防抖**！修改后如果立刻强杀进程，Miao 中可能尚未落盘）。
:::

## 二、读取框架全局配置：`cfg` <Badge text="存在差异" type="warning" vertical="middle" />

```js
import cfg from "../../lib/config/config.js"
// 或通过事件对象直接获取：const cfg = e.runtime.cfg
```

### 2.1 双框架通用的全局配置属性 <Badge text="双框架通用" type="tip" vertical="middle" />

```js
cfg.bot            // 机器人核心配置
cfg.other          // 其他配置（主人、黑白名单等）
cfg.redis          // Redis 连接配置
cfg.renderer       // 渲染器配置
cfg.db             // 数据库配置
cfg.masterQQ       // 主人账号数组
cfg.package        // Yunzai 根目录 package.json 对象

cfg.getOther()     // 合并默认与用户 other.yaml
cfg.getdefSet("bot") // 读取 config/default_config/<name>.yaml
cfg.getConfig("bot") // 读取 config/config/<name>.yaml
```

### 2.2 极易踩坑的 `cfg` 双框架差异！ <Badge text="高危易坑" type="danger" vertical="middle" />

::: caution 切勿直接调用 `cfg.getGroup(e.group_id)` 或假设 `cfg.master` 存在！

| 配置项 / 方法 | TRSS-Yunzai | Miao-Yunzai |
| --- | --- | --- |
| **`cfg.getGroup(...)` 签名** | **`cfg.getGroup(bot_id, group_id)`**（2 个参数！少传 `bot_id` 会把群号当成 `bot_id`！） | **`cfg.getGroup(group_id)`**（1 个参数！） |
| **`cfg.group` 属性** | ✅ 通过 Proxy 动态读取 `group.yaml` | ❌ 不存在，返回 `undefined` |
| **`cfg.master`** | ✅ `{ [bot_id]: string[] }` 按 Bot 划分主人 | ❌ 不存在（判断主人请始终优先用 `e.isMaster`！） |
| **`cfg.qq`** | 返回 **`string[]`**（所有配置了主人的 Bot 账号数组） | 返回 **`number`**（单个登录 QQ 号） |
| **`cfg.server` / `cfg.uin` / `cfg.getAllCfg()`** | ✅ TRSS 专有 | ❌ 不存在 |
| **`cfg.pwd` / `cfg.notice` / `cfg.getNotice()`** | ❌ 不存在 | ✅ Miao 专有 |
| **黑白名单与群冷却字段名** | `other.blackUser` / `whiteUser`、`groupCfg.groupCD` | `other.blackQQ` / `whiteQQ`、`groupCfg.groupGlobalCD` |
:::

#### 跨框架读取群配置的推荐写法

```js
import cfg from "../../lib/config/config.js"

export function getGroupConfig(e) {
  return Array.isArray(Bot.uin)
    ? cfg.getGroup(e.self_id, e.group_id)
    : cfg.getGroup(e.group_id)
}
```

## 三、Redis 缓存与键值存储 <Badge text="双框架通用" type="tip" vertical="middle" />

Yunzai 已在启动时连接 Redis 并挂载为全局变量 `global.redis`（底层基于 `node-redis` v4）。非常适合保存**冷却 CD、每日签到标记、临时缓存、排行榜计数、轻量用户状态**。

```js twoslash
// 1. 字符串（String）与过期时间（EX 单位：秒）
await redis.set("my-plugin:cd:12345", "1", { EX: 60 })
const isCooling = await redis.get("my-plugin:cd:12345")
await redis.del("my-plugin:cd:12345")
const exists = await redis.exists("my-plugin:cd:12345")

// 2. 原子计数器
const count = await redis.incr("my-plugin:total")
await redis.incrBy("my-plugin:total", 5)

// 3. 哈希表（Hash）—— 适合存结构化用户资料
await redis.hSet("my-plugin:user:10001", { score: "100", level: "3" })
const score = await redis.hGet("my-plugin:user:10001", "score")
const profile = await redis.hGetAll("my-plugin:user:10001")

// 4. 列表（List）与集合（Set）
await redis.lPush("my-plugin:logs", "event-1")
const recent = await redis.lRange("my-plugin:logs", 0, 9)

await redis.sAdd("my-plugin:vip", "10001")
const vips = await redis.sMembers("my-plugin:vip")
```

::: tip Redis Key 命名规范
1. **必须加插件专属前缀**（如 `my-plugin:`），避免与框架自带的 `Yz:*` 冲突。
2. **建议带上 `e.self_id`**：在 TRSS 多 Bot 场景下，如 `my-plugin:${e.self_id}:user:${e.user_id}`，防止不同机器人账号的数据串号。
3. **慎用 `redis.keys("*")`**：数据量大时会阻塞 Redis，批量扫描应使用游标迭代或自行维护索引集合。
:::

## 四、持久化存储方案选型

除了 Redis，当插件需要存储复杂关联数据或持久化文档时，可按规模选择以下方案：

| 方案 | 兼容性 | 适用场景 | 建议目录 |
| --- | --- | --- | --- |
| **JSON / YAML 文件** | <Badge text="双框架通用" type="tip" /> | 小型配置、静态词库、轻量用户存档 | `Yunzai/data/<PluginName>/` |
| **SQLite + Sequelize** | <Badge text="双框架通用" type="tip" /> | 复杂查询、多表关联、大量历史记录（两套框架均已内置 `sequelize` 与 `sqlite3`） | `Yunzai/data/<PluginName>/db.sqlite` |
| **`Bot.getMap(dir)`（LevelDB）** | <Badge text="TRSS 专有" type="info" /> | TRSS 内置的自动持久化 `Map`，像操作内存 `Map` 一样自动落盘到 LevelDB | `Yunzai/data/<PluginName>/leveldb` |

::: details 查看 TRSS 专有 `Bot.getMap()` LevelDB 示例
```js
// ⚠️ 仅适用于 TRSS-Yunzai！Miao-Yunzai 中不存在 Bot.getMap
const dbMap = await Bot.getMap("data/my-plugin/kv")

// 写入自动持久化到 LevelDB
await dbMap.set("user_10001", { score: 88, title: "冒险家" })

// 读取直接走内存 Map，速度极快
const info = dbMap.get("user_10001")

// 删除同样自动同步到磁盘
await dbMap.delete("user_10001")
```
:::
