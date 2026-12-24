---
title: 实战：从零构建完整插件
icon: book
order: 3
tag:
  - 实战
  - CookBook
  - 插件包
  - 完整教程
---

单文件脚本适合写几十行的小玩具；当你想做一个功能丰富、能分享给别人安装使用的正式插件时，就需要以**标准插件包（Plugin Package）**的形式来组织代码。

本章将手把手带你从零构建一个名为 **`yunzai-checkin-plugin`（群签到与今日运势）** 的完整插件，一次性串联起日常开发 90% 的核心技能，并全程确保 **TRSS-Yunzai 与 Miao-Yunzai 双框架无缝兼容**！

## 1. 明确需求与功能清单

我们要打造的插件需要具备以下能力：
- [x] **基础指令**：发送 `#签到` 获得随机积分与「今日运势」，同一天不能重复签到。
- [x] **数据持久化**：使用 **Redis** 记录用户累计积分、连签天数与今日签到状态（支持多账号隔离）。
- [x] **用户配置**：使用 **`makeConfig`** 生成配置文件 `config/yunzai-checkin-plugin.yaml`，支持调整积分上下限、开启/关闭图片卡片模式。
- [x] **精美图片渲染**：支持用 HTML/CSS 模板通过 **`e.runtime.render()`** 生成签到卡片图，并在渲染失败或关闭卡片时自动降级为纯文本。
- [x] **锅巴 Web 配置**：编写 `guoba.support.js`，让部署者在网页后台动动鼠标就能修改插件配置。
- [x] **跨框架兼容**：不依赖 `#yunzai`、不依赖 TRSS 专有 `Bot.*` 工具，Miao 与 TRSS 装上就能用。

## 2. 规划项目目录结构

在 Yunzai 的 `plugins/` 目录下创建插件目录 `plugins/yunzai-checkin-plugin/`：

```text
plugins/yunzai-checkin-plugin/
├── package.json              # 插件元信息与开源协议声明
├── index.js                  # 插件唯一入口（统一导出 apps 下的模块）
├── guoba.support.js          # 锅巴 Web 控制台配置支持（可选）
├── apps/
│   └── checkin.js            # 指令与业务逻辑入口
├── model/
│   ├── config.js             # 插件配置管理（封装 makeConfig）
│   └── store.js              # Redis 签到数据读写层
└── resources/
    └── checkin/
        ├── card.html         # 签到卡片 HTML 模板（art-template）
        └── card.css          # 卡片样式表
```

::: important 为什么必须有 `index.js`？
Yunzai 的插件加载器**不会自动递归扫描 `apps/` 子目录**！它只读取插件根目录下的 `index.js`（如果存在）。把所有功能类拆分到 `apps/` 中，再由 `index.js` 集中导出，是社区最推荐、最容易维护的结构。
:::

## 3. 创建 `package.json` 与入口 `index.js`

