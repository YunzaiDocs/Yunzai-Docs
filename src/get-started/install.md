---
title: 安装项目
icon: folder-plus
order: 2
category:
  - 快速上手
  - 安装
  - 教程
tag:
  - TRSS-Yunzai
  - Miao-Yunzai
  - Docker
  - 一键脚本
---

本章提供 **一键脚本 / 官方安装器、Docker 容器、手动克隆** 三大类安装方案，你可以根据自己的操作系统和熟悉程度自由选择。

## 一、一键脚本与官方安装器 <Badge text="新手首选" type="tip" vertical="middle" />

如果你不想自己折腾环境配置，直接使用官方自动化部署工具是最省心的选择：

:::: tabs#easy-install

@tab Linux / macOS / Termux（TRSS Script）

强烈推荐 Linux、macOS 和 Android Termux 用户使用 **[TRSS Script](https://trss.me/)**：环境部署、安装项目、插件管理、后台守护、多窗口与自动更新一条龙全自动完成！

访问以下任一主页获取最新一键命令：
- 主站：[TRSS.me](https://trss.me/)
- 备用镜像：[Vercel](https://trss-script.vercel.app/) / [GitHub Pages](https://timerainstarsky.github.io/TRSS_Script) / [Gitee](https://gitee.com/TimeRainStarSky/TRSS_Script)

@tab Windows（官方安装程序）

TRSS-Yunzai 官方为 Windows 用户提供了图形化打包安装程序 **Yunzai-Windows-Installer**，下载运行即可自动完成环境与项目部署：

- [GitHub Releases 下载](https://github.com/TimeRainStarSky/Yunzai-Windows-Installer/releases)
- [GitCode Releases 国内下载](https://gitcode.com/TimeRainStarSky/Yunzai-Windows-Installer/releases)

@tab Docker 一键部署（TRSS-Yunzai）

在已安装 Docker 的 Linux 主机上，执行以下任一条命令即可一键拉起容器（自动配置 Chromium、中文字体与常用管理命令 `tsyz`）：

  ::: code-tabs#docker-mirror

  @tab 官方源（git.trss.me）

  ```bash
  bash <(curl -L https://git.trss.me/Yunzai/raw/main/lib/tools/docker.sh)
  ```

  @tab GitHub

  ```bash
  bash <(curl -L https://github.com/TimeRainStarSky/Yunzai/raw/main/lib/tools/docker.sh)
  ```

  @tab Gitee

  ```bash
  bash <(curl -L https://gitee.com/TimeRainStarSky/Yunzai/raw/main/lib/tools/docker.sh)
  ```

  @tab GitCode

  ```bash
  bash <(curl -L https://raw.gitcode.com/TimeRainStarSky/Yunzai/raw/main/lib/tools/docker.sh)
  ```

  :::

  ::: details 查看 Docker 容器常用管理命令（`tsyz`）
  | 操作 | 命令 |
  | --- | --- |
  | 进入容器交互 | `tsyz` |
  | 退出交互（保持后台运行） | 按快捷键 `Ctrl + P` 再按 `Ctrl + Q` |
  | 启动 / 重启 / 停止 | `tsyz start` / `tsyz restart` / `tsyz stop` |
  | 查看最近 N 行日志 | `tsyz log 100` |
  | 在容器内执行命令 | `tsyz <命令>` |
  :::

::::

---

## 二、手动安装（全平台通用）

如果你想完全掌控目录和代码，或者打算自己开发插件，请按以下步骤手动部署。

### 第 1 步：选择合适的安装目录

挑一个容易找到的**纯英文、无空格、无特殊符号**路径（例如 Linux 的 `~/Yz/` 或 Windows 的 `D:\Yz\`），并在该目录下打开终端。

::: tip Windows 如何快速在目标文件夹打开终端？
打开文件资源管理器进入 `D:\Yz`，在空白处右键点击 **「在终端中打开」**（Win11），或在上方地址栏直接输入 `cmd` / `powershell` 后按回车。如果安装了 Git，也可以右键选择 **Open Git Bash here**。
:::

### 第 2 步：克隆项目源码

按你想使用的版本切换下方选项卡，选择网络最顺畅的镜像源执行克隆：

:::: tabs#yz

@tab TRSS-Yunzai（推荐）

  ::: code-tabs#git-trss

  @tab 官方源

  ```bash
  git clone --depth=1 https://git.trss.me/Yunzai
  cd Yunzai
  ```

  @tab GitHub

  ```bash
  git clone --depth=1 https://github.com/TimeRainStarSky/Yunzai
  cd Yunzai
  ```

  @tab Gitee

  ```bash
  git clone --depth=1 https://gitee.com/TimeRainStarSky/Yunzai
  cd Yunzai
  ```

  @tab GitCode

  ```bash
  git clone --depth=1 https://gitcode.com/TimeRainStarSky/Yunzai
  cd Yunzai
  ```

  :::

@tab Miao-Yunzai

  ::: code-tabs#git-miao

  @tab GitHub

  ```bash
  git clone --depth=1 https://github.com/yoimiya-kokomi/Miao-Yunzai.git
  cd Miao-Yunzai
  ```

  @tab Gitee

  ```bash
  git clone --depth=1 https://gitee.com/yoimiya-kokomi/Miao-Yunzai.git
  cd Miao-Yunzai
  ```

  :::

::::

### 第 3 步：安装基础插件

:::: tabs#yz

@tab TRSS-Yunzai（推荐）

TRSS-Yunzai **不强制要求**安装任何前置插件，开箱即可直接启动！

如果你需要米游社/原神星铁查询或系统扩展能力，**待项目启动后**直接在终端（或主人聊天窗口）发送以下指令即可自动安装：

```text
#安装genshin
#安装miao-plugin
#安装TRSS-Plugin
#安装guoba
```

@tab Miao-Yunzai

  ::: warning 必须安装 miao-plugin！
  Miao-Yunzai 强依赖 `miao-plugin`，未安装将无法正常启动。请在 `Miao-Yunzai` 目录内执行克隆：
  :::

  ::: code-tabs#miao-plugin

  @tab GitHub

  ```bash
  git clone --depth=1 https://github.com/yoimiya-kokomi/miao-plugin.git ./plugins/miao-plugin/
  ```

  @tab GitCode（国内镜像）

  ```bash
  git clone --depth=1 https://gitcode.com/TimeRainStarSky/miao-plugin.git ./plugins/miao-plugin/
  ```

  :::

::::

### 第 4 步：安装项目依赖

确保终端当前路径已经在 `Yunzai`（或 `Miao-Yunzai`）根目录内，执行 `pnpm` 安装依赖：

::: code-tabs#deps

@tab 仅安装生产依赖（常规使用推荐）

```bash
pnpm install -P
```

@tab 安装全部依赖（插件开发者推荐）

```bash
pnpm install
```

:::

::: tip 遇到依赖下载慢或失败？
先切换国内 npm 镜像源后再重试：
```bash
pnpm config set registry https://registry.npmmirror.com
pnpm install -P
```
:::

### 第 5 步：首次启动验证

确认 **Valkey / Redis 已经运行**（或在 TRSS Windows 下已配好 `redis.yaml` 路径），执行：

```bash
node .
```

- **TRSS-Yunzai**：看到日志提示插件加载完成、出现 `[标准输入] 已连接` 及 `ws://localhost:2536/...` 即表示启动成功！（此时不会弹 QQ 登录框，属于正常现象；直接输入 `#帮助` 回车即可测试！）
- **Miao-Yunzai**：首次启动会自动进入交互式 QQ 账号登录引导流程。

## 开源仓库地址

<div class="vp-card-container">

```component VPCard
title: TRSS-Yunzai 仓库
desc: TimeRainStarSky/Yunzai（多账号多协议核心）
link: https://github.com/TimeRainStarSky/Yunzai
```

```component VPCard
title: Miao-Yunzai 仓库
desc: yoimiya-kokomi/Miao-Yunzai（经典 ICQQ 核心）
link: https://github.com/yoimiya-kokomi/Miao-Yunzai
```

</div>

## 下一步

项目已经成功跑起来了！接下来学习如何管理运行进程、使用内置指令并接入你的聊天账号：

```component VPBanner
title: 学习启动命令与接入聊天平台
content: 掌握 PM2 后台守护与开机自启，然后把机器人接入 QQ / 微信 / Telegram 等平台。
logo: /logo.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 查看常用命令
    link: ./command.md
  - text: 直接接入平台
    link: ./platform.md
    type: default
```
