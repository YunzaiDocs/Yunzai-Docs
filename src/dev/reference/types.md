---
title: TypeScript 与类型系统指南
icon: file-code
order: 2
tag:
  - TypeScript
  - TRSS-Yunzai-Types
  - JSDoc
  - 泛型
---

使用 TypeScript（或配合 JSDoc 的 JavaScript）开发 Yunzai 插件，可以在编写代码阶段就提前拦截拼写错误、字段类型不匹配与空值隐患，极大提高大型插件的可维护性。

本章基于社区类型仓库 **[KaguyaJs/TRSS-Yunzai-Types](https://github.com/KaguyaJs/TRSS-Yunzai-Types)**（`@kaguyajs/trss-yunzai-types`）撰写。

## 一、类型包覆盖范围与边界声明

安装 `@types/trss-yunzai@npm:@kaguyajs/trss-yunzai-types` 后，将自动获得以下全局对象的类型定义：

- [x] `plugin`（含泛型 `plugin<EventKeys>`、`PluginRule`、`PluginTask`、`MessageEvent`、`CustomEvent`）
- [x] `segment`（基础消息段 + TRSS 扩展段）
- [x] `Bot`（TRSS `Yunzai` 实例 + `Utils` 工具代理 + `Client` / `Group` / `Friend` / `Member`）
- [x] `logger`（`log4js` + `chalk` 染色方法）
- [x] `redis`（`RedisClientType`）
- [x] `guoba`（导出命名空间，覆盖 `SupportGuoba`、`Schemas`、`ComponentType`、`Result` 等锅巴配置类型）

::: warning 使用类型库时的两项重要注意事项
1. **底层事件类型继承自 `icqq`**：在 TRSS-Yunzai 的非 ICQQ 协议端（如 OneBot v11、QQBot、微信、Telegram 等）下，类型提示里的部分 ICQQ 专属方法在运行时可能并不存在，调用前仍需做好可选链或方法存在性检查！
2. **包含 TRSS-Yunzai 专有 API**：`Bot.makeLog`、`Bot.fileToUrl`、`Bot.sendMasterMsg`、`segment.button` 等会在编辑器里出现补全，但 **Miao-Yunzai 并不支持**！编写双框架通用插件时请结合 [双框架差异全景](./compat.md) 使用。
:::

## 二、利用 `plugin<EventKeys>` 泛型精准约束事件

默认继承 `plugin` 时，监听事件为 `"message"`，`this.e` 是群聊事件和私聊事件的联合类型（`MessageEvent = GroupEvent | PrivateEvent`）。

当你明确知道该插件只监听某一种事件时，传入泛型参数 `plugin<"事件名">`，`super({ event })` 与 `this.e` 都会自动联动获得最精确的类型提示！

::: tabs#ts-generic

@tab 群聊消息（message.group）

```ts twoslash
export class GroupOnlyPlugin extends plugin<"message.group"> {
  constructor() {
    super({
      name: "纯群聊插件",
      event: "message.group", // 此处 event 受泛型约束，写错事件名会直接报红！
      priority: 5000,
      rule: [{ reg: "^#群信息$", fnc: "groupInfo" }],
    })
  }

  // 方式 A：显式标注参数类型 e: typeof this.e
  async groupInfo(e: typeof this.e) {
    // 无需判断 isGroup，即可直接安全访问 e.group_id 和 e.group
    await e.reply(`当前群号：${e.group_id}，群名：${e.group.name}`)
    return true
  }
}
```

@tab 通知事件（notice.group.increase）

```ts twoslash
export class JoinNoticePlugin extends plugin<"notice.group.increase"> {
  constructor() {
    super({
      name: "入群通知",
      event: "notice.group.increase",
    })
  }

  // 方式 B：也可以直接访问 this.e，或写默认值 e = this.e
  async accept(e = this.e) {
    await e.reply([segment.at(e.user_id), " 欢迎进群！"])
  }
}
```

@tab 联合事件类型收窄（message）

当插件同时处理群聊和私聊（`event: "message"`）时，利用 `isGroup` / `isPrivate` 守卫即可完成类型收窄：

```ts twoslash
export class DualScenePlugin extends plugin {
  constructor() {
    super({
      name: "双场景插件",
      event: "message",
      rule: [{ reg: "^#测试$", fnc: "handle" }],
    })
  }

  async handle(e: typeof this.e) {
    // 若直接写 e.group_id 会报类型错误，因为私聊事件没有 group_id

    if (e.isGroup) {
      // ✅ 此分支内 e 为 GroupEvent
      await e.reply(`来自群聊 ${e.group_id}`)
      return true
    }

    if (e.isPrivate) {
      // ✅ 此分支内 e 为 PrivateEvent
      await e.reply(`来自私聊好友 ${e.friend.nickname}`)
      return true
    }

    return false
  }
}
```

:::

## 三、纯 JavaScript 项目的 JSDoc 类型写法

不想配置构建编译流程？纯 `.js` 文件借助 `@augments` 和默认参数 `e = this.e`，同样可以享受几乎 100% 一致的智能提示：

```js twoslash
/**
 * 告诉编辑器当前类继承自带泛型的 plugin
 * @augments {plugin<"message.group">}
 */
export class JsTypedPlugin extends plugin {
  constructor() {
    super({
      name: "JS带提示插件",
      event: "message.group",
      rule: [
        { reg: "^#提示A$", fnc: "wayA" },
        { reg: "^#提示B$", fnc: "wayB" },
      ],
    })
  }

  /**
   * 写法一：JSDoc @param 标注
   * @param {typeof this.e} e
   */
  async wayA(e) {
    await e.reply(`群号：${e.group_id}`)
    return true
  }

  // 写法二：最省事的默认参数写法，免写 JSDoc 也能自动推断 e 的类型！
  async wayB(e = this.e) {
    await e.reply(`触发者：${e.user_id}`)
    return true
  }
}
```

## 四、搭建一个标准 TypeScript 插件工程

由于 Yunzai 只直接导入 `.js` 文件，标准 TS 插件推荐采用 **`src/` 编写源码 → `tsc` 编译至 `lib/` → 根目录 `index.js` 桥接导出** 的结构。

### 1. 目录排布

```text
plugins/my-ts-plugin/
├── index.js              # 入口桥接：export * from "./lib/index.js"
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts          # 汇总导出所有 apps
│   ├── dir.ts            # 插件根目录绝对路径工具
│   └── apps/
│       └── hello.ts
├── lib/                  # tsc 编译产物（建议在开发仓 .gitignore，发版分支提交或用 CI 构建）
└── resources/
```

### 2. `tsconfig.json` 参考配置

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "rootDir": "./src",
    "outDir": "./lib",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": false
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "lib"]
}
```

### 3. `package.json` 脚本配置

```json
{
  "name": "my-ts-plugin",
  "version": "1.0.0",
  "type": "module",
  "main": "index.js",
  "license": "GPL-3.0-only",
  "scripts": {
    "build": "tsc",
    "watch": "tsc --watch",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/trss-yunzai": "npm:@kaguyajs/trss-yunzai-types@^1.3.2",
    "typescript": "^5.7.0"
  }
}
```

### 4. 根目录桥接文件 `index.js` 与 `src/index.ts`

::: code-tabs

@tab index.js（插件根目录）

```js
// 指向编译输出目录的入口
export * from "./lib/index.js"
```

@tab src/index.ts

```ts
// 注意：在 NodeNext ESM 模式下，TS 中导入本地模块同样要写 .js 后缀！
export { HelloPlugin } from "./apps/hello.js"
```

@tab src/dir.ts

```ts
import path from "node:path"
import { fileURLToPath } from "node:url"

// 编译后位于 lib/dir.js，向上退一级即可准确指向插件根目录
const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const PLUGIN_ROOT = path.resolve(__dirname, "..")
export const PLUGIN_NAME = path.basename(PLUGIN_ROOT)
```

:::

::: tip 给用户分发的贴士
普通 Yunzai 用户安装插件通常只会执行 `git clone ...` + `pnpm i`，**不会**手动帮你运行 `pnpm build`！因此发布 TypeScript 插件时通常有两种成熟方案：
1. 在 Git 仓库中设置专门的发布分支（或通过 GitHub Actions 自动编译并推送 `lib/` 目录）；
2. 或在 `package.json` 的 `"scripts"` 中配置 `"prepare": "tsc"`（前提是确保用户的生产环境已安装 TypeScript 或打包工具，通常方案 1 对小白用户更友好！）。
:::
