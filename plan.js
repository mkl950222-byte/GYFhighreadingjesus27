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
const GUIDE = ['로그인 방법', ['직분, 이름, 학년, 반을 넣습니다. 교역자는 이름과 생년월일을, 교사는 이름만 적습니다.', '비밀번호를 적습니다. 처음이면 쓰고 싶은 것으로 정합니다.', '개인정보 동의에 체크하고 들어가기를 누릅니다.', '비밀번호를 잊었다면 변경해 주세요.']];
for (const open of document.querySelectorAll('.guide')) open.onclick = () => {
  const box = el('dialog', 'how'), close = el('button', 'solid', '닫기'), top = el('h2', '', GUIDE[0]);
  top.tabIndex = -1; top.autofocus = true;
  box.append(top);
  const list = el('ol');
  list.append(...GUIDE[1].map(s => el('li', '', s)));
  box.append(list);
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
$('#refs').onclick = () => {
  const box = el('dialog', 'refs'), close = el('button', 'solid', '닫기');
  close.type = 'button'; close.onclick = () => box.close(); box.onclose = () => box.remove();
  box.append(el('h2', '', '참조'));
  for (const v in BIBLES) box.append(el('h3', '', BIBLES[v][0]), el('p', '', BIBLES[v][1]));
  box.append(close); document.body.append(box); box.showModal(); box.scrollTop = 0;
};
/* 스스로 계정 삭제하기. 비밀번호를 한 번 더 적어야 합니다 */
/* 본인 확인 질문. 순서를 바꾸면 이미 정한 사람의 질문이 달라지므로 바꾸지 않습니다 */
const ASKS = ['가장 기억에 남는 선생님의 이름은?', '어릴 때 가장 아끼던 물건은?', '가장 기억에 남는 여행지는?', '가장 감명 깊게 읽은 책은?', '나만 아는 한마디는?'];
const fillAsks = box => box.replaceChildren(...ASKS.map((t, i) => { const o = el('option', '', t); o.value = i; return o; }));
const SHORT = '답을 두 글자 이상 적어 주세요.';
/* 처음 정할 때는 답만, 바꿀 때는 지금 비밀번호도 적습니다 */
function asking(first) {
  const box = el('dialog'), q = el('label', '', '질문'), pick = el('select'), a = el('label', '', '답'), input = el('input'), p = el('label', '', '지금 비밀번호'), pw = el('input'), say = el('p', 'bad'), send = el('button', 'solid', '정하기'), close = el('button', 'plain', first ? '다음에' : '닫기');
  fillAsks(pick); q.append(pick); input.maxLength = 60; input.autocomplete = 'off'; input.autocapitalize = 'off'; a.append(input);
  pw.type = 'password'; pw.maxLength = 100; pw.autocomplete = 'current-password'; p.append(pw); p.hidden = true;
  say.setAttribute('role', 'status'); send.type = close.type = 'button';
  input.oninput = pw.oninput = () => { say.textContent = ''; };
  close.onclick = () => box.close(); box.onclose = () => box.remove();
  send.onclick = async () => {
    if (input.value.replace(/\s/g, '').length < 2) return say.textContent = SHORT;
    if (!p.hidden && !pw.value) return say.textContent = PW.pw;
    send.disabled = true;
    try {
      const r = await api({ do: 'ask', token: me.token, ask: +pick.value, answer: input.value, pw: pw.value });
      if (r.ok) { q.remove(); a.remove(); p.remove(); say.remove(); send.remove(); close.textContent = '닫기'; box.children[1].textContent = '정했습니다. 비밀번호를 바꿀 때 이 질문의 답을 적습니다.'; return; }
      if (r.error === 'pw') { p.hidden = false; say.textContent = '이미 정한 질문이 있습니다. 바꾸려면 지금 비밀번호를 적어 주세요.'; pw.focus(); }
      else say.textContent = { wrong: '비밀번호가 다릅니다.', wait: PW.wait, short: SHORT, auth: '나갔다가 다시 들어온 뒤 해 주세요.' }[r.error] || '정하지 못했습니다. 잠시 뒤 다시 해 주세요.';
    } catch { say.textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
    send.disabled = false;
  };
  box.append(el('h2', '', '본인 확인 질문'), el('p', '', '비밀번호를 바꿀 때 본인인지 확인합니다. 친구가 짐작하기 어려운 답을 적고 기억해 두세요.'), q, a, p, say, send, close);
  document.body.append(box); box.showModal();
}
for (const b of document.querySelectorAll('#asks')) b.onclick = () => asking();
/* 질문을 정하기 전에 가입한 사람에게 하루에 한 번 정하게 합니다 */
function askFirst(r) {
  const today = new Date().toDateString();
  if (r.ask !== false || parent !== window || keep.get('askLater') === today || document.querySelector('dialog[open], #day:not([hidden]), #reader.on')) return;
  keep.set('askLater', today); asking(true);
}
function quitting(about, then) {
  const box = el('dialog'), label = el('label', '', '비밀번호'), pw = el('input'), say = el('p', 'bad'), send = el('button', 'solid', '계정 삭제하기'), close = el('button', 'plain', '닫기'), line = el('div', 'secret'), look = el('button', '', '보기');
  pw.type = 'password'; pw.maxLength = 100; pw.autocapitalize = 'off'; pw.spellcheck = false; pw.setAttribute('autocorrect', 'off'); pw.autocomplete = 'current-password'; label.append(pw); line.append(label, look);
  look.type = 'button'; look.setAttribute('aria-pressed', false);
  look.onclick = () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; look.textContent = on ? '숨기기' : '보기'; look.setAttribute('aria-pressed', on); };
  say.setAttribute('role', 'status'); send.type = close.type = 'button';
  pw.oninput = () => { say.textContent = ''; };
  close.onclick = () => box.close(); box.onclose = () => box.remove();
  send.onclick = async () => {
    if (!pw.value) { say.textContent = PW.pw; return; }
    send.disabled = true;
    try {
      const r = await api({ do: 'quit', token: me.token, pw: pw.value });
      if (r.ok) { line.remove(); say.remove(); send.remove(); box.children[1].textContent = '계정과 기록을 모두 지웠습니다.'; await then(); return; }
      say.textContent = { wrong: '비밀번호가 다릅니다.', wait: PW.wait, auth: '나갔다가 다시 들어온 뒤 해 주세요.', last: '교역자가 한 명뿐이라 지울 수 없습니다. 다른 교역자를 먼저 허용해 주세요.' }[r.error] || '지우지 못했습니다. 잠시 뒤 다시 해 주세요.';
    } catch { say.textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
    send.disabled = false;
  };
  box.append(el('h2', '', '계정 삭제'), el('p', '', about + ' 이미 보낸 건의사항은 남습니다.'), line, say, send, close);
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
