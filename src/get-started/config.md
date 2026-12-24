---
title: 基础配置与锅巴后台
icon: gears
order: 5
tag:
  - 配置
  - YAML
  - 锅巴
  - Guoba
---

首次启动 Yunzai-Bot 后，框架会自动把默认配置模板复制到用户配置目录。本章带你了解各核心配置文件的用途，并推荐最适合新手的 **锅巴（Guoba-Plugin）网页可视化配置方式**。

## 一、配置文件位置与结构

Yunzai 本体配置统一存放在根目录的 `config/` 文件夹下：

- `config/default_config/`：框架默认配置模板，**严禁直接修改**（否则执行 `#更新` 时会引起 Git 冲突）。
- `config/config/`：**用户实际生效的配置文件**，首次运行后自动生成，修改后等待约 5 秒大多会自动热生效。

:::: tabs#yz

@tab TRSS-Yunzai

  ::: file-tree config

  - **config** # 修改这里！首次启动后自动生成
    - bot.yaml # 日志等级、冷却、`/` 转 `#` 等核心行为
    - group.yaml # 默认群与单群配置（前缀、仅 @ 回复、禁用功能等）
    - other.yaml # 主人列表（master / masterQQ）、黑白名单
    - redis.yaml # Valkey / Redis 地址、端口与自启路径
    - renderer.yaml # 默认渲染器设置
    - **server.yaml** # HTTP / WebSocket 监听端口、地址与鉴权 Token
  - default_config/ # 默认模板（请勿修改）
    - …
  - … # 部分新插件配置会自动生成为 config/<插件名>.yaml

  :::

@tab Miao-Yunzai

  ::: file-tree config

  - **config** # 修改这里！首次启动后自动生成
    - **qq.yaml** # 登录 QQ 账号、密码与登录设备类型
    - **bot.yaml** # 签名 API 地址、日志等级等 ICQQ 核心参数
    - group.yaml # 默认群与单群配置
    - other.yaml # 主人 QQ（masterQQ）与黑白名单
    - notice.yaml # 上线/离线/报错推送通知配置
    - redis.yaml # Redis 地址与端口
    - renderer.yaml # 渲染器设置
  - default_config/ # 默认模板（请勿修改）
    - …

  :::

::::

## 二、最常修改的核心配置项速查

| 配置文件 | 常见高频配置项 | 说明 |
| --- | --- | --- |
| `bot.yaml` | `log_level` | 日志等级（默认 `info`，排查问题时可改为 `debug`） |
| `bot.yaml` | `"/→#"` <Badge text="TRSS" type="info" /> | 设为 `true` 时，自动把消息开头的 `/` 转换为 `#` |
| `group.yaml` | `onlyReplyAt` / `botAlias` | 控制群内是否必须 `@机器人` 或带昵称前缀（如“小云”）才响应，防群里误触发 |
| `group.yaml` | `enable` / `disable` | 按插件名称控制某个群启用或禁用特定功能 |
| `other.yaml` | `master` / `masterQQ` | 机器人主人账号（拥有重启、更新、改配置等最高权限） |
| `other.yaml` | `blackUser` / `blackGroup` | 用户与群黑白名单（Miao 中对应 `blackQQ` / `whiteQQ`） |
| `redis.yaml` | `path` / `host` / `port` / `password` | 数据库连接参数；TRSS 下填好 `path` 可自动启动本地 Redis |
| `server.yaml` | `port` / `auth` <Badge text="TRSS" type="info" /> | 默认端口 `2536`；**非本机直连（局域网 / Docker / 反代）务必配置 `auth` 鉴权！** |

## 三、修改配置的两种方式

### 方式 1：安装锅巴插件（Guoba-Plugin）网页可视化修改 <Badge text="强烈推荐" type="tip" vertical="middle" />

对于大多数用户，直接安装 **锅巴插件** 通过浏览器点鼠标改配置，既直观又完全不用担心手写 YAML 缩进报错！

#### 1. 安装锅巴插件

:::: tabs#yz

@tab TRSS-Yunzai

在终端标准输入或主人聊天窗口直接发送一条命令即可自动安装并拉取依赖：

```text
#安装guoba
```

也可以手动在 Yunzai 根目录执行 Git 克隆：

  ::: code-tabs#guoba-git

  @tab GitHub

  ```bash
  git clone --depth=1 https://github.com/guoba-yunzai/guoba-plugin.git ./plugins/Guoba-Plugin/
  pnpm install -P
  ```

  @tab Gitee

  ```bash
  git clone --depth=1 https://gitee.com/guoba-yunzai/guoba-plugin.git ./plugins/Guoba-Plugin/
  pnpm install -P
  ```

  :::

@tab Miao-Yunzai

在 `Miao-Yunzai` 根目录执行：

  ::: code-tabs#guoba-git

  @tab GitHub

  ```bash
  git clone --depth=1 https://github.com/guoba-yunzai/guoba-plugin.git ./plugins/Guoba-Plugin/
  pnpm install -P
  ```

  @tab Gitee

  ```bash
  git clone --depth=1 https://gitee.com/guoba-yunzai/guoba-plugin.git ./plugins/Guoba-Plugin/
  pnpm install -P
  ```

  :::

::::

#### 2. 登录锅巴后台

1. **重启 Yunzai**，确保锅巴插件成功加载。
2. 由主人发送指令 **`#锅巴登录`**（TRSS 下也可在终端标准输入直接敲 `#锅巴登录`）。
3. 打开返回的网页链接：
   - 本机或同一局域网下使用**内网地址**即可直接访问；
   - 云服务器公网访问时，请确保已在云厂商安全组及系统防火墙放行对应端口。
4. 登录后，左侧菜单中的 **「配置管理」** 对应 Yunzai 本体配置，**「插件配置」** 对应已支持锅巴的各类社区插件，改完点击保存即可生效！

![锅巴插件配置管理界面](/assets/image/guoba-1.png)

---

### 方式 2：手动编辑 YAML 配置文件

所有配置文件均采用标准 **YAML** 格式，推荐使用 **[VS Code](https://code.visualstudio.com/)**、Vim 或 nano 编辑（Windows 不建议使用自带记事本，容易破坏 UTF-8 编码与换行符）。

::: warning 修改 YAML 必记三条语法规则
1. **严格使用空格缩进**（通常为 2 个空格），**绝对不能使用 Tab 键**！
2. **冒号 `:` 后面必须跟一个英文空格**（例如 `port: 2536`，写成 `port:2536` 会报错！）。
3. 字符串包含特殊符号（如 `#`、`@`、`:`）或可能被误判为数字时，用双引号包裹起来。
:::

::: tip 第三方插件的配置文件在哪里？
社区插件的配置文件通常位于以下两个位置之一，请查阅该插件的 `README.md`：
- **框架集中目录**：`Yunzai/config/<插件名>.yaml` 或 `Yunzai/config/<插件名>/`
- **插件私有目录**：`Yunzai/plugins/<插件名>/config/config/`
:::
