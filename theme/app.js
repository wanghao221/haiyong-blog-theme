const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const { posts, icons, site, meta: previewMeta } = hai,
  host = "",
  innerPage = document.body.classList.contains("inner-page");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const I = (k, size = 18) =>
  '<svg aria-hidden="true" class="ico ' +
  k +
  '" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
  icons[k] +
  "</svg>";
$$("[data-i]").forEach((x) => (x.outerHTML = I(x.dataset.i)));
const num = (n) => Number(n).toLocaleString("en-US"),
  pad = (x) => String(x).padStart(2, "0");
const day = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const categories = new Map();
posts.forEach((p) => p.tags.forEach((t) => categories.set(t, (categories.get(t) || 0) + 1)));
const tags = [...categories].sort((a, b) => b[1] - a[1]);
const btn = (act, label, icon) =>
  '<button data-act="' + esc(act) + '">' + (icon ? I(icon) : "") + label + "</button>";
const link = (url, text, icon) =>
  '<a href="' +
  esc((innerPage || location.pathname.startsWith("/page/")) && url.startsWith("#") ? "/" + url : url) +
  '">' +
  (icon ? I(icon) : "") +
  text +
  "</a>";
const menu = [
  ["主页", "House", "#top"],
  [
    "文章",
    "BookText",
    [
      ["全部文章", "#feed", "BookOpen"],
      ["归档", "/archives/", "Archive"],
      ["标签分类", "/tags/", "Tags"],
      ["随机一篇", "@random", "Shuffle"],
    ],
  ],
  [
    "动态",
    "Zap",
    [
      ["最新动态", "#news", "Zap"],
      ["文章日历", "#post-calendar", "Calendar"],
      ["站点统计", "#stats", "ChartNoAxesCombined"],
    ],
  ],
  ["关于", "User", "/about/"],
  ["收藏夹", "Link2", "/links/"],
];
$("#menus").innerHTML = menu
  .map(([t, i, items]) =>
    typeof items == "string"
      ? link(items, t, i)
      : '<div class="menu"><button aria-expanded="false">' +
        I(i) +
        t +
        I("ChevronDown", 14) +
        '</button><div class="drop glass">' +
        items.map(([t, u, i]) => (u.startsWith("@") ? btn(u.slice(1), t, i) : link(u, t, i))).join("") +
        "</div></div>",
  )
  .join("");
const doodle = (icon = "Send") => '<div class="art">' + I(icon, 125) + I("Sparkles", 23) + "</div>";
const card = (title, body, id = "", icon = "") =>
  '<section class="panel block" ' +
  (id ? 'id="' + id + '"' : "") +
  ">" +
  (title ? "<h2>" + title + "</h2>" : "") +
  (icon ? doodle(icon) : "") +
  body +
  "</section>";
const tiny = (t, value, i) =>
  "<div><small>" + I(i, 15) + t + "</small><strong>" + num(value) + "</strong></div>";
const social = site.social;
const ocean = () =>
  '<div class="player"><img src="/assets/lake.svg" alt=""><div>海岸漫步<small>海浪 · 自然白噪音</small></div><button class="sound" data-act="sound" title="播放海浪声">' +
  I("Play") +
  '</button></div><label class="volume">' +
  I("Volume2", 16) +
  '<input type="range" id="volume" min="0" max="100" value="35" aria-label="音量"></label>';
