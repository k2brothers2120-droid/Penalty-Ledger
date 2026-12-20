// ★ アプリを更新したらここのバージョン番号を上げる（例: pl-v10 → pl-v11）
const CACHE_NAME = 'pl-v10';
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (e) => {
  // ブラウザの一時保存を通さず、最新のファイルを取りにいく
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 画面上の「更新する」（前の版では更新バナー）を押すと切り替わる
self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  // Firebase などほかのサイトとの通信と、読み込み以外は触らない（常に最新のデータを取る）
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // 画面（index.html）はネットにつながるときは最新を取り、つながらないときは保存した分を出す
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)); }
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }
  // アイコンなどは保存した分を優先
  e.respondWith(caches.match(req).then((cached) => cached || fetch(req)));
});
