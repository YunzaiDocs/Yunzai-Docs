---
title: 图片渲染与截图
icon: image
order: 2
tag:
  - render
  - puppeteer
  - art-template
  - 截图
---

相比大段枯燥的纯文本，将查询结果、帮助菜单、个人卡片渲染成精美的图片发送，是 Yunzai 插件提升用户体验的王牌手段。

## 一、渲染调用链路与依赖说明

Yunzai 的渲染系统采用「**模板编译 + 无头浏览器截图**」的流水线架构：

```text
e.runtime.render("插件名", "模板路径", data, cfg)
  └── lib/puppeteer/puppeteer.js       # 兼容包装层：把 Buffer 包装为 segment.image(buffer)
        └── RendererLoader.getRenderer()  # 根据配置选择渲染后端（默认 puppeteer）
              ├── Renderer.dealTpl()      # 使用 art-template 将 HTML 模板与 data 合成临时文件
              └── 渲染器后端截图           # 启动 Chromium / Chrome / Edge（或 TRSS 的 shotium）打开页面并截图
```

### 运行前提
- 宿主环境需安装可用的浏览器内核（Chrome / Chromium / Edge），或在 `renderers/puppeteer/config.yaml` 中配置 `chromiumPath` / `puppeteerWS` 远程浏览器地址。
- Linux / Docker 环境下需确保已安装 Chromium 所需的系统动态库。

## 二、推荐接口：`e.runtime.render()` <Badge text="双框架通用" type="tip" vertical="middle" />

`e.runtime.render()` 是双框架最通用、最省心的渲染入口：

```js
await e.runtime.render(plugin, path, data = {}, cfg = {})
```

### 参数详解

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `plugin` | `string` | 插件目录名（例如 `"my-plugin"`），对应 `plugins/my-plugin/` |
| `path` | `string` | 模板相对路径（相对于 `plugins/<plugin>/resources/`），可省略 `.html` 后缀 |
| `data` | `object` | 传入 `art-template` 模板的渲染数据 |
| `cfg.retType` | `"default" \| "msgId" \| "base64"` | 控制是否自动发送及返回值（详见下方说明） |
| `cfg.beforeRender` | `({ data }) => data` | 渲染前二次加工 `data` 的钩子函数 |

### `retType` 返回值与两大必知陷阱 <Badge text="高危易坑" type="danger" vertical="middle" />

| `cfg.retType` | 实际行为 |
| --- | --- |
| 不填 / `"default"` | 自动调用 `e.reply()` 发送截图，返回 `true` |
| `"msgId"` | 自动调用 `e.reply()` 发送截图，返回 `e.reply()` 的原始发送结果 |
| **`"base64"`** | **不自动发送**，直接返回图片消息段（方便你与其他文字/@ 拼接，或自定义撤回逻辑） |

::: caution 两个源码级已知陷阱（TRSS 与 Miao 均存在！）
1. **`retType: "base64"` 返回的并不是纯 Base64 字符串！**
   它实际返回的是 `segment.image(buffer)` 构造好的**图片消息段对象**，可以直接传给 `e.reply(img)` 或放进消息数组 `[segment.at(e.user_id), img]`，**不要**再在外面套一层 `segment.image(img)`！
2. **`cfg.recallMsg` 参数目前不会生效！**
   查阅 TRSS 与 Miao 的 `lib/plugins/runtime.js` 源码可以发现，`if (cfg.recallMsg)` 分支里都误写成了 `this.e.reply(base64, false, {})`，并没有把撤回秒数传进去！

   **正确带撤回的渲染写法**：
   ```js
   // 先用 retType: "base64" 拿到图片消息段，再自己发并控制撤回！
   const img = await e.runtime.render("my-plugin", "help/index", data, {
     retType: "base64",
   })
   if (img) {
     await e.reply(img, false, { recallMsg: 30 })
   }
   ```
:::

## 三、如何编写双框架通用的 HTML 模板

`e.runtime.render()` 会自动向模板注入以下常用路径变量：

| 模板变量 | 含义 | 用法示例 |
| --- | --- | --- |
| `{{pluResPath}}` / `{{_res_path}}` | 指向 `plugins/<plugin>/resources/` 的相对路径 | `<link rel="stylesheet" href="{{pluResPath}}help/index.css">` |
| `{{saveId}}` | 临时 HTML 文件名标识（默认取模板路径最后一段） | 并发渲染建议按用户传唯一 `saveId: String(e.user_id)` |
| `{{sys.scale}}` | 缩放比例样式控制 | `style="transform: scale({{sys.scale}})"` |

::: warning 重要兼容提示：避免在通用插件中强依赖 `miao-plugin` 布局！
`e.runtime.render()` 虽然还会自动注入 `defaultLayout`、`elemLayout`、`_miao_path`，但它们全部指向 `plugins/miao-plugin/resources/`！
- **Miao-Yunzai**：必然安装了 `miao-plugin`，使用 `{{extend defaultLayout}}` 可正常工作。
- **TRSS-Yunzai**：用户**可能根本没有安装 `miao-plugin`**！如果你的模板写了 `{{extend defaultLayout}}` 或插件调用了 `this.renderImg()`（依赖 `#miao`），在未装 `miao-plugin` 的 TRSS 上会直接报错！

