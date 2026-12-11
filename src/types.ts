/** 单条动态 */
export interface Post {
  /** 唯一标识，用于锚点 #p-xxx；省略则用索引 */
  id?: string;
  /** 发布时间，ISO 8601 带时区，如 "2026-11-27T10:00:00+08:00" */
  time: string;
  /**
   * 正文。直接粘贴 HTML 片段（从编辑器/排版工具复制）会被白名单清洗后输出，
   * 内联样式与 class 会剥离，样式统一由 public/styles.css 的 .post-body 决定。
   * 不含标签的纯文本会按空行分段、单换行转 <br>。
   */
  text: string;
  /** 标签 */
  tags?: string[];
  /** 图片地址，相对于站点根，如 "/images/a.jpg" */
  images?: string[];
  /** 链接卡片 */
  link?: LinkCard;
  /** 置顶 */
  pinned?: boolean;
  /** 覆盖站点默认署名 */
  author?: string;
}

export interface LinkCard {
  url: string;
  title?: string;
  desc?: string;
}

/** 站点信息 */
export interface Site {
  title: string;
  description: string;
  /** 动态默认署名 */
  author: string;
  /** 头像路径 */
  avatar: string;
  /** IANA 时区，用于格式化时间 */
  timezone: string;
  /** 部署域名，RSS 链接依赖它 */
  domain: string;
}

/** wrangler.toml 中声明的绑定 */
export interface Env {
  /** Workers Static Assets，用于提供 public/ 下的图片等文件 */
  ASSETS: Fetcher;
}

/** 页面骨架里 data-slot 支持的占位名 */
export type SlotName = "count" | "tagCount" | "since" | "total";
