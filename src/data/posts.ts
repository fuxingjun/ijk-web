import type { Post } from "../types";

/**
 * 动态数据源。新增一条动态：在数组里加一个对象，然后执行 npm run deploy。
 *
 * 字段（完整类型见 src/types.ts）：
 *   time     发布时间，ISO 格式带时区，如 "2026-11-27T10:00:00+08:00"
 *   text     正文，直接粘贴 HTML 片段（会清洗内联样式）或纯文本（按空行分段）
 *   tags     标签数组（可选）
 *   images   图片地址（可选）。图片放到 public/images/ 下，这里写 "/images/xxx.jpg"
 *   link     链接卡片（可选）{ url, title, desc }
 *   pinned   是否置顶（可选）
 *   author   覆盖默认署名（可选）
 */
export const posts: Post[] = [
  // {
  //   id: "heihu-jiaju-mini-cnc-fixture",
  //   text: "https://www.jlc-jdgf.com/machine-detail/633466676527116290"
  // },
  {
    id: "jlc-cnc-fixture",
    time: "2026-12-11T11:45:00+08:00",
    text: `<div class="output_wrapper" id="output_wrapper_id" style="font-size: 16px; color: rgb(62, 62, 62); line-height: 1.6; word-spacing: 0px; letter-spacing: 0px; font-family: 'Helvetica Neue', Helvetica, 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;">
    <p style="font-size: inherit; color: inherit; line-height: inherit; padding: 0px; margin: 1.5em 0px;">前段时间看到一个烙铁架的模型，挺有意思，可以使用嘉立创的免费CNC实现，既然免费，那就立马入手了<br><a href="https://www.jlc-jdgf.com/machine-detail/633466676527116290" style="font-size: inherit; line-height: inherit; margin: 0px; padding: 0px; text-decoration: none; color: rgb(30, 107, 184); overflow-wrap: break-word;">模型链接</a><br></p>
    <figure style="font-size: inherit; color: inherit; line-height: inherit; margin: 0px; padding: 0px;"><img src="https://kvault.cardm.top/file/AgACAgUAAyEFAATiIIFWAAM1axuR9yQngH5XCy_FKJfGeOS63tQAAsoXaxvE1eBUoD5QIPHPnGUBAAMCAAN5AAM9BA.jpg" title="图1" style="font-size: inherit; color: inherit; line-height: inherit; padding: 0px; display: block; margin: 0px auto; max-width: 100%; width: 100px;"></figure><br>
    <figure style="font-size: inherit; color: inherit; line-height: inherit; margin: 0px; padding: 0px; width: 100px;"><img src="https://kvault.cardm.top/file/AgACAgUAAyEFAATiIIFWAAM2axuR9zpVTg4wYLLoThtU1uDzar0AAssXaxvE1eBUQdqzHDJjEjoBAAMCAAN5AAM9BA.jpg" title="图2" style="font-size: inherit; color: inherit; line-height: inherit; padding: 0px; display: block; margin: 0px auto; max-width: 100%;"></figure>
    </div>`,
    tags: ["CNC", "嘉立创", "烙铁架", "DIY"],
  },
  {
    id: "heihu-jiaju-mini-cnc-fixture",
    time: "2026-11-27T11:45:00+08:00",
    text: `别人开源了个「黑虎家具 mini」的模型，我照着它的物料列表，加上嘉立创的免费 CNC，做了一个夹具。

原模型地址：<a href="https://makerworld.com.cn/zh/models/2841697-hei-hu-jia-ju-mini#profileId-3318893">makerworld.com.cn</a>

<strong>补充</strong>：嘉立创 CNC 正在做免费／特价打样，新人通过下面的邀请链接参加，可以领 20 元运费券，非标零件加工低至 0 元。想试 CNC 的可以走这个链接：<a href="https://www.jlc-cnc.com/ac/ACUHiDI0/CPt20Vn9">jlc-cnc.com</a>`,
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
