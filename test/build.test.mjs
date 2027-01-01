import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
const { posts, site } = JSON.parse(read("data.js").split("window.hai=")[1]);
const index = JSON.parse(read("search.json"));
test("all published articles have content, cover, full-text search and sitemap entries", () => {
  assert.ok(posts.length);
  for (const p of posts) {
    assert.ok(read(p.url).includes('class="panel prose"'));
    if (p.img.startsWith("/")) assert.ok(existsSync("dist" + p.img), p.img);
    assert.ok(index[p.url]);
    assert.ok(read("sitemap.xml").includes(site.url + p.url));
  }
});
test("home, archive, links, tags and pagination", () => {
  for (const path of ["", "about/", "links/", "tags/", "archives/"]) {
    const html = read(path + "index.html");
    assert.ok(html.includes("/app.js"));
    assert.ok(!html.includes("{{hero}}"));
  }
  for (let n = 2; n <= Math.ceil(posts.length / site.pageSize); n++)
    assert.ok(existsSync("dist/page/" + n + "/index.html"));
});

test("static links and SEO tags are present before scripts run", () => {
  const home = read("index.html");
  assert.ok(home.includes(posts[0].url));
  for (const url of ["/", ...posts.map((p) => p.url)]) {
    const html = read(url === "/" ? "index.html" : url);
    assert.ok(html.includes('rel="canonical" href="' + site.url + url + '"'));
    for (const name of ["description", "keywords"]) assert.ok(html.includes('name="' + name + '" content="'));
  }
});

test("initial HTML contains the navigation, profile, filters and article covers", () => {
  const home = read("index.html");
  for (const marker of [
    'class="menu"',
    'class="panel profile"',
    'data-act="tag:"',
    'class="cover"',
    'fetchpriority="high"',
    'class="footer-sites"',
  ])
    assert.ok(home.includes(marker), marker);
  assert.ok(!home.includes(">undefined<"));
  assert.ok(!home.includes("<i data-i="));
  for (const post of posts) {
    const html = read(post.url);
    assert.ok(html.includes('class="reading with-sidebars"'));
    assert.ok(html.includes('<div id="center"><aside id="rail">'));
    assert.ok(html.includes('class="footer-sites"'));
  }
});
test("interactive filtering uses the same escaped HTML as static cards", async () => {
  await import("../theme/render.js");
  const data = JSON.parse(read("data.js").slice("window.hai=".length));
  const ui = globalThis.haiRender(data);
  assert.ok(read("index.html").includes(ui.cards(posts.slice(0, site.pageSize))));
  assert.ok(ui.filters().includes('data-act="tag:"'));
  assert.ok(!ui.cards([{ ...posts[0], title: "<script>" }]).includes("<script>"));
});

test("weather shortcuts and the default resolve to the local city catalog", () => {
  const { weather } = JSON.parse(read("data.js").slice("window.hai=".length));
  const { places } = JSON.parse(read("assets/weather-cities.json"));
  const byId = new Map(places.map((row) => [row[0], row]));
  assert.equal(byId.size, places.length);
  assert.ok(places.length >= 3577);
  assert.equal(new Set(places.map((row) => row[2].split(" · ")[0])).size, 34);
  assert.equal(weather.shortcuts.length, 12);
  for (const row of [weather.defaultPlace, ...weather.shortcuts]) assert.deepEqual(byId.get(row[0]), row);
  assert.ok(weather.defaultPlace.slice(0, 2).includes(site.weatherCity || "合肥"));
  assert.deepEqual(byId.get("101010300").slice(1, 5), ["朝阳", "北京市", "chaoyang", "cy"]);
  for (const [id, name, region, py, abbr, , lat, lon] of places) {
    assert.ok(id && name && region && py && abbr);
    assert.ok(Number.isFinite(lat) && Math.abs(lat) <= 90);
    assert.ok(Number.isFinite(lon) && Math.abs(lon) <= 180);
  }
});
