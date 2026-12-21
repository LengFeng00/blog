# 冷风手记

[首页](https://kanbllab.cn/) · [关于我](https://kanbllab.cn/about.html) · [写作后台](https://kanbllab.cn/admin/)

## 日常写作

在 Windows 双击 Start-Blog.cmd，浏览器会打开本机写作后台。使用时保留命令窗口，用完后关掉窗口即可。需要 Node.js 22.13 或更高版本、GitHub CLI 和有本仓库写权限的 GitHub 登录。首次使用会自动安装尚未安装的依赖。

1. 点「写文章」或「编辑」。填写标题、分类、标签和日期，系统会生成文章地址。日期仅用于展示和排序，点击发布就会提交，不提供定时发布。
2. 写 Markdown，或点「导入 MD」选择已有文件。用「上传封面」更换封面，正文图片可粘贴、拖入或点插图按钮添加。支持 PNG、JPEG、WebP，每张原图不超过 20 MB。图片会缩放并转 WebP，图中有小字时请核对清晰度。导入外部 Markdown 后请重新插入本地图片。
3. 草稿自动保存在当前浏览器的 IndexedDB。本机版和网页版的草稿箱相互独立。清理浏览器数据前请先「导出」。有新图片时导出的是包含图片的 JSON 草稿包，使用导入按钮恢复。无新图片时文章导出为 Markdown，个人介绍导出为 JSON。
4. 点击「发布」核对公开内容，然后确认。系统会把正文、引用的新图片、页面、搜索和订阅源提交到 GitHub。等 [Pages 部署](https://github.com/LengFeng00/blog/actions)完成后刷新博客。多端编辑时先按列表上的同步按钮。发生版本冲突时先导出，移除本机旧草稿，重新打开最新版本并手动合并。
5. 在「个人介绍」更新公开署名、首页简介和介绍正文。站名固定为冷风手记。

## 登录和公开范围

导入 Markdown 时，正文中的公开 HTTPS 图床链接可以直接预览并原样发布，无需重新插入。标准写法 `![说明](https://example.org/a.png)` 和带转义的 `![说明]\(https\://example.org/a.png)` 均可使用。图床图片由读者的浏览器直接加载，不复制到仓库。请使用长期可访问、允许外链的地址，勿在公开文章里放含私密凭证的 URL。电脑上的本地图片仍需上传。

本机服务仅监听 127.0.0.1:38721，使用本机 GitHub CLI。网页版编辑界面公开，写入需要授权。在线发布时在 GitHub 创建细粒度令牌，只选 LengFeng00/blog，授予 Contents 读写权限并设置较短有效期。仅在自己的 HTTPS 后台发布确认框输入。令牌不会保存在草稿中。不要在不可信的电脑上输入令牌。

这是公开仓库。发布的所有文件和历史提交均可见，请勿上传凭据、私人资料或未公开的研究数据。删除本机草稿不影响线上文章。编辑器不提供删除线上历史的功能。

## 维护

后台直接提交到 GitHub，启动本机后台时会读取远端内容。若要手动修改本地仓库，先确保工作区干净并执行 `git pull --ff-only`。通过 `npm ci` 安装锁定依赖，运行 `npm run build` 生成 docs 内容并打包后台，运行 `node --test` 检查发布逻辑。提交时同时包含源文件与构建结果。GitHub Pages 从 main 的 docs 目录发布。

- posts 目录中的 Markdown 首行为 JSON 元数据。profile.json 保存个人介绍，docs/assets 保存 WebP 插画。Markdown 不执行原始 HTML。
- studio/generate.cjs 为本地构建与编辑器共用的页面生成器。studio/publish.cjs 将变更放入一次提交，禁止强制覆盖。studio/local.cjs 负责本机授权，studio/editor.js 负责界面。
- 首页画册和公开项目可在 `studio/generate.cjs` 的 `slides` 和 `projects` 中调整。前台样式和交互分别在 `docs/assets/journal.css` 与 `docs/assets/journal.js`。插画头像为虚构形象。Figtree 字体许可见 `docs/assets/OFL.txt`。
- GitHub 贡献图显示截至标注日期的 90 天或 365 天累计贡献，来自公开个人主页的日历快照。写文章不会刷新快照。需要更新时，在仓库根目录执行 `npm run refresh-activity`（需要 curl），检查输出后提交并推送 `docs/assets/calendar.js`。无须令牌或重新构建。
- docs/admin/library.json 仅包含已发布内容，不要手动编辑。网站域名为 kanbllab.cn。首页与初始封面为 AI 插画。
