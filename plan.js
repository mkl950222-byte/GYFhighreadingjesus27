const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const NOW = new Date();
const TODAY = NOW.getFullYear() === 2027 ? `${NOW.getMonth() + 1}/${NOW.getDate()}` : '';
const FIRST_MONTH = NOW.getFullYear() === 2027 ? NOW.getMonth() + 1 : NOW.getFullYear() > 2027 ? 12 : 1;

const CLASSES = { '1A': '1학년 A반', '1B': '1학년 B반', '1C': '1학년 C반', '2A': '2학년 A반', '2B': '2학년 B반', '3': '3학년' };

const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const keep = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const PW = {
  agree: '개인정보 수집 및 이용에 동의해 주셔야 들어갈 수 있습니다.',
  pw: '비밀번호를 적어 주세요.',
  wrong: '비밀번호가 다릅니다. 잊었다면 비밀번호 바꾸기를 눌러 주세요.',
  wait: '비밀번호가 여러 번 틀렸습니다. 10분 뒤에 다시 해 주세요.'
};
function pickOne(box, items, on) {
  box.value = '';
  box.replaceChildren(...items.map(([v, t]) => {
    const b = el('button', '', t);
    b.type = 'button'; b.dataset.v = v;
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { setOne(box, v); if (on) on(v); };
    return b;
  }));
}
function setOne(box, v) { box.value = v; for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); }
/* 학년을 고르면 그 학년의 반이 나옵니다. 반이 하나인 3학년은 바로 정해집니다. */
function pickClass(grade, room, on) {
  const rooms = g => Object.keys(CLASSES).filter(c => c[0] === g && c[1]);
  const show = g => { pickOne(room, rooms(g).map(c => [c, c[1] + '반']), on); room.parentNode.hidden = !rooms(g).length; if (!rooms(g).length) room.value = g; };
  pickOne(grade, [['1', '1학년'], ['2', '2학년'], ['3', '3학년']], g => { show(g); if (on) on(); });
  room.parentNode.hidden = true; room.value = '';
  return c => { setOne(grade, c[0]); show(c[0]); if (c[1]) setOne(room, c); };
}
/* 표시한 날: 저장된 것에 아직 보내지 못한 것을 더합니다 */
const marksOf = m => { const s = new Set(m.marks); for (const [k, v] of Object.entries(m.wait)) v ? s.add(k) : s.delete(k); return s; };
/* 교사는 본인 기록만 봅니다 */
const solo = s => /^교사 /.test(s.who);
/* 강의가 있는 주일 */
const SUNDAYS = PLAN.flatMap(([week], w) => { const d = sunday(w); return FILMS[week] ? [{ w, film: true, key: dayKey(d), m: d.getMonth() + 1, d: d.getDate(), wd: '주일' }] : []; });
const heardOf = m => new Set([...(m.heard || []), ...Object.keys(m.hear || {})]);
const unsent = m => Object.keys(m.wait).length + Object.keys(m.hear || {}).length;
/* 나가도 이어지는 것: 보던 강의 영상, 아직 보내지 못한 표시, 알림 시간을 이름 없이 번호로만 남겼다가
   같은 사람이 다시 들어오면 돌려줍니다. 읽은 날과 들은 강의는 서버에 있습니다 */
