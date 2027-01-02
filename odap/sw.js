/* 만들어진 파일이에요. 원본은 tools/sw.src.js, 만드는 법은 node odap/tools/mk.mjs */
/* 오답로그: 인터넷이 없는 곳에서도 오답 풀기
   - 앱 화면(첫 주소)은 인터넷이 되면 새것을 쓰고, 안 되거나 3초 안에 안 오면 담아 둔 것을 쓴다
   - 글 자료, 글꼴은 담아 둔 것을 먼저 쓴다. 로그인과 기록 저장(firestore 등)은 건드리지 않는다 */
const V = "odap-vdcb4b80b", FONT = "odap-font", LIST = ["./","app.js?v=649e0871","style.css?v=e24cf9e7","math.js?v=dd3b3cec","data.js?v=c77b4d39","widget.js?v=93e5200c","login.js?v=4b547ecf","favicon.png","icon-180.png","pv/h1.webp","pv/h2.webp","pv/h3.webp","pv/h4.webp","pv/h5.webp","st/confirm.webp","st/did.webp","st/electric.webp","st/gauss.webp","st/majority.webp","st/piwheel.webp","st/polyhedra.webp","st/ring.webp","st/ruler.webp","st/search.webp","st/spacing.webp","st/steps.webp","st/supil.webp","st/tape1.webp","st/tape2.webp","st/tape3.webp","st/vague.webp","privacy.html","/help.js","/maum/UNZ.woff2"];
const FAR = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com\/firebasejs)\//;
const HOME = new URL("./", self.location).href;

self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(V), old = await caches.keys();
  // 스티커처럼 이미 담아 둔 것도 새 판에서는 다시 확인해 받는다 (여섯 개씩)
  const L = [...LIST], must = new Set(LIST.slice(0, 2));
  const one = async u => { try { const r = await fetch(new Request(u, { cache:"no-cache" })); if (!r.ok) throw 0; await c.put(u, r); }
    catch (x) { for (const k of old){ const h = k !== V && await (await caches.open(k)).match(u); if (h) return c.put(u, h); } if (must.has(u)) throw x; } };
  await Promise.all(Array.from({ length:6 }, async () => { while (L.length) await one(L.shift()); }));
  await self.skipWaiting();
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("odap-v") && k !== V && k !== FONT) await caches.delete(k);
  await self.clients.claim();
})()));

const late = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms))]);

self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET") return;
  if (FAR.test(q.url)) return e.respondWith((async () => {
    const c = await caches.open(FONT), h = await c.match(q.url); if (h) return h;
    const r = await fetch(q); if (r.ok || r.type === "opaque") c.put(q.url, r.clone()); return r;
  })());
  if (u.origin !== self.location.origin) return;
  if (q.mode === "navigate"){
    const page = u.origin + u.pathname; if (page !== HOME && page !== HOME + "index.html" && page !== HOME + "privacy.html") return;
    const key = page === HOME + "privacy.html" ? "privacy.html" : "./";
    return e.respondWith((async () => {
      const c = await caches.open(V), h = await c.match(key);
      try { const r = await (h ? late(fetch(q), 3000) : fetch(q)); if (r.ok) return r; return h || r; } catch (x) { return h || Response.error(); }
    })());
  }
  if (!u.pathname.startsWith(new URL(HOME).pathname) && !["/help.js", "/maum/UNZ.woff2"].includes(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(V), h = await c.match(q.url) || await c.match(u.origin + u.pathname + u.search);
    // 프로그램 조각은 인터넷이 되면 새것으로, 나머지는 담아 둔 것 먼저
    if (h && !/\.js$/.test(u.pathname) || h && u.search) return h;
    try { const r = await (h ? late(fetch(q), 3000) : fetch(q)); return r.ok || !h ? r : h; } catch (x) { return h || Response.error(); }
  })());
});

/* 처음 온 날에는 글꼴이 이 파일보다 먼저 받아진다. 앱이 알려 준 주소를 마저 담고 끝나면 답한다 */
self.addEventListener("message", e => { if (!e.data || !e.data.fonts) return; e.waitUntil((async () => {
  const c = await caches.open(FONT); let ok = true;
  for (const u of e.data.fonts) if (FAR.test(u) && !await c.match(u)) try { await c.add(new Request(u, { mode:"cors" })); } catch (x) { ok = false; }
  e.ports[0] && e.ports[0].postMessage(ok);
})()); });
