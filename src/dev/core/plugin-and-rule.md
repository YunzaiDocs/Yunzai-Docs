---
title: 插件基类、消息命令与权限
icon: terminal
order: 1
tag:
  - plugin
  - rule
  - priority
  - 权限
---

所有常规 Yunzai 插件都继承自核心基类 `plugin`（位于 `lib/plugins/plugin.js`，同时已挂载为全局变量 `global.plugin`）。本章深入讲解基类配置、事件处理流程、正则规则匹配、优先级、返回值与权限校验。

## 一、插件基类构造参数 <Badge text="存在差异" type="warning" vertical="middle" />

```js
import plugin from "../../lib/plugins/plugin.js"

export class MyPlugin extends plugin {
  constructor() {
    super({
      name: "插件名称",          // 用于日志展示、群禁用/启用功能名匹配
      dsc: "插件功能描述",        // 简要描述
      event: "message",         // 监听事件类型，默认 "message"
      priority: 5000,           // 优先级，数字越小越先执行，默认 5000
      rule: [],                 // 命令正则规则数组
      handler: undefined,       // Handler 配置数组（可选）
      namespace: undefined,     // Handler 命名空间（可选）
      // ⚠️ 注意：不要把 task 写在 super() 中！请见「定时任务」章节
    })
  }
}
```

| 参数 | 类型 | 默认值 | 兼容性 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | `string` | `"your-plugin"` | <Badge text="双框架通用" type="tip" /> | 插件标识名；群配置的 `disable` / `enable` 列表即按此名称过滤 |
| `dsc` | `string` | `"无"` | <Badge text="双框架通用" type="tip" /> | 插件描述 |
| `event` | `string` | `"message"` | <Badge text="双框架通用" type="tip" /> | 监听事件名，支持 `.` 分层与 `*` 通配符 |
| `priority` | `number` | `5000` | <Badge text="双框架通用" type="tip" /> | 执行顺序，按数值**升序**排列（越小越优先） |
| `rule` | `PluginRule[]` | `[]` | <Badge text="双框架通用" type="tip" /> | 消息命令正则规则列表 |
| `task` | `PluginTask \| PluginTask[]` | `{ fnc: "", cron: "" }` | <Badge text="高危易坑" type="danger" /> | **跨框架务必在 `super()` 后赋值 `this.task = ...`**，详见 [定时任务](./task.md) |
| `handler` | `HandlerConfig[]` | `undefined` | <Badge text="双框架通用" type="tip" /> | 跨插件协作处理器配置，详见 [Handler 协作](../advanced/handler.md) |
| `namespace` | `string` | `undefined` | <Badge text="双框架通用" type="tip" /> | Handler 命名空间，默认回退为插件文件名 |

### 常用基类实例属性与方法

- `this.e`：当前正在处理的事件对象（由加载器在执行时自动注入）。
- `this.reply(msg, quote, data)`：快捷转发到 `this.e.reply(msg, quote, data)`；当 `this.e` 或 `this.e.reply` 不存在或 `msg` 为空时返回 `false`。
- `this.setContext / getContext / finish / awaitContext`：多轮对话上下文方法（详见 [上下文与多轮对话](./context.md)）。
- `this.renderImg(plugin, tpl, data, cfg)` <Badge text="依赖 miao-plugin" type="warning" vertical="middle" />：内部调用 `#miao` 的 `Common.render`；在未安装 `miao-plugin` 的 TRSS-Yunzai 中会报错，**通用插件请优先使用 `e.runtime.render()`**！
- `this.addCleanup(dispose, restore)` <Badge text="TRSS 专有" type="info" vertical="middle" />：在 `init()` 中登记热重载/卸载时的资源回收与恢复函数。

## 二、一条消息如何流过插件系统

了解完整的 `PluginsLoader.deal(e)` 管道，能帮你瞬间看懂为什么某条消息没触发你的命令：

