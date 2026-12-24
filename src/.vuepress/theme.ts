import { hopeTheme } from "vuepress-theme-hope";

import navbar from "./navbar.js";
import sidebar from "./sidebar.js";

export default hopeTheme({
  hostname: "https://Yunzai-Bot.com",

  author: {
    name: "YunzaiDocs",
    url: "https://github.com/YunzaiDocs",
  },

  logo: "/logo.png",

  fullscreen: true,

  repo: "YunzaiDocs/Yunzai-Docs",
  repoLabel: "GitHub",
  docsBranch: "master",

  docsDir: "src",

  breadcrumb: true,

  navbar,

  sidebar,

  copyright: "Copyright © 2025 Yunzai-Bot 文档",

  externalLinkIcon: false,

  contributors: "content",

  changelog: true,

  // footer: "页脚",

  displayFooter: true,

  // 加密配置
  // encrypt: {
  //   config: {
  //     "/demo/encrypt.html": {
  //       hint: "Password: 1234",
  //       password: "1234",
  //     },
  //   },
  // },

  metaLocales: {
    editLink: "在 GitHub 上编辑此页",
  },

  hotReload: true,

  markdown: {
    highlighter: {
      type: 'shiki',
      langs: ['ts', 'js'],
      notationDiff: true,
      notationErrorLevel: true,
      notationFocus: true,
      notationHighlight: true,
      twoslash: true
    },
    align: true,
    attrs: true,
    codeTabs: true,
    component: true,
    demo: true,
    figure: true,
    fileTree: true,
    gfm: true,
    imgLazyload: true,
    imgSize: true,
    include: true,
    mark: true,
    mermaid: true,
    plantuml: true,
    spoiler: true,
    stylize: [
      {
        matcher: "Recommended",
        replacer: ({ tag }) => {
          if (tag === "em")
            return {
              tag: "Badge",
              attrs: { type: "tip" },
              content: "Recommended",
            };
        },
      },
    ],
    sub: true,
    sup: true,
    tabs: true,
    tasklist: true,
    vPre: true
  },

  // 插件配置
  plugins: {
    git: {
      contributors: {
        info: [
          {
            username: "DenFengLai",
            name: "等风来",
            alias: "等风来"
          }
        ],
        avatar: true
      }
    },
    copyCode: {
      showInMobile: true
    },

    comment: {
      provider: 'Giscus',
      repo: 'YunzaiDocs/Yunzai-Docs',
      repoId: 'R_kgDOMb6Ehw',
      category: 'Announcements',
      categoryId: 'DIC_kwDOMb6Eh84DORqg'
    },

    components: {
      components: ["Badge", "VPCard", "VPBanner"],
    },

    icon: {
      prefix: "fa6-solid:",
    }
  },
});
