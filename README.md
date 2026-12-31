# Haiyong Blog Theme · 海拥博客主题

用 Markdown 写作，生成可直接托管的静态博客。首页采用三栏布局，手机上自动切换为单栏。支持全文搜索、文章日历、标签归档、代码复制、深浅色与九张山湖壁纸。

[在线博客（定制版）](https://blog.haiyong.site/) · [默认主题预览](docs/home.png) · [文章页预览](docs/article.png) · [手机预览](docs/mobile.png) · [MIT 许可证](LICENSE)

[![海拥博客线上首页，展示定制壁纸、三栏布局和文章卡片](docs/haiyong-blog.jpg)](https://blog.haiyong.site/)

上图为海拥博客正式站截图。开源版使用示例文章和原创山湖壁纸，截图中的定制图片不随主题分发。

## 本地运行

安装 Node.js 20 或更高版本，在终端运行以下命令。

```sh
git clone https://github.com/wanghao221/haiyong-blog-theme.git
cd haiyong-blog-theme
npm ci
npm start
```

打开 [本地预览](http://127.0.0.1:4173/)。编辑内容后，在另一个终端运行 `npm run build` 并刷新页面。`npm test` 会重新构建并检查文章、索引、分页和 SEO 标签。

## 写第一篇文章

在 `content/` 下创建 `first-post.md`，使用字母、数字、短横线或下划线命名。文件名决定网址，例如 `/post/first-post.html`。

```markdown
---
title: 我的第一篇笔记
date: 2026-12-24
tags: [笔记, 前端]
summary: 今天用一张卡片试了三种布局。
cover: /assets/lake.svg
pinned: false
---

## 第一次尝试

从最小的例子开始。
```

标题和日期必填。第一个标签用于统计分类，`pinned: true` 会将文章置顶。二级和三级标题自动生成目录。所有文章会进入公开搜索索引，草稿和私密资料请另存。

## 改成自己的博客

| 文件或配置 | 用途 |
| --- | --- |
| `site.json` 的 `url` | 填写正式站根地址，如 `https://blog.example.org`，末尾不加斜杠 |
| `title`、`siteName`、`seoTitle` | 分别控制横幅、内页标题后缀和首页浏览器标题 |
| `description`、`keywords` | 首页描述与关键词。文章页使用摘要和标签，自动生成 canonical 和 Open Graph |
| `author`、`bio`、`since`、`notice`、`mottos` | 作者、简介、建站日期、公告和轮播文案 |
| `pageSize`、`minTagCount` | 每页文章数量和热门标签的最低文章数 |
| `social`、`collections` | 社交入口和可搜索的收藏夹。可用图标见 `icons.json` |
| `about.md` | 关于页正文 |
| `theme/assets/` | 替换 `avatar.svg` 和壁纸。其他图片可放在 `public/images/`，通过 `/images/文件名` 引用 |
| `theme/` | 页面模板、样式和交互脚本 |

## 发布

执行 `npm run build`，将 `dist/` 的内容部署到域名根目录。每次构建都会清空上次生成的 `dist/`，请在源文件中修改内容。构建同时生成 `rss.xml`、`sitemap.xml` 和 `search.json`。当前使用根路径链接，部署到仓库名子目录前需调整资源路径。

## 可选数据

默认展示文章数、标签数和总字数。下列选项留空时不发起请求。可以在 `site.json` 填写自己的同源 JSON 路径，例如 `/traffic.json`，也可以在 `public/` 下放同名文件。示例数据如下。

**`trafficPath`** 用于侧栏和页脚。

```json
{"today_uv": 8, "today_pv": 19, "site_uv": 150, "site_pv": 260}
```

**`commentsPath`** 用于最新评论。`path` 对应已有文章，头像可省略，默认使用昵称首字。

```json
{"items":[{"path":"/post/hello.html","nick":"读者","content":"你好！"}]}
```

这两个组件仅读取公开数据。仓库不包含线上博客的计数服务、评论写入接口、访客记录和私人素材。天气组件在手动查询时访问 Open-Meteo。海浪声由浏览器实时合成。

## 许可与致谢

主题代码和示例插画采用 [MIT](LICENSE)。设计参考 [Firefly](https://github.com/CuteLeaf/Firefly) 和 [Hyde Blog](https://seasir.top/)。感谢 [Lucide 图标](theme/assets/Lucide-LICENSE.txt) 和 [Nunito 字体](theme/assets/Nunito-LICENSE.txt)，第三方资源沿用各自许可。