```mermaid
flowchart TD
    A(["收到事件 e"]) --> B{"1. 黑白名单 & 冷却限流<br/>checkBlack / checkLimit"}
    B -- 被拦截 --> END(["结束"])
    B -- 通过 --> C["2. 解析消息段与身份<br/>补充 e.msg / e.img / e.at / e.isGroup / e.isMaster"]
    C --> D["3. 包装 e.reply & 初始化 e.runtime<br/>按群 disable/enable 与 event 筛选候选插件"]
    D --> E{"4. 命中多轮上下文 Hook?"}
    E -- "命中且未返回 continue" --> END
    E -- "未命中或返回 continue" --> F{"5. 满足 onlyReplyAt?<br/>群聊前缀 / @Bot"}
    F -- 未满足 --> END
    F -- 满足 --> G["6. 游戏前缀标准化<br/>* 转 #星铁 / % 转 #绝区零"]
    G --> H{"7. 按 priority 升序执行 accept(e)"}
    H -- "返回 return" --> END
    H -- "返回其他真值 / 执行完毕" --> I["8. 按 priority 升序遍历 rule 列表"]
    I --> J{"匹配 rule.event 与 rule.reg<br/>并校验 rule.permission"}
    J -- 权限不足 --> END
    J -- 校验通过 --> K["执行 await plugin[rule.fnc](e)"]
    K --> L{"返回值 === false ?"}
    L -- "是（放弃处理）" --> I
    L -- "否（推荐 return true）" --> END
```

::: details TRSS 与 Miao 管道中的两个小差异
- **消息去重节流窗口**：同一用户短时间连发完全相同的消息会被 `msgThrottle` 节流拦截。TRSS 的去重窗口为 `1000ms`（key 含 `self_id`），Miao 为 `200ms`。
- **开头的 `/` 自动转 `#`**：TRSS 的 `config/config/bot.yaml` 支持 `"/→#": true` 配置，开启后用户输入 `/菜单` 会自动被预处理为 `#菜单`；Miao 不会把 `/` 转为 `#`，仅把全角 `＃`、`井` 转为 `#`。
:::

## 三、`rule` 命令规则与参数提取 <Badge text="双框架通用" type="tip" vertical="middle" />

每条规则支持以下字段：

```js twoslash
export class RuleDemo extends plugin {
  constructor() {
    super({
      name: "命令规则示例",
      dsc: "演示正则、局部事件覆写与日志开关",
      event: "message",
      priority: 5000,
      rule: [
        {
          reg: "^#天气\\s*(.+)$", // 字符串或 RegExp（跨框架推荐字符串或标准正则）
          fnc: "weather",         // 当前类中的方法名
          event: "message.group", // 可选：覆盖插件级 event，仅该条规则只在群聊生效
          log: true,              // 可选：false 时隐藏普通执行日志（TRSS 降为 debug）
          permission: "all",      // 可选：master / owner / admin / all
        },
        {
          reg: /^#静音心跳$/,
          fnc: "silentPing",
          log: false,             // 高频命令建议关闭常规日志，避免控制台刷屏
        },
      ],
    })
  }

  async weather(e = this.e) {
    // 提取正则捕获组
    const match = e.msg.match(/^#天气\s*(.+)$/)
    const city = match?.[1]?.trim()
    if (!city) {
      await e.reply("请告诉我要查询的城市，例如：#天气 北京", true)
      return true
    }

    await e.reply(`正在为你查询【${city}】的天气...`)
    return true
  }

  async silentPing(e = this.e) {
    await e.reply("pong")
    return true
  }
}
```

### 优先级（`priority`）规划建议

框架按 `priority` **数值从小到大**依次匹配（`-Infinity → 0 → 100 → 5000 → 10000 → Infinity`）：

| 优先级区间 | 适用场景 |
| --- | --- |
| `< 0` | 极少数需要最先介入的全局拦截/安全过滤插件（慎用！） |
| `100 ~ 1000` | 高优先级交互功能、需要覆盖通用命令的专项插件 |
| `1000 ~ 9999` | **绝大多数业务插件的推荐区间**（默认 `5000`） |
| `>= 10000` | 兜底回复、AI 闲聊、未知命令提示等低优先级插件 |

::: tip 不要随意抢占 `-99999` 优先级
盲目把业务插件的优先级设成极小负数，容易拦截掉系统的重启、更新、帮助等基础指令，也会导致与其他插件产生冲突。普通插件保持在 `500 ~ 5000` 即可。
:::

## 四、返回值的真实语义 <Badge text="双框架通用" type="tip" vertical="middle" />

很多新手容易把 `return false` 和 `return true` 搞反。记住下面这张表就绝不会错：

