// 연결이 없어도 화면이 열리게 마지막 파일을 남겨 둡니다. 이름과 기록은 여기에 없습니다.
const BOX = 'chulseok-1', FILES = ['./', 'style.css', 'config.js', 'app.js', 'manifest.webmanifest', 'nanumsquare-regular.woff2', 'nanumsquare-bold.woff2', 'nanumsquare-extrabold.woff2', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(b => b.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('chulseok-') && n !== BOX).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).href : u.origin + u.pathname, still = /\.(woff2|png)$/.test(u.pathname);
  e.respondWith((async () => {
    const b = await caches.open(BOX), old = await b.match(key);
    if (still && old) return old;
    const net = fetch(key, { cache: 'no-cache' }).then(async r => { if (r.ok) await b.put(key, r.clone()); return r; });
    if (!old) return net;
    net.catch(() => {});
    // 새 것을 먼저 찾고, 2초 안에 못 받으면 남겨 둔 것으로 연다
    return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(r => setTimeout(() => r(old), 2000))]);
  })());
});
