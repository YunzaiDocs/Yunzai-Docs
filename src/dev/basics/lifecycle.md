---
title: 插件加载、生命周期与热更新
icon: gears
order: 2
tag:
  - 插件加载
  - 生命周期
  - 热更新
  - addCleanup
---

理解 Yunzai 如何扫描目录、导入模块、实例化插件类以及处理热更新，可以帮你在开发时避开「为什么我新建的文件没被加载」「为什么实例属性丢了」「为什么定时任务重复触发」等经典坑。

本章基于 **[TRSS-Yunzai `loader.js`](https://github.com/TimeRainStarSky/Yunzai/blob/main/lib/plugins/loader.js)** 与 **[Miao-Yunzai `loader.js`](https://github.com/yoimiya-kokomi/Miao-Yunzai/blob/master/lib/plugins/loader.js)** 最新源码对照整理。

## 一、插件发现规则 <Badge text="双框架通用" type="tip" vertical="middle" />

TRSS-Yunzai 与 Miao-Yunzai 的插件目录扫描规则一致。加载器只扫描 `plugins/` 下的一级子目录（直接放在 `plugins/` 根目录下的 `.js` 文件会被忽略）：

1. 检查 `plugins/<目录名>/index.js` 是否存在：
   - **存在 `index.js`**：**只加载这一个入口文件**，跳过该目录下的其他文件。
   - **不存在 `index.js`**：扫描该目录**第一层**的所有 `*.js` 文件，并为它们注册热更新监听。
2. **不会自动递归扫描** `apps/`、`modules/`、`lib/` 等任何子目录！
3. **只识别 `.js` 文件**：TypeScript 必须先编译生成 `.js` 后再由入口导出。

:::: tabs#entry-style

@tab 推荐：使用 index.js 统一导出

  ::: file-tree plugins/my-plugin

  - **index.js** # 框架仅导入此入口文件
  - apps # 需在 index.js 中手动导入导出
    - hello.js
    - admin.js

  :::

在 `index.js` 中手动导入并导出：

```js
// plugins/my-plugin/index.js
export { Hello } from "./apps/hello.js"
export { Admin } from "./apps/admin.js"
```

如果想动态扫描自己插件内部的 `apps/*.js`（社区大型插件常见写法）：

```js
// plugins/my-plugin/index.js
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const appsDir = path.join(__dirname, "apps")
const files = (await fs.readdir(appsDir)).filter(f => f.endsWith(".js"))

const apps = {}
const results = await Promise.allSettled(
  files.map(file => import(`./apps/${file}`)),
)

for (const [i, res] of results.entries()) {
  const name = files[i].replace(/\.js$/, "")
  if (res.status !== "fulfilled") {
    logger.error(`[my-plugin] 载入模块失败：${name}`, res.reason)
    continue
  }
  const mod = res.value
  // 兼容单文件导出多个插件类
  for (const [exportName, cls] of Object.entries(mod)) {
    apps[`${name}_${exportName}`] = cls
  }
}

export { apps }
```

@tab 简易：无 index.js（一级 JS）

  ::: file-tree plugins/my-scripts

  - **hello.js** # 自动加载并监听热更新
  - **weather.js** # 自动加载并监听热更新

  :::

无需 `index.js`，框架会自动加载 `hello.js` 与 `weather.js`，并且自动监听它们的文件变更实现热更新。

::::

## 二、模块导出方式 <Badge text="双框架通用" type="tip" vertical="middle" />

加载器通过动态 `import()` 导入入口后，支持两种导出格式，且**只处理拥有 `.prototype` 的值（即 `class` 或构造函数）**：

::: code-tabs

@tab 方式一：具名导出类

```js
export class Hello extends plugin { /* ... */ }
export class Help extends plugin { /* ... */ }
```

@tab 方式二：导出 apps 对象

```js
class Hello extends plugin { /* ... */ }
class Help extends plugin { /* ... */ }

export const apps = { Hello, Help }
```

:::

::: tip 优先级与加载顺序
- 若模块同时存在 `export const apps = { ... }` 和其他导出，加载器**只会展开 `apps` 对象**，其他非 `apps` 的导出会被忽略。
- 所有插件默认并发加载（`Promise.allSettled`），不要假设插件 A 一定比插件 B 更早执行顶层代码。
- `priority` 控制的是**收到事件后的匹配执行顺序**（升序，数字越小越先执行），与加载先后无关。
:::

## 三、插件生命周期与实例化时机 <Badge text="存在差异" type="warning" vertical="middle" />

理解插件在「启动阶段」和「收到事件阶段」各被实例化了几次，极其重要！

### 启动加载流程

```mermaid
flowchart TD
    A(["框架启动 PluginsLoader.load()"]) --> B["扫描 plugins/ 一级目录"]
    B --> C{"是否存在 index.js ?"}
    C -- 是 --> D["仅导入 index.js<br/>不自动注册热更新监听"]
    C -- 否 --> E["导入一级 *.js<br/>自动注册 chokidar 热更新"]
    D --> F["动态 import() 并提取含 prototype 的插件类"]
    E --> F
    F --> G["实例化 new PluginClass()"]
    G --> H{"存在 init() ?"}
    H -- "是，且返回 return" --> SKIP(["跳过注册该插件"])
    H -- "否 / 正常完成" --> I["收集 task 定时任务"]
    I --> J["加入 priority 队列 & 注册 handler"]
    J --> K(["全部加载完成：按 priority 升序排序并启动所有定时任务"])
```

### 双框架生命周期关键差异

::: caution 避坑预警：绝对不要在 `constructor()` 里写副作用代码！
请看两套框架在**实例化时机**上的区别：

| 阶段 / 特性 | TRSS-Yunzai | Miao-Yunzai |
| --- | --- | --- |
| **启动加载时** | 每个插件类会被 `new` **两次**：第 1 次用于执行 `init()` 和收集 `task`；第 2 次作为常驻原型实例（预编译 `rule.reg` 并注册 `handler`）。 | 每个插件类被 `new` **一次**：用于执行 `init()`、收集 `task` 和注册 `handler`。 |
| **每次收到事件时** | 仅当命中上下文、`accept()` 或某条 `rule.reg` 时，才 `new i.class(e)` 创建新实例执行。 | **每收到任意一条消息/事件**，都会在 `deal(e)` 开头遍历所有已加载插件，全部执行一次 `new i.class(e)`！ |
| **加载超时/串行配置** | 受 `cfg.bot.plugin_load_timeout` 超时控制（超时会报加载超时日志）。 | 支持 `cfg.bot.serial_load` 配置是否串行加载。 |
| **资源回收钩子** | 支持 `this.addCleanup(dispose, restore)` <Badge text="TRSS 专有" type="info" vertical="middle" /> | 无此方法 |

**因此务必遵守两条铁律：**
1. **`constructor()` 必须保持极度轻量、纯配置**：绝对不要在 `constructor()` 里写 `setInterval`、文件读写、网络请求、建立数据库连接或 `Bot.on(...)` 监听！否则在 Miao-Yunzai 中**每来一条群消息都会重复执行一次**，瞬间导致内存泄漏或事件风暴！
2. **不要把跨消息的状态保存在 `this.xxx` 上**：每次触发规则方法时，`this` 都是一个全新的插件实例！持久化状态请存在模块级变量（`Map`）、`redis` 或上下文对象中。
:::

### 使用 `init()` 执行一次性初始化 <Badge text="双框架通用" type="tip" vertical="middle" />

需要在插件加载时执行异步初始化（如建表、检查目录、检查环境决定是否启用该插件）时，请写在 `async init()` 方法中：

```js
export class MyPlugin extends plugin {
  constructor() {
    super({
      name: "带初始化的插件",
      rule: [{ reg: "^#查询$", fnc: "query" }],
    })
  }

  async init() {
    // 1. 若运行条件不满足，返回 "return" 即可跳过加载本插件
    if (!process.env.MY_API_KEY) {
      logger.warn("[MyPlugin] 未配置 MY_API_KEY，跳过加载")
      return "return"
    }

    // 2. 执行一次性的异步初始化（注意不要长时间阻塞，避免触发 TRSS 加载超时）
    logger.info("[MyPlugin] 初始化完成")
  }

  async query(e) {
    await e.reply("查询结果...")
    return true
  }
}
```

### 在 `init()` 中登记资源回收（`addCleanup`） <Badge text="TRSS 专有" type="info" vertical="middle" />

在较新版本的 TRSS-Yunzai 中，如果插件在 `init()` 中开启了定时器、监听、连接等长期资源，可以调用 `this.addCleanup(dispose, restore)` 注册卸载清理与热更新失败回滚回调：

```js
export class WatcherPlugin extends plugin {
  constructor() {
    super({ name: "后台监听插件", rule: [] })
  }

  async init() {
    let timer = setInterval(() => {
      logger.debug("[WatcherPlugin] 心跳检测")
    }, 60_000)

    // ✅ 调用前检查方法存在性，即可优雅兼容 Miao-Yunzai！
    this.addCleanup?.(
      () => {
        clearInterval(timer)
        timer = null
      },
      () => {
        timer = setInterval(() => {
          logger.debug("[WatcherPlugin] 恢复心跳检测")
        }, 60_000)
      },
    )
  }
}
```

::: tip 为什么要写 `this.addCleanup?.(...)`？
Miao-Yunzai 的 `plugin` 基类中没有 `addCleanup` 方法。使用可选链 `?.` 调用，在 TRSS-Yunzai 热重载/卸载插件时能完美释放资源，而在 Miao-Yunzai 中也不会报错！
:::

## 四、热更新的实际范围与限制 <Badge text="存在差异" type="warning" vertical="middle" />

两套框架底层都使用 `chokidar` 监听文件变化，但有一个**所有开发者都容易误解的事实**：

- ✅ **无 `index.js` 的插件目录**（如 `plugins/example/*.js`）：
  - 启动时扫描到的一级 `*.js` 文件会自动监听**修改（change）**和**删除（unlink）**。
  - 上线后往该目录**新增（add）**一级 `.js` 文件也会自动加载。
- ❌ **有 `index.js` 的标准插件包**（如 `plugins/my-plugin/index.js`）：
  - `getPlugins()` 检测到 `index.js` 后会直接 `continue`，**不会**自动调用 `watch()`。
  - 而且 Node.js ESM 模块缓存具有传递性，即使重新导入入口文件，其内部引用的 `apps/*.js` 或 `model/*.js` 若未带查询串也不会刷新。
  - **结论：开发标准插件包修改代码后，请以重启 Yunzai 验证为准！**

::: details 查看 TRSS 与 Miao 热更新实现差异
- **TRSS-Yunzai**：热更新带 `5000ms` 防抖，且具备完整的 `unloadPlugin` 卸载流程（自动取消旧定时任务、清理 Handler、调用 `addCleanup` 回收资源），重载失败时还会自动回滚恢复旧版插件；此外受 `config/config/bot.yaml` 中的 `file_watch: false` 开关控制。
- **Miao-Yunzai**：热更新立即触发，但仅替换 `priority` 中的 `class` 与更新 `Handler`，**不会自动取消之前注册的定时任务**，因此带定时任务的单文件插件频繁热更新后可能出现任务重复，建议重启测试。
:::
