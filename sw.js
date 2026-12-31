// 연결이 없을 때도 화면이 열리게 마지막으로 받은 파일을 남겨 둡니다.
const BOX = 'reading-2027';
const FILES = ['./', 'index.html', 'staff.html', 'style.css', 'config.js', 'plan.js', 'student.js', 'staff.js',
  'nanumsquare-regular.woff2', 'nanumsquare-bold.woff2', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(b => b.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX);
    try {
      const r = await fetch(e.request, { cache: 'no-cache' });
      if (r.ok) await box.put(e.request, r.clone());
      return r;
    } catch (err) {
      const old = await box.match(e.request, { ignoreSearch: true });
      if (old) return old;
      throw err;
    }
  })());
});
