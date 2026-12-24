---
title: 部署常见问题（FAQ）
icon: circle-question
order: 8
tag:
  - FAQ
  - 排错
  - 部署
  - 常见问题
---

首次安装或运维 Yunzai-Bot 时遇到报错别慌！这里整理了新手最常碰到的 **10 大典型部署问题**，按症状展开即可找到对应解法。

::: details 1. 启动 TRSS-Yunzai 后没有弹出 QQ 登录框，是不是卡住了？
**不是卡住了，这是完全正常的！**

TRSS-Yunzai 采用「应用端与协议端解耦」架构，本身不会内置弹窗让你输 QQ 密码。看到控制台出现 `[标准输入] 已连接` 或 `ws://localhost:2536/...` 时就说明已经成功启动：
- 你可以直接在终端里输入 `#帮助` 回车进行交互；
- 如需接入 QQ 等平台，请按 [TRSS-Yunzai 接入指南](../trss/login.md) 配置 NapCatQQ / LLOneBot / 官方适配器连接过来。
:::

::: details 2. 启动后部分插件或锅巴插件加载超时、无响应？
先检查你的 Node.js 版本：
```bash
node -v
```
- **不要使用 Node.js `v22.x`**（社区已知存在导致部分插件与锅巴加载超时的问题）。
- 建议升级至 **Node.js v24 LTS**（最低不低于 `v23.11`），换完版本后重新运行 `pnpm install -P`。
:::

::: details 3. 报错 Redis 连接失败（ECONNREFUSED 127.0.0.1:6379）
**原因**：本地 Valkey / Redis 服务还没有启动，或密码/端口与配置不匹配。

**解决**：
- **Linux**：检查并启动服务：
  ```bash
  sudo systemctl enable --now valkey-server
  # 若安装的是传统 redis：sudo systemctl enable --now redis-server
  ```
- **Windows**：双击 Redis-Windows 目录中的 `start.bat` 启动，或者在 TRSS-Yunzai 的 `config/config/redis.yaml` 中将 `path` 填写为 `redis-server.exe` 的完整路径，让框架自动拉起。
- 若 Redis 设置了密码，同步填写到 `config/config/redis.yaml` 的 `password` 字段中。
:::

::: details 4. 渲染图片报错（找不到 Chromium / 缺少共享库 / 图片中文全是方块「口口口」）
按具体报错现象对症处理：
1. **提示找不到 Chromium / Chrome**：确认已安装浏览器；如果系统装了 Chrome/Edge 但框架没自动识别，打开 `renderers/puppeteer/config.yaml` 手动设置 `chromiumPath` 为浏览器可执行文件的绝对路径。
2. **Linux 提示缺少 `.so` 共享库（如 `libnss3.so`、`libgbm.so`）**：直接用系统包管理器安装一次 `chromium`（如 `sudo apt install -y chromium`），包管理器会自动补齐全部底层图形动态库。
3. **截出来的图片中文全是方块乱码**：Linux 精简镜像默认没有中文字体，安装思源黑体与 Emoji 字体后重启即可：
   ```bash
   sudo apt install -y fonts-noto-cjk fonts-noto-color-emoji
   ```
:::

::: details 5. 外部协议端（NapCat / LLOneBot / Docker 跨容器）连不上 TRSS 的 2536 端口？
**高频原因（新版 TRSS 安全策略）**：
新版 TRSS-Yunzai 默认开启了回环访问保护——**未配置 `server.auth` 时，HTTP / WebSocket 仅允许本机 `localhost` / `127.0.0.1` 直连**！

如果协议端运行在 **另一台机器、局域网其他设备、Docker 独立容器，或经过了 Nginx 反向代理**：
1. 打开 `config/config/server.yaml`，取消 `auth` 注释并设置一个强随机 Token：
   ```yaml
   auth:
     Authorization: Bearer your_strong_secret_token
   ```
2. 在协议端（如 NapCat / LLOneBot）的反向 WebSocket 配置中填入相同的 `AccessToken`，并确保防火墙/安全组已放行 `2536` 端口。
:::

::: details 6. 执行 git clone 或 pnpm install 特别慢、连接超时（ETIMEDOUT / TLS error）？
- **Git 克隆慢**：优先使用 [安装项目](./install.md) 中提供的国内镜像源（`git.trss.me` / Gitee / GitCode）。
- **pnpm 下载依赖慢**：切换国内 npm 镜像源后重试：
  ```bash
  pnpm config set registry https://registry.npmmirror.com
  pnpm install -P
  ```
:::

::: details 7. 启动报错 Cannot find package 'xxx'（插件缺少依赖）
- 如果是**插件包**缺少依赖：在 **Yunzai 根目录** 运行 `pnpm install -P`。
- 如果是 **`plugins/example/` 下的单 JS 插件** 缺少依赖：进入 `plugins/example` 目录执行 `pnpm init`（仅首次）再执行 `pnpm add <包名>`，切勿在 Yunzai 根目录加 `-w`！
:::

::: details 8. 执行 `#更新` 时提示存在本地冲突、无法拉取代码？
这通常是因为你之前修改过 `config/default_config/`、根目录 `package.json` 或框架核心源码。
- 先备份好你在 `config/config/` 和 `data/` 下的个人配置与数据；
- 如确认没有自己要保留的源码修改，可直接发送 **`#强制更新`**（或在终端执行 `git reset --hard && git pull`）恢复干净状态。
:::

::: details 9. Miao-Yunzai 登录提示错误码 45、237 或「签名 API 异常」？
- **错误码 45 / 签名 API 异常**：当前填写的 ICQQ 签名服务已失效或协议版本不匹配，需要更换可用的签名 API。
- **错误码 237**：短时间内登录或验证过于频繁触发风控，请暂停尝试并等待一段时间后再试。
- **长期更省心的替代方案**：建议改用 **TRSS-Yunzai + OneBot v11（如 NapCatQQ / LLOneBot）** 或官方 QQBot，彻底告别折腾 ICQQ 签名服务！
:::

::: details 10. 如何迁移整个 Yunzai 到新电脑或新服务器？
只要做好以下三步，就能无痛迁移全部配置与数据：
1. 在新机器装好基础环境（Node.js / Valkey / Chromium / Git / pnpm）并重新克隆 Yunzai 与你安装过的插件包；
2. 将旧机器的 **`config/`** 与 **`data/`** 目录完整打包拷贝到新机器的 Yunzai 根目录覆盖；
3. 如旧机器 Redis 中保存了重要积分或绑定数据，导出旧 Redis 的 `dump.rdb` 文件放到新 Redis 数据目录并重启 Redis 服务即可！
:::

## 还没解决你的问题？寻求帮助

如果以上常见方案没能覆盖你遇到的报错，欢迎通过以下渠道向社区求助：

- **页面底部评论区**：直接拉到当前页面最下方评论区留言（支持 GitHub 账号登录回复）。
- **在 GitHub 开一个讨论**：前往 **[YunzaiDocs/Yunzai-Docs Discussions](https://github.com/YunzaiDocs/Yunzai-Docs/discussions)** 新建讨论，贴出完整报错更直观。
- **加入交流群**：**[点击加入 QQ 交流群](https://qm.qq.com/q/HTNoKwqB68)**（群号：**`964193559`**）。

::: tip 提高求助解决效率的小建议
提问时尽量说明清楚：**① 操作系统（Windows / Linux 等）与 Node.js 版本；② 使用的是 TRSS-Yunzai 还是 Miao-Yunzai；③ 从 `logs/` 目录截取的完整报错内容（注意打码密码、Token 等敏感信息）**。
:::
