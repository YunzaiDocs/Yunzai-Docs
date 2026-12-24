---
title: Plugin / Segment / Handler
icon: plug
order: 2
tag:
  - API
  - plugin
  - segment
  - Handler
---

本章列出插件开发最高频使用的三大核心接口：`plugin` 基类、`segment` 消息段构造器与 `Handler` 跨插件调度器。

## 一、`plugin` 基类（`lib/plugins/plugin.js`）

### 1.1 构造参数 `PluginOptions<T>`

```js
super({
  name: "your-plugin",
  dsc: "无",
  event: "message",
  priority: 5000,
  rule: [],
  // ⚠️ task 请勿直接写在 super() 中！跨框架务必在 super() 后赋值给 this.task
  handler: undefined,
  namespace: undefined,
})
```

| 选项 | 类型 | 默认值 | 兼容性 | 说明 |
| --- | --- | --- | :---: | --- |
| `name` | `string` | `"your-plugin"` | <Badge text="通用" type="tip" /> | 插件名称（群 `enable` / `disable` 依据此名匹配） |
| `dsc` | `string` | `"无"` | <Badge text="通用" type="tip" /> | 插件描述 |
| `event` | `EventKeys` | `"message"` | <Badge text="通用" type="tip" /> | 监听事件名（支持 `.` 分层与 `*` 通配） |
| `priority` | `number` | `5000` | <Badge text="通用" type="tip" /> | 执行优先级，**数字越小越先执行** |
| `rule` | `PluginRule[]` | `[]` | <Badge text="通用" type="tip" /> | 正则命令规则数组 |
| `task` | `PluginTask \| PluginTask[]` | `{ fnc: "", cron: "" }` | <Badge text="高危易坑" type="danger" /> | **Miao 构造器会清空 `task.name` 并破坏数组！跨框架必须在 `super()` 后赋值 `this.task = ...`** |
| `handler` | `HandlerConfig[]` | `undefined` | <Badge text="通用" type="tip" /> | Handler 注册数组：`[{ key, fn, priority? }]` |
| `namespace` | `string` | `undefined` | <Badge text="通用" type="tip" /> | Handler 命名空间（默认取文件名） |

### 1.2 `PluginRule` 与 `PluginTask` 结构

