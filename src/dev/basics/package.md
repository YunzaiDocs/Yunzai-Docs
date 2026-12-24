---
title: package.json 与依赖管理
icon: box-open
order: 3
tag:
  - package.json
  - 依赖
  - ESM
  - 模块别名
---

对于正式发布的插件包，`package.json` 不仅记录插件的元信息与开源协议，还决定了 `pnpm i` 能否自动安装你引入的第三方 npm 依赖。

## 一、推荐的 `package.json` 模板

```json
{
  "name": "yunzai-example-plugin",
  "version": "1.0.0",
  "description": "简洁明了地描述你的插件功能",
  "type": "module",
  "main": "index.js",
  "author": "YourName",
  "license": "GPL-3.0-only",
  "repository": {
    "type": "git",
    "url": "https://github.com/YourName/yunzai-example-plugin.git"
  },
  "dependencies": {
    "axios": "^1.7.0"
  },
  "devDependencies": {
    "@types/trss-yunzai": "npm:@kaguyajs/trss-yunzai-types@^1.3.2"
  }
}
```

### 字段说明

| 字段 | 是否必填 | 说明 |
| --- | --- | --- |
| `name` | 推荐 | 插件包名，纯小写加短横线，避免与其他插件重名 |
| `version` | 推荐 | 遵循[语义化版本规范](https://semver.org/lang/zh-CN/)（`主版本.次版本.修订号`） |
| `type` | **强烈推荐** | 固定写 `"module"`，声明本插件使用 ES Module 语法 |
| `license` | **重要** | 遵循 Yunzai 许可要求，常规进程内插件应为 `"GPL-3.0-only"` 或兼容协议 |
| `dependencies` | 按需 | 插件运行必需的第三方库。**不要把 Yunzai 根目录已自带的基础依赖随意重复声明为冲突版本** |
| `devDependencies` | 按需 | 仅开发期使用的工具（如类型库、ESLint、TypeScript），生产环境安装（`pnpm i -P`）时不会下载 |

::: tip Yunzai 如何在安装插件时自动装依赖？
Yunzai 根目录的 `pnpm-workspace.yaml` 通常会把 `plugins/*` 纳入 workspace。用户克隆你的插件后在 Yunzai 根目录运行 `pnpm i`（或 `pnpm i -P`），pnpm 会自动读取你插件 `package.json` 中的 `dependencies` 并完成安装。

如果插件运行时报错 `Cannot find package 'xxx'`，框架会自动拦截并提示缺失的包名，提醒用户执行 `pnpm i` 或进入插件目录单独安装依赖。**切勿指导用户手动修改 Yunzai 根目录的 `package.json`！**
:::

## 二、导入路径与别名差异 <Badge text="高危易坑" type="danger" vertical="middle" />

在导入 Yunzai 自身核心模块（如 `plugin`、`cfg`、`makeConfig`、`common`）时，TRSS-Yunzai 与 Miao-Yunzai 存在一个**非常容易踩坑的别名差异**！

::: caution 切勿在跨框架插件中使用 `#yunzai`！
Miao-Yunzai 在根目录 `package.json` 的 `imports` 中定义了 `"#yunzai": "./lib/index.js"`，而 **TRSS-Yunzai 没有 `#yunzai` 别名**！

一旦你在代码里写了 `import { Plugin } from "#yunzai"`，插件在 TRSS-Yunzai 中启动会直接报错：
`ERR_PACKAGE_IMPORT_NOT_DEFINED: Package import specifier "#yunzai" is not defined`！
:::

::: tabs#framework

@tab 双框架通用写法（推荐）

始终使用**相对路径**导入核心模块，或直接使用全局 `plugin`、`segment`、`logger`、`redis`：

```js
// 当文件位于 plugins/my-plugin/index.js 时（退两级）：
import plugin from "../../lib/plugins/plugin.js"
import cfg from "../../lib/config/config.js"
import makeConfig from "../../lib/plugins/config.js"
import common from "../../lib/common/common.js"

// 当文件位于 plugins/my-plugin/apps/hello.js 时（退三级）：
import plugin from "../../../lib/plugins/plugin.js"
```

@tab 仅 Miao-Yunzai 支持的别名

```js
// [!code error] 以下写法仅在 Miao-Yunzai 可用，TRSS-Yunzai 会直接崩溃！
import {
  Plugin,
  ConfigController,
  Handler,
  Loader,
  Runtime,
  puppeteer,
  Renderer,
  renderer,
  Bot,
  Redis,
} from "#yunzai"
```

@tab `#miao` 与 `#miao.models`（需注意可选性）

虽然两边 `package.json` 的 `imports` 都配置了：
- `#miao` → `./plugins/miao-plugin/components/index.js`
- `#miao.models` → `./plugins/miao-plugin/models/index.js`

但 **Miao-Yunzai 强依赖 `miao-plugin`**，而 **TRSS-Yunzai 中 `miao-plugin` 是可选插件**！如果用户没装 `miao-plugin`，顶层静态 `import ... from "#miao"` 会导致你的插件直接加载失败。

若只是可选增强功能，应使用动态导入 + `try / catch` 容错：

```js
let miaoCommon = null
try {
  miaoCommon = (await import("#miao")).Common
} catch {
  // 未安装 miao-plugin 时走降级逻辑
}
```

:::

## 三、内置依赖对照表 <Badge text="存在差异" type="warning" vertical="middle" />

很多开发者会直接 `import` Yunzai 自带的第三方库而不写进插件的 `dependencies`。请务必清楚**哪些依赖两边都有，哪些只有单边有**，否则换一个框架就会直接报 `Cannot find package`！

### 3.1 双框架共有的常用依赖 <Badge text="双框架通用" type="tip" vertical="middle" />

以下包在 TRSS-Yunzai 与 Miao-Yunzai 的根目录 `package.json` 中均有提供（注意部分包的底层实现存在细微差异）：

| 包名 | 用途 | 差异说明 |
| --- | --- | --- |
| `yaml` | YAML 配置解析与序列化 | 双边均为 `yaml` v2 |
| `lodash` | 常用工具函数（`merge`、`cloneDeep`、`debounce` 等） | **TRSS** 链接到本地 `lib/modules/lodash`（基于 `es-toolkit/compat`）；**Miao** 为原版 `lodash`。常用 API 兼容，极生僻边缘 API 请实测 |
| `moment` | 日期时间处理 | **TRSS** 链接到本地 `lib/modules/moment`（封装 `dayjs`）；**Miao** 为原版 `moment` |
| `md5` | 计算 MD5 摘要 | **TRSS** 链接到本地 `lib/modules/md5`（基于 `node:crypto`）；**Miao** 为 npm `md5` 包 |
| `node-fetch` | HTTP 请求 | **TRSS** 链接到本地 `lib/modules/node-fetch`（封装原生 `fetch`）；Node.js 18+ 已内置全局 `fetch`，通用插件更推荐直接使用原生 `fetch` |
| `node-schedule` | Cron 定时任务调度 | 双边均有 |
| `chokidar` | 文件变更监听 | TRSS v6 / Miao v5 |
| `chalk` | 终端文本着色 | 双边均为 v6（也可直接用全局 `logger.red()` 等染色方法） |
| `art-template` | HTML 渲染模板引擎 | 双边均为 4.13.2 |
| `redis` | Redis 客户端 | 双边均为 v4（通常直接用全局 `redis`） |
| `sequelize` / `sqlite3` | ORM 与 SQLite 数据库 | TRSS 的 `sqlite3` 指向 `@karinjs/sqlite3` |
| `ws` | WebSocket 客户端/服务端 | 双边均有 |
| `image-size` | 获取图片尺寸 | 双边均有 |
| `log4js` | 日志框架 | 双边均有 |
| `puppeteer` | 浏览器截图 | 双边均有 |

### 3.2 仅单框架自带的依赖（跨框架请自行声明！）

| 依赖包 | TRSS-Yunzai | Miao-Yunzai | 开发建议 |
| --- | :---: | :---: | --- |
| `express` / `compression` | ✅ 自带 | ❌ 无 | 若插件在 Miao 也需 HTTP 服务，须写入插件 `dependencies` |
| `level` | ✅ 自带 | ❌ 无 | LevelDB 持久化，Miao 无此依赖 |
| `file-type` | ✅ 自带 | ❌ 无 | 需自行写入插件 `dependencies` |
| `dayjs` / `es-toolkit` / `ulid` / `strip-ansi` | ✅ 自带 | ❌ 无 | 需自行写入插件 `dependencies` |
| `shotium` (`@pixel.js/shotium`) | ✅ 自带 | ❌ 无 | TRSS 渲染后端之一，不要在通用插件直接依赖 |
| `oicq` | 本地精简模块 | ✅ `oicq@2.3` | 不要直接 `import ... from "oicq"` 依赖完整 oicq API，请使用全局 `segment` |
| `icqq` | ❌ 核心无（独立插件） | ✅ 自带 | 切勿假设插件里可以直接 `import ... from "icqq"` |
| `inquirer` | ❌ 无 | ✅ 自带 | 需自行写入插件 `dependencies` |

::: tip 黄金法则
只要不是 Node.js 原生内置模块（如 `node:fs`、`node:path`、`node:crypto`、原生 `fetch`）或上面「3.1 双框架共有」的核心库，**一律写进你自己插件的 `package.json -> dependencies` 中**，这是避免用户报错最省心的做法！
:::
