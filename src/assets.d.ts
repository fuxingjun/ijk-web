/**
 * wrangler 打包时支持 import 文本资源（text 规则），最终会被内联成字符串。
 * 这里为它们补上模块声明，让 tsc 能识别。
 */
declare module "*.html" {
  const content: string;
  export default content;
}

declare module "*.css" {
  const content: string;
  export default content;
}