**最佳实践**：通用插件一律使用 `e.runtime.render()` + **自包含的完整 HTML/CSS 模板**（模板里包一层 `<div id="container">...</div>`，因为默认 Puppeteer 会截取 `#container` 或 `body` 区域）！
:::

### 简洁模板示例（`art-template` 语法）

```html
<!-- plugins/my-plugin/resources/help/index.html -->
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="{{pluResPath}}help/index.css" />
  </head>
  <body>
    <div id="container">
      <h1>{{title}}</h1>
      <ul>
        {{each commands item}}
        <li>
          <code>{{item.cmd}}</code> — {{item.desc}}
        </li>
        {{/each}}
      </ul>
    </div>
  </body>
</html>
```

在插件中调用：

```js
await e.runtime.render("my-plugin", "help/index", {
  saveId: String(e.user_id), // 避免多用户并发渲染时临时文件互相覆盖
  title: "我的插件帮助",
  commands: [
    { cmd: "#签到", desc: "每日签到领积分" },
    { cmd: "#我的积分", desc: "查询当前积分" },
  ],
})
```

::: info 并发渲染安全细节
TRSS-Yunzai 的 `Renderer.js` 已内置 `withTpl()` 串行队列保护同名临时 HTML 不被并发覆盖；而 Miao-Yunzai 尚无该锁机制。给 `data` 传入不同的 `saveId`（如 `e.user_id`）是兼顾双框架并发安全的最佳实践！
:::

## 四、进阶渲染方式：分片长图与底层调用

### 4.1 直接使用 `puppeteer` 兼容层（支持长图分片） <Badge text="双框架通用" type="tip" vertical="middle" />

当需要渲染很长的列表（例如 100 条排行记录）防止单张图片过高被压缩模糊时，可以使用 `puppeteer.screenshots()` 分页截取多张图片：

```js
import puppeteer from "../../lib/puppeteer/puppeteer.js"

const imgs = await puppeteer.screenshots("my-plugin/rank", {
  tplFile: "./plugins/my-plugin/resources/rank/index.html",
  pluResPath: `${process.cwd()}/plugins/my-plugin/resources/`,
  saveId: String(e.user_id),
  multiPageHeight: 4000, // 每张分片的最大高度（像素）
  list: rankData,
})

if (Array.isArray(imgs) && imgs.length) {
  for (const img of imgs) {
    await e.reply(img)
  }
}
```

### 4.2 直接调用渲染器拿到原始 `Buffer` <Badge text="双框架通用" type="tip" vertical="middle" />

如果你不想被包装成 `segment.image`，而是要拿到图片原始 `Buffer` 保存到磁盘或通过 `Bot.fileToUrl()` 暴露：

```js
import RendererLoader from "../../lib/renderer/loader.js"

const renderer = RendererLoader.getRenderer() // 默认读取配置的后端（如 puppeteer / shotium）
const buffer = await renderer.render("my-plugin/card", {
  tplFile: "./plugins/my-plugin/resources/card/index.html",
  saveId: "card",
  title: "原始 Buffer",
})
```

::: info TRSS-Yunzai 与 Miao-Yunzai 渲染细节差异
- **Miao-Yunzai** 的 `runtime.render()` 会自动附加 `pageGotoParams: { waitUntil: "networkidle2" }`（等待网络空闲），若你的模板里引用了访问很慢的外链图片/字体，会导致渲染极慢甚至超时；**强烈建议所有样式、字体与图标资源本地化放入 `resources/`！**
- **TRSS-Yunzai** 除了默认的 `puppeteer` 渲染器外，还支持 `shotium` 等其他渲染后端；编写标准 HTML/CSS（尽量减少重度依赖特定浏览器私密特性的黑魔法）能获得最佳兼容性。
:::

## 五、高效调试模板的秘诀：`dev` 模式 <Badge text="双框架通用" type="tip" vertical="middle" />

写 CSS 样式时，每次改一点间距都要去 QQ 里发命令触发截图太慢了！推荐这套丝滑调试流：

1. 用开发模式启动 Yunzai：`pnpm dev`（即 `node . dev`）。
2. 触发一次你的渲染命令，框架会自动把本次编译后的临时 HTML 保存到 `temp/html/<插件名>/<路径>/<saveId>.html`，并把渲染 JSON 数据保存到 `temp/ViewData/<插件名>/`。
3. 直接用浏览器打开 `temp/html/.../*.html`，利用 Chrome DevTools 实时调好 CSS 后，复制回 `resources/` 即可！
4. 此外，修改 `resources/` 里的 HTML 模板文件后，`Renderer` 内置的 `chokidar` 会自动清除模板缓存，**无需重启 Yunzai 就能直接生效**！
