// オフラインで使うためのサービスワーカー
// まず保存してある版を表示し、つながっていれば裏で最新版を取りに行く（次に開いたときに新しい版になる）
// 問題を更新したら CACHE の番号を上げる（v1 → v2）
const CACHE = "hcit-v6";
const FILES = [
  "./css/theme.css", "./css/wide.css", "./js/keys.js", "./img/ecg.svg",
  "./", "./index.html", "./manifest.webmanifest", "./css/style.css", "./fonts/barlow-condensed-600.woff2", "./fonts/barlow-condensed-700.woff2",
  "./js/topics.js", "./js/drills.js", "./js/q_it1.js", "./js/q_it2.js", "./js/q_sys1.js", "./js/q_sys2.js", "./js/q_med1.js", "./js/q_med2.js",
  "./js/q_it3.js", "./js/q_sys3.js", "./js/q_sys4.js", "./js/q_med3.js", "./js/app.js",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      // 同じ github.io に置いたほかのアプリの保存分は消さない
      .then(keys => Promise.all(keys.filter(k => k.startsWith("hcit-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request)
      .then(res => { if (res.ok) c.put(e.request, res.clone()); return res; })
      .catch(() => hit);
    return hit || net;
  })));
});
