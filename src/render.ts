/**
 * 渲染层：把 src/data/posts.ts 的数据渲染成 HTML 片段，注入 public/index.html 的骨架。
 * 页面骨架（顶栏 / 横幅 / 页脚 / 样式）仍然在 public/index.html 与 public/styles.css 里手写维护。
 *
 * 注入点约定（见 public/index.html）：
 *   <!--${FEED}-->        -> 动态列表
 *   data-slot="count"     -> 动态条数
 *   data-slot="tagCount"  -> 去重后的标签数
 *   data-slot="since"     -> 起始年份
 *   data-slot="total"     -> 页脚条数
 */
import { posts as defaultPosts } from "./data/posts";
import { site } from "./data/site";
import type { LinkCard, Post, SlotName } from "./types";

const escapeHtml = (s: unknown): string =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

interface FormattedDate {
  display: string;
  datetime: string;
  year: string;
}

/** "2026-11-27T10:00:00+08:00" -> { display: "11-27 10:00", year: "2026" } */
function formatDate(iso: string, timezone: string): FormattedDate {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { display: "", datetime: "", year: "" };

  const parts: Record<string, string> = {};
  for (const p of new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d)) {
    parts[p.type] = p.value;
  }

  return {
    display: `${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`,
    datetime: iso,
    year: parts.year,
  };
}

/** 富文本里允许保留的标签（语义标签，样式交给 .post-body 的 CSS） */
const ALLOWED_TAGS = new Set([
  "p", "br", "hr", "div", "span", "strong", "b", "em", "i", "u", "s", "del", "ins",
  "mark", "small", "sub", "sup", "code", "pre", "blockquote", "q", "cite",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "ul", "ol", "li", "dl", "dt", "dd",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col",
  "a", "img", "figure", "figcaption", "input",
]);

/** 整段丢弃（连同内容）的标签 */
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|noscript|template|svg|canvas)\b[\s\S]*?<\/\1\s*>/gi;

/** 允许的属性白名单 */
const ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(["href", "title", "target", "rel"]),
  img: new Set(["src", "alt", "title", "width", "height"]),
  input: new Set(["type", "checked", "disabled"]),
  td: new Set(["colspan", "rowspan", "align"]),
  th: new Set(["colspan", "rowspan", "align"]),
  ol: new Set(["start"]),
};

/**
 * 清洗从排版工具（Md2All / 公众号助手 / Notion 等）复制来的 HTML：
 *   1. 整段删除 script/style/iframe 等危险或体积巨大的标签
 *   2. 剥掉所有内联 style 与 class，避免覆盖站点配色与深色模式
 *   3. 只保留白名单标签与属性，其余标签降级为纯文本
 *   4. 链接统一 target=_blank rel=noopener，javascript: 协议直接去掉
 * 目的不是完美还原原排版，而是安全地保住结构（标题/列表/表格/加粗/图片）。
 */
function sanitizeHtml(raw: string): string {
  // 原稿里 <figure> 外的孤立 <br> 常用来控制图片间距，保留后会与 CSS 的
  // figure 间距叠加产生大片空白，这里先去掉紧邻 figure 的换行标签。
  const withoutDangerous = raw
    .replace(DROP_WITH_CONTENT, "")
    .replace(/<br\s*\/?>\s*(?=<figure)/gi, "")
    .replace(/(<\/figure>)\s*<br\s*\/?>/gi, "$1");

  return withoutDangerous.replace(
    /<\/?([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^<>]*?)?)\/?>/g,
    (_match, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return "";

      // 闭合标签
      if (_match.startsWith("</")) return `</${tag}>`;

      const allowed = ALLOWED_ATTRS[tag] ?? new Set<string>();
      const attrs: string[] = [];

      for (const attrMatch of rawAttrs.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
        const name = attrMatch[1].toLowerCase();
        const value = attrMatch[3] ?? attrMatch[4] ?? attrMatch[5] ?? "";
        if (!allowed.has(name)) continue;
        if (name.startsWith("on")) continue;

        if (name === "href" || name === "src") {
          const v = value.trim();
          if (/^\s*javascript:/i.test(v) || /^\s*data:/i.test(v.replace(/^data:image\//i, ""))) continue;
        }
        attrs.push(`${name}="${escapeHtml(value)}"`);
      }

      if (tag === "a" && attrs.some((a) => a.startsWith("href="))) {
        if (!attrs.some((a) => a.startsWith("target="))) attrs.push('target="_blank"');
        if (!attrs.some((a) => a.startsWith("rel="))) attrs.push('rel="noopener noreferrer"');
      }
      if (tag === "img") {
        // 正文里的图片不需要 alt 文字，去掉避免出现破图提示
        const kept = attrs.filter((a) => !a.startsWith("alt="));
        attrs.length = 0;
        attrs.push(...kept);
        if (!attrs.some((a) => a.startsWith("loading="))) attrs.push('loading="lazy"');
      }

      const selfClosing = tag === "br" || tag === "hr" || tag === "img";
      return `<${tag}${attrs.length ? " " + attrs.join(" ") : ""}${selfClosing ? " /" : ""}>`;
    },
  );
}

/**
 * 把图片包成可点击链接：点图片打开原图。
 * 已经包在 <a> 里的不再处理（保留作者自己的链接）。
 */
function linkImages(html: string): string {
  // <figure> 内的裸 <img>
  const withFigure = html.replace(
    /<figure([^>]*)>\s*(<img\b[^>]*\/?>)/gi,
    (_m, attrs: string, img: string) => {
      const src = img.match(/\bsrc\s*=\s*"([^"]*)"/i)?.[1] ?? "";
      if (!src) return _m;
      return `<figure${attrs}><a href="${src}" target="_blank" rel="noopener noreferrer">${img}</a>`;
    },
  );

  // 散落的裸 <img>（不在 figure 也不在 a 中）
  return withFigure.replace(/(?<!<a[^>]{0,200}>)(<img\b[^>]*?\/?>)(?!<\/a>)/gi, (img) => {
    if (/^<a\b/i.test(img)) return img;
    const src = img.match(/\bsrc\s*=\s*"([^"]*)"/i)?.[1] ?? "";
    if (!src) return img;
    return `<a href="${src}" target="_blank" rel="noopener noreferrer">${img}</a>`;
  });
}

