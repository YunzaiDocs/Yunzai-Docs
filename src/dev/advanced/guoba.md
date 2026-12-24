---
title: 锅巴（Guoba）Web 配置支持
icon: window-maximize
order: 4
tag:
  - 锅巴
  - Guoba
  - Web配置
  - 生态
---

手动修改 YAML 配置文件对不少机器人部署者（尤其是刚接触服务器的小白用户）来说门槛较高，稍不注意少打一个空格就会导致缩进报错。

**[Guoba-Plugin（锅巴插件）](https://github.com/guoba-yunzai/guoba-plugin)** 是 Yunzai 生态最主流的 Web 可视化管理后台，在 **TRSS-Yunzai 与 Miao-Yunzai 上均广泛使用**。只要在你的插件根目录提供一个 `guoba.support.js`，用户就能直接在网页里通过开关、输入框、下拉选群等表单组件实时修改你的插件配置！

::: tip 完整的类型定义支持
`KaguyaJs/TRSS-Yunzai-Types` 已内置 `guoba.d.ts`，为 `SupportGuoba`、`PluginInfo`、`Schemas`、`ComponentType` 与 `Result` 提供了完整的代码补全！
:::

## 一、接入方式与文件位置 <Badge text="双框架通用" type="tip" vertical="middle" />

在插件根目录创建 `guoba.support.js`，并导出一个名为 **`supportGuoba`** 的函数（支持同步或 `async`）：

```text
plugins/my-plugin/
├── index.js
├── guoba.support.js      # 锅巴自动扫描此文件并调用 supportGuoba()
└── guoba/                # 配置项较多时推荐拆分子模块
    ├── pluginInfo.js
    └── configInfo.js
```

## 二、完整编写示例

结合前面的 `makeConfig()`，一个标准、可直接运行的 `guoba.support.js` 写法如下：

```js
// plugins/my-plugin/guoba.support.js
import path from "node:path"
import { fileURLToPath } from "node:url"
import { config, configSave } from "./model/config.js"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * 支持锅巴插件的入口函数
 * @type {import("@kaguyajs/trss-yunzai-types").guoba.SupportGuobaFnc}
 */
export function supportGuoba() {
  return {
    // 1. 插件基本信息（显示在锅巴的插件管理列表中）
    pluginInfo: {
      name: "my-plugin",                        // 插件目录名（唯一标识）
      title: "我的示例插件",                      // 页面展示标题
      description: "一个支持锅巴可视化配置的示例插件",
      author: "@YourName",                      // 作者名（支持字符串或字符串数组）
      authorLink: "https://github.com/YourName",
      link: "https://github.com/YourName/my-plugin",
      isV3: true,                               // 是否支持 Yunzai V3
      isV2: false,                              // 是否支持 Yunzai V2
      showInMenu: "auto",                       // true / false / "auto"（配置项>=3自动显示在左侧菜单）
      // 图标二选一：Iconify 图标名（https://icon-sets.iconify.design）或本地图片绝对路径
      icon: "mdi:robot-happy-outline",
      iconColor: "#3eaf7c",
      // iconPath: path.join(__dirname, "resources/logo.png"),
    },

    // 2. 可视化配置表单定义
    configInfo: {
      // 表单项列表
      schemas: [
        {
          component: "Divider",
          label: "基础设置",
        },
        {
          field: "enable",
          label: "启用插件",
          bottomHelpMessage: "总开关，关闭后不再响应群友指令",
          component: "Switch",
        },
        {
          field: "apiUrl",
          label: "接口地址",
          subLabel: "HTTPS",
          bottomHelpMessage: "填写第三方数据服务地址",
          component: "Input",
          required: true,
          componentProps: {
            placeholder: "请输入 https://...",
          },
        },
        {
          field: "apiKey",
          label: "API 密钥",
          component: "InputPassword",
          componentProps: {
            placeholder: "请输入密钥（密文隐藏展示）",
          },
        },
        {
          field: "timeout",
          label: "超时时间（秒）",
          component: "InputNumber",
          componentProps: {
            min: 5,
            max: 120,
            addonAfter: "秒",
          },
        },
        {
          component: "Divider",
          label: "群聊与任务设置",
        },
        {
          field: "allowGroups",
          label: "白名单群聊",
          bottomHelpMessage: "留空表示所有群均可用",
          component: "GSelectGroup",
        },
        {
          field: "cron",
          label: "定时推送周期",
          bottomHelpMessage: "支持可视化点选 6 位 Cron 表达式",
          component: "EasyCron",
          componentProps: {
            placeholder: "例如 0 0 8 * * *",
          },
        },
        {
          field: "keywords",
          label: "自定义关键词",
          component: "GTags",
          componentProps: {
            allowAdd: true,
            allowDel: true,
          },
        },
      ],

      // 打开配置页时，锅巴调用此方法获取当前值填充表单
      getConfigData() {
        return { ...config }
      },

      // 用户点击「保存」时，锅巴把表单数据传给此方法
      async setConfigData(data, { Result }) {
        // 注意：若 schema 中使用了嵌套字段如 "a.b"，锅巴传入的 data 键名可能是扁平的 "a.b"
        for (const [key, value] of Object.entries(data)) {
          setNestedValue(config, key, value)
        }
        await configSave()
        return Result.ok({}, "保存成功~")
      },
    },
  }
}

/** 将 "a.b" 形式的扁平路径安全写入嵌套对象 */
function setNestedValue(target, pathKey, value) {
  const keys = pathKey.split(".")
  let curr = target
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]
    if (typeof curr[k] !== "object" || curr[k] === null) curr[k] = {}
    curr = curr[k]
  }
  curr[keys[keys.length - 1]] = value
}
```

## 三、常用表单组件（`ComponentType`）速查表

锅巴前端基于 Ant Design Vue，并封装了多款面向机器人场景的专属组件（均以 `G` 开头）：

### 基础输入与选择组件

| `component` 值 | 效果说明 | 常用 `componentProps` |
| --- | --- | --- |
| `Switch` | 布尔开关（`true / false`） | `checkedChildren`、`unCheckedChildren` |
| `Input` | 单行文本输入框 | `placeholder`、`allowClear`、`addonAfter` |
| `InputPassword` | 密码/密钥输入框（带显隐切换） | `placeholder` |
| `InputTextArea` | 多行文本域 | `rows`、`placeholder`、`autoSize` |
| `InputNumber` | 数字输入框 | `min`、`max`、`step`、`addonAfter` |
| `Select` | 下拉选择器 | `options: [{ label, value }]`、`mode: "multiple"` |
| `RadioGroup` | 单选按钮组 | `options: [{ label, value }]` |
| `CheckboxGroup` | 多选框组 | `options: [{ label, value }]` |
| `Slider` | 滑动条 | `min`、`max`、`step` |
| `DatePicker` / `TimePicker` | 日期 / 时间选择器 | `format`、`valueFormat` |

### 锅巴特色与布局组件

| `component` 值 | 效果说明 | 典型用途 |
| --- | --- | --- |
| `GSelectGroup` | 可视化选择机器人已加入的群聊 | 配置群黑白名单、推送群列表 |
| `GSelectFriend` | 可视化选择机器人好友 | 配置通知好友、管理员 |
| `GTags` | 标签列表编辑（可增删字符串数组） | 配置触发词、屏蔽词、前缀别名 |
| `EasyCron` | 可视化 Cron 表达式编辑器 | 配置插件定时任务周期 |
| `GSubForm` | 嵌套子表单（编辑对象数组） | 配置多条自定义规则/多组 API 账号 |
| `GColorPicker` | 拾色器 | 配置渲染卡片主题色 |
| `Divider` | 分割线（配合 `label` 分区展示） | 将表单按业务分块 |
| `SOFT_GROUP_BEGIN` | 软分组标签页开始标记 | 配置项很多时按 Tab 分页展示 |

## 四、返回值规范（`Result`）

在 `setConfigData(data, { Result })` 中，通过 `Result` 告知前端保存结果：

```js
// 成功提示
return Result.ok({}, "配置保存成功！")

// 校验失败或错误提示
if (data.minScore > data.maxScore) {
  return Result.error(-1, null, "最少积分不能大于最多积分！")
}
```

::: tip 设计友好配置界面的小建议
1. **给每个容易产生歧义的字段写好 `bottomHelpMessage`**，让小白一眼明白该填什么、改了会有什么影响。
2. **做好服务端校验**：不要完全信任前端输入，在 `setConfigData` 中检查数值边界与必填项。
3. **保存后立刻生效**：尽量让配置读取直接引用 `makeConfig()` 返回的响应式 `config` 对象，这样用户在锅巴点完保存无需重启机器人即可生效！
:::
