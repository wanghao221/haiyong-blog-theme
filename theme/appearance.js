const appearance = (() => {
  const root = document.documentElement,
    panel = $("#colors"),
    trigger = $("[data-act=palette]");
  const backgrounds = {
    peak: "雪峰",
    ridge: "山谷",
    night: "星空",
    dusk: "暮色",
    haiyong: "原壁纸",
    lake: "湖畔",
    sunset: "晚霞",
    morning: "晨光",
    mountains: "山野",
  };
  const presets = [
    ["柔和", 0.073, 0, 22],
    ["鲜艳", 0.178, 0, 47],
    ["内容", 0.111, 6, 18],
    ["表现力", 0.125, 0, -92],
    ["彩虹", 0.14, 0, 128],
    ["水果沙拉", 0.13, -48, 46],
    ["单色", 0, 0, 0],
    ["中性", 0.026, 0, 32],
    ["保真", 0.118, 0, 170],
  ];
  const defaults = {
    mode: "light",
    hue: 270,
    theme: "native",
    palette: 0,
    spec: "2025",
    texture: "none",
    bg: "haiyong",
    layout: "banner",
    shade: 14,
    blur: 0,
    effect: "snow",
    density: 40,
    waves: true,
    typing: true,
    jelly: true,
  };
  const state = { ...defaults },
    storage = "hy-firefly-settings-v2";
  try {
    const saved = JSON.parse(localStorage.getItem(storage) || "null");
    if (saved)
      Object.keys(defaults).forEach((k) => {
        if (typeof saved[k] === typeof defaults[k]) state[k] = saved[k];
      });
    else {
      state.mode = localStorage.getItem("hy-firefly-mode") === "dark" ? "dark" : "light";
      state.bg = localStorage.getItem("hy-firefly-bg") || defaults.bg;
      state.hue = [270, 240, 300, 180, 350, 45][Number(localStorage.getItem("hy-firefly-color"))] ?? 270;
    }
  } catch {}
  if (!Object.hasOwn(backgrounds, state.bg)) state.bg = defaults.bg;
  if (!presets[state.palette]) state.palette = 0;
  const title = (t) => "<h3>" + t + "</h3>";
  const options = (key, values, cols = 3) =>
    '<div class="choices" style="--columns:' +
    cols +
    '">' +
    values
      .map(
        ([id, name, icon]) =>
          '<button type="button" data-key="' +
          key +
          '" data-choice="' +
          id +
          '">' +
          (icon ? I(icon, 15) : "") +
          name +
          "</button>",
      )
      .join("") +
    "</div>";
  const range = (key, label, min, max) =>
    '<label class="range"><b>' +
    label +
    '</b><output for="set-' +
    key +
    '"></output><input id="set-' +
    key +
    '" type="range" aria-label="' +
    label +
    '" data-key="' +
    key +
    '" min="' +
    min +
    '" max="' +
    max +
    '"></label>';
  const toggle = (key, label) =>
    '<label class="switch">' + label + '<input type="checkbox" role="switch" data-key="' + key + '"></label>';
  const tabs = [
    ["外观", "Palette"],
    ["壁纸", "Image"],
    ["特效", "Sparkles"],
  ];
  panel.innerHTML =
    '<div class="prefs-tabs" role="tablist" aria-label="设置类别">' +
    tabs
      .map(
        ([t, i], n) =>
          '<button id="tab-' +
          n +
          '" role="tab" aria-controls="pane-' +
          n +
          '">' +
          I(i, 16) +
          t +
          "</button>",
      )
      .join("") +
    "</div>" +
    '<div class="prefs-body">' +
    [
      range("hue", "主题色相", 0, 360) +
        title("界面主题") +
        options("theme", [
          ["island", "动物岛"],
          ["spring", "新春"],
          ["native", "原生"],
        ]) +
        title("配色风格") +
        options(
          "palette",
          presets.map(([name], n) => [n, '<span class="tones"><i></i><i></i><i></i></span>' + name]),
        ) +
        "<h4>配色规范</h4>" +
        options(
          "spec",
          [
            ["2021", "2021"],
            ["2025", "2025"],
          ],
          2,
        ) +
        title("背景纹理") +
        options("texture", [
          ["none", "无", "CircleEllipsis"],
          ["star", "星芒", "Sparkles"],
          ["dots", "赛博点阵", "LayoutGrid"],
          ["wave", "等高线", "Waves"],
          ["geo", "几何", "Box"],
          ["flowers", "樱花", "Leaf"],
        ]) +
        title("明暗模式") +
        options(
          "mode",
          [
            ["light", "浅色", "Sun"],
            ["dark", "深色", "Moon"],
          ],
          2,
        ),
      title("壁纸模式") +
        options("layout", [
          ["banner", "横幅"],
          ["full", "全屏"],
          ["plain", "纯色"],
        ]) +
        title("选择壁纸") +
        options(
          "bg",
          Object.entries(backgrounds).map(([file, name]) => [
            file,
            '<img alt="" src="/assets/' + file + '.svg">' + name,
          ]),
        ) +
        range("shade", "遮罩浓度", 0, 75) +
        range("blur", "壁纸模糊", 0, 16),
      title("飘落特效") +
        options("effect", [
          ["none", "关闭", "X"],
          ["snow", "落雪", "CloudSnow"],
          ["petals", "花瓣", "Leaf"],
          ["stars", "萤火", "Sparkles"],
          ["rain", "细雨", "CloudRain"],
          ["bubbles", "气泡", "Cloud"],
        ]) +
        range("density", "粒子数量", 10, 100) +
        title("页面动效") +
        toggle("waves", "横幅波浪") +
        toggle("typing", "副标题打字") +
        toggle("jelly", "导航果冻回弹"),
    ]
      .map(
        (body, n) =>
          '<div role="tabpanel" id="pane-' + n + '" aria-labelledby="tab-' + n + '">' + body + "</div>",
      )
      .join("") +
    '<button type="button" class="reset">' +
    I("RefreshCw", 13) +
    "恢复默认设置</button></div>";
  const tabButtons = $$(".prefs-tabs button");
  function showTab(n) {
    tabButtons.forEach((b, i) => {
      b.setAttribute("aria-selected", String(i === n));
      b.tabIndex = i === n ? 0 : -1;
      $("#pane-" + i).hidden = i !== n;
    });
    $(".prefs-body").scrollTop = 0;
  }
  tabButtons.forEach((b, n) => {
    b.onclick = () => showTab(n);
    b.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const next = (n + (e.key === "ArrowLeft" ? 2 : 1)) % 3;
      showTab(next);
      tabButtons[next].focus();
    };
  });
  showTab(0);
  function tones(n) {
    const [, chroma, shift, step] = presets[n],
      dark = state.mode === "dark";
    const hue = state.hue + shift,
      newer = state.spec === "2025",
      c = chroma * (newer ? 1 : 0.77);
    const color = (l, c, h) => "oklch(" + l + " " + c + " " + h + ")";
    const L = dark ? 0.8 : newer ? 0.5 : 0.44;
    return [
      color(L, c, hue),
      color(L + 0.025, c * 0.48, hue + step * 0.5),
      color(L + 0.02, c * 0.92, hue + step),
    ];
  }
  function recolor() {
    const dark = state.mode === "dark",
      theme = state.theme;
    const [main, muted, accent] = tones(state.palette);
    const palette = { main, accent, muted };
    if (theme === "island")
      Object.assign(palette, {
        main: dark ? "#7cdebf" : "#137965",
        accent: dark ? "#f7cc80" : "#b57228",
        paper: dark ? "#183439" : "#f8f4de",
        panel: dark ? "#224344" : "#fffef5",
        ink: dark ? "#f7f5e6" : "#414c40",
        stroke: dark ? "#426960" : "#dfd8bb",
        glass: dark ? "#234644bb" : "#fff8cc99",
        tint: dark ? "#244644" : "#e5ebce",
        round: "26px",
      });
    if (theme === "spring")
      Object.assign(palette, {
        main: dark ? "#ffafa3" : "#b02732",
        accent: dark ? "#f4cd86" : "#a5621d",
        paper: dark ? "#291415" : "#fff4e5",
        panel: dark ? "#401f23" : "#fffdfa",
        ink: dark ? "#fff2d7" : "#501d22",
        stroke: dark ? "#73413b" : "#edc79b",
        glass: dark ? "#4c1b22b8" : "#ffead4a3",
        tint: dark ? "#512127" : "#f7dec2",
        round: "12px",
      });
    if (theme !== "native" && (state.hue !== 270 || state.palette !== 0 || state.spec !== "2025")) {
      palette.main = main;
      palette.accent = accent;
    }
    for (const k of [
      "main",
      "accent",
      "muted",
      "paper",
      "panel",
      "ink",
      "stroke",
      "glass",
      "tint",
      "round",
    ]) {
      if (palette[k]) root.style.setProperty("--" + k, palette[k]);
      else root.style.removeProperty("--" + k);
    }
    $$(".tones").forEach((row, n) =>
      tones(n).forEach((color, i) => (row.children[i].style.background = color)),
    );
  }
  function particles() {
    const type = state.effect;
    $("#snow").innerHTML =
      type === "none"
        ? ""
        : Array.from({ length: state.density }, () => {
            const speed = type === "rain" ? 1.5 : type === "stars" ? 20 : 12;
            return (
              '<i style="left:' +
              Math.random() * 100 +
              "%;animation-duration:" +
              speed * (0.6 + Math.random()) +
              "s;animation-delay:-" +
              Math.random() * 30 +
              "s;scale:" +
              (Math.random() + 0.35) +
              '"></i>'
            );
          }).join("");
  }
  function paint(key) {
    $("#skinName").textContent = { native: "原生", spring: "新春", island: "动物岛" }[state.theme];
    for (const prop of ["theme", "mode", "layout", "effect", "texture", "jelly", "waves", "typing"])
      root.dataset[prop] = state[prop];
    if (!key || ["mode", "hue", "theme", "palette", "spec"].includes(key)) recolor();
    if (!key || key === "mode") $("[data-act=mode]").innerHTML = I(state.mode === "dark" ? "Moon" : "Sun");
    if (!key || key === "bg") root.style.setProperty("--photo", 'url("/assets/' + state.bg + '.svg")');
    root.style.setProperty("--shade", state.shade / 100);
    root.style.setProperty("--blur", state.blur + "px");
    if (!key || ["effect", "density"].includes(key)) particles();
    if (!key || key === "typing") document.dispatchEvent(new Event("mottochange"));
    panel.querySelectorAll("[data-key]").forEach((el) => {
      const k = el.dataset.key,
        val = state[k];
      if (el.matches("button")) el.setAttribute("aria-pressed", String(el.dataset.choice === String(val)));
      else if (el.type === "checkbox") el.checked = val;
      else {
        el.value = val;
        el.previousElementSibling.value = val + (k === "shade" ? "%" : k === "blur" ? " px" : "");
      }
    });
  }
  function save(key) {
    paint(key);
    try {
      localStorage.setItem(storage, JSON.stringify(state));
    } catch {}
  }
  function set(k, v) {
    if (k === "theme" && state.theme !== v) {
      state.hue = 270;
      state.palette = 0;
      state.spec = "2025";
    }
    if (k === "bg" && state.layout === "plain") state.layout = "banner";
    state[k] = typeof defaults[k] === "number" ? Number(v) : v;
    save(k);
  }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-key]");
    if (b) set(b.dataset.key, b.dataset.choice);
  });
  panel.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.key) set(el.dataset.key, el.type === "checkbox" ? el.checked : el.value);
  });
  $(".reset").onclick = () => {
    Object.assign(state, defaults);
    save();
    showTab(0);
  };
  function show(visible) {
    panel.hidden = !visible;
    trigger.setAttribute("aria-expanded", String(visible));
  }
  paint();
  return { show, set };
})();
const setting = appearance.set,
  showPreferences = appearance.show;