/** 匹配一张图：可选的 <a> 包裹 + <figure>/<img> */
const IMG_BLOCK = /<figure[^>]*>\s*(?:<a\b[^>]*>\s*)?<img\b[^>]*\/?>\s*(?:<\/a>\s*)?(?:<figcaption[^>]*>[\s\S]*?<\/figcaption>\s*)?<\/figure>|<a\b[^>]*>\s*<img\b[^>]*\/?>\s*<\/a>|<img\b[^>]*\/?>/gi;

/**
 * 把连续的图片包进 .image-grid，实现一行两张。
 * 单张图片保持原样（不包 grid），由 CSS 按满宽展示。
 */
function groupImages(html: string): string {
  return html.replace(new RegExp(`(?:\\s*(?:<br\\s*/?>)?\\s*(?:${IMG_BLOCK.source})\\s*(?:<br\\s*/?>)?\\s*)+`, "gi"), (chunk) => {
    const images = chunk.match(IMG_BLOCK) ?? [];
    if (images.length < 2) return chunk;

    const cells = images
      .map((img) => {
        const figureMatch = img.match(/<figure[^>]*>([\s\S]*?)<\/figure>/i);
        const inner = figureMatch ? figureMatch[1].trim() : img;
        return `<figure>${inner}</figure>`;
      })
      .join("");

    return `<div class="image-grid">${cells}</div>`;
  });
}

/**
 * 正文渲染：统一按 HTML 处理。
 * 从 Typora / Obsidian / 语雀 / 排版工具复制来的富文本，经 sanitizeHtml 清洗后输出；
 * 内联样式与 class 会被剥离，样式统一由 public/styles.css 的 .post-body 决定。
 *
 * 手写的段落也可以：不在块级标签内的文本按空行分段、单换行转 <br>，
 * 其中出现的行内标签（a/strong/code 等）原样保留，不会把整段转义掉。
 */
const BLOCK_TAG = /^\s*<(p|div|ul|ol|li|table|thead|tbody|tr|th|td|blockquote|pre|h[1-6]|figure|figcaption|hr)\b/i;

function renderPlainBlock(text: string): string {
  const inline = sanitizeHtml(text).trim().replace(/\n/g, "<br />");
  const escaped = inline
    .split(/(<[^>]+>)/g)
    .map((seg) => (seg.startsWith("<") ? seg : escapeHtml(seg)))
    .join("");
  return `<p>${escaped}</p>`;
}