function putBy(m, more) {
  if (!m || !m.token) return;
  const id = m.token.split('.')[0], all = Object.entries(keep.get('left') || {}), was = all.find(x => x[0] === id), now = { ...(was && was[1]), film: m.film, wait: m.wait, hear: m.hear, ...more };
  if (keep.get('ring')) { now.bell = keep.get('ring'); keep.set('ring', null); }
  keep.set('left', Object.fromEntries([...all.filter(x => x[0] !== id), [id, now]].slice(-5)));
}
function takeBack(m) {
  const all = keep.get('left') || {}, id = m.token.split('.')[0], x = all[id];
  if (!x) return m;
  delete all[id]; keep.set('left', all);
  if (x.film) m.film = { ...x.film, ...m.film };
  m.wait = { ...x.wait, ...m.wait };
  if (x.hear) m.hear = { ...x.hear, ...m.hear };
  if (x.bell) keep.set('ring', x.bell);
  return m;
}
/* 교역자와 선생님 본인의 읽기 기록. 서버에서 받은 것이 있으면 새로 고칩니다 */
function own(staff, r) {
  let m = keep.get('me');
  if (!m || m.token !== staff.token) m = takeBack({ token: staff.token, name: staff.who, marks: [], wait: {} });
  m.name = staff.who;
  if (r && r.mine) { m.marks = r.mine; m.heard = r.heard; m.key = r.key; }
  keep.set('me', m);
  return m;
}
function forget() {
  if (window.caches) caches.delete('mine');
  if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
}
async function bellOff(leaving) {
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (sub) {
    const r = await api({ do: 'bell', token: me.token, at: '', to: sub.endpoint });
    if (r.error && r.error !== 'auth') throw new Error(r.error);
    await sub.unsubscribe();
  }
  if (leaving) putBy(keep.get('me'), { bell: (keep.get('bell') || {}).at });
  keep.set('bell', null);
}
async function api(body) {
  if (body.token === '' && typeof joining !== 'undefined' && joining) body = { ...body, token: (await joining).token };
  const r = await fetch(API, { method: 'POST', body: JSON.stringify(body), credentials: 'omit' });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
function monthTabs(box, now, pick) {
  box.replaceChildren(...MONTHS.map(m => {
    const b = el('button', '', m + '월');
    b.type = 'button';
    b.setAttribute('aria-pressed', m === now);
    b.onclick = () => pick(m);
    return b;
  }));
  const on = box.children[now - 1];
  box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
}
/* 이용 방법 */
/* 복습하는 날의 기도 */
const PRAY = {"월": "하나님, 지나온 말씀을 다시 펴 봅니다. 잊고 지낸 은혜를 기억나게 하시고, 놓친 말씀이 있어도 낙심하지 않고 오늘 다시 시작하게 해 주세요.", "화": "하나님, 읽은 말씀이 머리에만 머물지 않게 해 주세요. 마음 깊이 새겨 주셔서 오늘 저의 말과 행동에 드러나게 해 주세요.", "수": "하나님, 말씀 속에서 만난 주님의 모습을 기억합니다. 제 형편은 날마다 달라져도 주님은 변하지 않으심을 믿고 의지하게 해 주세요.", "목": "하나님, 말씀 앞에서 깨달은 저의 잘못을 고백합니다. 예수님의 은혜로 용서해 주시고, 성령님의 도우심으로 조금씩 달라지게 해 주세요.", "금": "하나님, 함께 성경을 읽는 친구들과 선생님들을 지켜 주세요. 지친 사람에게 새 힘을 주시고, 서로 격려하며 끝까지 함께 걷게 해 주세요.", "토": "하나님, 한 주 동안 말씀으로 저를 먹여 주셔서 감사합니다. 쉬면서 마음을 가다듬게 하시고, 내일 기쁨으로 주님을 예배하게 해 주세요."};
const GUIDE = [['회원가입', ['로그인 화면 아래의 회원가입을 누릅니다.', ['학생, 담임 및 보조 교사 - 직분, 이름, 생년월일, 학년, 반을 적습니다.', '반을 담당하지 않는 교사 - 이름과 생년월일을 적습니다.'], '비밀번호를 설정합니다.', '선택 항목: 이메일. 비밀번호를 바꿀 때 본인을 확인하는 데에만 쓰며, 적지 않아도 이용할 수 있습니다.', '개인정보 동의에 체크하고 가입하기를 누릅니다.']], ['로그인', ['이름과 비밀번호를 적고 들어가기를 누릅니다.', '비밀번호를 잊었다면 변경해 주세요.']], ['계정 삭제', ['설정에서 계정 삭제를 누릅니다.', '비밀번호를 적고 계정 삭제하기를 누릅니다. 로그인 화면에서는 이름도 함께 적습니다.', '이름과 비밀번호, 그동안의 성경읽기 기록이 모두 지워지며 되돌릴 수 없습니다.']]];
const HELLO = ['안녕하세요.', '여러분의 경건 생활을 돕기 위해 이 사이트를 만들었습니다.', '27년 한 해 하나님의 은혜가 충만하시길 기도합니다.'];
for (const open of document.querySelectorAll('.guide, .about')) open.onclick = () => {
  const hi = open.classList.contains('about'), box = el('dialog', 'how'), close = el('button', 'solid', '닫기'), top = el('h2', '', hi ? '소개' : '이용 방법');
  top.tabIndex = -1; top.autofocus = true;
  box.append(top);
  if (hi) box.append(...HELLO.map(t => el('p', 'hello', t)));
  else for (const [name, steps] of GUIDE) {
    const list = el('ol');
    list.append(...steps.map(s => { const li = el('li'); li.append(...[].concat(s).map(x => el('div', '', x))); return li; }));
    box.append(el('h3', '', name), list);
  }
  close.type = 'button'; close.onclick = () => box.close();
  box.onclose = () => box.remove();
  box.append(close); document.body.append(box); box.showModal(); box.scrollTop = 0;
};
/* 홈 화면에 추가: 안드로이드는 바로 설치 창을, 그 밖에는 방법을 보여 줍니다 */
let install = null;
const desk = matchMedia('(hover: hover) and (pointer: fine)').matches && !/Android|iPhone|iPad/.test(navigator.userAgent);
const added = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
for (const b of document.querySelectorAll('.install')) {
  const once = 'once' in b.dataset;   // 위쪽 탭은 한 번 누르면 사라지고, 로그인 화면의 버튼은 남습니다
  b.hidden = !!added || (once && !!keep.get('added'));
  if (desk) b.textContent = '컴퓨터에 설치';
  b.onclick = async () => {
    if (once) { keep.set('added', 1); b.hidden = true; }
    if (install) { const ask = install; install = null; ask.prompt(); return; }
    const box = el('dialog'), close = el('button', 'solid', '닫기'), list = el('ol');
    const kakao = /KAKAOTALK/i.test(navigator.userAgent), apple = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const steps = desk ? ['Chrome이나 Edge로 엽니다.', '주소창 오른쪽 끝의 설치 그림을 누릅니다. Safari는 파일 메뉴에서 Dock에 추가를 고릅니다.', '설치를 누르면 앱처럼 따로 열립니다.'] : apple ? ['아래 공유 버튼을 누릅니다.', '홈 화면에 추가를 고릅니다.', '오른쪽 위 추가를 누릅니다.'] : ['오른쪽 위 점 세 개를 누릅니다.', '홈 화면에 추가를 고릅니다.', '추가를 누릅니다.'];
    if (kakao) steps.unshift(`카카오톡 화면의 메뉴에서 다른 브라우저로 열기를 눌러 ${apple ? 'Safari' : 'Chrome'}로 엽니다.`);
    list.append(...steps.map(s => el('li', '', s)));
    box.className = 'how'; close.type = 'button';
    close.onclick = () => box.close(); box.onclose = () => box.remove();
    box.append(el('h2', '', b.textContent), list, close);
    document.body.append(box); box.showModal();
  };
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; });
addEventListener('appinstalled', () => { for (const b of document.querySelectorAll('.install')) b.hidden = true; });
async function post(mail) {
  const r = await api({ do: 'report', ...mail });
  if (r.error !== 'server') keep.set('mails', (keep.get('mails') || []).filter(m => m.text !== mail.text));
  return r;
}
setTimeout(async () => { for (const m of keep.get('mails') || []) try { await post(m); } catch { return; } }, 4000);
/* 화면에서 난 오류를 남겨 고칠 수 있게 합니다. 이름은 보내지 않습니다 */
const told = new Set();
function oops(e) {
  const x = e.reason || e.error || e, text = String(x && x.stack || e.message || x).slice(0, 600);
  if (told.has(text) || told.size > 2 || /Failed to fetch|Load failed|NetworkError|AbortError|extension:|ResizeObserver/i.test(text)) return;
  told.add(text);
  api({ do: 'oops', text, page: location.pathname.split('/').pop() || 'index.html', phone: navigator.userAgent }).catch(() => {});
}
addEventListener('error', oops); addEventListener('unhandledrejection', oops);
/* 건의사항: 로그인 화면과 설정 탭에서 같은 창을 엽니다 */
for (const open of document.querySelectorAll('.report')) open.onclick = () => {
  const user = keep.get('me') || keep.get('staff'), box = el('dialog'), label = el('label', '', '내용'), text = el('textarea');
  const about = el('p', '', user ? '적은 내용은 이름과 함께 고등부 담당자에게 메일로 갑니다.' : '적은 내용은 고등부 담당자에게 메일로 갑니다. 답이 필요하면 이름도 적어 주세요.');
  const say = el('p', 'bad'), send = el('button', 'solid', '보내기'), close = el('button', 'plain', '닫기');
  say.setAttribute('role', 'status'); send.type = close.type = 'button';
  text.maxLength = 1000; text.rows = 5; label.append(text);
  text.oninput = () => { say.textContent = ''; };
  close.onclick = () => box.close(); box.onclose = () => box.remove();
  send.onclick = async () => {
    if (!text.value.trim()) { say.textContent = '내용을 적어 주세요.'; return; }
    // 바로 접수했다고 보여 주고 뒤에서 보냅니다. 연결이 안 되면 이 기기에 두었다가 다시 보냅니다
    const mail = { text: text.value, token: user ? user.token : '' }, shown = about.textContent;
    label.hidden = send.hidden = true; say.textContent = ''; about.textContent = '접수되었습니다. 알려 주셔서 고맙습니다.';
    keep.set('mails', [...(keep.get('mails') || []), mail]);
    try {
      const r = await post(mail);
      if (r.ok) return;
      label.hidden = send.hidden = false; about.textContent = shown;
      say.textContent = { many: '오늘은 더 접수할 수 없습니다. 내일 다시 보내 주세요.', auth: '나갔다가 다시 들어온 뒤 보내 주세요.' }[r.error] || '보내지 못했습니다. 잠시 뒤 다시 해 주세요.';
    } catch { about.textContent = '인터넷에 연결되면 보내겠습니다. 알려 주셔서 고맙습니다.'; }
  };
  box.append(el('h2', '', '건의사항'), about, label, say, send, close);
  document.body.append(box); box.showModal();
};
/* 참조: 번역본마다의 저작권 문구 */
const BIBLES = {
  nkr: ['개역개정', NKR],
  sae: ['새번역', '본 사이트에 사용한 『성경전서 새번역』의 저작권은 재단법인 대한성서공회의 소유이며 재단법인 대한성서공회의 허락을 받고 사용하였음.'],
  esv: ['ESV', 'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.'],
  niv: ['NIV', 'THE HOLY BIBLE, NEW INTERNATIONAL VERSION®, NIV® © 1973, 1978, 1984 by Biblica, Inc.® Used by permission. All rights reserved worldwide.']
};
for (const open of document.querySelectorAll('.refs')) open.onclick = () => {
  const box = el('dialog', 'refs'), close = el('button', 'solid', '닫기');
  close.type = 'button'; close.onclick = () => box.close(); box.onclose = () => box.remove();
  box.append(el('h2', '', '참조'));
  for (const v in BIBLES) box.append(el('h3', '', BIBLES[v][0]), el('p', '', BIBLES[v][1]));
  box.append(close); document.body.append(box); box.showModal(); box.scrollTop = 0;
};
/* 스스로 계정 삭제하기. 비밀번호를 한 번 더 적어야 합니다. 로그인 화면에서는 이름도 적습니다 */
function quitting(about, then) {
  const box = el('dialog'), label = el('label', '', '비밀번호'), pw = el('input'), say = el('p', 'bad'), send = el('button', 'solid', '계정 삭제하기'), close = el('button', 'plain', '닫기'), line = el('div', 'secret'), look = el('button', '', '보기');
  pw.type = 'password'; pw.maxLength = 100; pw.autocapitalize = 'off'; pw.spellcheck = false; pw.setAttribute('autocorrect', 'off'); pw.autocomplete = 'current-password'; label.append(pw); line.append(label, look);
  look.type = 'button'; look.setAttribute('aria-pressed', false);
  look.onclick = () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; look.textContent = on ? '숨기기' : '보기'; look.setAttribute('aria-pressed', on); };
  const who = el('input'), names = el('label', '', '이름'); who.maxLength = 20; who.autocomplete = 'name'; names.append(who);
  say.setAttribute('role', 'status'); send.type = close.type = 'button';
  who.oninput = pw.oninput = () => { say.textContent = ''; };
  close.onclick = () => box.close(); box.onclose = () => box.remove();
  send.onclick = async () => {
    if (!me && !who.value.trim()) { say.textContent = '이름을 적어 주세요.'; return; }
    if (!pw.value) { say.textContent = PW.pw; return; }
    send.disabled = true;
    try {
      const on = me || await api({ do: 'login', name: who.value, pw: pw.value });
      const r = on.error ? on : await api({ do: 'quit', token: on.token, pw: pw.value });
      if (r.ok) { names.remove(); line.remove(); say.remove(); send.remove(); box.children[1].textContent = '계정과 기록을 모두 지웠습니다.'; await then(on); return; }
      say.textContent = { wrong: '비밀번호가 다릅니다.', wait: PW.wait, none: '가입한 이름을 찾지 못했습니다.', name: '가입한 이름을 찾지 못했습니다.', which: '같은 이름으로 가입한 직분이 여럿입니다. 지울 계정으로 로그인한 뒤 설정에서 지워 주세요.', auth: '나갔다가 다시 들어온 뒤 해 주세요.', last: '교역자가 한 명뿐이라 지울 수 없습니다. 다른 교역자를 먼저 허용해 주세요.' }[r.error] || '지우지 못했습니다. 잠시 뒤 다시 해 주세요.';
    } catch { say.textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
    send.disabled = false;
  };
  box.append(el('h2', '', '계정 삭제'), el('p', '', about + ' 이미 보낸 건의사항은 남습니다.'), ...(me ? [] : [names]), line, say, send, close);
  document.body.append(box); box.showModal();
}
/* 앱을 켜 둔 채 날이 바뀌면 오늘 날짜로 다시 엽니다 */
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && new Date().toDateString() !== NOW.toDateString()) location.reload(); });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  if (parent === window && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage('ask');
  /* 새 판이 있으면 바꿉니다. 말씀을 읽거나 무엇을 적는 중이면 건드리지 않습니다 */
  navigator.serviceWorker.onmessage = e => {
    const using = document.querySelector('dialog[open], #day:not([hidden]), #reader.on') || [...document.querySelectorAll('.gate input:not([type=checkbox])')].some(i => i.value);
    if (e.data === 'new' && parent === window && !using) location.reload();
  };
}
