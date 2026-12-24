---
title: 准备运行环境
icon: download
order: 1
tag:
  - 运行环境
  - Node.js
  - Valkey
  - Redis
  - Chromium
---

如果你选择 **手动部署** Yunzai-Bot，需要先在设备上安装以下基础依赖：

- **必装**：Node.js、Valkey / Redis、pnpm、Git
- **出图必需**：Chrome / Chromium / Edge 任意一款浏览器（否则无法渲染图片菜单与卡片）
- **可选扩展**：FFmpeg（用于语音转码、视频/音乐解析类插件）

::: tip 懒得手动装环境？
- **Linux / macOS / Termux（Android）** 用户可以直接跳过手动装环境，使用 [TRSS Script 一键脚本](./install.md#一、一键脚本与官方安装器) 全自动部署！
- **Windows** 新手可直接使用 [TRSS-Yunzai Windows 官方安装程序](./install.md#一、一键脚本与官方安装器)！
:::

## 0. 硬件与操作系统要求 {#操作系统}

Yunzai-Bot 支持 **Linux、Windows、macOS** 以及通过 **Termux + Linux 容器** 运行的 Android 设备。

:::: tabs#system

@tab Linux

- **推荐系统**：Ubuntu 22.04 / 24.04 LTS、Debian 12+、Arch Linux
- **最低配置**：1 核 CPU / 1 GB 内存 / 10 GB 硬盘（勉强可跑，截图易内存吃紧，建议加 Swap）
- **推荐配置**：2 核 CPU / 2 GB 及以上内存 / 20 GB 硬盘

@tab Windows

- **推荐系统**：Windows 10 / 11（64 位）或 Windows Server 2019+
- **最低配置**：2 核 CPU / 2 GB 内存 / 20 GB 硬盘
- **推荐配置**：2 ~ 4 核 CPU / 4 GB 及以上内存 / 50 GB 硬盘

@tab macOS

- **推荐系统**：macOS 13+（Apple Silicon M 系列与 Intel 均可）
- **包管理建议**：提前安装 [Homebrew](https://brew.sh/)，所有环境一行命令装齐

@tab Android

- 需要通过 **Termux** 安装 Linux 容器（如 `proot-distro` 安装 Ubuntu/Debian）
- 建议手机空闲运存 `>= 4 GB` 且关闭后台杀进程限制；容器内的安装步骤直接参考 **Linux** 选项卡即可

::::

---

## 1. 安装 Node.js <Badge text="必装" type="danger" vertical="middle" />

Yunzai-Bot 基于 Node.js 运行。

::: important 版本要求与避坑提醒
- **推荐版本**：**Node.js v24 LTS**（或最新稳定版，TRSS-Yunzai 最低要求 `>= v23.11`）。
- **⚠️ 避开 `v22.x`**：社区大量用户反馈 Node.js `v22.x` 在部分插件及锅巴插件（Guoba-Plugin）中存在加载超时异常，**请不要使用 v22 版本**！
:::

:::: tabs#system

@tab Linux

  ::: code-tabs#linux

  @tab Debian / Ubuntu

  ```bash
  curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
  sudo apt install -y nodejs
  ```

  @tab CentOS / RHEL / Rocky

  ```bash
  curl -fsSL https://rpm.nodesource.com/setup_24.x | sudo bash -
  sudo yum install -y nodejs
  ```

  @tab Arch Linux

  ```bash
  sudo pacman -Sy nodejs npm
  ```

  :::

@tab Windows

1. 前往 [Node.js 中文官网下载页](https://nodejs.org/zh-cn/download)。
2. 选择 **v24 LTS**，下载 `Windows 安装程序 (.msi)`。
3. 双击 `.msi` 安装包，一路点击 **Next（下一步）** 即可（安装程序会自动配置 PATH 环境变量）。
4. 安装完成后**重新打开一个新的终端窗口**使其生效。

  ::: tip 也可以使用 winget 一键安装
  在 PowerShell / 终端中执行：
  ```powershell
  winget install OpenJS.NodeJS.LTS
  ```
  :::

@tab macOS

```bash
brew install node@24
```

@tab Android

在 Termux 的 Linux 容器（如 Ubuntu / Debian）中，按 **Linux** 选项卡的步骤安装，或直接使用 [TRSS Script](https://trss.me/) 自动配置。

::::

### 验证 Node.js 安装

在终端执行以下命令，确认输出版本号不低于 `v23.11`（推荐 `v24.x`）：

```bash
node -v
```

---

## 2. 安装 Valkey / Redis <Badge text="必装" type="danger" vertical="middle" />

Yunzai-Bot 使用 Redis 协议数据库保存消息统计、冷却 CD、绑定数据与插件状态。

- **Linux / macOS**：推荐安装开源社区分支 **[Valkey](https://valkey.io/)**（与 Redis 协议 100% 兼容，完全免费开源），也可继续使用传统 Redis。
- **Windows**：推荐使用持续维护的 **[Redis-Windows](https://github.com/redis-windows/redis-windows)**。

:::: tabs#system

@tab Linux

  ::: code-tabs#linux

  @tab Debian / Ubuntu

  ```bash
  sudo apt update
  sudo apt install -y valkey-redis-compat
  ```

  @tab CentOS / RHEL

  ```bash
  sudo yum install -y valkey-compat-redis
  ```

  @tab Arch Linux

  ```bash
  sudo pacman -Sy valkey
  ```

  :::

  ::: details 我想继续安装传统 Redis？

  Debian / Ubuntu：
  ```bash
  sudo apt update && sudo apt install -y redis-server
  ```

  Arch Linux：
  ```bash
  sudo pacman -Sy redis
  ```

  CentOS / RHEL 9：
  ```bash
  sudo yum install -y https://rpms.remirepo.net/enterprise/remi-release-9.rpm
  sudo yum --enablerepo=remi install -y redis
  ```

  :::

@tab Windows

Redis 官方不提供原生 Windows 版本，社区维护的 **[Redis-Windows](https://github.com/redis-windows/redis-windows)**（基于 MSYS2 构建，持续跟进新版）是最佳选择（~~请勿使用早已停更的 2016 年微软旧版~~）：

1. 前往 [Redis-Windows Releases 页面](https://github.com/redis-windows/redis-windows/releases)。
2. 下载最新的 `Redis-x.x.x-Windows-x64-msys2-with-Service.zip`（访问慢可使用 GitHub 加速代理）。
3. 解压到一个纯英文路径目录，例如 `D:\Redis\`。
4. 启动方式二选一：
   - **手动启动**：双击解压目录内的 `start.bat`（或运行服务安装脚本将其注册为 Windows 系统服务开机自启）。
   - **TRSS-Yunzai 自动拉起（推荐）**：只需在 `TRSS-Yunzai/config/config/redis.yaml` 中填好 `redis-server.exe` 的路径，启动 Yunzai 时框架会自动帮你启动 Redis！

  ```yaml title="config/config/redis.yaml"
  # Redis 命令路径（替换为你的实际路径）
  path: D:\Redis\redis-server.exe # [!code focus]
  host: 127.0.0.1
  port: 6379
  username:
  password:
  db: 0
  ```

@tab macOS

```bash
brew install valkey
brew services start valkey
```

@tab Android

在 Termux Linux 容器内参考 **Linux** 选项卡安装 `valkey` 或 `redis-server`。

::::

---

## 3. 安装浏览器（图片渲染必需） <Badge text="推荐必装" type="warning" vertical="middle" />

Yunzai-Bot 通过 **Puppeteer**（或 TRSS 支持的 Shotium）驱动浏览器内核将 HTML 模板渲染成图片发送，安装以下任意一款即可：

<div class="vp-card-container">

```component VPCard
title: Chrome
desc: 谷歌浏览器（Windows / macOS 首选）
logo: https://www.google.com/chrome/static/images/chrome-logo.svg
link: https://www.google.com/intl/zh-cn/chrome/
```

```component VPCard
title: Chromium
desc: 开源版 Chrome（Linux 服务器首选）
logo: https://www.chromium.org/_assets/icon-chromium-96.png
link: https://www.chromium.org/getting-involved/download-chromium/
```

```component VPCard
title: Microsoft Edge
desc: Windows 10/11 系统自带，免额外下载！
logo: https://edgestatic.azureedge.net/welcome/static/favicon.png
link: https://www.microsoft.com/zh-cn/edge/download
```

</div>

:::: tabs#system

@tab Linux

Linux 服务器除了安装 Chromium，还建议安装中文字体（否则渲染出的图片中文会变成「口口口」方块乱码！）：

  ::: code-tabs#linux

  @tab Debian / Ubuntu

  ```bash
  sudo apt update
  sudo apt install -y chromium fonts-noto-cjk fonts-noto-color-emoji
  ```

  @tab CentOS / RHEL

  ```bash
  sudo yum install -y epel-release
  sudo yum install -y chromium google-noto-sans-cjk-ttc-fonts
  ```

  @tab Arch Linux

  ```bash
  sudo pacman -Sy chromium noto-fonts-cjk noto-fonts-emoji
  ```

  :::

@tab Windows

Windows 10 / 11 通常已经预装 **Microsoft Edge**，可直接使用；也可点击上方卡片安装 Chrome。若启动后提示找不到浏览器，在 `renderers/puppeteer/config.yaml` 的 `chromiumPath` 中填入 `chrome.exe` 或 `msedge.exe` 的完整路径即可。

@tab macOS

点击上方卡片安装 Chrome，或运行 `brew install --cask chromium`。

@tab Android

在 Termux 容器内安装 `chromium` 及中文字体（同 Linux 选项卡）。

::::

---

## 4. 安装 pnpm 与 Git <Badge text="必装" type="danger" vertical="middle" />

### 4.1 安装 pnpm（依赖包管理器）

```bash
npm install -g pnpm
```

::: tip 国内网络加速（换源）
如果安装 `pnpm` 或后续 `pnpm install` 非常慢甚至超时，建议切换为国内镜像源：
```bash
npm config set registry https://registry.npmmirror.com
pnpm config set registry https://registry.npmmirror.com
```
:::

### 4.2 安装 Git（拉取代码与 `#更新` 必需）

:::: tabs#system

@tab Linux

  ::: code-tabs#linux

  @tab Debian / Ubuntu

  ```bash
  sudo apt update && sudo apt install -y git
  ```

  @tab CentOS / RHEL

  ```bash
  sudo yum install -y git
  ```

  @tab Arch Linux

  ```bash
  sudo pacman -Sy git
  ```

  :::

@tab Windows

前往 [Git 官网](https://git-scm.com/downloads/win) 下载安装，或在终端用 `winget` 一键安装：

```powershell
winget install --id Git.Git -e --source winget
```

@tab macOS

```bash
xcode-select --install
# 或 brew install git
```

@tab Android

在 Termux 或 Linux 容器内运行 `apt install -y git`（或 `pkg install git`）。

::::

---

## 5. 安装 FFmpeg <Badge text="可选" type="note" vertical="middle" />

部分音视频解析、语音合成（TTS）或转码插件依赖 FFmpeg；如果暂不需要可先跳过，日后再补装。

:::: tabs#system

@tab Linux

  ::: code-tabs#linux

  @tab Debian / Ubuntu

  ```bash
  sudo apt update && sudo apt install -y ffmpeg
  ```

  @tab CentOS / RHEL

  ```bash
  sudo yum install -y epel-release && sudo yum install -y ffmpeg
  ```

  @tab Arch Linux

  ```bash
  sudo pacman -Sy ffmpeg
  ```

  :::

@tab Windows

```powershell
winget install Gyan.FFmpeg
```

@tab macOS

```bash
brew install ffmpeg
```

@tab Android

在容器内运行 `sudo apt install -y ffmpeg`。

::::

## 环境自检清单

在进入下一步「安装项目」前，在终端逐条确认以下 3 条命令都能正常打印版本号：

- [ ] `node -v` → 显示 `v23.11+`（推荐 `v24.x`，避免 `v22.x`）
- [ ] `pnpm -v` → 显示 pnpm 版本号
- [ ] `git --version` → 显示 Git 版本号

一切就绪？让我们开始正式安装 Yunzai-Bot！

```component VPBanner
title: 下一步：安装 Yunzai-Bot
content: 选择一键脚本、Windows 官方安装程序、Docker 容器或手动克隆，几分钟完成安装。
logo: /logo.png
background: var(--bg-2)
color: var(--banner-text)
actions:
  - text: 前往安装项目
    link: ./install.md
```
