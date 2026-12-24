---
title: 调试技巧与常见排坑指南
icon: bug
order: 4
tag:
  - 调试
  - FAQ
  - 排坑
  - 报错排查
---

写插件时遇到代码不生效、控制台报红或者在别人机器上跑不起来？本章汇总最高效的本地调试技巧和 Yunzai 开发中最常遇到的 **10 大典型问题与解法**。

## 一、高效调试三板斧

### 1. 开启 `debug` 日志等级

编辑 `config/config/bot.yaml`：

```yaml
log_level: debug
```

修改后等待约 5 秒配置自动热生效（无需重启）。开启 `debug` 后，你可以清晰看到框架加载了哪些插件文件、每条消息的完整 `e.logText`、是否命中规则或为何被跳过。

### 2. 前台 `dev` 模式与模板数据导出

```bash
pnpm dev
# 等价于 node . dev
```

- 直接在前台终端看实时堆栈，无需反复 `pm2 log`。
- 调用 `e.runtime.render()` 时自动导出渲染 JSON 到 `temp/ViewData/<插件名>/`，配合浏览器打开 `temp/html/<插件名>/.../*.html` 调试 CSS 效率极高！

### 3. 本地免联调环境快速验证

- **TRSS-Yunzai**：启动后直接在控制台敲入指令（如 `#签到`）回车，通过内置 `stdin` 适配器秒级调试命令、上下文与渲染！
- **Miao-Yunzai**：可在 `config/config/bot.yaml` 开启 `skip_login: true` 快速验证插件加载与语法，或在测试群联调。

::: caution 日志脱敏安全规范
调试排错时请养成安全习惯，**绝对不要把以下信息打印到默认日志中**：
- Cookie、Token、API Key、数据库密码
- WebSocket 鉴权头与带签名的 `Bot.fileToUrl()` 临时链接
- 完整的用户私密聊天记录

遇到兼容性 Bug 需要排查事件结构时，建议只打印关键非敏感元字段：
```js
logger.debug("[MyPlugin] 事件摘要：", {
  self_id: e.self_id,
  post_type: e.post_type,
  message_type: e.message_type,
  sub_type: e.sub_type,
  adapter: e.adapter_name,
  isGroup: e.isGroup,
  isMaster: e.isMaster,
})
```
:::

## 二、高频踩坑与报错速查（FAQ）

::: details 1. 我在 plugins/my-plugin/apps/ 下新建了 JS 文件，为什么框架完全没加载？
**原因**：Yunzai 加载器**不会递归扫描 `apps/` 子目录**！它只加载插件根目录的 `index.js`（若存在），或根目录第一层的 `*.js`。

**解决**：在 `plugins/my-plugin/index.js` 中手动导入并导出你新增的模块：
```js
export { NewFeature } from "./apps/new-feature.js"
```
且修改 `index.js` 后需要**重启 Yunzai**才会生效。
:::

::: details 2. 定时任务在 TRSS-Yunzai 里运行正常，放到 Miao-Yunzai 里完全不触发？
**原因**：你在 `super({ task: { ... } })` 中配置了定时任务！Miao-Yunzai 的 `plugin` 构造函数会把传入 `super()` 的 `task.name` 强行重置为 `""`，而其加载器只收集 `i.cron && i.name` 非空的任务，导致任务被静默丢弃！

**解决**：把定时任务移到 **`super()` 之后赋值**，并确保 `name` 非空、`fnc` 是函数而不是字符串：
```js
constructor() {
  super({ name: "我的插件", rule: [] })
  this.task = {
    name: "my-plugin:每日任务",
    cron: "0 0 8 * * *",
    fnc: () => this.runTask(),
    log: true,
  }
}
```
详见 [定时任务](../core/task.md)。
:::

::: details 3. 报错 ERR_PACKAGE_IMPORT_NOT_DEFINED: Package import specifier "#yunzai" is not defined
**原因**：`#yunzai` 是 **Miao-Yunzai 专有**的包内导入别名，TRSS-Yunzai 没有定义它！

**解决**：删除 `import ... from "#yunzai"`，改用全局对象（`plugin`、`Bot`、`redis`）或相对路径导入（`import plugin from "../../lib/plugins/plugin.js"`）。
:::

::: details 4. 在 Miao-Yunzai 报错 TypeError: Bot.makeLog / Bot.sleep / Bot.sendMasterMsg is not a function
**原因**：这些全部是 **TRSS-Yunzai 专有 API**，Miao-Yunzai 的 `Bot` 是单个 `icqq.Client`，不存在这些方法。

