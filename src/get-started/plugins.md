---
title: 插件安装与管理
icon: box-archive
order: 7
tag:
  - 插件
  - 安装插件
  - 依赖管理
  - 更新
---

得益于开放的插件生态，Yunzai-Bot 可以通过安装社区插件获得游戏数据查询、群管风控、AI 对话、娱乐小游戏、图床解析等海量功能。

::: caution 防坑防倒卖提醒
Yunzai-Bot 本体与社区绝大多数开源插件均**完全免费开源（遵循 GPL-3.0 协议）**，严禁倒卖！

请直接通过 **GitHub / Gitee / GitCode 开源仓库** 或社区公益插件索引库获取插件，**切勿在闲鱼、拼多多、淘宝等平台花钱购买被打包倒卖的免费插件或整合包**！
:::

::: info 社区插件索引库
不知道有哪些好用的插件？可以逛逛社区维护的开源插件索引仓库：
- [GitHub - Yunzai-Bot-plugins-index](https://github.com/yhArcadia/Yunzai-Bot-plugins-index)
- [Gitee - Yunzai-Bot-plugins-index](https://gitee.com/yhArcadia/Yunzai-Bot-plugins-index)
:::

## 一、认识两种插件形态

Yunzai 插件使用 JavaScript 编写，启动时会扫描 `plugins/` 下的一级子目录：若目录内存在 `index.js` 则只加载入口文件；否则加载该目录第一层的全部 `.js` 文件。日常接触的插件主要分为两类：

| 插件形态 | 存放位置 | 是否热更新 | 典型例子 |
| --- | --- | :---: | --- |
| **插件包（文件夹形式）** | `plugins/<插件名>/`（含 `index.js` 与 `package.json`） | 需重启生效 | `Guoba-Plugin`、`miao-plugin`、`yenai-plugin`、`TRSS-Plugin` |
| **单 JS 插件（单文件）** | `plugins/example/<文件名>.js` | ✅ 放入即自动热重载 | 小型指令脚本、简单进群欢迎、自定义复读脚本 |

## 二、安装插件

### 方式 1：TRSS-Yunzai 快捷指令安装 <Badge text="TRSS 专有" type="info" vertical="middle" />

对于常用官方或主流插件，在终端标准输入或主人窗口直接发送 `#安装<插件名>` 即可自动拉取仓库并处理依赖：

```text
#安装guoba
#安装miao-plugin
#安装genshin
#安装TRSS-Plugin
```

### 方式 2：Git 克隆安装插件包 <Badge text="最推荐" type="tip" vertical="middle" />

绝大多数社区插件仓库主页都会提供标准 `git clone` 命令。在 **Yunzai 根目录** 打开终端执行（注意目标目录名称以插件主页说明为准）：

```bash
git clone --depth=1 https://github.com/作者/插件仓库名.git ./plugins/插件目录名/
```

使用 Git 安装的最大优势是后续更新极其方便——直接在聊天窗口发送 **`#更新<插件目录名>`** 或 **`#全部更新`** 即可一键拉取最新版本！

::: note 关于下载压缩包手动解压安装
虽然把 ZIP 解压到 `plugins/<插件名>/` 也能运行，但缺失 `.git` 信息后将**无法使用 `#更新` 命令**，日后升级必须删旧重装，容易覆盖配置。因此除非网络环境完全无法使用 Git，否则强烈建议用 `git clone`。
:::

### 方式 3：安装单 JS 插件

将下载或自己编写的 `.js` 文件直接放进 `plugins/example/` 目录中，等待约 5 秒框架会自动热加载（控制台出现 `[新增插件]` 提示），通常无需重启。

::: tip 小建议
不要把单 JS 插件直接扔在 `plugins/` 根目录下——加载器只扫描 `plugins/` 下的一级子文件夹，放在根目录的 `.js` 会被直接忽略！
:::

## 三、安装插件依赖 <Badge text="必看避坑" type="warning" vertical="middle" />

部分插件引入了第三方 npm 库（如 `axios`、`canvas` 等）。安装完插件包后，建议在 **Yunzai 根目录** 执行一次：

```bash
pnpm install -P
```

::: caution 单 JS 插件缺少依赖时，切勿在根目录乱用 `pnpm add -w`！
如果某个单 JS 插件启动报错 `Cannot find package 'xxx'`，**不要**直接在 Yunzai 根目录运行 `pnpm add xxx -w`——这会修改 Yunzai 本体的 `package.json`，导致日后执行 `#更新` 时发生 Git 冲突！

**正确做法**：进入该单 JS 插件所在目录（如 `plugins/example`）局部安装依赖：

```bash
cd plugins/example
pnpm init        # 仅首次需要初始化一次 package.json
pnpm add <缺失的包名>
```
:::

## 四、更新与卸载插件

- **更新单个插件**：向机器人发送 `#更新<插件目录名>`（例如 `#更新Guoba-Plugin`）。
- **更新全部插件**：向机器人发送 `#全部更新`。
- **卸载单 JS 插件**：直接删除 `plugins/example/` 中对应的 `.js` 文件即可自动热卸载。
- **卸载插件包**：先停止 Yunzai（或删完后 `#重启`），直接删除 `plugins/<插件目录名>/` 文件夹即可；如需彻底清除残留配置，再顺手清理 `config/` 或 `data/` 下对应的同名文件。

---

## 想写一个属于自己的插件？

如果社区里找不到完全合心意的功能，欢迎继续阅读本站完整的插件开发指南，从零开始用 JavaScript 写出你自己的 Yunzai 插件！

```component VPBanner
title: 进入插件开发文档
content: 面向萌新与进阶开发者的全新开发教程，含 VS Code 智能提示、CookBook 实战与双框架避坑指南。
logo: /assets/image/logo/js.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 开始学习插件开发
    link: ../dev/
```
