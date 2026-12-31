---
title: 从这里开始，写下第一篇文章
date: 2026-12-24
tags: [博客, 入门]
cover: /assets/morning.svg
summary: 换掉站名和头像，在 content 目录创建一个 Markdown 文件，几分钟就能搭起自己的博客。
pinned: true
---

## 创建文章

在 `content/` 新建 `hello-world.md`，把下面的内容保存进去。

```markdown
---
title: 你好，世界
date: 2026-12-24
tags: [日常, 记录]
---

今天有了自己的博客。
```

## 生成页面

运行 `npm run build`，打开生成的 `/post/hello-world.html`。本地预览已经启动时，重新构建后刷新即可。

## 自定义

在 `site.json` 中修改作者和副标题。文章默认使用山湖插画，也可以在头信息里指定自己的封面。