**解决**：
- 日志统一用全局 `logger.info` / `logger.mark` / `logger.error`；
- 休眠用 `common.sleep(ms)`；
- 文件操作用 `node:fs/promises`；
- 主动发送群/好友/主人消息参考 [双框架兼容层模板](./compat.md#三、可直接复用的跨框架兼容层模板)。
:::

::: details 5. 上下文（setContext）回调里，读到的 e.msg 怎么还是上一句触发命令的文本？
**原因**：Yunzai 调用上下文方法 `myStep(context)` 时，传入的参数 `context` 是**设置上下文时的旧事件**，用户刚刚发来的新消息挂载在 **`this.e`** 上！

**解决**：在上下文方法里用 `const e = this.e` 读取新消息，用参数 `context` 读取上一轮保存的会话状态。同时别忘了结束后调用 `this.finish("myStep", isGroup)`（`isGroup` 须与 `setContext` 一致）。
:::

::: details 6. e.reply 设了 recallMsg 把用户的原消息也撤回了？或 e.runtime.render 传 recallMsg 没撤回？
**原因**：
- 在 **TRSS-Yunzai** 中，`e.reply(msg, false, { recallMsg: 10 })` 会**同时撤回机器人消息和用户原消息**。
- 在双框架的 `e.runtime.render(..., { recallMsg: 10 })` 中，源码漏传了 `recallMsg` 参数导致完全不撤回！

**解决**：
- 渲染后需撤回：使用 `{ retType: "base64" }` 拿到图片消息段，再自己发送。
- 只撤回机器人自己的消息、不撤用户消息：拿到 `const res = await e.reply(img)` 后，使用 `setTimeout(() => e.group?.recallMsg?.(res.message_id), 10_000)` 手动撤回。
:::

::: details 7. 报错 TypeError: events[key] is not iterable（使用 Handler 时）
**原因**：在 **Miao-Yunzai** 中，当没有任何插件注册该 `key` 时直接调用 `e.runtime.handler.call(key, e, args)` 会抛出此异常。

**解决**：调用前永远先判断存在性：
```js
if (e.runtime.handler.has(key)) {
  await e.runtime.handler.call(key, e, args)
}
```
:::

::: details 8. 报错 Cannot find package 'xxx'
**原因**：插件引用了 Yunzai 未内置（或仅单框架内置，如 `express`、`file-type`、`axios`）的第三方包，且没有安装或未写入插件的 `package.json`。

**解决**：将依赖添加到插件目录的 `package.json -> dependencies` 中，并在 Yunzai 根目录执行 `pnpm i`（或进入插件目录执行 `pnpm add xxx`）。切勿随意修改 Yunzai 根目录的 `package.json`。
:::

::: details 9. 修改了插件代码保存后，为什么没有热更新？
**原因**：Yunzai 仅对**不含 `index.js` 的一级插件文件**（如 `plugins/example/test.js`）注册了自动文件监听。包含 `index.js` 的标准插件包不会被自动监听热更新；此外 TRSS 在 `config/config/bot.yaml` 关闭 `file_watch: false` 时也会禁用全部监听。

**解决**：开发标准插件包时请重启 Yunzai 验证；开发小型测试片段可临时放在 `plugins/example/` 下享受热重载。
:::

::: details 10. 群里发了完全符合正则的命令，机器人却毫无反应（也没有报错）？
请按以下顺序逐项排查：
1. **群前缀设置（`onlyReplyAt`）**：检查 `config/config/group.yaml` 是否开启了必须 `@机器人` 或带机器人昵称前缀才响应。
2. **命令被更高优先级插件抢先吞掉**：开启 `log_level: debug`，看控制台是不是另一个插件先匹配并 `return true` 结束了流程。
3. **群功能禁用 / 黑白名单 / 冷却 CD**：检查群配置 `disable` / `enable` 列表里是否包含你的 `plugin.name`，或机器人是否正处于群禁言/冷却节流中。
4. **正则大小写或首尾空格**：Yunzai 会对 `e.msg` 做 `.trim()` 且默认把全角 `＃` 转为 `#`，同时把 `*`/`星铁` 替换为 `#星铁`、`%`/`绝区零` 替换为 `#绝区零`，确认你的正则没有与这些预处理冲突。
5. **事件范围不匹配**：检查插件 `event` 是否写成了 `"message.private"`（导致群聊不触发）或规则里覆盖了局部 `event`。
:::

## 三、还没解决？向社区寻求帮助

如果排查后依然卡住，欢迎带上你的最小复现代码片段、目标框架（TRSS-Yunzai / Miao-Yunzai）以及脱敏后的报错堆栈，通过以下渠道求助交流：

- **页面评论区**：直接在本页最下方评论区留言，围绕当前文档问题展开讨论。
- **GitHub 讨论区**：前往 **[YunzaiDocs/Yunzai-Docs Discussions](https://github.com/YunzaiDocs/Yunzai-Docs/discussions)** 开一个新讨论（推荐贴长代码或完整日志时使用）。
- **QQ 交流群**：**[点击加入交流群](https://qm.qq.com/q/HTNoKwqB68)**（群号：**`964193559`**）。
