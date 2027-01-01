const html = document.documentElement,
  modal = $("#pop"),
  inside = $("#inside");
// 首屏副标题，静态文本同时用作无动画模式的回退。
function initMotto() {
  const el = $("#motto"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lines = site.mottos;
  let timer;
  function reset() {
    clearTimeout(timer);
    const enabled = !reduced.matches && html.dataset.typing !== "false";
    el.classList.toggle("typing", enabled);
    if (!enabled) {
      el.textContent = lines[0];
      return;
    }
    let line = 0,
      count = 0,
      deleting = false;
    function tick() {
      const text = lines[line];
      count += deleting ? -1 : 1;
      el.textContent = text.slice(0, count);
      let wait = deleting ? 50 : 100;
      if (count === text.length) {
        deleting = true;
        wait = 2100;
      }
      if (count === 0) {
        deleting = false;
        line = (line + 1) % lines.length;
        wait = 150;
      }
      timer = setTimeout(tick, wait);
    }
    tick();
  }
  reduced.addEventListener("change", reset);
  document.addEventListener("mottochange", reset);
  reset();
}
if ($("#motto")) initMotto();

// 每组按钮共用一个高亮层，位移和弹性形变分开处理。
const hoverNav = matchMedia("(min-width:931px) and (hover:hover)");
function addHighlight(group, items, rest = null) {
  const glow = document.createElement("span");
  glow.className = "nav-glow";
  glow.setAttribute("aria-hidden", "true");
  group.prepend(glow);
  let active = null;
  function move(item, animate = true) {
    if (!hoverNav.matches || !item?.offsetWidth) {
      active = null;
      glow.style.opacity = "0";
      return;
    }
    if (animate && item === active) return;
    const first = !active;
    active = item;
    glow.classList.remove("jelly");
    if (first || !animate) glow.classList.remove("ready");
    const box = item.getBoundingClientRect(),
      parent = group.getBoundingClientRect();
    const x = box.left - parent.left - group.clientLeft + (box.width - item.offsetWidth) / 2;
    const y = box.top - parent.top - group.clientTop + (box.height - item.offsetHeight) / 2;
    Object.assign(glow.style, {
      transform: "translate3d(" + x + "px," + y + "px,0)",
      width: item.offsetWidth + "px",
      height: item.offsetHeight + "px",
      opacity: "1",
    });
    if (!glow.classList.contains("ready")) void glow.offsetWidth;
    glow.classList.add("ready");
    if (animate) glow.classList.add("jelly");
  }
  for (const target of items) {
    const item = target.matches(".menu") ? target.firstElementChild : target;
    target.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") move(item);
    });
    target.addEventListener("focusin", () => move(item));
  }
  group.addEventListener("pointerleave", () => move(rest));
  group.addEventListener("focusout", (e) => {
    if (!group.contains(e.relatedTarget)) move(rest);
  });
  const realign = () => move(active || rest, false);
  new ResizeObserver(realign).observe(group);
  hoverNav.addEventListener("change", realign);
  document.fonts.ready.then(realign);
  realign();
}
addHighlight($("#menus"), $$("#menus > a,#menus > .menu"), $("#menus > a"));
addHighlight($(".utilities"), $$(".utilities > button"));
for (const drop of $$(".drop")) addHighlight(drop, Array.from(drop.children));
function progress() {
  const percent = Math.min(
    100,
    Math.round((scrollY / Math.max(1, document.body.scrollHeight - innerHeight)) * 100),
  );
  $("#meter").style.width = percent + "%";
  $("#percent").innerText = percent + "%";
  $("#percent").style.setProperty("--p", percent + "%");
  $("#side").classList.toggle("visible", scrollY > 100);
  $("#nav").classList.toggle("scrolled", scrollY > 100);
}
window.addEventListener("scroll", progress, { passive: true });
progress();
let searchIndex;
function results(s) {
  const q = s.trim().toLowerCase().split(/\s+/);
  const match = (p) => q.every((k) => (p.title + p.tags.join(" ") + p.summary).toLowerCase().includes(k));
  const list = posts.filter(match);
  if (searchIndex && s.trim())
    list.push(...posts.filter((p) => !match(p) && q.every((k) => searchIndex[p.url]?.includes(k))));
  return (
    '<p class="found">' +
    list.length +
    " 篇文章</p>" +
    list.map((p) => link(p.url, "<small>" + p.date + "</small>" + esc(p.title))).join("")
  );
}
function panel(type) {
  $("#popTitle").textContent = { search: "搜索文章", tags: "按标签浏览", archive: "文章归档" }[type];
  inside.innerHTML =
    type === "tags"
      ? '<div class="taglist">' +
        tags.map(([t, n]) => btn("tag:" + t, esc(t) + " <small>" + n + "</small>")).join("") +
        "</div>"
      : type === "archive"
        ? '<div class="results">' +
          [...posts]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((p) => link(p.url, "<small>" + p.date + "</small>" + esc(p.title)))
            .join("") +
          "</div>"
        : '<input id="query" type="search" placeholder="输入文章标题、标签或关键词" autocomplete="off"><div class="results">' +
          results("") +
          "</div>";
  modal.showModal();
  inside.scrollTop = 0;
  if (type === "search") {
    const query = $("#query"),
      refresh = () => {
        if (query.isConnected) $("#inside .results").innerHTML = results(query.value);
      };
    query.focus();
    query.oninput = refresh;
    if (!searchIndex)
      fetch("/search.json")
        .then((r) => r.json())
        .then((data) => {
          searchIndex = data;
          refresh();
        })
        .catch(() => {});
  }
}
let audio, gain;
async function surf() {
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.gain.value = 0.35;
    gain.connect(audio.destination);
    const buf = audio.createBuffer(2, audio.sampleRate * 9, audio.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = buf.getChannelData(ch);
      let value = 0;
      for (let i = 0; i < channel.length; i++) {
        value = 0.96 * value + 0.05 * (Math.random() * 2 - 1);
        channel[i] = value;
      }
    }
    const src = audio.createBufferSource(),
      rise = audio.createGain(),
      lfo = audio.createOscillator(),
      depth = audio.createGain();
    src.buffer = buf;
    src.loop = true;
    rise.gain.value = 0.6;
    lfo.frequency.value = 0.105;
    depth.gain.value = 0.37;
    lfo.connect(depth);
    depth.connect(rise.gain);
    src.connect(rise);
    rise.connect(gain);
    src.start();
    lfo.start();
    $("#volume").oninput = (e) => gain.gain.setTargetAtTime(e.target.value / 100, audio.currentTime, 0.08);
    gain.gain.value = $("#volume").value / 100;
    await audio.resume();
  } else if (audio.state === "running") await audio.suspend();
  else await audio.resume();
  const running = audio.state === "running";
  $$(".sound").forEach((b) => {
    b.title = running ? "暂停海浪声" : "播放海浪声";
    b.setAttribute("aria-label", b.title);
    b.classList.toggle("playing", running);
    b.innerHTML = I(running ? "Pause" : b.closest("header") ? "Music" : "Play");
  });
}
function initWeather() {
  const city = $("#city"),
    target = $("#forecast"),
    refresh = $('#weather [data-act="weather"]');
  const key = "hy-weather-manual";
  const normalize = (s) => s.toLowerCase().replace(/[\s·'’.-]/g, "");
  const unpack = ([id, name, region, py, abbr, alt, lat, lon, major]) => ({
    id,
    name,
    region,
    py,
    abbr,
    alt,
    lat,
    lon,
    major,
    area: normalize(region.replace(/[省市]/g, "")),
  });
  const known = hai.weather.shortcuts.map(unpack),
    defaultPlace = unpack(hai.weather.defaultPlace);
  const popular = known.map((p) => p.name);
  let places,
    loading,
    manual = null,
    current,
    request = 0,
    lastAttempt = 0;
  async function catalog() {
    if (places) return places;
    if (!loading)
      loading = fetch("/assets/weather-cities.json?v=202506200", { signal: AbortSignal.timeout(9000) })
        .then((r) => {
          if (!r.ok) throw Error();
          return r.json();
        })
        .then(({ places: rows }) => (places = rows.map(unpack)))
        .finally(() => {
          loading = null;
        });
    return loading;
  }
  function label(name, description) {
    city.innerHTML = I("MapPin", 16) + "<span>" + esc(name) + "</span>" + I("ChevronDown", 15);
    city.value = name;
    city.title = description;
    city.setAttribute("aria-label", "切换城市，" + description);
  }
  function valid(p) {
    return (
      p &&
      typeof p.name === "string" &&
      p.name.length > 0 &&
      p.name.length <= 40 &&
      Number.isFinite(p.lat) &&
      Math.abs(p.lat) <= 90 &&
      Number.isFinite(p.lon) &&
      Math.abs(p.lon) <= 180
    );
  }
  function select(place) {
    manual = place;
    try {
      if (place)
        localStorage.setItem(
          key,
          JSON.stringify({
            id: place.id,
            name: place.name,
            lat: place.lat,
            lon: place.lon,
            region: place.region,
          }),
        );
      else localStorage.removeItem(key);
      localStorage.removeItem("hy-weather-city");
    } catch {}
    picker.close();
    update();
  }
  const picker = document.createElement("dialog");
  picker.id = "city-picker";
  picker.setAttribute("aria-labelledby", "city-title");
  picker.innerHTML =
    '<div class="line"><strong id="city-title">选择城市</strong><button type="button" aria-label="关闭城市选择">' +
    I("X") +
    "</button></div>" +
    '<div class="city-search">' +
    I("Search", 17) +
    '<input type="search" aria-label="搜索城市或区县" placeholder="输入城市、区县、拼音或首字母" autocomplete="off" autofocus></div>' +
    '<div class="city-tools"><button type="button" class="city-auto">' +
    I("MapPin", 16) +
    "自动定位</button>" +
    '<select aria-label="按省份筛选"><option value="">全部地区</option></select></div>' +
    '<div class="city-caption" role="status"></div><div class="city-list"></div>';
  document.body.append(picker);
  const input = picker.querySelector("input"),
    province = picker.querySelector("select"),
    list = picker.querySelector(".city-list");
  const caption = picker.querySelector(".city-caption"),
    auto = picker.querySelector(".city-auto");
  picker.querySelector("button").onclick = () => picker.close();
  picker.onclick = (e) => {
    if (e.target === picker) picker.close();
  };
  if (!site.geoPath) auto.lastChild.textContent = "恢复默认";
  auto.onclick = () => select(null);
  function render() {
    const q = normalize(input.value),
      filter = province.value;
    const hot = !q && !filter,
      all = places || known;
    let choices;
    if (hot) choices = known;
    else {
      const term = q.replace(/[省市区县]$/, "") || q;
      function score(p) {
        if (p.name === q || p.name === term || p.py === q || p.alt === q) return 0;
        if (p.abbr === q) return 1;
        if (p.name.startsWith(term) || p.py?.startsWith(q) || p.abbr?.startsWith(q) || p.alt?.startsWith(q))
          return 2;
        const path = q.replace(/[省市]/g, "");
        if (
          p.name.includes(term) ||
          p.py.includes(q) ||
          p.area.includes(term) ||
          (path && (p.area + p.name).includes(path))
        )
          return 3;
        return 4;
      }
      choices = all.filter((p) => !filter || p.region.startsWith(filter));
      if (q)
        choices = choices
          .map((p) => [p, score(p)])
          .filter(([, s]) => s < 4)
          .sort(
            (a, b) =>
              a[1] - b[1] || Number(popular.includes(b[0].name)) - Number(popular.includes(a[0].name)),
          )
          .map(([p]) => p);
    }
    caption.textContent = hot
      ? "常用城市"
      : choices.length
        ? "匹配地区 · " + choices.length
        : "未找到匹配地区，请换个关键词";
    if (!places) caption.textContent = loading ? "正在加载城市列表…" : "暂时仅显示常用城市，重新打开可重试";
    list.classList.toggle("hot", hot);
    list.replaceChildren();
    for (const p of choices) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute(
        "aria-pressed",
        String(current?.id === p.id || (!current?.region && current?.name === p.name && (hot || p.major))),
      );
      b.textContent = p.name;
      if (!hot && p.region) {
        const sub = document.createElement("small");
        sub.textContent = p.region;
        b.append(sub);
      }
      b.onclick = () => select(p);
      list.append(b);
    }
    list.scrollTop = 0;
  }
  picker.onkeydown = (e) => {
    if (e.key === "Escape" && !e.isComposing) {
      e.preventDefault();
      picker.close();
    }
  };
  input.oninput = province.onchange = render;
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter" && input.value.trim()) {
      e.preventDefault();
      list.firstElementChild?.click();
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      list.firstElementChild?.focus();
    }
  };
  city.onclick = async () => {
    input.value = province.value = "";
    auto.setAttribute("aria-pressed", String(!manual));
    if (!picker.open) picker.showModal();
    input.focus();
    const ready = catalog();
    render();
    try {
      const all = await ready;
      if (province.options.length === 1) {
        const regions = [...new Set(all.map((p) => p.region.split(" · ")[0]))].sort((a, b) =>
          a.localeCompare(b, "zh-CN"),
        );
        for (const region of regions) province.add(new Option(region, region));
      }
    } catch {}
    if (picker.open) render();
  };
  const conditions = (code) =>
    code === 0
      ? ["Sun", "晴"]
      : code < 3
        ? ["CloudSun", "多云"]
        : code === 3
          ? ["Cloud", "阴"]
          : code < 50
            ? ["Cloud", "雾"]
            : code >= 95
              ? ["CloudRain", "雷雨"]
              : code >= 85 || (code >= 71 && code <= 77)
                ? ["CloudSnow", "雪"]
                : ["CloudRain", "雨"];
  const today = () => new Date(Date.now() + 28800000).toISOString().slice(0, 10);
  function usable(data) {
    const t = data?.daily,
      r = data?.current;
    return (
      t?.time?.[0] === today() &&
      Number.isFinite(r?.temperature_2m) &&
      Number.isInteger(r.weather_code) &&
      [0, 1, 2].every(
        (i) => Number.isFinite(t.temperature_2m_min?.[i]) && Number.isFinite(t.temperature_2m_max?.[i]),
      )
    );
  }
  function show(data, stale = false) {
    const { current: r, daily: t } = data;
    const [icon, label] = conditions(r.weather_code);
    target.innerHTML =
      '<div class="forecast">' +
      I(icon, 28) +
      "<strong>" +
      Math.round(r.temperature_2m) +
      "°C</strong><span>" +
      label +
      "</span></div>" +
      '<div class="weather-days">' +
      ["今天", "明天", "后天"]
        .map(
          (name, i) =>
            "<div>" +
            name +
            "<b>" +
            Math.round(t.temperature_2m_min[i]) +
            "° ~ " +
            Math.round(t.temperature_2m_max[i]) +
            "°</b></div>",
        )
        .join("") +
      "</div>" +
      '<div class="line weather-source"><span>' +
      (stale ? "上次预报 · " : "") +
      esc(String(r.time).slice(11, 16)) +
      ' 更新</span><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></div>';
  }
  async function forecast({ id: uid, name, lat, lon }, id, force) {
    const cacheKey = "hy-weather:" + (uid || name + ":" + lat + "," + lon);
    let cached;
    try {
      cached = JSON.parse(localStorage.getItem(cacheKey));
    } catch {}
    const age = lastAttempt - cached?.time;
    const fallback = usable(cached?.data) && age >= 0 && age < 7200000;
    refresh.disabled = false;
    if (fallback) {
      show(cached.data, age >= 900000);
      if (!force && age < 900000) return;
    } else target.textContent = "正在获取天气…";
    refresh.disabled = true;
    try {
      const query = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current: "temperature_2m,weather_code",
        timezone: "Asia/Shanghai",
        daily: "temperature_2m_max,temperature_2m_min",
        forecast_days: 3,
      });
      const res = await fetch("https://api.open-meteo.com/v1/forecast?" + query, {
        signal: AbortSignal.timeout(9000),
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!usable(data)) throw Error();
      if (id !== request) return;
      show(data);
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ time: Date.now(), data }));
      } catch {}
    } catch {
      if (id !== request) return;
      if (fallback) show(cached.data, true);
      else target.textContent = "暂时获取不到天气，请点击刷新";
    } finally {
      if (id === request) refresh.disabled = false;
    }
  }

  async function locate() {
    const response = await fetch(site.geoPath, {
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const g = await response.json();
    if (g?.ok === false || typeof g?.city !== "string") return null;
    const name = g.city.trim();
    const result = { name, lat: g.lat, lon: g.lon };
    if (valid(result)) return result;
    const matches = (p) => p.name === name || p.name === name.replace(/市$/, "");
    return known.find(matches) || (await catalog()).find(matches);
  }
  async function update(force = false) {
    const id = ++request;
    lastAttempt = Date.now();
    let place = manual;
    if (!place && site.geoPath) {
      refresh.disabled = true;
      if (!current || current.region) {
        label("自动定位", "自动定位");
        target.textContent = "正在定位并获取天气…";
      }
      try {
        place = await locate();
      } catch {}
      if (id !== request) return;
    }
    current = place || defaultPlace;
    const source = manual
      ? manual.region || "手动选择"
      : place
        ? "自动定位"
        : site.geoPath
          ? "定位失败，默认显示"
          : "默认城市";
    label(current.name, source + " · " + current.name);
    if (picker.open) render();
    return forecast(current, id, force);
  }
  refresh.onclick = () => update(true);
  const check = () => {
    if (lastAttempt && !document.hidden && Date.now() - lastAttempt >= 900000) update();
  };
  document.addEventListener("visibilitychange", check);
  setInterval(check, 60000);
  try {
    const raw = localStorage.getItem(key) || localStorage.getItem("hy-weather-city");
    if (raw) {
      const saved = known.find((p) => p.name === raw) || JSON.parse(raw);
      if (valid(saved) && typeof saved.id === "string") manual = saved;
    }
  } catch {}
  current = manual || defaultPlace;
  label(current.name, [current.region, current.name].filter(Boolean).join(" · "));
  if (site.autoWeather) update();
  else refresh.title = refresh.ariaLabel = "查询天气";
}
if (!$("#right").hidden) initWeather();
const closeMenus = () => {
  $$(".menu").forEach((m) => {
    m.classList.remove("open");
    m.firstChild.setAttribute("aria-expanded", "false");
  });
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("button,a"),
    a = b?.dataset.act || "";
  if (!e.target.closest("#colors") && a !== "palette") showPreferences(false);
  if (b?.parentElement?.classList.contains("menu")) {
    const el = b.parentElement,
      open = !el.classList.contains("open");
    closeMenus();
    el.classList.toggle("open", open);
    b.setAttribute("aria-expanded", String(open));
    return;
  }
  closeMenus();
  if (a !== "menu") $("#menus").classList.remove("show");
  if (e.target === modal || a === "close") modal.close();
  if (!a) return;
  const v = a.slice(a.indexOf(":") + 1);
  if (a === "palette") showPreferences($("#colors").hidden);
  if (a === "menu") $("#menus").classList.toggle("show");
  if (a === "mode") setting("mode", html.dataset.mode === "dark" ? "light" : "dark");
  if (a === "dismiss") $("#notice").hidden = true;
  if (a === "bottom") window.scrollTo(0, document.body.scrollHeight);
  if (a === "sound") surf();
  if (a === "activity") {
    $("#popTitle").textContent = "最新动态";
    inside.innerHTML = '<div class="activities">' + activityHTML(60) + "</div>";
    modal.showModal();
    inside.scrollTop = 0;
  }
  if (a === "random") location.href = host + posts[Math.floor(Math.random() * posts.length)].url;
  if (["search", "archive", "tags"].includes(a)) panel(a);
  if (a.startsWith("tag:")) {
    modal.close();
    if (innerPage) location.href = v ? "/?tag=" + encodeURIComponent(v) + "#feed" : "/#feed";
    else {
      tag = v;
      page = 1;
      history.replaceState(null, "", "/" + (v ? "?tag=" + encodeURIComponent(v) : "") + "#feed");
      draw(true);
    }
  }
  if (a.startsWith("page:")) {
    if (tag) {
      page = Number(v);
      draw(true);
    } else location.href = (v === "1" ? "/" : "/page/" + v + "/") + "#feed";
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (modal.open) {
      e.preventDefault();
      modal.close();
    }
    closeMenus();
    $("#menus").classList.remove("show");
    showPreferences(false);
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    panel("search");
  }
});
$$(".menu").forEach((el) =>
  el.addEventListener("mouseleave", () => {
    if (matchMedia("(hover:hover)").matches) closeMenus();
  }),
);
