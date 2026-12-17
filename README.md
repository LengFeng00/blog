# 冷风手记

个人博客。首页、文章、归档、标签和 RSS 都是静态文件，搜索在访客的浏览器中完成。GitHub Pages 从 main 分支的 docs 目录发布。

## 发布文章

1. 使用 Node.js 22.13 或更高版本，在仓库根目录运行 `npm install`。
2. 在 posts 下复制一篇文章，使用小写英文字母、数字和连字符命名，例如 `notes-01.md`。第一行是 JSON 元数据，留一个空行后写 Markdown 正文。日期格式为 YYYY-MM-DD。
3. 封面使用 docs/assets 目录下的 WebP 文件。第一行的 image 只填文件名，不含后缀。已有 rice、desk 和 train 可选。
4. 运行 `npm run build` 后打开 docs/index.html 检查。提交文章、生成的 docs 文件和新封面，推送到 main 后等待 Pages 更新。

这是公开仓库，posts 中的所有 Markdown 都会发布。草稿请保存在仓库外。移除文章或更名时，也要移除 docs 下相应的旧 post-*.html 并重新构建。正文支持原始 HTML，只使用受信任的内容。

站名、首页简介和导航在 build.cjs 中。独立域名生效时，docs/CNAME 应只包含完整主机名，构建脚本会据此生成 RSS 链接。插画由 AI 生成，首批内容为建站时撰写的示例文章。
