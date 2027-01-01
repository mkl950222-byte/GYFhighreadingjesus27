// 어느 기기인지 먼저 알아 두고, 기기에 맞는 설치 방식을 고릅니다.
'use strict';
const UA = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/.test(UA);
const safari = !droid && /Safari\//.test(UA) && !/Chrom|Edg|CriOS|FxiOS|EdgiOS/.test(UA), apple = ios || safari;
// 카카오톡 같은 앱 속 화면에서는 추가할 수 없다
const inapp = /KAKAOTALK|NAVER\(|Instagram|FBA[NV]|\bLine\//i.test(UA) || (droid ? /; wv\)/.test(UA) : ios && !/Safari\//.test(UA));
const inside = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let ask = null, asked = () => {};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; asked(); });
// 아이폰과 Mac의 Safari는 추가한 앱의 저장 공간을 따로 둔다. 그래서 첫 주소가 정해진 manifest 대신 지금 열린 전용 주소 그대로 추가되게 한다
document.head.append(Object.assign(document.createElement(apple ? 'meta' : 'link'), apple ? { name: 'apple-mobile-web-app-capable', content: 'yes' } : { rel: 'manifest', href: 'manifest.webmanifest' }));
// 아이폰에서 여는 동안 보이는 표지. 화면 크기마다 그림이 따로 있어야 한다
if (ios) document.head.append(Object.assign(document.createElement('link'), { rel: 'apple-touch-startup-image', href: `open-${Math.min(screen.width, screen.height)}x${Math.max(screen.width, screen.height)}x${devicePixelRatio}.png` }));
