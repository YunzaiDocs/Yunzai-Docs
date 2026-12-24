---
title: 项目目录结构
icon: folder-tree
order: 4
tag:
  - 目录结构
  - 文件树
  - Yunzai
---

认识 Yunzai-Bot 根目录中每个文件夹的职责，可以帮助你迅速找到配置文件、日志文件、数据存储和插件安装路径，排查问题时事半功倍。

## 一、根目录结构总览

:::: tabs#yz

@tab TRSS-Yunzai

  ::: file-tree TRSS-Yunzai

  - **app.js** # 框架主入口文件（node . 实际运行它）
  - **package.json** # 项目元信息、脚本与依赖清单
  - **config** # 配置文件目录
    - **config** # 用户配置（首次启动自动生成，日常修改改这里！）
      - bot.yaml
      - group.yaml
      - other.yaml
      - redis.yaml
      - renderer.yaml
      - server.yaml # 内置 HTTP / WebSocket 端口与鉴权配置
    - default_config/ # 系统默认配置模板（请勿直接修改！）
      - …
    - … # 使用 makeConfig 的插件配置会直接生成在 config/<插件名>.yaml
  - **plugins** # 插件存放目录
    - **adapter** # TRSS 内置协议适配器（OneBotv11 / Milky / Satori / ComWeChat / GSUIDCore / OPQBot / stdin）
    - **example** # 示例插件与单 JS 插件存放目录（支持自动热更新）
    - system/ # 框架内置系统指令（重启、更新、关机、状态等）
      - …
    - other/ # 框架其他内置功能
      - …
    - … # 你安装的社区插件包（如 Guoba-Plugin、miao-plugin、genshin 等）
  - data/ # 插件运行产生的数据与持久化数据库
    - …
  - logs/ # 按日期切分的运行日志（排查报错时来这里找！）
    - …
  - renderers/ # 图片渲染后端（默认 puppeteer，可自定义浏览器路径）
    - puppeteer
      - config.yaml
  - resources/ # 全局静态资源（字体、公共图片等）
    - …
  - temp/ # 渲染生成的临时 HTML 与临时缓存文件（可安全定期清理）
    - …
  - lib/ # 框架核心源码目录（普通用户无需改动）
    - …
  - node_modules/ # pnpm 安装的依赖目录（自动生成，勿手动修改）
    - …

  :::

@tab Miao-Yunzai

  ::: file-tree Miao-Yunzai

  - **app.js** # 框架主入口文件
  - **package.json** # 项目元信息、脚本与依赖清单
  - **config** # 配置文件目录
    - **config** # 用户配置（首次启动自动生成，日常修改改这里！）
      - bot.yaml # ICQQ 签名 API 与日志等级等配置
      - qq.yaml # QQ 登录账号、密码与协议平台
      - group.yaml
      - other.yaml # 主人 QQ（masterQQ）与黑白名单
      - notice.yaml # 好友/群消息推送通知配置
      - redis.yaml
      - renderer.yaml
    - default_config/ # 系统默认配置模板（请勿直接修改！）
      - …
  - **plugins** # 插件存放目录
    - **miao-plugin** # 必装的核心依赖插件！
    - genshin/ # 内置原神 / 米游社功能插件
      - …
    - **example** # 示例插件与单 JS 插件存放目录（支持自动热更新）
    - system/ # 框架内置系统指令
      - …
    - other/ # 框架其他内置功能
      - …
    - … # 你安装的社区插件包
  - data/ # 用户数据、ICQQ 设备信息与数据库
    - …
  - logs/ # 运行日志存储目录
    - …
  - renderers/ # 图片渲染后端（puppeteer）
    - …
  - resources/ # 全局静态资源
    - …
  - temp/ # 临时文件存放目录
    - …
  - lib/ # 框架核心源码目录
    - …
  - node_modules/ # pnpm 安装的依赖目录
    - …

  :::

::::

## 二、日常运维最常打交道的 4 个目录

| 目录 | 常见用途 | 注意事项 |
| --- | --- | --- |
| **`config/config/`** | 修改机器人日志等级、主人列表、群前缀、Redis 地址、服务器端口与鉴权 | **永远修改 `config/config/`**，不要修改 `config/default_config/`，否则更新代码时会触发 Git 冲突！ |
| **`plugins/`** | 克隆插件包、放单 JS 插件到 `plugins/example/` | 插件包必须放在 `plugins/<插件名>/` 这一级，不要套两层嵌套文件夹！ |
| **`data/`** | 备份用户绑定数据、积分存档、数据库 | 重装或迁移服务器时，备份好 `config/` 与 `data/` 就能保留几乎全部配置与数据！ |
| **`logs/`** | 查看完整历史报错堆栈 | 群里求助排查报错时，优先截取或复制 `logs/` 中的完整错误堆栈，不要只截两行！ |
