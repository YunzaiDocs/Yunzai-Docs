---
title: 开发规范与开源协议
icon: clipboard-list
order: 4
tag:
  - 开发规范
  - GPL-3.0
  - 开源协议
  - 最佳实践
---

良好的开发规范不仅能让你的插件更稳定、更易于他人阅读和协作，也能避免因协议违规、文件乱放或框架耦合给用户和自己带来不必要的麻烦。

::: info 声明
本规范融合了 Yunzai 社区长期实践共识与开源社区通用准则，供所有插件开发者参考遵循。
:::

## 一、基本工程原则

- **单一职责**：一个插件聚焦一类核心场景，避免把毫不相干的功能硬塞在一起；内部功能按 `apps/`、`model/` 清晰拆分。
- **隔离边界**：插件不得随意直接导入或篡改其他第三方插件的内部私有文件，需要跨插件协作请优先使用 [Handler 系统](../advanced/handler.md)。
- **异常兜底**：对网络请求、JSON 解析、文件读写、外部 API 调用做好 `try / catch`，绝不因插件自身的未捕获异常影响 Yunzai 主进程或其他插件。
- **明确兼容声明**：如插件依赖特定框架（仅 TRSS 或仅 Miao）或特定协议端特性，务必在 `README.md` 醒目处写明，并在调用前做能力检查。

## 二、插件许可要求（GPL-3.0） <Badge text="重要" type="important" vertical="middle" />

打算将插件发布到 GitHub / Gitee 等开源平台前，请务必了解开源协议要求！

Yunzai（包括 TRSS-Yunzai 与 Miao-Yunzai）均采用 **GPL-3.0** 许可证：

- **常规进程内插件（In-process）**：放在 `plugins/` 目录下、与 Yunzai 同一进程加载、继承 `plugin` 基类或直接引用框架内部模块与全局对象的插件，通常被视为衍生作品，**应当使用 GPL-3.0 或与 GPL-3.0 兼容的开源协议发布**。
- **独立外部服务**：通过独立进程、HTTP / WebSocket / OneBot 等明确网络或 IPC 协议与 Yunzai 通信，且不直接引用 Yunzai 源码与内部对象的外部程序，在技术上属于独立程序，可由作者自行评估选择其他许可证。

::: details 拓展阅读：为什么传统 Yunzai 插件需要遵循 GPL-3.0？
GPL-3.0 的核心特征是 **Copyleft（强著佐权 / 传染性）**：
1. 传统插件直接 `import` 框架代码、继承框架 `plugin` 基类并运行在同一 Node.js 进程内，与主框架存在紧密耦合。
2. 沿用 GPL-3.0 能够保障整个 Yunzai 插件生态的自由与开放，防止基于开源社区成果构建闭源、不可审计的黑盒分发，确保安全隐患可被审查、社区贡献可持续回馈。
3. 请在仓库根目录放置 `LICENSE` 文件，并在 `package.json` 的 `license` 字段与 `README.md` 中清晰声明。
:::

::: tip 免责声明建议
强烈建议每个公开托管的插件仓库都在 `README.md` 中添加明确的**免责声明**（例如注明“本项目仅供学习交流使用，严禁用于任何商业用途与违法违规行为”），以明确边界、规避潜在风险。
:::

## 三、社区底线与禁止行为

Yunzai 明确声明**“项目仅供学习交流使用，严禁用于任何商业用途和非法行为”**。社区共同维护以下底线：

1. **严禁商业倒卖**：禁止以任何形式有偿售卖 Yunzai 本体或开源社区插件。
2. **严禁恶意与后门**：禁止植入远程控制、信息窃取、挖矿、恶意删库等代码，禁止发布故意混淆隐藏恶意行为的插件。
3. **尊重原创版权**：禁止未经许可抄袭照搬他人代码或盗传他人插件；借鉴或二次开发请严格遵守原仓库许可证并保留署名。
4. **保护隐私与凭据**：严禁将真实 Cookie、API Key、私钥、密码或他人隐私信息提交到代码仓库，也不要将其明文打印在默认日志中。
5. **严禁违法违规用途**：禁止将机器人用于黑灰产、骚扰轰炸、诈骗或任何触犯法律法规的场景。

::: details 开源协作通用行为准则
在 GitHub / Gitee 提交 Issue、PR 或参与社区讨论时，同样请遵守开源社区基本准则：
- 友善沟通，禁止人身攻击、歧视、造谣与人肉搜索。
- 发现安全漏洞请走私下负责任披露渠道，不要在公开 Issue 直接放出可被滥用的攻击细节。
- 不要向 Git 仓库提交庞大的二进制产物、`node_modules/` 或数据库 dump。
- 遵守项目贡献指南，不伪造提交署名或绕过代码审查。
:::

