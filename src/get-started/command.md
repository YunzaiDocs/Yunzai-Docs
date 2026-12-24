---
title: 启动与常用命令
icon: terminal
order: 3
tag:
  - 命令
  - PM2
  - 守护进程
  - 机器人指令
---

本章汇总运行与维护 Yunzai-Bot 时最常用的**终端命令行指令**以及**聊天/终端交互指令**，并标注 TRSS-Yunzai 与 Miao-Yunzai 之间的差异。

## 一、终端运行命令

在 Yunzai 根目录打开终端，根据使用场景选择合适的启动方式：

### 1. 前台运行（推荐调试与首次启动使用）

| 命令 | 兼容性 | 说明 |
| --- | :---: | --- |
| `node .` 或 `pnpm app` | <Badge text="通用" type="tip" /> | 前台直接启动，实时输出彩色日志；TRSS 下可直接在终端输入指令交互 |
| `node . dev` 或 `pnpm dev` | <Badge text="通用" type="tip" /> | 开发调试模式启动（渲染图片时会额外导出模板数据到 `temp/ViewData/`） |
| `node . stop` | <Badge text="TRSS" type="info" /> | 优雅停止正在运行的 TRSS-Yunzai 实例 |
| `node . daemon` | <Badge text="TRSS" type="info" /> | 脱离当前终端的守护进程模式运行 |
| `node . login` 或 `pnpm login` | <Badge text="Miao" type="important" /> | 重新进入 Miao-Yunzai 首次 QQ 账密与签名配置登录引导 |

### 2. PM2 后台守护运行（服务器长期挂机推荐）

使用 [PM2](https://pm2.keymetrics.io/) 启动后，即使关闭 SSH 窗口，机器人依然会在后台稳定运行，并支持异常崩溃或内存超限时自动重启：

| 命令 | 说明 |
| --- | --- |
| `pnpm start` | 通过 PM2 后台启动 Yunzai-Bot |
| `pnpm log` | 查看后台实时运行日志（按 `Ctrl + C` 退出查看，不会停止机器人） |
| `pnpm restart` | 重启后台运行的 Yunzai-Bot |
| `pnpm stop` | 停止后台运行的 Yunzai-Bot |

::: tip 配置 Linux 开机自启
在 Linux 服务器上执行以下三条命令，重启服务器后机器人也会自动拉起：
```bash
pnpm start
pnpm pm2 save
pnpm pm2 startup
```
> 执行 `pnpm pm2 startup` 后，终端可能会打印一段 `sudo env PATH=...` 的提示命令，复制粘贴运行一次即可完成注册。
:::

## 二、内置机器人管理指令

机器人成功上线（或在 TRSS-Yunzai 控制台标准输入就绪）后，可以发送以下内置指令进行管理（大部分管理指令仅限**主人**权限）：

| 指令 | 兼容性 | 功能说明 |
| --- | :---: | --- |
| `#帮助` | <Badge text="通用" type="tip" /> | 查看机器人已启用功能菜单 |
| `#状态` / `#统计` | <Badge text="通用" type="tip" /> | 查看运行状态与消息统计（如需更详尽的系统监控卡片，可安装 [椰奶插件](https://github.com/yeyang52/yenai-plugin) 使用 `#椰奶状态`） |
| `#设置主人` | <Badge text="TRSS" type="info" /> | 快速绑定机器人主人：发送后查看终端日志获取验证码再发送即可（Miao-Yunzai 需在 `config/config/other.yaml` 手动填 `masterQQ`） |
| `#重启` | <Badge text="通用" type="tip" /> | 重启 Yunzai 进程（安装/更新带 `index.js` 的插件后常用） |
| `#关机` / `#开机` / `#停机` | <Badge text="存在差异" type="warning" /> | 见下方差异提醒！ |
| `#更新` / `#强制更新` | <Badge text="通用" type="tip" /> | 拉取 Yunzai 本体 Git 更新；加「强制」会覆盖本地冲突修改 |
| `#全部更新` / `#全部强制更新` | <Badge text="通用" type="tip" /> | 一并更新 Yunzai 本体以及 `plugins/` 下所有 Git 插件 |
| `#更新<插件名>` | <Badge text="通用" type="tip" /> | 单独更新指定插件，例如 `#更新miao-plugin` |
| `#更新日志` | <Badge text="通用" type="tip" /> | 查看最近的 Git 提交更新记录 |
| `#安装<插件名>` | <Badge text="TRSS" type="info" /> | TRSS 快捷安装常用官方/主流插件，例如 `#安装guoba`、`#安装miao-plugin`、`#安装TRSS-Plugin` |

::: warning 注意 TRSS-Yunzai 中 `#关机` 与 `#停机` 的区别
- 在 **TRSS-Yunzai** 中，`#关机` 是**假关机**（进程仍在运行，只是暂停响应非主人指令），需要恢复时发送 `#开机` 即可；如果要真正终止进程，请发送 **`#停机`**！
- 在 **Miao-Yunzai** 中，`#关机` 会直接退出机器人进程。
:::

## 三、TRSS-Yunzai 标准输入（stdin）交互技巧 <Badge text="TRSS 专有" type="info" vertical="middle" />

使用前台命令 `node .` 启动 TRSS-Yunzai 后，当你看到终端输出 `[标准输入] 已连接` 字样时，**无需先接入 QQ**，直接在终端里敲下指令并回车即可操控机器人（默认拥有最高主人权限）：

```text
#帮助
#安装guoba
#全部更新
```

::: info 为什么我的终端没有出现标准输入？
1. 如果是使用 `pnpm start`（PM2 后台模式）启动，没有交互式终端，因此框架会自动跳过标准输入。
2. 部分精简终端或脚本重定向环境不支持 TTY 标准输入，可换用常规终端（如 Windows Terminal、SSH 交互终端）前台执行 `node .`，或直接接入聊天平台后在聊天软件中发送指令。
:::