先创建 `package.json`，声明 ESM 模块类型与 GPL-3.0 协议（关于协议原因详见 [开发规范与开源协议](../basics/standard.md#二、插件许可要求-gpl-3-0)）：

```json
{
  "name": "yunzai-checkin-plugin",
  "version": "1.0.0",
  "description": "群签到与今日运势示例插件（兼容 Miao / TRSS）",
  "type": "module",
  "main": "index.js",
  "license": "GPL-3.0-only",
  "author": "YourName"
}
```

接着创建插件入口 `index.js`：

```js
// plugins/yunzai-checkin-plugin/index.js
import { CheckinApp } from "./apps/checkin.js"

export const apps = {
  CheckinApp,
}

logger.info("[yunzai-checkin-plugin] 签到插件加载完成！")
```

::: tip 为什么推荐用 `logger.info` 而不是 `Bot.makeLog`？
`logger` 是 TRSS-Yunzai 与 Miao-Yunzai **共同提供的全局日志对象**；而 `Bot.makeLog` 仅存在于 TRSS-Yunzai，在 Miao-Yunzai 中调用会直接报错！
:::

## 4. 封装插件配置层（`model/config.js`）

使用 Yunzai 内置的 `makeConfig` 可以零依赖生成可热更新的 YAML 配置文件。注意：文件在 `model/` 子目录中，导入 Yunzai `lib/` 时需要向上退三级（`../../../lib/...`）：

```js
// plugins/yunzai-checkin-plugin/model/config.js
import makeConfig from "../../../lib/plugins/config.js"

/** 默认配置 */
export const defaultConfig = {
  enable: true,      // 是否开启签到功能
  useImage: true,    // 是否渲染图片卡片（关闭则发送纯文本）
  minScore: 10,      // 单次签到最少积分
  maxScore: 50,      // 单次签到最多积分
}

const { config, configSave, configFile } = await makeConfig(
  "yunzai-checkin-plugin",
  defaultConfig,
  {},
  {
    // 显式指定 watch，消除 Miao 默认 true 与 TRSS 跟随 file_watch 的行为差异
    watch: true,
  },
)

export { config, configSave, configFile }
```

运行后框架会自动在 `Yunzai/config/yunzai-checkin-plugin.yaml` 生成用户配置文件，修改后自动热生效，卸载或更新插件时也不会覆盖用户设置。

## 5. 封装数据持久化层（`model/store.js`）

将 Redis 的读写逻辑抽离到 `model/store.js`，并遵守两条最佳实践：
1. **带插件前缀**（如 `checkin:`），绝不污染框架自带的 `Yz:*` 键；
2. **包含 `self_id`**，在 TRSS-Yunzai 多账号部署时自然隔离不同机器人的数据。

```js
// plugins/yunzai-checkin-plugin/model/store.js

/** 获取本地日期字符串 YYYY-MM-DD */
function getTodayKey() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

/** 每日运势池 */
const FORTUNES = [
  { level: "大吉", desc: "万事顺意，抽卡必出金！" },
  { level: "中吉", desc: "稳中向好，代码一遍过~" },
  { level: "小吉", desc: "小有收获，适合摸鱼喝奶茶。" },
  { level: "末吉", desc: "平平淡淡才是真，早睡早起。" },
]

/** 计算今日到次日零点的剩余秒数，用作每日去重过期时间 */
function secondsUntilTomorrow() {
  const now = new Date()
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return Math.max(60, Math.floor((tomorrow.getTime() - now.getTime()) / 1000))
}

export async function doCheckin(selfId, userId, minScore, maxScore) {
  const today = getTodayKey()
  const prefix = `checkin:${selfId}:${userId}`
  const dailyKey = `${prefix}:daily:${today}`
  const profileKey = `${prefix}:profile`

  // 1. 检查今天是否已经签过
  const existed = await redis.get(dailyKey)
  if (existed) {
    return { already: true, record: JSON.parse(existed) }
  }

  // 2. 生成今日积分与运势
  const min = Math.min(minScore, maxScore)
  const max = Math.max(minScore, maxScore)
  const gain = Math.floor(Math.random() * (max - min + 1)) + min
  const fortune = FORTUNES[Math.floor(Math.random() * FORTUNES.length)]

  // 3. 读取并更新用户总数据（Hash 结构）
  const raw = await redis.hGetAll(profileKey)
  const totalScore = Number(raw.totalScore || 0) + gain
  const totalDays = Number(raw.totalDays || 0) + 1

  await redis.hSet(profileKey, {
    totalScore: String(totalScore),
    totalDays: String(totalDays),
    lastDate: today,
  })

  const record = { today, gain, totalScore, totalDays, fortune }
  await redis.set(dailyKey, JSON.stringify(record), { EX: secondsUntilTomorrow() })

  return { already: false, record }
}

export async function getProfile(selfId, userId) {
  const raw = await redis.hGetAll(`checkin:${selfId}:${userId}:profile`)
  return {
    totalScore: Number(raw.totalScore || 0),
    totalDays: Number(raw.totalDays || 0),
    lastDate: raw.lastDate || "从未签到",
  }
}
```

## 6. 制作精美的 HTML 渲染模板

在 `resources/checkin/` 中新建 `card.html` 与 `card.css`。模板语法采用 Yunzai 内置的 `art-template`（双大括号 `{{变量名}}`）。

::: tip 跨框架模板最佳实践：不强依赖 `miao-plugin` 布局
虽然 `e.runtime.render()` 会注入 `defaultLayout`（指向 `miao-plugin` 的公共模板），但在 TRSS-Yunzai 中用户可能未安装 `miao-plugin`。**编写独立的自包含 HTML 模板，才能在所有环境下稳定出图！**
:::

::: code-tabs

@tab resources/checkin/card.html

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="{{pluResPath}}checkin/card.css" />
  </head>
  <body>
    <div id="container" class="card">
      <div class="header">
        <div class="title">📅 每日签到卡片</div>
        <div class="date">{{today}}</div>
      </div>
      <div class="user">欢迎回来，<strong>{{nickname}}</strong></div>
      <div class="fortune">
        <span class="badge">{{fortune.level}}</span>
        <span class="desc">{{fortune.desc}}</span>
      </div>
      <div class="stats">
        <div class="stat-item">
          <div class="label">本次获得</div>
          <div class="value">+{{gain}}</div>
        </div>
        <div class="stat-item">
          <div class="label">累计积分</div>
          <div class="value">{{totalScore}}</div>
        </div>
        <div class="stat-item">
          <div class="label">累计天数</div>
          <div class="value">{{totalDays}} 天</div>
        </div>
      </div>
      <div class="footer">yunzai-checkin-plugin · 双框架通用示例</div>
    </div>
  </body>
</html>
```

@tab resources/checkin/card.css

```css
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  width: 520px;
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  background: transparent;
}

