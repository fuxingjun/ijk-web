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

/**
 * 轻量 Markdown：粗体、斜体、行内代码、自动链接、空行分段、单换行 <br>
 *
 * 自动链接不要求前面是空格，紧跟中文冒号、引号也能识别；
 * 全角标点（，。、；：！？）》」』）在任何位置都截断链接，
 * 英文标点与 HTML 实体只从尾部剥离并留在链接外。
 */
/** 一旦出现在 URL 中就截断的字符：空白、尖括号、全角标点 */
const URL_STOP = /[\s<，。、；：！？）】」』“”‘’]/;
/** 只从尾部剥离的字符 */
const URL_TRAILING = /[.,;:!?'"`)\]}>]+$/;

/** 把正文里的裸链接包成 <a>；先按全角标点切段，再从尾部剥掉英文标点/实体 */
function autolink(escaped: string): string {
  return escaped.replace(/https?:\/\/[^\s<]+/g, (match) => {
    const cut = match.search(URL_STOP);
    const head = cut === -1 ? match : match.slice(0, cut);
    const rest = cut === -1 ? "" : match.slice(cut);

    // 先剥离尾部 HTML 实体（保留分号，整体移到链接外），再剥离英文标点
    const entity = head.match(/(?:&(?:quot|amp|lt|gt|#39);)+$/);
    let core = entity ? head.slice(0, -entity[0].length) : head;
    const cut2 = core.replace(URL_TRAILING, "");
    const url = cut2;
    const tail = head.slice(url.length) + rest;

    if (url.length <= "https://".length) return match;
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>${tail}`;
  });
}

function renderText(text: string): string {
  const inline = autolink(
    escapeHtml(text)
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>"),
  );

  return inline
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/\n/g, "<br />")}</p>`)
    .join("\n              ");
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function renderImages(images: string[]): string {
  if (images.length === 0) return "";
  const cells = images
    .map(
      (src) =>
        `<a class="image" href="${escapeHtml(src)}" target="_blank" rel="noopener">
                <img src="${escapeHtml(src)}" alt="" loading="lazy" />
              </a>`,
    )
    .join("\n              ");
  return `<div class="images count-${Math.min(images.length, 4)}">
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