function renderText(text: string): string {
  const raw = text.trim();

  // 整篇已经是块级 HTML（编辑器/排版工具导出的片段），直接清洗
  if (BLOCK_TAG.test(raw)) {
    return groupImages(linkImages(sanitizeHtml(raw).trim())).split("\n").join("\n              ");
  }

  return groupImages(
    linkImages(
      raw
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map(renderPlainBlock)
        .join(""),
    ),
  )
    .split("\n")
    .join("\n              ");
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** images 字段：渲染成可点击的图片，两张以上自动进入 image-grid */
function renderImages(images: string[]): string {
  if (images.length === 0) return "";
  const cells = images
    .map(
      (src) =>
        `<a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer">
                <img src="${escapeHtml(src)}" loading="lazy" />
              </a>`,
    )
    .join("\n              ");

  if (images.length === 1) return cells;
  return `<div class="image-grid">
              ${cells}
            </div>`;
}

function renderLinkCard(link?: LinkCard): string {
  if (!link?.url) return "";
  const desc = link.desc
    ? `
                <span class="link-desc">${escapeHtml(link.desc)}</span>`
    : "";
  return `<a
              class="link-card"
              href="${escapeHtml(link.url)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span class="link-icon" aria-hidden="true">↗</span>
              <span class="link-text">
                <span class="link-host">${escapeHtml(hostOf(link.url))}</span>
                <span class="link-title">${escapeHtml(link.title || link.url)}</span>${desc}
              </span>
            </a>`;
}

function renderPost(post: Post, index: number, tz: string, fallbackAuthor: string): string {
  const date = formatDate(post.time, tz);
  const tags = (post.tags ?? []).filter(Boolean);
  const images = (post.images ?? []).filter(Boolean);
  const id = post.id ?? `post-${index}`;

  const pin = post.pinned
    ? `
              <span class="pill pill-pin">置顶</span>`
    : "";

  const tagList =
    tags.length > 0
      ? `
            <footer class="post-foot">
              ${tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join("\n              ")}
            </footer>`
      : "";

  return `<article class="post card${post.pinned ? " pinned" : ""}" id="p-${escapeHtml(id)}">
          <div class="post-rail" aria-hidden="true">
            <span class="dot"></span>
          </div>
          <div class="post-main">
            <header class="post-head">
              <div class="post-meta">
                <strong class="post-author">${escapeHtml(post.author || fallbackAuthor)}</strong>
                <time datetime="${escapeHtml(date.datetime)}">${escapeHtml(date.display)}</time>
              </div>${pin}
            </header>
            <div class="post-body">
              ${renderText(post.text)}
            </div>
            ${renderImages(images)}
            ${renderLinkCard(post.link)}
            ${tagList}
          </div>
        </article>`;
}

function renderFeedHtml(list: Post[], tz: string, author: string): string {
  const head = (count: number) => `<div class="feed-head">
          <h2>最新动态</h2>
          <span class="feed-count">${count} 条</span>
        </div>`;

  if (list.length === 0) {
    return `${head(0)}
        <p class="empty">还没有动态。</p>`;
  }

  const items = list.map((p, i) => renderPost(p, i, tz, author)).join("\n\n        ");
  return `${head(list.length)}

        ${items}`;
}

/** 置顶优先，再按时间倒序 */
export function sortPosts(list: Post[]): Post[] {
  return [...list].sort((a, b) => {
    if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
    return new Date(b.time).getTime() - new Date(a.time).getTime();
  });
}

/** 定位 data-slot="name" 的起始标签，把标签内容整体替换掉 */
function applySlot(html: string, name: SlotName, value: string): string {
  const marker = `data-slot="${name}"`;
  const start = html.indexOf(marker);
  if (start === -1) return html;

  const tagStart = html.lastIndexOf("<", start);
  const openEnd = html.indexOf(">", start) + 1;
  const match = html.slice(tagStart + 1).match(/^[a-zA-Z0-9]+/);
  if (!match) return html;

  const closeTag = `</${match[0]}>`;
  const end = html.indexOf(closeTag, openEnd);
  if (end === -1) return html;

  return html.slice(0, openEnd) + value + html.slice(end);
}

/** 用数据替换骨架里的占位 */
export function renderPage(template: string, list: Post[] = defaultPosts): string {
  const tz = site.timezone;
  const sorted = sortPosts(list);

  const tagCount = new Set(sorted.flatMap((p) => p.tags ?? []).filter(Boolean)).size;

  const years = sorted
    .map((p) => Number(formatDate(p.time, tz).year))
    .filter((y) => Number.isFinite(y) && y > 0);
  const since = years.length > 0 ? Math.min(...years) : null;

  let html = template.replace("<!--${FEED}-->", renderFeedHtml(sorted, tz, site.author));
  html = applySlot(html, "count", String(sorted.length));
  html = applySlot(html, "tagCount", String(tagCount));
  html = applySlot(html, "since", since ? String(since) : "—");
  html = applySlot(html, "total", `共 ${sorted.length} 条`);

  return html;
}

/* ---------------- RSS ---------------- */

export function renderFeed(list: Post[] = defaultPosts): string {
  const items = sortPosts(list)
    .slice(0, 20)
    .map((p, i) => {
      const link = `https://${site.domain}/#p-${p.id ?? `post-${i}`}`;
      const plain = p.text.replace(/\s+/g, " ").trim();
      const title = plain.slice(0, 40) + (plain.length > 40 ? "…" : "");
      const lines = [
        "    <item>",
        `      <title>${escapeHtml(title || "动态")}</title>`,
        `      <link>${escapeHtml(link)}</link>`,
        `      <guid isPermaLink="false">${escapeHtml(link)}</guid>`,
        `      <pubDate>${new Date(p.time).toUTCString()}</pubDate>`,
        `      <description>${escapeHtml(renderText(p.text))}</description>`,
      ];
      if (p.tags && p.tags.length > 0) {
        lines.push(`      <category>${escapeHtml(p.tags.join(","))}</category>`);
      }
      lines.push("    </item>");
      return lines.join("\n");
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(site.title)}</title>
    <link>https://${escapeHtml(site.domain)}/</link>
    <atom:link href="https://${escapeHtml(site.domain)}/feed.xml" rel="self" type="application/rss+xml" />
    <description>${escapeHtml(site.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}
