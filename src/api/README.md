---
title: API 全局总览 (Globals)
icon: globe
order: 0
tag:
  - API
  - Globals
  - 参考
---

本页汇总 **Yunzai-Bot** 运行时与 **[TRSS-Yunzai-Types](https://github.com/KaguyaJs/TRSS-Yunzai-Types)** 中所有核心全局对象、类、模块与类型符号索引，帮助你像查字典一样快速定位所需 API，并一目了然地确认 **TRSS-Yunzai** 与 **Miao-Yunzai** 的兼容性边界。

<div class="vp-card-container">

```component VPCard
title: Bot 与工具代理
desc: 全局 Bot 属性、多账号消息发送、转发、文件 URL、事件总线与 TRSS lib/util.js 代理工具全表。
link: ./bot.md
```

```component VPCard
title: Plugin / Segment / Handler
desc: plugin 基类构造参数与上下文方法、segment 全部消息段构造器及 Handler 跨插件协作接口。
link: ./plugin-and-segment.md
```

```component VPCard
title: Runtime / 配置 / 存储
desc: e.runtime、全局 cfg、makeConfig、redis、logger、common 与渲染器（Renderer / puppeteer）API 速查。
link: ./runtime-and-storage.md
```

```component VPCard
title: 锅巴与类型速查
desc: Guoba-Plugin Web 配置完整接口（SupportGuoba / Schema / ComponentType / Result）与核心 TS 类型索引。
link: ./guoba-and-types.md
```

</div>

---

## 全局变量（Variables）

以下对象由框架启动时自动挂在 `global`，在插件中无需 `import` 即可直接访问：

| 符号 | 类型 | 兼容性 | 说明与详情 |
| --- | --- | :---: | --- |
| `Bot` | `Yunzai & Utils`（TRSS）<br>`icqq.Client`（Miao） | <Badge text="存在差异" type="warning" /> | 机器人主实例；详见 [Bot 与工具代理](./bot.md) |
| `plugin` | `typeof Plugin` | <Badge text="双框架通用" type="tip" /> | 插件基类；详见 [Plugin / Segment / Handler](./plugin-and-segment.md) |
| `segment` | `Segment` | <Badge text="存在差异" type="warning" /> | 消息段构造器；详见 [Plugin / Segment / Handler](./plugin-and-segment.md#二、segment-消息段构造器) |
| `redis` | `Redis` (`node-redis` v4) | <Badge text="双框架通用" type="tip" /> | 全局 Redis 客户端；详见 [Runtime / 配置 / 存储](./runtime-and-storage.md#四、redis-数据库客户端) |
| `logger` | `Logger` (`log4js` + `chalk`) | <Badge text="双框架通用" type="tip" /> | 全局日志与终端染色；详见 [Runtime / 配置 / 存储](./runtime-and-storage.md#五、logger-日志与终端染色) |
| `Renderer` | `typeof Renderer` | <Badge text="双框架通用" type="tip" /> | 渲染器基类；详见 [Runtime / 配置 / 存储](./runtime-and-storage.md#七、renderer-与-puppeteer-渲染接口) |

## 核心类（Classes）

| 类名 | 来源 | 兼容性 | 说明 |
| --- | --- | :---: | --- |
| `plugin` (`Plugin`) | `lib/plugins/plugin.js` / 全局 | <Badge text="双框架通用" type="tip" /> | 插件基类（含命令、上下文、定时任务、Handler） |
| `Yunzai` | `lib/bot.js` | <Badge text="存在差异" type="warning" /> | TRSS 为多账号管理类；Miao 继承 `icqq.Client` |
| `Runtime` | `lib/plugins/runtime.js` / `e.runtime` | <Badge text="存在差异" type="warning" /> | 事件运行时辅助类（渲染、Handler、可选米游社接口） |
| `Renderer` | `lib/renderer/Renderer.js` / 全局 | <Badge text="双框架通用" type="tip" /> | 渲染模板处理与渲染后端基类 |
| `Adapter` / `Client` | TRSS 适配器实例 | <Badge text="TRSS 专有" type="info" /> | 协议适配器与单个子 Bot 实例定义 |
| `Result` | `guoba` 命名空间 | <Badge text="生态扩展" type="note" /> | 锅巴配置保存统一返回对象 |

## 核心内置模块（Modules）

以下模块**未挂为全局变量**，需通过相对路径显式 `import`（跨框架切勿使用 Miao 专有的 `#yunzai` 别名）：

| 模块路径 | 导出内容 | 兼容性 | 详情 |
| --- | --- | :---: | --- |
| `lib/plugins/plugin.js` | `default: plugin`, `PluginCleanup`（TRSS） | <Badge text="双框架通用" type="tip" /> | [Plugin API](./plugin-and-segment.md) |
| `lib/plugins/config.js` | `default: makeConfig`, `watcher` | <Badge text="存在差异" type="warning" /> | [makeConfig API](./runtime-and-storage.md#三、makeconfig-插件配置-lib-plugins-config-js) |
| `lib/plugins/handler.js` | `default: Handler` | <Badge text="存在差异" type="warning" /> | [Handler API](./plugin-and-segment.md#三、handler-跨插件协作-lib-plugins-handler-js) |
| `lib/config/config.js` | `default: cfg` | <Badge text="存在差异" type="warning" /> | [cfg 全局配置](./runtime-and-storage.md#二、cfg-全局配置-lib-config-config-js) |
| `lib/common/common.js` | `default: { sleep, relpyPrivate, downFile, makeForwardMsg, mkdirs(仅TRSS) }` | <Badge text="存在差异" type="warning" /> | [common 工具](./runtime-and-storage.md#六、common-通用工具-lib-common-common-js) |
| `lib/puppeteer/puppeteer.js` | `default: renderer` (`screenshot` / `screenshots`) | <Badge text="双框架通用" type="tip" /> | [渲染器 API](./runtime-and-storage.md#七、renderer-与-puppeteer-渲染接口) |
| `lib/renderer/loader.js` | `default: RendererLoader` | <Badge text="双框架通用" type="tip" /> | [渲染器 API](./runtime-and-storage.md#七、renderer-与-puppeteer-渲染接口) |
| `lib/util.js` | `Utils` 工具集（TRSS 已代理至 `Bot.*`） | <Badge text="TRSS 专有" type="info" /> | [TRSS Utils 代理](./bot.md#四、trss-lib-util-js-代理工具方法) |

## 核心接口与类型（Interfaces & Types）

完整类型说明请查阅 [锅巴与类型速查](./guoba-and-types.md) 及 [事件信息](../event/)：

- **插件配置**：`PluginOptions<T>`、`PluginRule`、`PluginTask`、`HandlerConfig`、`MessageRet`
- **事件类型**：`EventKeys`、`Event<T>`、`CustomEvent`、`MessageEvent`、`GroupMessageEvent`、`PrivateMessageEvent`、`GroupNoticeEvent`、`FriendNoticeEvent`、`RequestEvent`
- **Bot 与工具**：`BotUin`、`Adapter`、`Client`、`Group`、`Friend`、`Member`、`Utils`、`ExecResult`、`DownloadResult`、`FileTypeResult`、`BufferOptions`
- **锅巴生态（`guoba.*`）**：`SupportGuobaFnc`、`SupportGuoba`、`PluginInfo`、`ConfigInfo`、`Schema`、`ComponentType`、`Result`
