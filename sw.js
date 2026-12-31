// 연결이 없을 때도 화면이 열리게 마지막으로 받은 파일을 남겨 둡니다.
importScripts('days.js');
const BOX = 'reading-2027';
const FILES = ['./', 'index.html', 'staff.html', 'style.css', 'config.js', 'days.js', 'plan.js', 'student.js', 'staff.js',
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
/* 알림: 서버는 빈 신호만 보내고, 글은 이 휴대폰에 남아 있는 기록으로 만듭니다 */
self.addEventListener('push', e => e.waitUntil((async () => {
  let on = new Set();
  try { const r = await (await caches.open('mine')).match('marks'); if (r) on = new Set(await r.json()); } catch {}
  const now = new Date(), { x, title } = today(now), n = streak(on, now), did = x && on.has(x.key);
  const run = did ? `연속 ${n}일째 읽었습니다. ` : n && x ? `지금까지 연속 ${n}일입니다. ` : '';
  if (navigator.setAppBadge && x && !did) navigator.setAppBadge(1).catch(() => {});
  await self.registration.showNotification(did ? '오늘 말씀을 읽었습니다' : title, { body: run + daily(now), icon: 'icon-192.png', tag: 'today', lang: 'ko', data: x && x.text !== '복습' && !did ? '#' + x.key.replace('/', '-') : '' });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('index.html' + (e.notification.data || ''), self.registration.scope).href;
  e.waitUntil((async () => {
    const [w] = await self.clients.matchAll({ type: 'window' });
    if (!w) return self.clients.openWindow(url);
    await w.focus();
    return w.navigate(url).catch(() => {});
  })());
});