const start = new Date(site.since + "T00:00:00+08:00");
$("#left").innerHTML =
  '<section class="panel profile"><div class="profile-bg"></div><img class="avatar" src="/assets/avatar.svg" alt=""><h2>' +
  esc(site.author) +
  "</h2><p>" +
  esc(site.bio) +
  '</p><div class="profile-links">' +
  social
    .map(([i, u, t]) =>
      link(u, '<span title="' + esc(t) + '" aria-label="' + esc(t) + '">' + I(i, 20) + "</span>"),
    )
    .join("") +
  '</div><div class="numbers">' +
  tiny("文章", posts.length, "BookOpen") +
  tiny("标签", tags.length, "Tags") +
  tiny("总字数", previewMeta.words, "Pencil") +
  "</div></section>" +
  card(
    "公告",
    "<p>" +
      esc(site.notice) +
      '</p><div class="line"><a class="soft" href="' +
      host +
      '/about/">了解更多</a>' +
      '<button data-act="dismiss" aria-label="收起公告">' +
      I("X") +
      "</button>" +
      "</div>",
    "notice",
    "MessageCircle",
  ) +
  card("听海", ocean(), "audio") +
  statsPanel() +
  card("", '<div id="calendar"></div>', "progress", "Clock") +
  card(
    "热门标签",
    '<div class="taglist">' +
      tags
        .filter(([, n]) => n >= site.minTagCount)
        .map(([t, n]) => btn("tag:" + t, esc(t) + " <small>" + n + "</small>"))
        .join("") +
      "</div>",
    "tagbox",
  );
$("#right").innerHTML =
  '<section class="panel clock"><div id="now"></div><img id="landscape" alt="山湖风光"></section>' +
  card(
    "最新动态",
    posts
      .slice(0, 3)
      .map((p, i) =>
        link(
          p.url,
          '<div class="when">' +
            I("Clock", 14) +
            p.date +
            (!p.pinned ? "" : "<span>" + I("Pin", 12) + "置顶</span>") +
            "</div><p>" +
            esc(p.title) +
            "</p>",
        ),
      )
      .join("") + btn("archive", "更多动态", "ListFilter"),
    "news",
    "Send",
  ) +
  card(
    "天气预报",
    '<div class="line"><label>' +
      I("MapPin", 16) +
      '<select id="city" aria-label="城市">' +
      ["合肥", "上海", "杭州", "北京", "深圳", "广州", "成都", "南京", "武汉", "重庆"]
        .map((t) => "<option>" + t + "</option>")
        .join("") +
      "</select></label>" +
      btn("weather", "查询", "RefreshCw") +
      '</div><div id="forecast" aria-live="polite"></div>',
    "weather",
  ) +
  (innerPage ? "" : card("", "", "post-calendar", "Clock")) +
  infoPanel();
