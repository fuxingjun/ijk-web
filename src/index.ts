import indexHtml from "../public/index.html";
import { posts } from "./data/posts";
import { renderFeed, renderPage } from "./render";
import type { Env } from "./types";

// Worker 只接管两个动态路由：/ （注入 posts 后渲染）和 /feed.xml。
// 其余请求（styles.css、图片等）全部交给 Workers Static Assets 托管 public/ 目录。
// 注意：wrangler.toml 里的 run_worker_first = true 必须保留，
// 否则 public/index.html 会被 Static Assets 直接命中，Worker 收不到 "/" 请求。

const HTML_HEADERS: HeadersInit = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "public, max-age=0, must-revalidate",
};

const FEED_HEADERS: HeadersInit = {
  "content-type": "application/rss+xml; charset=utf-8",
  "cache-control": "public, max-age=600",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { allow: "GET, HEAD" },
      });
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(renderPage(indexHtml, posts), { headers: HTML_HEADERS });
    }

    if (url.pathname === "/feed.xml") {
      return new Response(renderFeed(posts), { headers: FEED_HEADERS });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
