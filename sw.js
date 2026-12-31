// 연결이 없을 때도 화면이 열리게 마지막으로 받은 파일을 남겨 둡니다.
importScripts('days.js');
const BOX = 'reading-2027';
const FILES = ['./', 'index.html', 'staff.html', 'style.css', 'config.js', 'days.js', 'plan.js', 'quiz.js', 'student.js', 'staff.js',
  'nanumsquare-regular.woff2', 'nanumsquare-bold.woff2', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(b => b.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
/* 받아 둔 것을 먼저 보여 줍니다. 판 번호(?v=)가 붙은 파일은 바뀌지 않으니 그대로 쓰고, 나머지는 뒤에서 새로 받아 둡니다.
   화면(html)이 달라졌으면 열려 있는 화면에 알립니다 */
/* 방금 연 화면이 지난 판이면, 물어보는 화면에 알려 줍니다 */
let turned = Promise.resolve(false);
self.addEventListener('message', e => { if (e.data === 'ask') e.waitUntil(turned.then(yes => yes && e.source.postMessage('new'))); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const page = e.request.mode === 'navigate', key = page ? u.origin + u.pathname : e.request, fixed = u.searchParams.has('v');
  const box = caches.open(BOX), keepAlive = [];
  const fresh = async () => {
    const r = await fetch(e.request, { cache: 'no-cache' }), b = await box;
    if (r.ok) { const copy = r.clone(); if (fixed) await b.delete(u.origin + u.pathname, { ignoreSearch: true }); await b.put(key, copy); }
    return r;
  };
  const answer = (async () => {
    const b = await box, old = await b.match(key);
    if (fixed && old) return old;
    const was = page && old ? old.clone().text() : null, job = fresh(), copy = page && old ? job.then(r => r.clone().text()) : null;
    keepAlive.push(job.catch(() => {}));
    if (!old) return job.catch(async err => { const any = await b.match(key, { ignoreSearch: true }); if (any) return any; throw err; });
    if (page) keepAlive.push(turned = job.then(async r => { const [a, b] = await Promise.all([was, copy]); return !!r && a !== b; }).catch(() => false));
    return old;
  })();
  e.respondWith(answer);
  e.waitUntil(answer.then(() => Promise.all(keepAlive), () => {}));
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
