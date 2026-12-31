(() => {
  const rail = $("#rail"),
    body = $(".prose");
  document.querySelector(".reading").classList.toggle("has-toc", !!body?.querySelector("h2,h3"));
  const headings = $$(".prose :is(h1,h2,h3)").filter((h) => h.textContent.trim());
  if ($(".sponsor-layout") || document.body.classList.contains("directory-page")) {
    rail.hidden = true;
  } else if (headings.length) {
    const desktop = matchMedia("(min-width:931px)");
    const toc = document.createElement("details");
    toc.className = "panel toc";
    toc.open = desktop.matches;
    desktop.addEventListener("change", () => {
      toc.open = desktop.matches;
    });
    toc.innerHTML =
      "<summary>文章目录</summary><div>" +
      headings
        .map(
          (h) =>
            '<a class="level-' +
            h.tagName +
            '" href="#' +
            encodeURIComponent(h.id) +
            '">' +
            esc(h.textContent.trim()) +
            "</a>",
        )
        .join("") +
      "</div>";
    rail.append(toc);
    const list = toc.querySelectorAll("a");
    const visible = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const item of entries) visible.set(item.target, item.isIntersecting);
        const active = headings.findIndex((h) => visible.get(h));
        if (active < 0) return;
        list.forEach((a, i) => a.classList.toggle("reading-now", i === active));
        if (toc.open && innerWidth > 930) toc.lastElementChild.scrollTop = list[active].offsetTop - 75;
      },
      { rootMargin: "-80px 0px -30%" },
    );
    headings.forEach((h) => observer.observe(h));
  } else if (!$("#friend-page")) {
    rail.append($(".profile"), $("#news"), $("#audio"));
  }
  for (const pre of $$(".prose pre")) {
    const box = document.createElement("div");
    box.className = "code-box";
    pre.before(box);
    box.innerHTML =
      "<div><b>" + esc((pre.dataset.lang || "code").toUpperCase()) + "</b><button>复制</button></div>";
    box.append(pre);
    const copy = box.querySelector("button");
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent);
        copy.textContent = "已复制";
      } catch {
        getSelection().selectAllChildren(pre);
        copy.textContent = "已选中";
      }
      setTimeout(() => (copy.textContent = "复制"), 1700);
    };
  }
  for (const tabs of $$(".prose .tabs")) {
    const buttons = Array.from(tabs.querySelectorAll(".nav-tabs button[data-href]"));
    const panels = Array.from(tabs.querySelectorAll(".tab-item-content"));
    if (!buttons.length) continue;
    function showTab(button) {
      const id = button.dataset.href.slice(1);
      if (!panels.some((panel) => panel.id === id)) return;
      for (const panel of panels) panel.hidden = panel.id !== id;
      for (const b of buttons) b.setAttribute("aria-pressed", b === button);
    }
    buttons.forEach((b) => (b.onclick = () => showTab(b)));
    showTab(buttons.find((b) => b.dataset.href === decodeURIComponent(location.hash)) || buttons[0]);
  }
  if (body) {
    body.addEventListener("click", (event) => {
      const image = event.target.closest("img");
      if (!image || image.closest("a,.gallery-group")) return;
      $("#popTitle").textContent = image.alt || "查看图片";
      inside.replaceChildren(image.cloneNode());
      modal.classList.add("lightbox");
      modal.addEventListener("close", () => modal.classList.remove("lightbox"), { once: true });
      modal.showModal();
    });
    for (const image of body.querySelectorAll("img")) {
      function fallback() {
        if (image.parentElement.matches(".gallery-group")) {
          image.remove();
          return;
        }
        const text = image.alt || "查看原图";
        if (image.closest("a")) image.replaceWith(text);
        else {
          const ref = document.createElement("a");
          ref.href = image.src;
          ref.textContent = text;
          ref.target = "_blank";
          ref.rel = "noopener";
          image.replaceWith(ref);
        }
      }
      if (image.complete && !image.naturalWidth) fallback();
      else image.addEventListener("error", fallback, { once: true });
    }
  }
  const searchChart = $("#chart-search");
  if (searchChart) {
    const buttons = $$(".game-tools button");
    const empty = $(".game-empty");
    const status = $(".game-tools small"),
      initial = status.textContent;
    function filterChart() {
      const query = searchChart.value.trim().toLowerCase();
      const grid = $(".game-grid:not([hidden])");
      let shown = 0;
      for (const card of grid.children) {
        card.hidden = !card.querySelector("strong").textContent.toLowerCase().includes(query);
        if (!card.hidden) shown++;
      }
      status.textContent = query ? shown + " " + $(".game-board").dataset.unit : initial;
      empty.hidden = shown !== 0;
    }
    buttons.forEach(
      (selected) =>
        (selected.onclick = () => {
          for (const button of buttons) {
            button.setAttribute("aria-pressed", String(selected === button));
            document.getElementById(button.getAttribute("aria-controls")).hidden = selected !== button;
          }
          filterChart();
        }),
    );
    searchChart.oninput = filterChart;
    $(".game-empty button").onclick = () => {
      searchChart.value = "";
      searchChart.oninput();
      searchChart.focus();
    };
    searchChart.oninput();
  }
  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: "instant" }));
  }
})();
