---
title: 开发环境与类型提示
icon: wrench
order: 1
tag:
  - 环境配置
  - VS Code
  - TypeScript
  - 类型提示
---

工欲善其事，必先利其器。很多萌新在刚写插件时最头疼的问题是：**记不住 `e` 上有哪些属性、`segment` 有哪些方法、`Bot` 能调用什么 API**。

本章将带你配置 **VS Code + 智能类型提示** 以及 **本地免登录调试方式**，即使你只写纯 JavaScript，也能享受鼠标悬停看注释、敲下 `.` 自动补全的丝滑开发体验。

## 1. 基础环境要求

| 工具 | 推荐版本 | 说明 |
| --- | --- | --- |
| **Node.js** | `>= 20`（推荐 22 LTS） | Yunzai 使用原生 ESM 模块，建议使用较新 LTS 版本 |
| **pnpm** | `>= 9` | Yunzai 官方推荐的包管理器，安装依赖更快且支持 workspace |
| **Git** | 最新稳定版 | 用于版本管理、拉取框架与发布开源插件 |
| **VS Code** | 最新版 | 对 JS / TS / YAML / HTML 模板均有极佳原生支持 |

::: tip 推荐安装的 VS Code 插件
- **Prettier - Code formatter**：统一代码缩进与格式，告别杂乱排版。
- **ESLint**：实时标出未定义变量、低级语法错误。
- **YAML**（Red Hat）：编写插件配置文件时提供语法高亮与缩进校验。
- **Error Lens**：将报错和警告直接显示在代码行尾，排错速度翻倍。
:::

## 2. 安装类型定义（获得智能补全）

社区维护的 **[TRSS-Yunzai-Types](https://github.com/KaguyaJs/TRSS-Yunzai-Types)**（`@kaguyajs/trss-yunzai-types`）为 `plugin`、`segment`、`Bot`、`redis`、`logger` 以及锅巴配置提供了完整的 TypeScript 类型声明。

无论你是写 **JavaScript** 还是 **TypeScript** 插件，VS Code 底层都由 TypeScript 语言服务驱动，装好类型包就能直接获得代码提示！

:::: tabs#type-install

@tab 方式一：通过 @types 自动生效（推荐）

利用 `@types` 作用域别名，VS Code 会自动为纯 JavaScript 与 TypeScript 项目加载全局类型，**无需修改任何配置文件**：

  ::: code-tabs#pm

  @tab pnpm

  ```bash
  pnpm add -D @types/trss-yunzai@npm:@kaguyajs/trss-yunzai-types
  ```

  @tab npm

  ```bash
  npm install -D @types/trss-yunzai@npm:@kaguyajs/trss-yunzai-types
  ```

  :::

@tab 方式二：直接安装并配置 jsconfig / tsconfig

1. 安装开发依赖：

  ::: code-tabs#pm

  @tab pnpm

  ```bash
  pnpm add -D @kaguyajs/trss-yunzai-types
  ```

  @tab npm

  ```bash
  npm install -D @kaguyajs/trss-yunzai-types
  ```

  :::

2. 在插件根目录的 `jsconfig.json`（JS 项目）或 `tsconfig.json`（TS 项目）中声明 `types`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "types": [
      "@kaguyajs/trss-yunzai-types"
    ]
  }
}
```

  ::: warning 注意 `types` 白名单的副作用
  一旦在 `jsconfig.json` / `tsconfig.json` 里显式写了 `"types": [...]`，编辑器**只会加载数组里列出的全局类型包**，而不再自动加载 `node_modules/@types/*` 下的其他类型（如 `@types/node`）。因此大多数项目更推荐使用 **方式一**。
  :::

::::

::: warning Miao-Yunzai / TRSS-Yunzai 差异提醒
`@kaguyajs/trss-yunzai-types` 是针对 **TRSS-Yunzai** 编写的类型库，其中包含大量 TRSS 专有方法（如 `Bot.makeLog`、`Bot.fileToUrl`、`Bot.sendMasterMsg`、`segment.button` 等），且底层事件类型继承自 `icqq`。

- 如果你的插件需要**同时兼容 Miao-Yunzai**，==不要因为编辑器里弹出了 `Bot.xxx` 的补全就直接调用==，请结合本文档的兼容性徽章与 [双框架差异全景](../reference/compat.md) 确认该 API 是否为双框架通用！
- 即使在 TRSS-Yunzai 中，不同协议适配器（OneBot v11、QQBot、Telegram 等）对部分字段和方法的支持程度也不同，调用协议扩展方法前应做好存在性判断。
:::

## 3. 让代码提示更精准的写法

安装了类型库后，来看看在 JavaScript 和 TypeScript 中如何获得精确的事件类型提示（将鼠标悬停在下方高亮标识符上即可预览实际效果）：

::: tabs#lang

@tab JavaScript（主流推荐）

在纯 JS 文件中，无需编译工具，只需用 JSDoc 注释或给 `e` 写默认参数 `e = this.e`，就能获得完整提示：

```js twoslash
/**
 * 通过 @augments 指定监听事件，让 e 获得精确的群消息类型
 * @augments {plugin<"message.group">}
 */
