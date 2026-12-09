/* 먼저 플래너 · 와이파이가 안 되거나 막혀도 열리게 (2026-12-09 문쌤: 스터디카페 와이파이에서 접속이 안 돼요)
   - 한 번 연 화면 · 부품(파이어베이스 · 글꼴)을 이 기기에 담아 둬요
   - 화면(index.html): 인터넷에서 먼저 받아 보고, 3초 안에 안 오면 담아 둔 것으로 열어요 → 고친 화면은 인터넷이 될 때 저절로 바뀌어요
   - 부품: 담아 둔 것을 바로 쓰고, 뒤에서 새것으로 바꿔 둬요
   - 기록 저장(파이어스토어) · 로그인 · AI 는 담지 않아요 (인터넷이 다시 되면 앱이 알아서 올려요)
   고칠 때: 담는 방식을 바꾸면 V 숫자를 하나 올려 주세요 (예전 것을 지워요) */
const V = "first-v1";
const SHELL = "./";                       // 화면은 이 열쇠 하나로 담아요 (?app=1 같은 꼬리는 빼고)
const PRE = ["./", "icon-512.png", "icon-180.png", "privacy.html"];
const PARTS = /^https:\/\/(www\.gstatic\.com\/firebasejs\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/|cdn\.jsdelivr\.net\/)/;
const SAME = /\.(js|css|png|svg|webp|jpg|woff2?|json|html)$/;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(PRE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 화면: 인터넷 먼저 (3초), 안 되면 담아 둔 것
async function page(req){
  const c = await caches.open(V), url = new URL(req.url);
  const key = url.pathname.endsWith("/") ? new URL(SHELL, self.registration.scope).href : url.origin + url.pathname;
  const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
  const late = new Promise(ok => setTimeout(ok, 3000));
  try {
    const r = await Promise.race([net, late]);
    if (r) return r;
  } catch (e) {}
  const hit = await c.match(key);
  if (hit) return hit;
  return net;   // 담아 둔 것도 없으면 (처음 여는 기기) 인터넷을 끝까지 기다려요
}

// 부품: 담아 둔 것 바로, 뒤에서 새것으로
async function part(req, ev){
  const c = await caches.open(V), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; });
  if (hit){ ev.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const mine = url.origin === self.location.origin;
  if (req.mode === "navigate" && mine && url.pathname.startsWith(new URL(self.registration.scope).pathname) && !url.pathname.includes("/admin")){ e.respondWith(page(req)); return; }
  if (PARTS.test(req.url) || (mine && SAME.test(url.pathname) && !url.pathname.endsWith("/sw.js"))){ e.respondWith(part(req, e)); return; }
});