| 所在方法 | 返回值 | 实际行为 | 适用场景 |
| --- | --- | --- | --- |
| **`rule` 对应方法** | **`false`** | 表示“我没有处理/放弃处理”，**继续向下匹配**其余规则与低优先级插件 | 关键词撞车、开关关闭、只想做旁路记录 |
| **`rule` 对应方法** | **`true`** / `undefined` / 其他任意值 | 表示“已处理完成”，**立即结束**本次事件匹配 | 正常响应完命令（强烈建议显式 `return true`） |
| **`accept(e)`** | **`"return"`**（字符串） | **彻底中断整个事件**，后续插件的 `accept()` 和所有 `rule` 都不会再执行 | 黑名单/违禁词拦截等强阻断逻辑 |
| **`accept(e)`** | 其他真值（如 `true`） | 跳出剩余插件的 `accept()` 循环，但**仍会继续执行 `rule` 匹配** | 某项预处理已完成，无需其他 `accept` 重复执行 |
| **`accept(e)`** | `false` / `undefined` | 继续执行后续插件的 `accept()` 与 `rule` | 常规通知监听、无阻断统计 |

## 五、权限系统 <Badge text="存在差异" type="warning" vertical="middle" />

`rule.permission` 支持四个预设值：`all`、`master`、`owner`、`admin`。

::: caution Miao-Yunzai / TRSS-Yunzai 权限判定重大差异！
两套框架在 `filtPermission()` 中的实现存在明显分歧，如果直接依赖 `permission: "admin"` 或 `"owner"`，在两边会产生完全不同的结果：

| 差异点 | TRSS-Yunzai | Miao-Yunzai |
| --- | --- | --- |
| **主人（`e.isMaster`）是否绕过群权限？** | **是！** 只要 `e.isMaster === true`，直接放行 `owner` 和 `admin` 命令。 | **否！** 主人如果不是群主/管理员，触发 `owner` 或 `admin` 命令也会被拒绝。 |
| **`permission: "admin"` 是否包含群主？** | **是！** 允许群主或管理员（`is_owner \|\| is_admin`）。 | **否！** 仅校验 `e.member.is_admin`（ICQQ 中群主的 `is_admin` 通常为 `false`）。 |
| **群成员信息未加载时** | 直接读取 `e.member.is_owner` / `is_admin` | 额外检查 `if (!e.member?._info)`，未加载会回复「数据加载中，请稍后再试」 |
| **`e.isMaster` 来源** | 按 Bot 账号读取 `cfg.master[e.self_id]`（且属性只读 `writable: false`） | 全局读取 `cfg.masterQQ`（普通可写属性） |
| **私聊触发 `owner` / `admin` 规则时** | 两边均在 `if (e.isGroup)` 内才校验群主/管理，因此**私聊会直接放行！**（切记配合 `event: "message.group"` 或手动判断 `e.isGroup`！） | 同左 |
:::

### 推荐的双框架一致权限写法

- 仅限机器人主人：可以直接写 `permission: "master"`（双边行为一致）。
- 仅限群内管理（且希望**主人 + 群主 + 管理员**都能操作，同时阻止私聊越权）：**推荐在方法内手动封装校验！**

```js twoslash
/**
 * 检查是否具备群管理权限（主人 / 群主 / 群管，且必须在群聊中）
 * @param {plugin["e"]} e
 */
function canManageGroup(e) {
  if (!e.isGroup) return false
  if (e.isMaster) return true
  return Boolean(e.member?.is_owner || e.member?.is_admin)
}

export class GroupAdminPlugin extends plugin {
  constructor() {
    super({
      name: "群管理示例",
      event: "message.group", // 显式限定仅群聊触发，避免私聊越权
      priority: 5000,
      rule: [
        { reg: "^#开启功能$", fnc: "enableFeature" },
        { reg: "^#重载配置$", fnc: "reload", permission: "master" },
      ],
    })
  }

  async enableFeature(e = this.e) {
    if (!canManageGroup(e)) {
      await e.reply("暂无权限，仅群主、群管理员或机器人主人可操作", true)
      return true
    }

    await e.reply("已为本群开启功能~", true)
    return true
  }

  async reload(e = this.e) {
    await e.reply("配置已重载", true)
    return true
  }
}
```
