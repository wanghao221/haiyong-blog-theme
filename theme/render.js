// Shared markup for static HTML and interactive filtering.
globalThis.haiRender = ({ posts, icons, site, meta: previewMeta }, away = false) => {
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
    esc(away && url.startsWith("#") ? "/" + url : url) +
    '">' +
    (icon ? I(icon) : "") +
    text +
    "</a>";
  const doodle = (icon = "Send") => '<div class="art">' + I(icon, 125) + I("Sparkles", 23) + "</div>";
  const tiny = (t, value, i) =>
    "<div><small>" + I(i, 15) + t + "</small><strong>" + num(value) + "</strong></div>";
  const social = site.social;

  function navigation() {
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
    return menu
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
  }
  function profile() {
    return (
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
      "</div></section>"
    );
  }
  function filters(tag = "") {
    const popular = tags.slice(0, 4).map(([name]) => name);
    if (tag) {
      if (popular.includes(tag)) popular.splice(popular.indexOf(tag), 1);
      popular.unshift(tag);
      popular.splice(4);
    }
    return (
      btn("tag:", '<span class="sr">全部文章</span>', "House") +
      btn("archive", "归档 <small>" + posts.length + "</small>") +
      btn("tags", "标签 <small>" + tags.length + "</small>") +
      "<em></em>" +
      popular.map((t) => btn("tag:" + t, esc(t) + " <small>" + categories.get(t) + "</small>")).join("") +
      btn("tags", "更多" + I("ChevronRight", 15))
    );
  }
  function cards(items) {
    return items
      .map(
        (p, j) =>
          '<article class="panel post">' +
          doodle(["MessageCircle", "Send", "BookOpen", "Gamepad2"][j % 4]) +
          '<a href="' +
          esc(p.url) +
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
  }
  return {
    esc,
    I,
    num,
    pad,
    day,
    categories,
    tags,
    btn,
    link,
    doodle,
    tiny,
    navigation,
    profile,
    filters,
    cards,
  };
};