| 接口 | 字段 | 类型 | 说明 |
| --- | --- | --- | --- |
| **`PluginRule`** | `reg` | `string \| RegExp` | 匹配 `e.msg` 的正则表达式 |
| | `fnc` | `string` | 本类中的方法名 |
| | `event?` | `EventKeys` | 可选，仅覆盖当前单条规则的监听事件 |
| | `log?` | `boolean` | 设为 `false` 时隐藏常规执行日志 |
| | `permission?` | `"all" \| "master" \| "owner" \| "admin"` | 触发权限（注意 Miao/TRSS 差异，详见[权限系统](../dev/core/plugin-and-rule.md#五、权限系统)） |
| **`PluginTask`** | `name` | `string` | 任务名称（**必填非空**，否则 Miao 不收集） |
| | `cron` | `string` | 6 位 Cron 表达式：`秒 分 时 日 月 周` |
| | `fnc` | `() => void \| Promise<void>` | 触发函数（**必须为函数**，不可写字符串！） |
| | `log?` | `boolean` | 是否打印执行日志（TRSS 默认 `true`，Miao 默认 `false`，建议显式填写） |

### 1.3 `plugin` 实例方法与钩子

| 方法 / 钩子 | 签名 | 兼容性 | 说明 |
| --- | --- | :---: | --- |
| `init()` | `async init(): Promise<"return" \| void>` | <Badge text="通用" type="tip" /> | 可选钩子；启动加载时执行一次，返回 `"return"` 则跳过注册本插件 |
| `accept(e)` | `async accept(e): Promise<"return" \| boolean \| void>` | <Badge text="通用" type="tip" /> | 可选钩子；在 `rule` 之前或非消息事件触发，返回 `"return"` 阻断整条事件 |
| `reply(msg, quote?, data?)` | `(msg, quote?, data?) => Promise<MessageRet> \| false` | <Badge text="存在差异" type="warning" /> | 转发到 `this.e.reply()`；`this.e` 不存在或 `msg` 为空时返回 `false` |
| `conKey(isGroup?)` | `(isGroup?: boolean) => string` | <Badge text="存在差异" type="warning" /> | 生成上下文键（TRSS 含 `self_id`，Miao 不含） |
| `setContext(type, isGroup?, time?, timeout?)` | `(type, isGroup?, time = 120, timeout?) => Event` | <Badge text="存在差异" type="warning" /> | 开启多轮上下文；保存旧事件并定时清理（TRSS 重复调用自动清旧定时器） |
| `getContext(type?, isGroup?)` | `(type?, isGroup?) => Event \| Record \| undefined` | <Badge text="通用" type="tip" /> | 读取当前保存的上下文旧事件 |
| `finish(type, isGroup?)` | `(type, isGroup?: boolean) => void` | <Badge text="通用" type="tip" /> | 结束上下文并清除定时器（`isGroup` 必须与 `setContext` 一致） |
| `awaitContext(isGroup?, time?, timeout?)` | `(isGroup?, time?, timeout?) => Promise<Event \| false>` | <Badge text="存在差异" type="warning" /> | 以 Promise 等待下一条新事件；**Miao 中群聊 `awaitContext(true)` 清理存在缺陷** |
| `addCleanup(dispose, restore?)` | `(dispose: () => any, restore?: () => any) => void` | <Badge text="TRSS 专有" type="info" /> | 在 `init()` 中登记热重载/卸载时的资源回收与失败恢复回调（跨框架用 `this.addCleanup?.(...)`） |
| `renderImg(plugin, tpl, data?, cfg?)` | `async renderImg(...) => Promise<any>` | <Badge text="依赖 #miao" type="warning" /> | 调用 `#miao` 的 `Common.render`；通用插件请改用 `e.runtime.render()` |

---

## 二、`segment` 消息段构造器

全局挂载为 `global.segment`。**注意：TRSS-Yunzai 没有 `segment.text()`，纯文本直接传字符串即可！**

| 方法签名 | 返回对象结构 | 兼容性 | 说明 |
| --- | --- | :---: | --- |
| `segment.image(file, name?)` | `{ type: "image", file, name? }` | <Badge text="双框架通用" type="tip" /> | 图片消息（支持 URL / 本地路径 / `Buffer` / `base64://`） |
| `segment.at(qq, name?)` | `{ type: "at", qq, name? }` | <Badge text="双框架通用" type="tip" /> | `@` 指定用户；`"all"` 表示全体（视权限与协议） |
| `segment.reply(id, text?, qq?, time?, seq?)` | `{ type: "reply", id, ... }` | <Badge text="双框架通用" type="tip" /> | 引用回复指定消息 ID |
| `segment.record(file, name?)` | `{ type: "record", file, name? }` | <Badge text="双框架通用" type="tip" /> | 语音消息 |
| `segment.video(file, name?)` | `{ type: "video", file, name? }` | <Badge text="双框架通用" type="tip" /> | 视频消息 |
| `segment.file(file, name?)` | `{ type: "file", file, name? }` | <Badge text="TRSS 专有" type="info" /> | 文件消息段（Miao 请用 `e.group?.sendFile` 等能力检测） |
| `segment.button(...rows)` | `{ type: "button", data: rows }` | <Badge text="TRSS 专有" type="info" /> | 按钮消息段（Miao 中强行置为 `() => ""`） |
| `segment.markdown(data)` | `{ type: "markdown", data }` | <Badge text="TRSS 专有" type="info" /> | Markdown 消息段（多用于官方 QQBot） |
| `segment.raw(data)` | `{ type: "raw", data }` | <Badge text="TRSS 专有" type="info" /> | 透传底层协议原生消息段 |
| `segment.custom(type, data)` | `{ type, ...data }` | <Badge text="TRSS 专有" type="info" /> | 构造任意自定义扁平消息段 |
| `segment.face / poke / json / xml / share` | 对应 ICQQ 消息段 | <Badge text="Miao / ICQQ" type="important" /> | TRSS 仅在安装 `ICQQ-Plugin` 时兼容并输出弃用警告 |

---

## 三、`Handler` 跨插件协作（`lib/plugins/handler.js`）

通常通过事件对象上的 `e.runtime.handler` 访问，或直接 `import Handler from "../../lib/plugins/handler.js"`。

| 方法签名 | 兼容性 | 说明 |
| --- | :---: | --- |
| `Handler.has(key)` | <Badge text="双框架通用" type="tip" /> | 判断是否存在已注册的指定 `key` 处理器 |
| `Handler.call(key, e, args)` | <Badge text="存在差异" type="warning" /> | 按 `priority` 升序依次调用处理器，返回首个未调用 `reject()` 的结果。**Miao 中若 `key` 未注册会抛 `TypeError`，必须先检查 `has(key)`！** |
| `Handler.add({ ns, key, fn, self, priority? })` | <Badge text="双框架通用" type="tip" /> | 手动注册一个 Handler（常规插件通过 `super({ handler, namespace })` 自动注册） |
| `Handler.del(ns, key?)` | <Badge text="双框架通用" type="tip" /> | 移除指定命名空间下的单个或全部 Handler |
| `Handler.callAll(key, e, args)` | <Badge text="当前空实现" type="danger" /> | TRSS 与 Miao 源码中当前均被注释屏蔽，**请勿依赖！** |
