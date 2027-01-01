const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const { posts, icons, site, meta: previewMeta } = hai,
  host = "",
  innerPage = document.body.classList.contains("inner-page");
const { esc, I, num, pad, day, categories, tags, btn, link, doodle, tiny, profile, filters, cards } =
  haiRender(hai, location.pathname !== "/");
const showSidebars = !$("#right").hidden;
const card = (title, body, id = "", icon = "") =>
  '<section class="panel block" ' +
  (id ? 'id="' + id + '"' : "") +
  ">" +
  (title ? "<h2>" + title + "</h2>" : "") +
  (icon ? doodle(icon) : "") +
  body +
  "</section>";
const ocean = () =>
  '<div class="player"><img src="/assets/lake.svg" alt=""><div>海岸漫步<small>海浪 · 自然白噪音</small></div><button class="sound" data-act="sound" title="播放海浪声">' +
  I("Play") +
  '</button></div><label class="volume">' +
  I("Volume2", 16) +
  '<input type="range" id="volume" min="0" max="100" value="35" aria-label="音量"></label>';
const start = new Date(site.since + "T00:00:00+08:00");
$("#left").innerHTML =
  profile() +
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
const weatherCities = {
  合肥: [31.82, 117.23],
  上海: [31.23, 121.47],
  杭州: [30.27, 120.16],
  北京: [39.9, 116.4],
  深圳: [22.54, 114.06],
  广州: [23.13, 113.26],
  成都: [30.57, 104.07],
  南京: [32.06, 118.8],
  武汉: [30.59, 114.31],
  重庆: [29.56, 106.55],
};
const weatherPanel =
  '<div id="weather" role="region" aria-label="天气预报">' +
  '<div class="line"><label>' +
  I("MapPin", 16) +
  '<select id="city" aria-label="城市">' +
  Object.keys(weatherCities)
    .map((t) => "<option>" + t + "</option>")
    .join("") +
  "</select></label>" +
  '<button data-act="weather" title="刷新天气" aria-label="刷新天气">' +
  I("RefreshCw", 15) +
  "</button></div>" +
  '<div id="forecast" aria-live="polite"></div></div>';
const activityLabels = { blog: "博客", game: "游戏", "3d": "3D 作品" };
function mergeActivity(external) {
  const seen = new Set(),
    counts = new Map(),
    items = [];
  const all = posts.map((p) => ({ ...p, kind: "blog" })).concat(external);
  for (const item of all) {
    if (
      !item ||
      typeof item.title !== "string" ||
      !item.title.trim() ||
      typeof item.url !== "string" ||
      seen.has(item.url) ||
      !/^\d{4}-\d\d-\d\d$/.test(item.date) ||
      typeof item.date !== "string"
    )
      continue;
    const { url, kind, date } = item;
    if (new Date(date).toJSON()?.slice(0, 10) !== date) continue;
    if (kind !== "blog" && !/^https:\/\/[^\s\\]+$/.test(url)) continue;
    if (kind !== "blog") {
      try {
        new URL(url);
      } catch {
        continue;
      }
    }
    seen.add(url);
    const key = date + kind,
      rank = counts.get(key) || 0;
    counts.set(key, rank + 1);
    items.push({ ...item, rank });
  }
  // Interleave the sources within a date, retaining each site's own order.
  const order = { blog: 0, game: 1, "3d": 2 };
  return items.sort(
    (a, b) => b.date.localeCompare(a.date) || a.rank - b.rank || order[a.kind] - order[b.kind],
  );
}
let activities = mergeActivity([]),
  updateCalendar,
  lastFeed = "";
function activityHTML(limit) {
  return activities
    .slice(0, limit)
    .map(
      ({ url, title, date, kind }) =>
        '<a href="' +
        esc(url) +
        '"' +
        (kind === "blog" ? "" : ' target="_blank" rel="noopener noreferrer"') +
        ">" +
        '<div class="when">' +
        I("Clock", 14) +
        "<time>" +
        date +
        '</time><span class="activity-' +
        kind +
        '">' +
        activityLabels[kind] +
        "</span></div><p>" +
        esc(title) +
        "</p></a>",
    )
    .join("");
}
async function refreshActivity() {
  try {
    const res = await fetch(site.activityPath, {
      redirect: "error",
      cache: "no-cache",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return;
    const rows = await res.json();
    if (!Array.isArray(rows)) return;
    const signature = JSON.stringify(rows);
    if (signature === lastFeed) return;
    activities = mergeActivity(rows.filter((r) => r?.kind === "game" || r?.kind === "3d"));
    updateCalendar(activities);
    lastFeed = signature;
    const list = $("#news .activities");
    list.innerHTML = activityHTML(5);
    const more = $("#inside .activities");
    if (more) more.innerHTML = activityHTML(60);
  } catch {
    /* Keep the blog list or the last successful update. */
  }
}
$("#right").innerHTML =
  '<section class="panel clock"><div id="now"></div>' +
  weatherPanel +
  "</section>" +
  card(
    "最新动态",
    '<div class="activities">' + activityHTML(5) + "</div>" + btn("activity", "更多动态", "ListFilter"),
    "news",
    "Send",
  ) +
  (showSidebars ? card("", "", "post-calendar", "Clock") : "") +
  infoPanel();
if (showSidebars) {
  updateCalendar = initPostCalendar(activities);
  if (site.activityPath) {
    refreshActivity();
    setInterval(() => {
      if (!document.hidden) refreshActivity();
    }, 900000);
  }
}
initFooter();
initOptionalWidgets();
function clock() {
  const d = new Date(),
    h = d.getHours(),
    m = d.getMonth(),
    date = d.getDate(),
    y = d.getFullYear(),
    wd = d.getDay() || 7;
  const [greet, icon] =
    h < 6
      ? ["夜深了，早点休息", "Moon"]
      : h < 11
        ? ["早上好，新的一天！", "Sunrise"]
        : h < 14
          ? ["中午好，歇一会儿", "Sun"]
          : h < 18
            ? ["下午好，来杯咖啡", "CloudSun"]
            : ["晚上好，放松一下！", h < 20 ? "Sunset" : "Moon"];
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
  $("#filters").innerHTML = filters(tag);
  $$("#filters button").forEach((b) => b.classList.toggle("active", b.dataset.act === "tag:" + tag));
  $("#posts").innerHTML = cards(all.slice((page - 1) * size, page * size));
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
