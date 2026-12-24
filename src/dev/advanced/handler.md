---
title: Handler 跨插件协作
icon: plug
order: 3
tag:
  - Handler
  - 跨插件协作
  - 解耦
---

当两个插件需要互相配合（例如：插件 A 负责查询游戏数据，插件 B 想提供「过验证码」或「自定义数据源」能力给插件 A 调用），如果直接在代码里 `import` 对方插件的内部文件，一旦对方未安装或目录重构就会直接崩溃。

**Handler 系统**（`lib/plugins/handler.js`）正是 Yunzai 提供的松耦合**跨插件事件钩子与服务注册机制**。

## 一、工作原理

```mermaid
sequenceDiagram
    participant P1 as 提供者 A (priority: 100)
    participant P2 as 提供者 B (priority: 500)
    participant H as Handler 调度中心
    participant C as 调用者插件

    P1->>H: 注册 key = "mys.req.validate"
    P2->>H: 注册 key = "mys.req.validate"

    C->>H: 1. 检查 e.runtime.handler.has(key)
    H-->>C: true
    C->>H: 2. 调用 e.runtime.handler.call(key, e, args)
    H->>P1: 按优先级先调用提供者 A
    P1-->>H: 调用 reject("暂不处理") -> 继续尝试下一个
    H->>P2: 顺延调用提供者 B
    P2-->>H: 正常返回结果 (未 reject)
    H-->>C: 返回提供者 B 的结果并结束调用
```

## 二、注册一个 Handler <Badge text="双框架通用" type="tip" vertical="middle" />

在插件类的 `super()` 中传入 `namespace`（命名空间，用于热更新/卸载时精准清理自己的处理器）与 `handler` 数组：

```js
import plugin from "../../lib/plugins/plugin.js"

export class CaptchaProviderPlugin extends plugin {
  constructor() {
    super({
      name: "验证码服务提供者",
      dsc: "为其他插件提供过验证码能力",
      priority: 500,
      namespace: "my-captcha-plugin", // 建议与插件名保持一致
      handler: [
        {
          key: "mys.req.validate", // 约定的 Handler 事件键名
          fn: "handleValidate",    // 本类中的处理方法名
          priority: 100,           // 数字越小越先被尝试（未填则继承插件 priority）
        },
      ],
    })
  }

  /**
   * Handler 处理方法签名：(e, args, reject)
   * @param e 当前事件对象
   * @param args 调用方传入的业务参数
   * @param reject 声明“当前处理器不处理/无法处理，请交给下一个 Handler”
   */
  async handleValidate(e, args, reject) {
    if (!args?.gt || !args?.challenge) {
      // 调用 reject() 不会阻断流程，而是通知框架继续尝试下一个低优先级的 Handler！
      return reject("参数不完整，交给下一个处理器")
    }

    logger.info(`[my-captcha-plugin] 正在处理验证请求：${args.gt}`)
    return {
      success: true,
      validate: "mock_validate_token",
    }
  }
}
```

## 三、调用已注册的 Handler <Badge text="存在差异" type="warning" vertical="middle" />

任意插件都可以通过 `e.runtime.handler` 检查并调用其他插件注册的 Handler：

```js
async function requestValidate(e, gt, challenge) {
  const key = "mys.req.validate"

  // ✅ 必须先用 has() 检查是否存在处理器！
  if (!e.runtime.handler.has(key)) {
    return null
  }

  const result = await e.runtime.handler.call(key, e, { gt, challenge })
  return result
}
```

## 四、双框架差异与三大必知陷阱 <Badge text="高危易坑" type="danger" vertical="middle" />

::: caution 使用 Handler 前务必避开以下三个源码级陷阱！

1. **陷阱一：Miao-Yunzai 中直接调用未注册的 `key` 会直接崩溃！**
   - **TRSS-Yunzai**（`lib/plugins/handler.js`）：`for (const obj of events[key] ?? [])` 做了空值保护，未注册时安全返回 `undefined`。
   - **Miao-Yunzai**（`lib/plugins/handler.js`）：`for (let obj of events[key])` **没有空值保护**！如果 `key` 没有任何插件注册，直接调 `call(key, ...)` 会抛出 **`TypeError: events[key] is not iterable`**！
   - **唯一安全写法**：**永远先判断 `if (e.runtime.handler.has(key))` 再调用 `call()`！**

2. **陷阱二：`e.runtime.handler.callAll()` 当前是空实现！**
   在 TRSS-Yunzai 与 Miao-Yunzai 的最新源码中，`Handler.callAll()` 的函数体都是被注释掉的空函数：
   ```js
   async callAll(key, e, args) {
     // 暂时屏蔽调用
     // return Handler.call(key, e, args, true)
   }
   ```
   **切勿依赖 `callAll()`**，调用它不会执行任何处理器，也不会返回任何值！

3. **陷阱三：正确理解 `reject()` 的语义**
   `reject(msg)` **不是** Promise 拒绝，也**不是**全局中止！它的真实含义是：**“我这个处理器放弃处理（没接住这个活），请继续按优先级尝试下一个注册了相同 `key` 的 Handler。”**
   相反，如果方法正常执行完毕且**没有调用 `reject()`**，框架就会认为该 `key` 已处理完成（打印 `[Handler][Done]`）并立刻把返回值交给调用方，不再调用后续 Handler。
:::

::: info 关于老旧文档提到的 TRSS `priority` 优先级 Bug
较早期版本的 TRSS-Yunzai 曾在 `loader.js` 中将 `priority` 误写为 `property`，该问题已在 TRSS-Yunzai 最新主线源码中修复（`priority: priority ?? plugin.priority`）。如果仍需兼容非常老旧的 TRSS 版本，建议不要把核心业务逻辑强绑定在多个 Handler 的细粒度优先级排序上。
:::
