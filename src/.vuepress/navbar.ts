import { navbar } from "vuepress-theme-hope";

export default navbar([
  "/",
  "/get-started/",
  {
    text: "插件开发",
    icon: "code",
    prefix: "/dev/",
    children: [
      { text: "开发总览", icon: "compass", link: "" },
      { text: "入门指南", icon: "rocket", link: "guide/" },
      { text: "规范与工程", icon: "folder-tree", link: "basics/" },
      { text: "核心功能", icon: "cubes", link: "core/" },
      { text: "进阶与生态", icon: "sliders", link: "advanced/" },
      { text: "兼容与参考", icon: "book-open", link: "reference/" },
    ],
  },
  {
    text: "事件信息",
    icon: "bolt",
    prefix: "/event/",
    children: [
      { text: "事件目录", icon: "list", link: "" },
      { text: "事件基类", icon: "cube", link: "base" },
      { text: "消息事件", icon: "comments", link: "message" },
      { text: "通知事件", icon: "bell", link: "notice" },
      { text: "请求事件", icon: "user-plus", link: "request" },
    ],
  },
  {
    text: "API 参考",
    icon: "book-bookmark",
    prefix: "/api/",
    children: [
      { text: "全局总览 (Globals)", icon: "globe", link: "" },
      { text: "Bot 与工具代理", icon: "robot", link: "bot" },
      { text: "Plugin / Segment / Handler", icon: "plug", link: "plugin-and-segment" },
      { text: "Runtime / 配置 / 存储", icon: "database", link: "runtime-and-storage" },
      { text: "锅巴与类型速查", icon: "file-code", link: "guoba-and-types" },
    ],
  },
  {
    text: "Yunzai版本",
    icon: "user-group",
    children: [
      {
        text: "Yunzai-Bot",
        link: "https://gitee.com/Le-niao/Yunzai-Bot",
      },
      {
        text: "Miao-Yunzai",
        link: "https://github.com/yoimiya-kokomi/Miao-Yunzai",
      },
      {
        text: "TRSS-Yunzai",
        link: "https://github.com/TimeRainStarSky/Yunzai",
      },
    ],
  },
  {
    text: "关于本站",
    icon: "circle-info",
    link: "/about",
  },
]);
