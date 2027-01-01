// 연결이 없어도 열리게 화면 파일만 받아 둔다. 기록은 여기에 없다.
const BOX='attendance-a62c3b7d', FILES=['./','index.html','manifest.webmanifest','nanumsquare-regular.woff2','nanumsquare-bold.woff2','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(BOX).then(b=>b.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('attendance-')&&n!==BOX).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(BOX).then(async b=>await b.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true})??fetch(e.request)))});