## 四、命名规范

清晰、辨识度高的插件命名能方便用户记忆与管理，也避免与其他插件目录冲突：

- **推荐格式**：
  - `xxx-plugin`（全小写短横线风格，最常见，例如 `miao-plugin`、`yenai-plugin`）
  - `XXX-Plugin`（大写缩写风格，例如 `TRSS-Plugin`、`DF-Plugin`）
  - `Yunzai-XXX-Plugin`（带框架前缀风格）
- **不推荐**：无意义乱码（`aaa-123`）、带特殊符号（`my@plugin`）、包含空格或中文作为插件目录名。

## 五、配置、数据与文件存放规范

任何插件产生或读取的文件，建议遵循「**用户配置与运行数据与插件源码分离**」的原则，避免用户 `git pull` 更新插件时发生冲突，也让生产环境更整洁：

| 文件类型 | 推荐存放位置 | 说明 |
| --- | --- | --- |
| **插件用户配置** | `Yunzai/config/<PluginName>.yaml`（单文件）<br>`Yunzai/config/<PluginName>/*.yaml`（多文件） | 使用内置 `makeConfig()` 会自动生成在 `config/<name>.yaml` |
| **插件运行数据** | `Yunzai/data/<PluginName>/*` | SQLite、JSON 存档、用户数据等统一放入该目录 |
| **随包静态资源** | `plugins/<PluginName>/resources/*` | 随 Git 仓库分发的 HTML 模板、CSS、基础图标 |
| **下载/生成资源** | `Yunzai/resources/<PluginName>/*` | 安装后动态下载的大型素材包或更新资源 |
| **临时缓存文件** | `Yunzai/temp/<PluginName>/*` | 临时下载的媒体、中间文件，用完及时清理 |

::: warning 严禁修改 `config/default_config/`
Yunzai 的 `config/default_config/` 由框架维护。插件永远不要去改写默认配置目录，也不要引导用户直接修改它。
:::

## 六、日志与错误处理规范

- **统一使用全局 `logger`**：正式插件中不要残留满屏的 `console.log()`，请使用双框架通用的 `logger`（如需按日志 ID 格式化，TRSS 的 `Bot.makeLog` 在 Miao 不存在，跨框架请用 `logger` 加前缀如 `[MyPlugin]`）。
- **合理区分日志等级**：

| 等级 | 方法 | 适用场景 |
| --- | --- | --- |
| `trace` | `logger.trace(...)` | 极细粒度的逐步骤追踪信息 |
| `debug` | `logger.debug(...)` | 开发者排错用的中间变量与详细状态 |
| `info` | `logger.info(...)` | 正常启动、状态提示等常规信息 |
| `mark` | `logger.mark(...)` | 关键指令触发、重要业务执行结果 |
| `warn` | `logger.warn(...)` | 不影响运行但值得注意的降级或配置警告 |
| `error` | `logger.error(...)` | 已发生的异常错误，需要排查修复 |

- **异常捕获示例**：

```js
async fetchData(e) {
  try {
    const res = await fetch("https://api.example.com/data")
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    await e.reply(`获取成功：${data.title}`)
  } catch (err) {
    logger.error("[MyPlugin] 请求接口失败：", err)
    await e.reply("数据获取失败，请稍后再试~", true)
  }
  return true
}
```

## 七、跨框架兼容性基本约定

如果你的目标是写出 **Miao-Yunzai 与 TRSS-Yunzai 都能稳定运行** 的通用插件，请牢记这 6 条核心准则：

1. **优先面向事件对象 `e` 编程**：发消息优先用 `e.reply()`、`e.group?.sendMsg()`、`e.friend?.sendMsg()`，而非直接写死全局 `Bot` 专有方法。
2. **用相对路径导入核心模块**：绝不使用 Miao 专有的 `#yunzai` 别名。
3. **定时任务统一在 `super()` 后赋值**：且 `fnc` 必须是函数、`name` 必须非空。
4. **对所有扩展能力做特性检测（Feature Detection）**：调用群管理、文件发送、按钮、Markdown、`Bot.fileToUrl` 等能力前先判断 `typeof xxx === "function"`，并在不支持时给出友好降级提示。
5. **不假定 ID 一定是数字**：对 `user_id`、`group_id`、`self_id` 兼容 `string | number`，缓存 key 中带上 `self_id`。
6. **把差异收拢到单一兼容层**：需要调用 `cfg.getGroup()`、主动给主人发消息等有差异的接口时，统一封装在 `model/platform.js` 中，不要让 `Array.isArray(Bot.uin)` 判断散落在几十个业务文件里。
