// 출석표는 /chulseok/ 로 옮겼습니다. 기기에 남은 예전 화면을 지우고 새 주소로 보냅니다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('chulseok-')) await caches.delete(n);
  await self.clients.claim();
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) await c.navigate('/chulseok/').catch(() => {});
})()));
