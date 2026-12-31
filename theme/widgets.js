function fact(icon, label, value) {
  return (
    '<div class="fact">' + I(icon, 17) + "<span>" + label + "</span><strong>" + value + "</strong></div>"
  );
}
function statsPanel() {
  const chart =
    '<svg class="chart" aria-hidden="true" viewBox="0 0 180 108"><defs><linearGradient id="curve" x2="1" y2="1"><stop stop-color="#768fbe"/><stop offset="1" stop-color="#ed8899"/></linearGradient></defs><g stroke="url(#curve)" fill="none" stroke-width="2.7" stroke-linecap="round"><path d="M9 93C43 51 47 72 69 36S115 50 138 60Q149 66 164 17"/><path stroke-dasharray="4 6" d="M9 93L26 70L44 91L69 36L91 95L116 44L135 95L164 17"/></g>' +
    [
      [9, 93],
      [44, 91],
      [69, 36],
      [91, 95],
      [135, 95],
      [164, 17],
    ]
      .map(
        ([x, y], i) =>
          '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + (i < 3 ? "#8e8fb6" : "#dd95b4") + '"/>',
      )
      .join("") +
    "</svg>";
  return card(
    "站点统计",
    fact("BookText", "文章", num(posts.length)) +
      fact("Folder", "分类", previewMeta.categories) +
      fact("Tags", "标签", tags.length) +
      fact("Pencil", "总字数", previewMeta.words) +
      fact("CalendarClock", "运行时长", '<span id="days"></span><small> 天</small>') +
      fact("ChartNoAxesCombined", "最后活动", '<time id="last" title="' + previewMeta.last + '"></time>') +
      chart,
    "stats",
  );
}
function infoPanel() {
  const meta = previewMeta;
  const tile = (icon, key, val) =>
    "<div>" + I(icon, 16) + "<small>" + key + "</small><strong>" + val + "</strong></div>";
  const built = new Date(meta.built).toLocaleString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Asia/Shanghai",
  });
  return card(
    "站点信息",
    fact("CodeXml", "站点架构", "静态博客") +
      fact("Leaf", "博客主题", "Haiyong") +
      '<div class="tiles build" id="buildInfo">' +
      tile("Palette", "界面主题", '<span id="skinName">原生</span>') +
      tile("Box", "构建工具", "Node.js") +
      tile("Calendar", "建站日期", site.since) +
      tile("Wrench", "构建时间", built) +
      "</div>" +
      '<button aria-controls="buildInfo" aria-expanded="true" id="foldBuild">' +
      I("ChevronDown", 16) +
      "<span>收起构建信息</span></button>",
    "info",
    "Laptop",
  );
}
function initPostCalendar() {
  const box = $("#post-calendar");
  box.setAttribute("aria-label", "文章日历");
  box.insertAdjacentHTML(
    "beforeend",
    `
  <div class="line month-nav">
   <button aria-label="上个月" data-step="-1">${I("ChevronRight", 17)}</button>
   <button class="month-title" title="回到本月" aria-live="polite"></button>
   <button aria-label="下个月" data-step="1">${I("ChevronRight", 17)}</button>
  </div>
  <div class="month-week">${Array.from("日一二三四五六", (d) => "<span>" + d + "</span>").join("")}</div>
  <div class="month-days"></div>
  <div class="month-heat" role="group" aria-label="全年发文分布"></div>
  <div class="month-posts" aria-live="polite"></div>`,
  );
  const title = box.querySelector(".month-title"),
    grid = box.querySelector(".month-days");
  const heat = box.querySelector(".month-heat"),
    list = box.querySelector(".month-posts");
  const byMonth = new Map();
  for (const post of [...posts].sort((a, b) => b.date.localeCompare(a.date))) {
    const key = post.date.slice(0, 7);
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key).push(post);
  }
  const latest = posts.length ? byMonth.keys().next().value : day(new Date()).slice(0, 7);
  let month = new Date(latest + "-01T00:00:00"),
    selected = "";
  function showPosts() {
    const entries = byMonth.get(day(month).slice(0, 7)) || [];
    const visible = selected ? entries.filter((p) => p.date === selected) : entries;
    list.innerHTML =
      visible
        .map(
          (p) =>
            '<a href="' +
            esc(p.url) +
            '" title="' +
            esc(p.title) +
            '"><span>' +
            esc(p.title) +
            '</span><time datetime="' +
            p.date +
            '">' +
            (month.getMonth() + 1) +
            "-" +
            Number(p.date.slice(8)) +
            "</time></a>",
        )
        .join("") || "<small>本月暂无文章</small>";
    list.scrollTop = 0;
    for (const b of grid.querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.dataset.date === selected));
  }
  function render() {
    selected = "";
    const y = month.getFullYear(),
      m = month.getMonth(),
      key = day(month).slice(0, 7),
      today = day(new Date());
    const entries = byMonth.get(key) || [];
    title.textContent = y + "年" + (m + 1) + "月";
    const days = new Date(y, m + 1, 0).getDate();
    grid.innerHTML = Array.from({ length: days }, (_, i) => {
      const date = key + "-" + pad(i + 1),
        count = entries.filter((p) => p.date === date).length;
      const label = date + " · " + count + " 篇文章";
      const attrs =
        (i === 0 ? ' style="grid-column-start:' + (month.getDay() + 1) + '"' : "") +
        (date === today ? ' aria-current="date"' : "");
      return count
        ? '<button data-date="' +
            date +
            '" aria-label="' +
            label +
            '" title="' +
            label +
            '"' +
            attrs +
            ">" +
            (i + 1) +
            "</button>"
        : "<span" + attrs + ">" + (i + 1) + "</span>";
    }).join("");
    heat.innerHTML = Array.from({ length: 12 }, (_, i) => {
      const articles = byMonth.get(y + "-" + pad(i + 1)) || [];
      const counts = [0, 0, 0, 0];
      for (const p of articles) counts[Math.min(3, Math.floor((Number(p.date.slice(8)) - 1) / 7))]++;
      const label = i + 1 + "月 · " + articles.length + " 篇文章";
      const cells = counts
        .map((n, j) => {
          const end = j === 3 ? new Date(y, i + 1, 0).getDate() : (j + 1) * 7;
          return (
            '<i title="' +
            (i + 1) +
            "月" +
            (j * 7 + 1) +
            "–" +
            end +
            "日 · " +
            n +
            ' 篇" style="--level:' +
            Math.min(n, 4) +
            '"></i>'
          );
        })
        .join("");
      return (
        '<button data-month="' +
        i +
        '" aria-pressed="' +
        (i === m) +
        '" aria-label="' +
        label +
        '" title="' +
        label +
        '">' +
        (i + 1) +
        cells +
        "</button>"
      );
    }).join("");
    showPosts();
  }
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.date) {
      selected = selected === b.dataset.date ? "" : b.dataset.date;
      showPosts();
      return;
    }
    if (b === title) month = new Date(new Date().setDate(1));
    else if (b.dataset.step) month.setMonth(month.getMonth() + Number(b.dataset.step));
    else month.setMonth(Number(b.dataset.month));
    render();
    if (b.dataset.month !== undefined) heat.children[month.getMonth()].focus({ preventScroll: true });
  });
  render();
}
function initFooter() {
  new IntersectionObserver(
    ([entry]) => {
      $("#side").classList.toggle("over-footer", entry.isIntersecting);
    },
    { rootMargin: "0px 0px -8px" },
  ).observe($(".cosmos"));
  $("#foldBuild").onclick = () => {
    const fold = ($("#buildInfo").hidden = !$("#buildInfo").hidden);
    $("#foldBuild").setAttribute("aria-expanded", String(!fold));
    $("#foldBuild span").textContent = fold ? "展开构建信息" : "收起构建信息";
  };
  $("#visits").textContent = "共 " + posts.length + " 篇文章 · " + tags.length + " 个标签";
  const waves = Array.from(
    { length: 6 },
    (_, i) =>
      '<path d="M-12 ' +
      (123 + i * 7) +
      " C120 " +
      (134 + i * 13) +
      " 75 " +
      (223 + i * 7) +
      " 230 " +
      (164 + 7 * i) +
      " S431 " +
      (230 + i * 6) +
      " 553 " +
      (154 + i * 7) +
      " S690 " +
      (132 + i * 5) +
      " 756 " +
      (81 + i * 7) +
      '"/>',
  ).join("");
  $(".sky").insertAdjacentHTML(
    "beforeend",
    '<svg viewBox="0 0 736 216" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width=".65">' +
      waves +
      "</svg>",
  );
}
function updateUptime() {
  const t = Math.max(0, Math.floor((Date.now() - start) / 1000)),
    days = Math.floor(t / 86400);
  $("#uptime").textContent =
    "本站已运行 " +
    days +
    " 天 " +
    (Math.floor(t / 3600) % 24) +
    " 小时 " +
    (Math.floor(t / 60) % 60) +
    " 分 " +
    (t % 60) +
    " 秒";
  if ($("#days").textContent === String(days)) return;
  $("#year").textContent = new Date(Date.now() + 28800000).getUTCFullYear();
  $("#days").textContent = days;
  const age = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(previewMeta.last + "T00:00:00+08:00")) / 86400000),
  );
  $("#last").innerHTML = age ? age + "<small> 天前</small>" : "今天";
}