if (!innerPage) initPostCalendar();
initFooter();
initOptionalWidgets();
function clock() {
  const d = new Date(),
    h = d.getHours(),
    m = d.getMonth(),
    date = d.getDate(),
    y = d.getFullYear(),
    wd = d.getDay() || 7;
  const [greet, icon, pic] =
    h < 6
      ? ["夜深了，早点休息", "Moon", "night"]
      : h < 11
        ? ["早上好，新的一天！", "Sunrise", "morning"]
        : h < 14
          ? ["中午好，歇一会儿", "Sun", "lake"]
          : h < 18
            ? ["下午好，来杯咖啡", "CloudSun", "ridge"]
            : h < 20
              ? ["晚上好，放松一下！", "Sunset", "lake2"]
              : ["晚上好，放松一下！", "Moon", "night"];
  $("#now").innerHTML =
    '<div class="line">' +
    greet +
    I(icon, 22) +
    '</div><div class="time">' +
    pad(h) +
    " : " +
    pad(d.getMinutes()) +
    "<span>" +
    d.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase() +
    "<br>" +
    pad(date) +
    " / " +
    pad(m + 1) +
    "</span></div>";
  $("#landscape").src = "/assets/" + pic + ".svg";
  const total = (month, dd = 0) => new Date(y, month, dd).getDate(),
    left = (Date.UTC(y, 11, 31) - Date.UTC(y, m, date)) / 86400000;
  const days = Math.round((Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 86400000);
  const holidays = {
    "1-1": "元旦快乐",
    "5-1": "劳动节快乐",
    "6-1": "儿童节快乐",
    "10-1": "国庆快乐",
    "12-25": "圣诞快乐",
    "12-31": "跨年夜快乐",
  };
  $("#calendar").innerHTML =
    "<strong>" +
    y +
    "年" +
    (m + 1) +
    "月" +
    date +
    "日 周" +
    "一二三四五六日"[wd - 1] +
    "</strong>" +
    [
      ["本年", days, left],
      ["本月", total(m + 1), total(m + 1) - date],
      ["本周", 7, 7 - wd],
      ["今日", 24, 24 - h],
    ]
      .map(([label, n, r]) => {
        const pct = ((100 * (n - r)) / n).toFixed(1);
        return (
          '<div class="progress"><b>' +
          pct +
          "%</b><div>" +
          label +
          "还剩 " +
          r +
          (n === 24 ? " 小时" : " 天") +
          '<div class="track"><div style="width:' +
          pct +
          '%"></div></div></div></div>'
        );
      })
      .join("") +
    '<div class="today"><small>今天是</small>' +
    (holidays[m + 1 + "-" + date] || "写博客的第 " + (Math.floor((d - start) / 86400000) + 1) + " 天") +
    "<small>" +
    day(d) +
    "</small></div>";
}
clock();
updateUptime();
setInterval(updateUptime, 1000);
setInterval(clock, 30000);
let page = Number(location.pathname.match(/^\/page\/(\d+)/)?.[1]) || 1,
  tag = "",
  size = site.pageSize;
function draw(scroll = false) {
  const all = posts.filter((p) => !tag || p.tags.includes(tag)),
    pages = Math.ceil(all.length / size);
  const popular = tags.slice(0, 4).map(([name]) => name);
  if (tag) {
    if (popular.includes(tag)) popular.splice(popular.indexOf(tag), 1);
    popular.unshift(tag);
    popular.splice(4);
  }
  $("#filters").innerHTML =
    btn("tag:", '<span class="sr">全部文章</span>', "House") +
    btn("archive", "归档 <small>" + posts.length + "</small>") +
    btn("tags", "标签 <small>" + tags.length + "</small>") +
    "<em></em>" +
    popular.map((t) => btn("tag:" + t, esc(t) + " <small>" + categories.get(t) + "</small>")).join("") +
    btn("tags", "更多" + I("ChevronRight", 15));
  $$("#filters button").forEach((b) => b.classList.toggle("active", b.dataset.act === "tag:" + tag));
  $("#posts").innerHTML = all
    .slice((page - 1) * size, page * size)
    .map(
      (p, j) =>
        '<article class="panel post">' +
        doodle(["MessageCircle", "Send", "BookOpen", "Gamepad2"][j % 4]) +
        '<a href="' +
        esc(host + p.url) +
        '"><div class="cover"><img ' +
        (j > 1 ? 'loading="lazy"' : "") +
        ' src="' +
        esc(p.img) +
        '" alt=""></div><div class="copy"><h2>' +
        esc(p.title) +
        '</h2><div class="postmeta">' +
        (p.pinned ? "<span>" + I("Pin", 16) + "置顶</span>" : "") +
        "<b>" +
        I("Calendar", 16) +
        "</b>" +
        esc(p.date) +
        (p.tags.length ? "<b>" + I("BookText", 16) + "</b>" + esc(p.tags[0]) : "") +
        "</div><p>" +
        esc(p.summary) +
        '</p></div></a><div class="chips">' +
        p.tags
          .slice(0, 3)
          .map((t) => btn("tag:" + t, "#" + esc(t)))
          .join("") +
        "</div></article>",
    )
    .join("");
  $("#pager").innerHTML =
    (page > 1 ? btn("page:" + (page - 1), "‹") : "") +
    Array.from({ length: pages }, (_, k) => k + 1)
      .map((n) =>
        n === page
          ? "<b>" + n + "</b>"
          : n === 1 || n === pages || Math.abs(n - page) < 2
            ? btn("page:" + n, n)
            : Math.abs(n - page) == 2
              ? "…"
              : "",
      )
      .join("") +
    (page < pages ? btn("page:" + (page + 1), "›") : "");
  if (scroll) $("#feed").scrollIntoView();
}
if (!innerPage) {
  const initialTag = new URLSearchParams(location.search).get("tag");
  if (categories.has(initialTag)) {
    page = 1;
    tag = initialTag;
  }
  draw();
}
