import type { Site } from "../types";

/**
 * 站点信息。改这里即可更新署名、时区、域名。
 * 注意：public/index.html 的 <title> / og 标签是手写的，改站名时记得一并更新。
 */
export const site: Site = {
  title: "打铁铺的別云剑",
  description: "一些想法、读到的东西和做的小玩意。",
  author: "打铁铺的別云剑",
  avatar: "/avatar.jpg",
  timezone: "Asia/Shanghai",
  domain: "ijk.cardm.top",
};

export default site;
