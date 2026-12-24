---
title: 锅巴与类型速查
icon: file-code
order: 4
tag:
  - API
  - Guoba
  - TypeScript
  - TRSS-Yunzai-Types
---

本章基于 **[KaguyaJs/TRSS-Yunzai-Types](https://github.com/KaguyaJs/TRSS-Yunzai-Types)**，集中列出 **锅巴插件（Guoba-Plugin）Web 配置 API** 与常用的 **TypeScript 核心导出类型**，供编写 `guoba.support.js`、JSDoc 注释或 TypeScript 插件时查阅。

## 一、锅巴配置接口（`guoba.*`）

在 `guoba.support.js` 中导出 `export function supportGuoba()`（支持同步或 `async`），返回 `SupportGuoba` 对象：

### 1.1 `PluginInfo`（插件展示信息）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `name` | `string` | ✅ | 插件目录名（唯一标识） |
| `title` | `string` | ✅ | 网页界面展示标题 |
| `description` | `string` | ✅ | 插件简介 |
| `link` | `string` | ✅ | 插件开源仓库主页链接 |
| `isV3` / `isV2` | `boolean` | ✅ | 是否支持 Yunzai V3 / V2 |
| `author` | `string \| string[]` | ✅ | 作者名（支持单个或数组） |
| `authorLink` | `string \| string[]` | ✅ | 作者主页链接（与 `author` 一一对应） |
| `icon` | `string` | — | [Iconify](https://icon-sets.iconify.design) 图标名（如 `"mdi:robot"`） |
| `iconColor` | `string` | — | Iconify 图标颜色（十六进制色值） |
| `iconPath` | `string` | — | 本地图片图标的绝对路径 |
| `showInMenu` | `boolean \| "auto"` | — | 是否显示在左侧菜单；`"auto"` 在配置项 `>= 3` 时自动展示 |

### 1.2 `ConfigInfo<T>`（表单与读写钩子）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `schemas` | `Schema[]` | 表单组件描述数组 |
| `getConfigData` | `() => T \| Promise<T>` | 打开配置页时读取当前配置，用于表单回填 |
| `setConfigData` | `(data, { Result }) => Result \| Promise<Result>` | 用户点击保存时回调，需返回 `Result.ok(...)` 或 `Result.error(...)` |

### 1.3 `Schema` 常用字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `field` | `string` | 对应配置键名（支持 `"a.b"` 点路径） |
| `label` | `string` | 表单项标题 |
| `component` | `ComponentType` | 渲染组件类型（见下表） |
| `componentProps` | `object` | 透传给底层表单组件的参数（如 `min`、`max`、`placeholder`、`options`） |
| `subLabel` / `bottomHelpMessage` / `helpMessage` | `string \| string[]` | 副标签、底部说明文本、右侧悬浮问号提示 |
| `required` | `boolean \| Function` | 是否必填 |
| `defaultValue` | `any` | 默认值 |
| `ifShow` / `show` / `dynamicDisabled` | `boolean \| Function` | 动态显隐与禁用控制 |
| `rule` / `dynamicRules` | `Rule[]` | 表单校验规则 |

### 1.4 全部 `ComponentType` 组件清单

| 分类 | 可选组件名 |
| --- | --- |
| **锅巴专属组件** | `GSelectGroup`（选群）、`GSelectFriend`（选好友）、`GTags`（标签数组）、`GSubForm`（嵌套子表单）、`GColorPicker`（取色器）、`GButtons`（按钮组）、`EasyCron`（可视化 Cron）、`SOFT_GROUP_BEGIN`（软分组 Tab） |
| **文本与数值输入** | `Input`、`InputPassword`、`InputTextArea`、`InputNumber`、`InputGroup`、`InputSearch`、`InputCountDown`、`AutoComplete`、`StrengthMeter` |
| **选择与开关** | `Switch`、`Select`、`ApiSelect`、`TreeSelect`、`ApiTree`、`ApiTreeSelect`、`RadioGroup`、`RadioButtonGroup`、`ApiRadioGroup`、`Checkbox`、`CheckboxGroup`、`Cascader`、`ApiCascader`、`ApiTransfer` |
| **日期与交互** | `DatePicker`、`MonthPicker`、`RangePicker`、`WeekPicker`、`TimePicker`、`Slider`、`Rate`、`Upload`、`IconPicker` |
| **布局与自定义** | `Divider`（分割线）、`Render`（自定义渲染） |

### 1.5 `Result` 响应对象方法

| 方法 | 说明 |
| --- | --- |
| `Result.ok(result, message?)` | 返回保存成功结果与前端提示文案 |
| `Result.error(codeOrMsg, result?, message?, httpStatus?)` | 返回错误码与失败提示文案 |
| `Result.noLogin()` / `noAuth()` / `notFound()` / `unrealized()` | 预设状态响应 |

---

## 二、TypeScript 核心导出类型索引

安装 `@types/trss-yunzai@npm:@kaguyajs/trss-yunzai-types` 后，除全局对象自动生效外，还可通过 `import type { ... } from "@kaguyajs/trss-yunzai-types"`（或 JSDoc `import(...)`）引用以下全部导出类型：

| 类型 / 命名空间 | 用途说明 |
| --- | --- |
| `Plugin` | 全局 `plugin` 基类的命名导出引用 |
| `PluginOptions<T>` / `PluginRule` / `PluginTask` / `HandlerConfig` | 插件构造选项、命令规则、定时任务与 Handler 配置类型 |
| `EventKeys` | 全部支持的事件名称联合类型（含 `*` 通配符自动展开） |
| `Event<T>` | 根据事件名 `T` 推导出的完整事件对象类型（合并 `CustomEvent`） |
| `MessageEvent` | `GroupEvent \| PrivateEvent` 联合类型，支持通过 `e.isGroup` / `e.isPrivate` 自动收窄 |
| `GroupMessageEvent` / `PrivateMessageEvent` / `CustomEvent` | 群消息、私聊消息与框架扩展事件公共接口 |
| `MessageRet` | `e.reply()` 返回值类型（含 TRSS 失败时的 `error?: any[]`） |
| `Yunzai` / `Client` / `Adapter` / `BotUin` | TRSS `Bot` 主类、单账号客户端、适配器与增强 `Bot.uin` 数组类型 |
| `Group` / `Friend` / `Member` / `User` | 会话对象类型 |
| `Segment` | `segment` 消息段构造器完整类型 |
| `Logger` / `Redis` | 日志工具与 Redis 客户端类型 |
| `Utils` / `ExecResult` / `DownloadResult` / `FileTypeResult` / `BufferOptions` | TRSS `lib/util.js` 工具代理及其返回值类型 |
| `icqq`（命名空间） | 底层 `icqq` 完整事件、消息元素与客户端类型 |
| `guoba`（命名空间） | 锅巴插件 Web 配置完整类型集合 |

> 如需查看在 JavaScript（JSDoc）与 TypeScript 项目中安装和使用这些类型的完整示例，请前往 [开发环境与类型提示](../dev/guide/env.md) 和 [TypeScript 与类型系统指南](../dev/reference/types.md)。
