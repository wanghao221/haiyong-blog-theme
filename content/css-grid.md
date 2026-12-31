---
title: 网格布局的一个小技巧
date: 2026-12-10
tags: [前端, 设计]
cover: /assets/lake.svg
summary: 让卡片随容器宽度自动换行，在窄屏上也不需要手写一长串断点。
---

## 让浏览器计算列数

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1rem;
}
```

## 窄屏处理

当容器宽度不足 16rem 时，内层的 min 会把最小列宽降到容器宽度，从而避免横向滚动。
