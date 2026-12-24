---
title: 插件目录结构
icon: folder-tree
order: 1
tag:
  - 目录结构
  - 插件包
  - JavaScript
  - TypeScript
---

Yunzai 支持从「极简单文件脚本」到「完整工程化 JS / TS 插件包」的多种形态。合理的目录划分能让插件随着功能增长依然保持清晰、易维护。

::: tip 本章术语
- **单文件插件**：直接放入 `plugins/example/` 或无 `index.js` 的插件一级目录中的单个 `.js` 文件，适合小工具与快速验证。
- **插件包（Plugin Package）**：位于 `plugins/<plugin-name>/` 下、以 `index.js` 为统一入口、配有 `package.json` 的独立 Git 仓库，适合正式发布。
:::

## 三种常见形态对比

| 形态 | 适用场景 | 是否自动热更新 | 推荐程度 |
| --- | --- | --- | --- |
| **单文件插件**（`plugins/example/*.js`） | 临时测试、几十行小功能 | 是（一级 `.js`） | 仅建议学习或个人自用 |
| **标准 JS 插件包**（含 `index.js`） | 绝大多数社区正式插件 | 需重启生效 | ⭐⭐⭐⭐⭐ **推荐** |
| **TypeScript 插件包**（`src/` → `lib/`） | 中大型插件、多人协作、追求强类型安全 | 编译后重启生效 | ⭐⭐⭐⭐⭐ **进阶推荐** |

## 一、标准 JS 插件包结构

以社区结构非常规范的 [yenai-plugin](https://github.com/yeyang52/yenai-plugin) 为例，一个成熟 JS 插件包的常见目录结构如下：

![JS 插件包完整目录结构](/assets/image/yenai/tree.png)

下面逐一说明各个目录的职责：

### `apps/` <Badge text="核心" type="important" vertical="middle" />

**功能入口目录**
- 按业务模块拆分为多个 `.js` 文件（如 `checkin.js`、`admin.js`、`help.js`）。
- 每个文件导出一个或多个继承自 `plugin` 的类，由根目录的 `index.js` 统一加载与导出。

![apps 目录示例](/assets/image/yenai/apps.png)

### `model/` 或 `modules/`

**业务模型与逻辑层**
- `model` / `models`：数据模型、API 封装、实体定义、数据结构处理等。
- `modules`：核心业务单元，供 `apps/` 中的指令入口调用，避免把所有业务逻辑塞进一个巨大的指令文件里。

![model 目录示例](/assets/image/yenai/model.png)

### `components/` 与 `lib/`

- **`components/`**：可复用的插件级组件（如配置读取器、版本工具、通用渲染封装等）。
- **`lib/`**：更偏底层的纯公共工具库，不耦合具体聊天指令逻辑。

::: details 查看 components 与 lib 目录参考图
![components 目录示例](/assets/image/yenai/components.png)

![lib 目录示例](/assets/image/yenai/lib.png)
:::

### `config/`

**配置模板与配置文件目录**
- 传统插件常在插件内划分 `default_config`（开发者维护的默认模板）与 `config`（用户运行期修改的配置）。
- 使用 Yunzai 内置的 `makeConfig()` 时，用户配置会自动统一落盘到 `Yunzai/config/<插件名>.yaml`，用户无需翻找插件内部目录，升级插件也完全不会冲突（详见 [配置管理与数据存储](../advanced/config-and-storage.md)）。

![config 目录示例](/assets/image/yenai/config.png)

### `constants/`、`utils/`、`resources/`

- **`constants/`**：常量定义（枚举、固定提示语、映射表等）。
- **`utils/`**（或 `tool/`）：通用工具函数（时间格式化、校验、缓存封装等）。
- **`resources/`**：插件自带的静态资源——HTML 渲染模板、CSS、图标、字体、背景图等。`e.runtime.render("插件名", "路径")` 默认从 `plugins/<插件名>/resources/` 查找模板！

::: details 查看 constants 目录参考图
![constants 目录示例](/assets/image/yenai/constants.png)
:::

### `guoba/` <Badge text="生态扩展" type="info" vertical="middle" />

**锅巴（Guoba-Plugin）Web 配置支持**
- 根目录放 `guoba.support.js` 作为入口，配置项较多时可拆分为 `guoba/` 子目录（如 `schemas/`、`getConfigData.js`、`setConfigData.js`），便于维护。详见 [锅巴 Web 配置支持](../advanced/guoba.md)。

![guoba 目录示例](/assets/image/yenai/guoba.png)

### 其他常见文件与目录

| 名称 | 作用说明 |
| --- | --- |
| `index.js` | **插件唯一入口**，集中导入并导出 `apps` 下的功能类给 Yunzai 注册 |
| `package.json` | 声明插件名称、版本、ESM 类型、依赖项与开源协议 |
| `guoba.support.js` | 锅巴插件的 Web 控制台接入入口（可选） |
| `LICENSE` | 开源协议文件（插件通常应为 **GPL-3.0**） |
| `README.md` | 插件说明文档：功能介绍、安装命令、配置说明、兼容声明与免责声明 |
| `CHANGELOG.md` | 版本更新日志 |
| `.gitignore` | Git 忽略规则（必须忽略 `node_modules/`、编译缓存与个人配置） |
| `.github/` | GitHub Actions 自动化检查、Issue / PR 模板（与插件运行无关） |
| `node_modules/` <Badge text="自动生成" type="note" vertical="middle" /> | 第三方依赖安装目录，由 `pnpm i` 自动生成，**禁止提交到 Git** |

## 二、TypeScript 插件包结构

Yunzai 插件加载器**只直接识别 `.js` 文件**，不会原生执行 `.ts`。因此 TypeScript 插件的核心思路是：**源码写在 `src/`，通过 `tsc` / `tsup` 等构建工具编译输出到 `lib/`（或 `dist/`），再由根目录的 `index.js` 桥接导出**。

![TS 插件目录结构示例](/assets/image/ts-plugin-tree.png)

```text
plugins/my-ts-plugin/
├── index.js                # 桥接入口：export * from "./lib/index.js"
├── package.json
├── tsconfig.json
├── src/                    # TypeScript 源码目录
│   ├── index.ts            # 集中导出 apps
│   ├── dir.ts              # 插件根路径常量（注意编译后层级一致）
│   ├── apps/               # 指令类
│   ├── model/              # 业务逻辑与配置
│   └── types/              # 自定义类型声明
├── lib/                    # 编译产物目录（实际运行代码）
└── resources/              # 静态资源与 HTML 模板
```

::: tip TS 插件入口桥接小技巧
根目录的 `index.js` 只需要一行代码即可无缝对接 Yunzai：

```js
// plugins/my-ts-plugin/index.js
export * from "./lib/index.js"
```

关于 TS 编译配置与 `TRSS-Yunzai-Types` 类型用法，详见 [TypeScript 与类型系统指南](../reference/types.md)。
:::

## 三、推荐最小骨架（萌新可直接照抄）

如果上面的完整结构让你觉得太复杂，起步阶段只需要下面 4 个东西就完全够用：

```text
plugins/my-plugin/
├── package.json      # 声明 "type": "module" 与 "license": "GPL-3.0-only"
├── index.js          # 导出 apps
├── apps/
│   └── main.js       # 放你的第一个插件类
└── README.md         # 说明怎么安装和使用
```

等业务变多后，再按需逐步添加 `model/`、`resources/`、`guoba.support.js` 即可，无需一开始就过度设计！