export class GreetPlugin extends plugin {
  constructor() {
    super({
      name: "问候插件",
      dsc: "演示 JS 类型提示",
      event: "message.group",
      priority: 5000,
      rule: [
        { reg: "^#你好$", fnc: "hello" },
      ],
    })
  }

  /**
   * 写法一：给 e 赋予默认值 this.e，编辑器会自动推断类型
   */
  async hello(e = this.e) {
    // 鼠标悬停在 group_id 或 reply 上查看类型提示
    logger.info(`收到来自群 ${e.group_id} 的问候`)
    await e.reply("你好呀！", true)
    return true
  }
}
```

@tab TypeScript

在 TS 文件中，可以直接通过泛型 `plugin<"事件名">` 获得编译期强校验与精准补全：

```ts twoslash
export class GreetPlugin extends plugin<"message.group"> {
  constructor() {
    super({
      name: "问候插件",
      dsc: "演示 TS 泛型类型提示",
      event: "message.group",
      priority: 5000,
      rule: [
        { reg: "^#你好$", fnc: "hello" },
      ],
    })
  }

  async hello(e: typeof this.e) {
    // 直接访问群聊专属属性，无需手动断言
    logger.info(`收到来自群 ${e.group_id} 的问候`)
    await e.reply("你好呀！", true)
    return true
  }
}
```

:::

::: tip 小技巧：同时监听群聊和私聊时如何收窄类型？
当 `event` 为 `"message"`（同时监听群聊和私聊）时，直接访问 `e.group_id` 或 `e.friend` 会因为类型不确定而报错。只需先用 `if (e.isGroup)` 或 `if (e.isPrivate)` 判断，TypeScript 就会自动收窄类型！详见 [TypeScript 与类型系统指南](../reference/types.md)。
:::

## 4. 启动本地调试环境

写插件时，不一定每次都要去 QQ 群里刷屏测试。善用以下本地调试方式能大幅提升开发效率：

### 4.1 使用 `dev` 模式启动 <Badge text="双框架通用" type="tip" vertical="middle" />

在 Yunzai 根目录运行：

```bash
pnpm dev
# 等价于 node . dev
```

开启 `dev` 模式后：
- 便于查看更直观的前台控制台实时日志（区别于 `pm2` 后台运行）。
- 调用 `e.runtime.render()` 渲染图片时，框架会自动将本次渲染的模板数据保存到 `temp/ViewData/<插件名>/`，方便排查 HTML 模板变量问题。

### 4.2 免登录控制台模拟消息

::: tabs#framework

@tab TRSS-Yunzai

TRSS-Yunzai 内置了 **`stdin` 适配器**（标准输入适配器）。启动后，无需连接任何外部 QQ 协议端，**直接在终端里输入命令并回车**（例如输入 `#你好`），框架就会把你的输入模拟成一条拥有主人权限的私聊消息发给插件，并把机器人回复打印到终端中！

- 发送图片时，终端会显示图片的保存路径或访问链接。
- 非常适合开发前期快速验证正则匹配、逻辑分支与报错堆栈。

@tab Miao-Yunzai

Miao-Yunzai 可在 `config/config/bot.yaml` 中设置 `skip_login: true` 跳过 QQ 登录启动框架，用于检查插件加载、语法错误、定时任务注册与 `init()` 逻辑；或者运行：

```bash
pnpm test
```

使用内置测试工具进行调试。如需测试真实群聊/私聊消息交互，仍建议登录测试账号在专用测试群中联调。

:::

### 4.3 调整日志等级

打开 `config/config/bot.yaml`，将日志等级调至 `debug`，即可看到框架加载每个插件、执行每个规则的详细轨迹：

```yaml
log_level: debug
```

::: details 萌新小课堂：什么是 ESM（ES Module）？
你可能在网上见过两种 Node.js 导入模块的写法：
- 旧式 CommonJS：`const fs = require("fs")` / `module.exports = ...`
- 现代 ES Module：`import fs from "node:fs"` / `export class ...`

无论是 TRSS-Yunzai 还是 Miao-Yunzai，根目录的 `package.json` 都声明了 `"type": "module"`，**全站插件默认采用 ES Module（ESM）规范**。因此：
1. 导入导出请统一使用 `import` / `export`。
2. 导入本地文件时**必须带上 `.js` 后缀**（例如 `import util from "./util.js"`，不能省略 `.js`）。
3. 如果你新建了独立插件包并在插件内放置了 `package.json`，也建议加上 `"type": "module"`。
:::

## 下一步

环境已经准备就绪！接下来，让我们花 5 分钟亲手写出并运行你的第一个插件：

```component VPBanner
title: 5 分钟快速上手
content: 在 plugins/example 目录创建单文件插件，立刻体验命令匹配、发图、进群欢迎、定时任务与上下文交互。
logo: /assets/image/logo/js.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 前往快速上手
    link: ./quick-start.md
```
