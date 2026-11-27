import type { Post } from "../types";

/**
 * 动态数据源。新增一条动态：在数组里加一个对象，然后执行 npm run deploy。
 *
 * 字段（完整类型见 src/types.ts）：
 *   time     发布时间，ISO 格式带时区，如 "2026-11-27T10:00:00+08:00"
 *   text     正文。支持轻量 Markdown：**粗体**、*斜体*、`代码`、自动识别 http 链接
 *   tags     标签数组（可选）
 *   images   图片地址（可选）。图片放到 public/images/ 下，这里写 "/images/xxx.jpg"
 *   link     链接卡片（可选）{ url, title, desc }
 *   pinned   是否置顶（可选）
 *   author   覆盖默认署名（可选）
 */
export const posts: Post[] = [
  {
    id: "heihu-jiaju-mini-cnc-fixture",
    time: "2026-11-27T11:45:00+08:00",
    text: "别人开源了个「黑虎家具 mini」的模型，我照着它的物料列表，加上嘉立创的免费 CNC，做了一个夹具。\n\n原模型地址：https://makerworld.com.cn/zh/models/2841697-hei-hu-jia-ju-mini#profileId-3318893\n\n**补充**：嘉立创 CNC 正在做免费／特价打样，新人通过下面的邀请链接参加，可以领 20 元运费券，非标零件加工低至 0 元。想试 CNC 的可以走这个链接：\n\nhttps://www.jlc-cnc.com/ac/ACUHiDI0/CPt20Vn9",
    tags: ["CNC", "嘉立创", "夹具", "DIY"],
  },
  // {
  //   id: "hello-world",
  //   time: "2026-11-27T10:00:00+08:00",
  //   text: "站点上线了。\n\n这里会随手记录一些想法、读到的东西和做的小玩意。\n\n发布方式很简单：改 `src/data/posts.ts`，然后 `npm run deploy`。",
  //   tags: ["日常"],
  //   pinned: true,
  // },
  // {
  //   id: "sample-link",
  //   time: "2026-11-26T21:30:00+08:00",
  //   text: "Cloudflare Workers 的静态资源托管现在和 Worker 脚本是同一个部署单元，省掉了一个 Pages 项目。",
  //   tags: ["Cloudflare"],
  //   link: {
  //     url: "https://developers.cloudflare.com/workers/static-assets/",
  //     title: "Static Assets · Cloudflare Workers docs",
  //     desc: "Upload static files with your Worker script and serve them from the edge.",
  //   },
  // },
  // {
  //   id: "sample-markdown",
  //   time: "2026-11-25T09:12:00+08:00",
  //   text: "写一点格式演示：**加粗**、*斜体*、`inline code`，还有链接 https://example.com 会被自动识别。",
  //   tags: ["想法", "笔记"],
  // },
];

export default posts;
