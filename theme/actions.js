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
    refresh = $("#weather button");
  const key = "hy-weather-city";
  let request = 0,
    lastAttempt = 0;
  if (Object.hasOwn(weatherCities, site.weatherCity)) city.value = site.weatherCity;
  let savedCity = false;
  try {
    const saved = localStorage.getItem(key);
    if (Object.hasOwn(weatherCities, saved)) {
      city.value = saved;
      savedCity = true;
    }
  } catch {}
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
  async function forecast(force = false) {
    const id = ++request,
      place = city.value,
      [lat, lon] = weatherCities[place],
      cacheKey = "hy-weather:" + place;
    lastAttempt = Date.now();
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
  city.onchange = () => {
    try {
      localStorage.setItem(key, city.value);
    } catch {}
    forecast();
  };
  refresh.onclick = () => forecast(true);
  const check = () => {
    if (lastAttempt && !document.hidden && Date.now() - lastAttempt >= 900000) forecast();
  };
  document.addEventListener("visibilitychange", check);
  setInterval(check, 60000);
  if (site.autoWeather) {
    if (savedCity || !site.geoPath) forecast();
    else
      fetch(site.geoPath, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(2500) })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!request && Object.hasOwn(weatherCities, data?.city)) city.value = data.city;
        })
        .catch(() => {})
        .finally(() => {
          if (!request) forecast();
        });
  } else refresh.title = refresh.ariaLabel = "查询天气";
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