.card {
  padding: 24px;
  border-radius: 16px;
  background: linear-gradient(135deg, #fff9ec 0%, #ffe9d6 100%);
  color: #3a2d28;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.title {
  font-size: 22px;
  font-weight: 700;
}

.date {
  font-size: 14px;
  color: #8c6d5c;
}

.user {
  font-size: 16px;
  margin-bottom: 16px;
}

.fortune {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.78);
  margin-bottom: 16px;
}

.badge {
  padding: 3px 10px;
  border-radius: 6px;
  background: #f26d6d;
  color: #fff;
  font-weight: 700;
  font-size: 14px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 16px;
}

.stat-item {
  padding: 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.85);
  text-align: center;
}

.label {
  font-size: 12px;
  color: #8c6d5c;
  margin-bottom: 4px;
}

.value {
  font-size: 20px;
  font-weight: 700;
  color: #d95b43;
}

.footer {
  text-align: center;
  font-size: 12px;
  color: #9e8476;
}
```

:::

## 7. 编写核心业务插件（`apps/checkin.js`）

把配置、数据存储和渲染串联起来！注意我们使用**相对路径**导入 `plugin` 基类，保证代码清晰且兼容 Miao / TRSS：

```js
// plugins/yunzai-checkin-plugin/apps/checkin.js
import plugin from "../../../lib/plugins/plugin.js"
import { config } from "../model/config.js"
import { doCheckin, getProfile } from "../model/store.js"

export class CheckinApp extends plugin {
  constructor() {
    super({
      name: "每日签到",
      dsc: "群签到、运势抽签与积分查询",
      event: "message",
      priority: 5000,
      rule: [
        { reg: "^#签到$", fnc: "checkin" },
        { reg: "^#我的积分$", fnc: "myScore" },
      ],
    })
  }

  async checkin(e) {
    if (!config.enable) {
      await e.reply("当前签到功能已关闭~", true)
      return true
    }

    const { already, record } = await doCheckin(
      String(e.self_id),
      String(e.user_id),
      config.minScore,
      config.maxScore,
    )

    if (already) {
      await e.reply(
        `你今天已经签过到啦！\n今日运势：【${record.fortune.level}】${record.fortune.desc}\n累计积分：${record.totalScore}`,
        true,
      )
      return true
    }

    const nickname = e.sender?.card || e.sender?.nickname || String(e.user_id)

    // 开启图片模式时尝试渲染卡片，失败时优雅降级为纯文本
    if (config.useImage) {
      try {
        const img = await e.runtime.render(
          "yunzai-checkin-plugin",
          "checkin/card",
          {
            nickname,
            ...record,
          },
          { retType: "base64" },
        )
        if (img) {
          await e.reply(img, true)
          return true
        }
      } catch (err) {
        logger.warn("[yunzai-checkin-plugin] 图片渲染失败，降级为纯文本：", err)
      }
    }

    await e.reply(
      [
        `🎉 ${nickname} 签到成功！`,
        `今日运势：【${record.fortune.level}】${record.fortune.desc}`,
        `本次获得：+${record.gain} 积分`,
        `累计积分：${record.totalScore}（已累计签到 ${record.totalDays} 天）`,
      ].join("\n"),
      true,
    )
    return true
  }

