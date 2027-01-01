const API = 'https://script.google.com/macros/s/AKfycbytGwJxyO1ULP7Yq8BOsXxrtJYV3ZKH2VF0pqkFaUImLK7zAcA7_X1yDxQz8YoklPLY/exec';
const BELL = true;
const NKR = '본 사이트에 사용한 『성경전서 개역개정판』의 저작권은 재단법인 대한성서공회의 소유이며 재단법인 대한성서공회의 허락을 받고 사용하였음.';   // 본문 아래에 보입니다
/* 판 번호는 올리기 전에 ver.sh가 적습니다. 기기에 남아 있던 지난 화면이 새 파일을 불러왔으면, 남은 것을 비우고 화면을 새로 받습니다 */
const PAN = 'c60fff44';
(() => {
  const v = new URL(document.currentScript.src).searchParams.get('v'), name = 'pan' + location.pathname;
  let n = 9;
  try { if (!v || v === PAN) { sessionStorage.removeItem(name); return; } n = +sessionStorage.getItem(name) || 0; if (n < 2) sessionStorage.setItem(name, n + 1); } catch {}
  if (n > 1) return;   // 두 번 해도 그대로면 있는 대로 보여 줍니다
  window.stale = true;
  document.documentElement.style.visibility = 'hidden';
  (async () => {
    try { const b = await caches.open('reading-2027'), at = new URL('./', location).href; for (const q of await b.keys()) if (/^([\w-]+\.(html|js|css))?(\?|$)/.test(q.url.replace(at, ''))) await b.delete(q); } catch {}
    setTimeout(() => location.reload(), n * 2000);
  })();
})();
