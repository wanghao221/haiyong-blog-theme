import "./theme/render.js";
import { readFileSync, readdirSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import MarkdownIt from "markdown-it";
import { parse } from "yaml";
import assert from "node:assert/strict";

const read = (file) => readFileSync(file, "utf8");
const site = JSON.parse(read("site.json"));
const icons = JSON.parse(read("icons.json"));
const layout = read("theme/layout.html");
const md = new MarkdownIt({ html: false });
const escape = md.utils.escapeHtml;
const dateOK = (d) =>
  typeof d === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  !isNaN(Date.parse(d)) &&
  new Date(d).toISOString().startsWith(d);
const validUrl = (u) => typeof u === "string" && !/[\\\s]/.test(u) && /^(?:https?:\/\/[^/]|\/(?!\/))/.test(u);
assert(
  /^https?:\/\//.test(site.url) && new URL(site.url).origin === site.url,
  "site.url 需填写站点根地址，结尾不加斜杠",
);
assert(
  dateOK(site.since) && Number.isInteger(site.pageSize) && site.pageSize > 0,
  "请检查建站日期及分页设置",
);
assert(
  site.mottos.length && site.mottos.every((s) => typeof s === "string" && s.trim()),
  "请至少提供一条副标题",
);
for (const [icon, url] of site.social)
  assert(Object.hasOwn(icons, icon) && validUrl(url), "请检查社交图标和链接");
assert(Array.isArray(site.collections) && site.collections.length, "请至少配置一个收藏分类");
for (const path of [site.trafficPath, site.commentsPath, site.activityPath, site.geoPath])
  if (path) assert(path.startsWith("/") && validUrl(path), "可选数据源需为同站路径");
for (const group of site.collections)
  for (const item of group.items) assert(validUrl(item.url) && validUrl(item.cover), "请检查收藏链接和封面");

const footerLinks = site.footerLinks ?? [
  ["首页", "/"],
  ["归档", "/archives/"],
  ["关于", "/about/"],
];
for (const [label, url] of footerLinks) assert(typeof label === "string" && validUrl(url), "请检查页脚链接");
function render(markdown) {
  const tokens = md.parse(markdown, {});
  let index = 0;
  for (const token of tokens) if (token.type === "heading_open") token.attrSet("id", "section-" + ++index);
  return md.renderer.render(tokens, md.options, {});
}
function parsePost(file) {
  const slug = file.slice(0, -3);
  assert(/^[a-z0-9_-]+$/i.test(slug), "文件名请使用字母、数字、短横线或下划线 " + file);
  const match = read(join("content", file)).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  assert(match, "缺少 YAML 头信息 " + file);
  const { title, date, tags = [], cover = "/assets/haiyong.svg", summary, pinned = false } = parse(match[1]);
  assert(
    typeof title === "string" && title.trim() && dateOK(date) && validUrl(cover),
    file + " 标题、日期或封面无效",
  );
  assert(
    Array.isArray(tags) && tags.every((t) => typeof t === "string" && t.trim()),
    file + " 标签应为字符串数组",
  );
  const text = match[2].trim();
  const post = {
    title,
    date,
    tags: [...new Set(tags)],
    img: cover,
    summary: summary || text.replace(/[#*`>]/g, "").slice(0, 96),
    pinned: !!pinned,
    url: "/post/" + slug + ".html",
  };
  return { post, text };
}
const entries = readdirSync("content")
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map(parsePost);
assert(entries.length, "请在 content/ 中添加至少一篇文章");
entries.sort((a, b) => b.post.date.localeCompare(a.post.date));
const posts = entries.map((e) => e.post).sort((a, b) => Number(b.pinned) - Number(a.pinned));
const tags = [...new Set(posts.flatMap((p) => p.tags))];
const meta = {
  last: entries[0].post.date,
  built: new Date().toISOString(),
  categories: new Set(posts.map((p) => p.tags[0]).filter(Boolean)).size,
  words: entries.reduce((n, e) => n + e.text.replace(/\s/g, "").length, 0),
};
const out = "dist";
if (existsSync(out)) {
  assert(existsSync("dist/.haiyong-build"), "请先将已有的 dist 目录移走");
  rmSync(out, { recursive: true });
}
mkdirSync(out);
writeFileSync("dist/.haiyong-build", "generated");
cpSync("public", out, { recursive: true });
for (const file of readdirSync("theme"))
  if (file !== "layout.html") cpSync(join("theme", file), join(out, file), { recursive: true });
function write(path, data) {
  const file = join(out, path.endsWith("/") ? path + "index.html" : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}
const { collections, ...settings } = site;
// Only the shortcuts and configured default need to be present on first paint.
const { places } = JSON.parse(read("theme/assets/weather-cities.json"));
const lookup = (key) => places.find(([id, name]) => id === key || name === key);
const defaultPlace = lookup(site.weatherCity || "合肥");
assert(defaultPlace, "请检查 weatherCity 的地名或地区 ID");
const shortcuts = ["合肥", "上海", "北京", "广州", "深圳", "杭州", "成都", "武汉", "南京", "重庆", "西安", "长沙"];
const weather = { defaultPlace, shortcuts: shortcuts.map(lookup) };
write("data.js", "window.hai=" + JSON.stringify({ site: settings, posts, icons, meta, weather }));
write(
  "search.json",
  JSON.stringify(Object.fromEntries(entries.map(({ post, text }) => [post.url, text.toLowerCase()]))),
);
const pages = [];
function page(url, title, body = "", type = "") {
  const home = !body;
  const number = Number(url.match(/^\/page\/(\d+)/)?.[1] || 1);
  const post = posts.find((p) => p.url === url);
  const slice = posts.slice((number - 1) * site.pageSize, number * site.pageSize);
  const baseTitle = site.seoTitle || site.title;
  const brand = site.siteName || site.title;
  const pageTitle = home
    ? number === 1
      ? baseTitle
      : brand + " · 第 " + number + " 页"
    : title + " · " + brand;
  const desc =
    post?.summary ||
    (home
      ? number === 1
        ? site.description
        : pageTitle + "，收录" + slice.map((p) => p.title).join("、")
      : brand + "的" + title + "。" + site.description);
  const ui = globalThis.haiRender({ site, icons, posts, meta }, url !== "/");
  const staticCards = ui.cards(slice);
  const pagination = Array.from(
    { length: Math.ceil(posts.length / site.pageSize) },
    (_, i) => `<a href="${i ? "/page/" + (i + 1) + "/" : "/"}">${i + 1}</a>`,
  ).join(" ");
  const parts = {
    navigation: ui.navigation(),
    footerLinks: footerLinks.map(([text, url]) => ui.link(url, escape(text))).join(""),
    description: escape(desc.slice(0, 170)),
    keywords: escape([...new Set([...(post?.tags || []), ...(site.keywords || [])])].join(", ")),
    canonical: escape(site.url + url),
    ogType: post ? "article" : "website",
    image: escape(new URL(post?.img || "/assets/haiyong.svg", site.url).href),

    title: escape(pageTitle),
    author: escape(site.author),
    extra: home ? "" : '<script defer src="/pages.js"></script>',
    bodyClass: home ? "" : "inner-page " + type,
    hero: home
      ? `<div class="intro"><h1>${escape(site.title)}</h1><div id="motto">${escape(site.mottos[0])}</div><div class="social">${site.social.map(([icon, href, label], i) => `<a href="${escape(href)}" title="${escape(label)}" aria-label="${escape(label)}"><i data-i="${icon}"></i>${i ? "" : escape(label)}</a>`).join("")}</div></div><a href="#feed" class="down" aria-label="浏览文章"><i data-i="ChevronDown"></i></a>`
      : `<div class="page-head"><a href="/">${escape(site.title)}</a><h1>${escape(title)}</h1></div>`,
    main: home
      ? `<main id="feed"><aside id="left">${ui.profile()}</aside><section id="center" aria-label="博客文章"><div class="panel filters" id="filters">${ui.filters()}</div><div id="posts">${staticCards}</div><div id="pager">${pagination}</div></section><aside id="right"><section class="panel clock pending-clock" aria-hidden="true"></section></aside></main>`
      : post
        ? `<main id="feed" class="reading with-sidebars"><aside id="left">${ui.profile()}</aside><div id="center"><aside id="rail"></aside>${body}</div><aside id="right"><section class="panel clock pending-clock" aria-hidden="true"></section></aside></main>`
        : `<main id="feed" class="reading"><aside id="left" hidden></aside><div id="center">${body}</div><aside id="right" hidden></aside><aside id="rail"></aside></main>`,
  };
  write(
    url,
    layout
      .replace(/\{\{(\w+)\}\}/g, (_, k) => parts[k])
      .replace(/<i data-i="(\w+)"><\/i>/g, (_, key) => ui.I(key)),
  );
  pages.push(url);
}
page("/", site.title);
for (let i = 2; i <= Math.ceil(posts.length / site.pageSize); i++) page("/page/" + i + "/", site.title);
const chips = (ts) =>
  ts.map((t) => `<a href="/?tag=${encodeURIComponent(t)}#feed">#${escape(t)}</a>`).join("　");
const prose = (html) => `<article class="panel prose">${html}</article>`;
for (const { post, text } of entries) {
  page(post.url, post.title, prose(`<p><time>${post.date}</time>　${chips(post.tags)}</p>${render(text)}`));
}
page("/about/", "关于我", prose(render(read("about.md"))));
page("/tags/", "标签", prose(chips(tags)));
page(
  "/archives/",
  "文章归档",
  prose(entries.map(({ post: p }) => `<p>${p.date}　<a href="${p.url}">${escape(p.title)}</a></p>`).join("")),
);
const tabs = site.collections
  .map(
    (group, i) =>
      `<button aria-pressed="${i === 0}" aria-controls="chart-${i}">${escape(group.title)}</button>`,
  )
  .join("");
const groups = site.collections
  .map(
    (group, i) =>
      `<div id="chart-${i}" class="game-grid" ${i ? "hidden" : ""}>${group.items.map((item) => `<a class="game-tile" href="${escape(item.url)}" target="_blank" rel="noopener noreferrer"><span class="game-art"><img src="${escape(item.cover)}" loading="lazy" alt=""></span><strong>${escape(item.name)}</strong></a>`).join("")}</div>`,
  )
  .join("");
page(
  "/links/",
  "收藏夹",
  `<section class="panel game-board" data-unit="项"><div class="game-tools"><div role="group">${tabs}</div><small role="status"></small><label><input id="chart-search" type="search" placeholder="搜索当前分类" aria-label="搜索当前分类"></label></div>${groups}<div class="game-empty" hidden>没有匹配项 <button>清空搜索</button></div></section>`,
  "directory-page",
);
const xml = '<?xml version="1.0" encoding="UTF-8"?>';
write(
  "sitemap.xml",
  xml +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${site.url + p}</loc></url>`).join("")}</urlset>`,
);
write(
  "rss.xml",
  xml +
    `<rss version="2.0"><channel><title>${escape(site.title)}</title><link>${site.url}</link><description>${escape(site.bio)}</description>${entries
      .slice(0, 30)
      .map(
        ({ post: p }) =>
          `<item><title>${escape(p.title)}</title><link>${site.url + p.url}</link><guid>${site.url + p.url}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${escape(p.summary)}</description></item>`,
      )
      .join("")}</channel></rss>`,
);
console.log(`已构建 ${posts.length} 篇文章，${pages.length} 个页面 → dist/`);
