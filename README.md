# Haiyong Blog Theme · 海拥博客主题

用 Markdown 写作，生成可直接托管的静态博客。首页采用三栏布局，正文页沿用两侧栏，长文滚动时侧栏末端停在视口内。手机上自动切换为单栏。支持全文搜索、文章日历、标签归档、代码复制、深浅色与九张山湖壁纸。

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

标题和日期必填。`pinned: true` 会将文章置顶。二级和三级标题自动生成目录。所有文章会进入公开搜索索引，草稿和私密资料请另存。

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

评论按最新在前排列。正文页按 `id` 和 `parentId` 把回复放在原评论下。可提供站内 `replyUrl` 指向自己的回复表单。头像使用站内 `avatar` 路径。只发布公开字段，勿把邮箱、IP 或密钥放进静态文件。

### 首页与正文

构建时输出导航、图标、个人卡片、分类筛选、文章封面和摘要。首屏和交互筛选共用 `theme/render.js`。在 `site.json` 中修改 `footerLinks` 定义页脚纯文字链接，每项为 `["站名", "网址"]`。没有配置访问统计时，页脚显示文章数和标签数。

### 动态日历

`activityPath` 可指向同站的 `/activity/feed.json`。把下面的数组保存至 `public/activity/feed.json` 或通过自己的定时任务更新这个地址。

```json
[
  {"kind":"game","date":"2027-01-01","title":"小游戏","url":"https://example.org/play/"},
  {"kind":"3d","date":"2027-01-01","title":"三维作品","url":"https://example.org/work/"}
]
```

请使用可信来源和 HTTPS 作品地址。页面把数据与博客文章按日期合并、按网址去重，同日交替显示，侧栏取前五条。日历默认当月，点击日期筛选，点击月份标题回到本月。页面可见时每 15 分钟重新读取一次。抓取失败时保留上次成功的结果，首次失败时只显示文章。

### 天气与隐私

点击天气卡片的城市名，可从 12 个常用城市中直接选择，也可按省份筛选，或输入中文、拼音、首字母搜索 3,577 个城市和区县。重名地点会显示所属地区。手动选择保存在当前浏览器，首页和文章页共用。

在 `site.json` 中配置天气。

| 字段 | 默认值 | 用法 |
| --- | --- | --- |
| `weatherCity` | `"合肥"` | 填写城市表中的名称或字符串 ID。遇到重名时建议使用 ID，例如 `"101010300"` 对应北京市朝阳区。 |
| `autoWeather` | `false` | 默认仅在选择城市或点击查询后获取天气。改为 `true` 可在打开页面时查询。 |
| `geoPath` | `""` | 可选的同源 IP 定位接口路径，例如 `"/api/geo.php"`。留空时显示“恢复默认”，纯静态站点可直接使用。 |

定位接口可返回 `{"city":"上海"}`，也可提供城市中心坐标，如 `{"city":"上海","lat":31.23,"lon":121.47}`。手选城市优先。点击“自动定位”会清除手选记录，定位失败时使用默认城市。查询预报会向 Open-Meteo 发送所选地点的经纬度。

[城市表](theme/assets/weather-cities.json)根据[和风天气地区列表](https://github.com/qwd/LocationList)的 `China-City-List v202506200` 整理，补充了拼音和首字母索引。完整列表仅在打开选择器或需要匹配非常用地名时从本站加载，搜索在浏览器内完成。

所有数据源均可留空。仓库不包含正式站的统计 ID、IP 定位服务、自动采集任务、评论写入接口、访客记录或个人素材。海浪声由浏览器实时合成。

## 许可与致谢

主题代码和示例插画采用 [MIT](LICENSE)。设计参考 [Firefly](https://github.com/CuteLeaf/Firefly) 和 [Hyde Blog](https://seasir.top/)。感谢 [Lucide 图标](theme/assets/Lucide-LICENSE.txt) 和 [Nunito 字体](theme/assets/Nunito-LICENSE.txt)，第三方资源沿用各自许可。