// Optional public, read-only data. Failed requests leave the static cards intact.
function initOptionalWidgets() {
  async function load(path) {
    const r = await fetch(path, { cache: "no-cache", redirect: "error" });
    if (!r.ok) throw Error("HTTP " + r.status);
    return r.json();
  }
  if (site.trafficPath)
    load(site.trafficPath)
      .then((data) => {
        const values = [data.today_uv, data.today_pv, data.site_uv, data.site_pv];
        if (!values.every((value) => Number.isSafeInteger(value) && value >= 0)) return;
        $(".profile .numbers").innerHTML =
          tiny("今日访问量", data.today_pv, "Eye") +
          tiny("累计访客", data.site_uv, "Users") +
          tiny("总访问量", data.site_pv, "ChartNoAxesCombined");
        $("#visits").innerHTML = ["今日访客", "今日访问", "总访客", "总访问"]
          .map((label, i) => "<span>" + label + "：<b>" + num(values[i]) + "</b></span>")
          .join("");
      })
      .catch(() => console.warn("未能加载访问统计"));
  if (!innerPage && site.commentsPath)
    load(site.commentsPath)
      .then(({ items }) => {
        const rows = items
          .filter((r) => posts.some((p) => p.url === r.path) && typeof r.content === "string")
          .slice(0, 5);
        if (!rows.length) return;
        const html = rows
          .map((r) => {
            const name = String(r.nick || "匿名").trim() || "匿名";
            const letter = Array.from(name)[0].toUpperCase();
            const badge =
              '<span class="portrait portrait-initial" style="--avatar-hue:' +
              ((letter.codePointAt(0) * 137) % 360) +
              '" aria-hidden="true">' +
              esc(letter) +
              "</span>";
            const img =
              typeof r.avatar === "string" && /^\/(?![\/\\])/.test(r.avatar)
                ? '<img class="portrait" alt="" loading="lazy" src="' + esc(r.avatar) + '">'
                : "";
            return link(
              r.path,
              img +
                badge +
                "<div><strong>" +
                esc(name) +
                "</strong><small><span>评论于 " +
                esc(posts.find((p) => p.url === r.path).title) +
                "</span></small><p>" +
                esc(r.content) +
                "</p></div>",
            );
          })
          .join("");
        $("#info").insertAdjacentHTML(
          "beforebegin",
          card("最新评论", html + link("/archives/", "更多文章", "BookOpen"), "comments", "Sparkles"),
        );
        for (const img of $$("#comments img.portrait")) {
          img.addEventListener("error", () => img.remove(), { once: true });
          if (img.complete && !img.naturalWidth) img.remove();
        }
      })
      .catch(() => console.warn("未能加载最新评论"));
}