  async myScore(e) {
    const profile = await getProfile(String(e.self_id), String(e.user_id))
    await e.reply(
      `你的累计积分：${profile.totalScore}\n累计签到天数：${profile.totalDays}\n上次签到日期：${profile.lastDate}`,
      true,
    )
    return true
  }
}
```

## 8. 增强部署者体验：接入锅巴 Web 配置（`guoba.support.js`）

如果部署者安装了 `guoba-plugin`，只需在插件根目录新增一个 `guoba.support.js`，他们就能直接在网页端可视化修改 `config/yunzai-checkin-plugin.yaml`，无需手动编辑 YAML 文件！

```js
// plugins/yunzai-checkin-plugin/guoba.support.js
import { config, configSave } from "./model/config.js"

/** @type {import("@kaguyajs/trss-yunzai-types").guoba.SupportGuobaFnc} */
export function supportGuoba() {
  return {
    pluginInfo: {
      name: "yunzai-checkin-plugin",
      title: "每日签到插件",
      description: "支持运势抽签与卡片渲染的双框架签到插件",
      author: "YourName",
      authorLink: "https://github.com/YourName",
      link: "https://github.com/YourName/yunzai-checkin-plugin",
      isV3: true,
      isV2: false,
      icon: "mdi:calendar-check",
      iconColor: "#f26d6d",
    },
    configInfo: {
      schemas: [
        {
          field: "enable",
          label: "启用签到",
          bottomHelpMessage: "关闭后用户发送 #签到 将提示功能已关闭",
          component: "Switch",
        },
        {
          field: "useImage",
          label: "图片卡片模式",
          bottomHelpMessage: "使用 HTML 渲染精美签到卡片，关闭则发送纯文本",
          component: "Switch",
        },
        {
          field: "minScore",
          label: "最少获得积分",
          component: "InputNumber",
          componentProps: { min: 1, max: 1000 },
        },
        {
          field: "maxScore",
          label: "最多获得积分",
          component: "InputNumber",
          componentProps: { min: 1, max: 1000 },
        },
      ],
      getConfigData() {
        return { ...config }
      },
      async setConfigData(data, { Result }) {
        Object.assign(config, data)
        await configSave()
        return Result.ok({}, "签到配置保存成功~")
      },
    },
  }
}
```

## 9. 重启测试与发布前自检

因为本插件包含 `index.js` 入口文件，请**重启 Yunzai**（例如 `pnpm dev`）加载插件，然后依次发送 `#签到`、`#签到`（验证防重复）、`#我的积分` 观察效果！

发布到 GitHub / Gitee 之前，顺手核对这份基础清单：
- [ ] 已添加 `LICENSE` 文件（GPL-3.0）与 `README.md`（写明安装命令、指令列表、免责声明与兼容框架）
- [ ] 已添加 `.gitignore`（忽略 `node_modules/`、临时文件与个人密钥）
- [ ] 在群聊与私聊分别测试过，且确认图片渲染失败时不会崩溃
- [ ] 未使用 `#yunzai`、未使用未经检测的 `Bot.*` 专有方法，已确认双框架可用

## 接下来去哪？

恭喜你已经跑完了一个完整插件从设计到落地的全流程！接下来你可以按需深入查阅：
- 想把目录、依赖和开源协议理得更规范？前往 **[规范与工程](../basics/)**
- 想系统掌握所有事件、消息段、多轮对话与定时任务细节？前往 **[核心功能](../core/)**
- 想深入了解渲染进阶、Handler 协作、锅巴组件大全或 TRSS 适配器？前往 **[进阶与生态](../advanced/)**
