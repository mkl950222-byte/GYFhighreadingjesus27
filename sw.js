// 연결이 없을 때도 화면이 열리게 마지막으로 받은 파일을 남겨 둡니다.
importScripts('days.js');
const BOX = 'reading-2027';
const PAGES = ['./', 'index.html', 'staff.html'], FILES = ['nanumsquare-regular.woff2', 'nanumsquare-bold.woff2', 'icon-192.png'];
/* 화면(html)과 그 화면이 쓰는 판의 파일은 한 묶음으로 남깁니다. 파일을 다 받은 뒤에 화면을 바꾸고, 쓰지 않는 지난 판은 그다음에 지웁니다.
   지난 화면이 새 파일을 불러와 멈추는 일을 막으려는 것이니 순서를 바꾸지 마세요 */
const parts = (html, at) => [...html.matchAll(/(?:src|href)="([\w-]+\.(?:js|css)\?v=\w+)"/g)].map(m => new URL(m[1], at).href);
let line = Promise.resolve();
const mine = u => u.startsWith(self.registration.scope) && !u.slice(self.registration.scope.length).includes('/') && /\.(js|css)$/.test(new URL(u).pathname);
const inTurn = job => line = line.then(job, job);
const store = (url, r) => inTurn(async () => {
  const b = await caches.open(BOX), copy = r.clone(), was = await b.match(url);
  const need = new Set(was ? parts(await was.text(), url) : []);   // 지금 열리는 중인 지난 화면의 파일은 다음번에 지웁니다
  await Promise.all(parts(await r.text(), url).map(async u => {
    if (await b.match(u)) return;
    const f = await fetch(u, { cache: 'no-cache' });
    if (!f.ok) throw Error(u);
    await b.put(u, f);
  }));
  await b.put(url, copy);
  const all = await b.keys();
  for (const q of all) if (/(\/|\.html)$/.test(new URL(q.url).pathname)) parts(await (await b.match(q)).text(), q.url).forEach(u => need.add(u));
  await Promise.all(all.filter(q => mine(q.url) && !need.has(q.url)).map(q => b.delete(q)));
});
self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(BOX)).addAll(FILES);
  for (const f of PAGES) { const url = new URL(f, self.registration.scope).href, r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw Error(f); await store(url, r); }
  await self.skipWaiting();
})()));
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
  let saved;
  const fresh = async () => {
    const r = await fetch(e.request, { cache: 'no-cache' }), b = await box;
    if (r.ok && page) keepAlive.push(saved = store(key, r.clone()));
    else if (r.ok) { const copy = r.clone(); if (fixed && !/\.(js|css)$/.test(u.pathname)) await b.delete(u.origin + u.pathname, { ignoreSearch: true }); await b.put(key, copy); }
    return r;
  };
  const answer = (async () => {
    const b = await box, old = await b.match(key);
    if (fixed && old) return old;
    const was = page && old ? old.clone().text() : null, job = fresh(), copy = page && old ? job.then(r => r.clone().text()) : null;
    keepAlive.push(job.catch(() => {}));
    if (!old) return job.catch(async err => { const any = await b.match(key, { ignoreSearch: true }); if (any) return any; throw err; });
    if (page) keepAlive.push(turned = job.then(async r => { const [a, b] = await Promise.all([was, copy]); await saved; return !!r && a !== b; }).catch(() => false));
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
