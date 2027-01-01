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
const solo = s => /^교사 |[(](교사|부장|부감|총무|회계|찬양)[)]$/.test(s.who);
const POSTS = [['부장', '부장'], ['부감', '부감'], ['총무', '총무'], ['회계', '회계'], ['찬양', '찬양'], ['', '교사']];   // 직분이 교사일 때 고르는 것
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
/* 로그인 유지를 끈 기기에서는 앱이나 창을 닫았다가 열면 나간 것으로 합니다. 못 보낸 표시와 알림 시간은 나갈 때처럼 남깁니다 */
if (keep.get('brief') && !sessionStorage.getItem('on') && keep.get('me')) {
  const was = keep.get('me'), bell = keep.get('bell');
  putBy(was, bell ? { bell: bell.at } : {});
  for (const k of ['me', 'staff', 'seen', 'bell']) keep.set(k, null);
  forget();
  if (bell) (async () => {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) { await api({ do: 'bell', token: was.token, at: '', to: sub.endpoint }); if (!keep.get('bell')) await sub.unsubscribe(); }
  })().catch(() => {});
}
try { sessionStorage.setItem('on', 1); } catch {}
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
const PRAY = {"월": "말씀으로 저를 기르시는 하나님, 지나온 말씀을 다시 펼 수 있게 하셔서 감사합니다. 저는 들은 말씀을 쉽게 잊고, 놓친 날이 있으면 그만두고 싶어집니다. 잊고 지낸 은혜를 기억나게 하시고, 늦었다고 낙심하지 않고 오늘 다시 시작하게 해 주세요.", "화": "살아 계신 하나님, 저의 마음과 생각을 비추는 말씀을 주셔서 감사합니다. 읽은 것을 아는 데서 멈추고 그대로 살지 못한 저를 용서해 주세요. 성령님, 말씀을 마음 깊이 새겨 주셔서 오늘 저의 말과 행동에 드러나게 해 주세요.", "수": "변하지 않으시는 하나님, 말씀 속에서 만난 주님의 모습을 기억하며 찬양합니다. 저의 마음은 날마다 달라지고 작은 일에도 흔들립니다. 어제도 오늘도 한결같으신 주님을 의지하게 하시고, 읽은 약속을 붙들고 한 걸음씩 걷게 해 주세요.", "목": "용서하시는 하나님, 말씀 앞에 서니 감추고 싶은 저의 잘못이 보입니다. 변명하지 않고 주님께 고백하오니, 예수님의 은혜로 깨끗하게 해 주세요. 성령님의 도우심을 따라 같은 자리에서도 다른 선택을 하게 하시고, 조금씩 예수님을 닮게 해 주세요.", "금": "우리를 한 몸으로 부르신 하나님, 함께 성경을 읽는 친구들과 선생님들을 주셔서 감사합니다. 지친 사람에게는 새 힘을, 아픈 사람에게는 위로를 주세요. 저도 앞서가려고만 하지 않고 곁의 사람을 격려하며, 끝까지 함께 걷게 해 주세요.", "토": "쉼을 주시는 하나님, 한 주 동안 말씀으로 저를 먹이시고 지켜 주셔서 감사합니다. 분주했던 마음과 잘하지 못한 일들을 주님께 맡깁니다. 오늘은 평안히 쉬게 하시고, 내일은 부활하신 주님을 기뻐하며 온 마음으로 예배하게 해 주세요."};
const GUIDE = [['회원가입', ['로그인 화면 아래의 회원가입을 누릅니다.', ['학생, 담임 및 보조 교사 - 직분, 이름, 생년월일, 학년, 반을 적습니다.', '반을 담당하지 않는 교사 - 이름과 생년월일을 적습니다.'], '비밀번호를 설정합니다.', '선택 항목: 이메일. 비밀번호를 바꿀 때 본인을 확인하는 데에만 쓰며, 적지 않아도 이용할 수 있습니다.', '개인정보 동의에 체크하고 가입하기를 누릅니다.']], ['로그인', ['이름과 비밀번호를 적고 들어가기를 누릅니다.', '비밀번호를 잊었다면 변경해 주세요.']], ['계정 삭제', ['로그인한 뒤 설정에서 마이페이지를 열고 맨 아래 계정 삭제를 누릅니다.', '비밀번호를 적고 계정 삭제하기를 누릅니다.', '이름과 비밀번호, 그동안의 성경읽기 기록이 모두 지워지며 되돌릴 수 없습니다.']]];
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
  if (window.stale || told.has(text) || told.size > 2 || /Failed to fetch|Load failed|NetworkError|AbortError|extension:|ResizeObserver/i.test(text)) return;
  told.add(text);
  api({ do: 'oops', text, page: location.pathname.split('/').pop() || 'index.html', phone: navigator.userAgent }).catch(() => {});
}
addEventListener('error', oops); addEventListener('unhandledrejection', oops);
/* 건의사항: 로그인 화면과 설정 탭에서 같은 창을 엽니다 */
for (const open of document.querySelectorAll('.report')) open.onclick = () => {
  const box = el('dialog'), label = el('label', '', '내용'), text = el('textarea');
  const about = el('p', '', '이름 없이 익명으로 보냅니다. 답이 필요하면 내용에 이름을 적어 주세요.');
  const say = el('p', 'bad'), send = el('button', 'solid', '보내기'), close = el('button', 'plain', '닫기');
  say.setAttribute('role', 'status'); send.type = close.type = 'button';
  text.maxLength = 1000; text.rows = 5; label.append(text);
  text.oninput = () => { say.textContent = ''; };
  close.onclick = () => box.close(); box.onclose = () => box.remove();
  send.onclick = async () => {
    if (!text.value.trim()) { say.textContent = '내용을 적어 주세요.'; return; }
    // 바로 접수했다고 보여 주고 뒤에서 보냅니다. 연결이 안 되면 이 기기에 두었다가 다시 보냅니다
    const mail = { text: text.value }, shown = about.textContent;
    label.hidden = send.hidden = true; say.textContent = ''; about.textContent = '접수되었습니다. 알려 주셔서 고맙습니다.';
    keep.set('mails', [...(keep.get('mails') || []), mail]);
    try {
      const r = await post(mail);
      if (r.ok) return;
      label.hidden = send.hidden = false; about.textContent = shown;
      say.textContent = { many: '오늘은 더 접수할 수 없습니다. 내일 다시 보내 주세요.' }[r.error] || '보내지 못했습니다. 잠시 뒤 다시 해 주세요.';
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
/* 마이페이지: 본인의 정보와 비밀번호를 바꿉니다. 설정 탭을 열 때 미리 받아 둡니다 */
let pages = null;
function paging() { if (me && (!pages || pages.token !== me.token)) pages = { token: me.token, job: api({ do: 'page', token: me.token }).catch(() => ({ error: 'net' })) }; return pages && pages.job; }
function myPage(quit, then) {
  const box = el('dialog', 'mine'), body = el('div'), say = el('p', 'bad'), send = el('button', 'solid', '저장'), close = el('button', 'plain', '닫기'), top = el('h2', '', '마이페이지');
  const field = (name, o) => { const l = el('label', '', name), i = Object.assign(el('input'), { maxLength: 100, spellcheck: false, autocapitalize: 'off', ...o }); l.append(i); body.append(l); return i; };
  const pick = (name, hide) => { const p = el('div', 'pick'), d = el('div'); p.append(el('span', '', name), d); p.hidden = !!hide; body.append(p); return d; };
  const WORDS = { ...PW, wrong: '지금 비밀번호가 다릅니다.', name: '이름은 한글이나 영어로 두 글자 이상 적어 주세요.', cls: '학년과 반을 골라 주세요.', birth: '생년월일을 숫자 여덟 자리로 적어 주세요.', email: '이메일 주소를 다시 확인해 주세요.', same: '같은 이름으로 가입한 사람이 이미 있습니다.', auth: '나갔다가 다시 들어온 뒤 해 주세요.', net: '인터넷 연결을 확인하고 다시 해 주세요.' };
  top.tabIndex = -1; top.autofocus = true; say.setAttribute('role', 'status'); send.type = close.type = 'button'; send.hidden = true;
  body.append(el('p', '', '불러오고 있습니다.'));
  close.onclick = () => box.close(); box.onclose = () => box.remove();
  const gone = el('button', 'gone', '계정 삭제'); gone.type = 'button'; gone.id = 'quit'; gone.onclick = () => { box.close(); quit(); };
  box.append(top, body, say, send, close, gone); document.body.append(box); box.showModal();
  paging().then(r => {
    pages = null; body.replaceChildren();
    if (r.error) { say.textContent = WORDS[r.error] || WORDS.net; return; }
    const staff = r.role !== 'student', clergy = r.role === 'clergy';
    let role = null, post = null, setClass = null, room = null, shape = () => {};
    if (clergy) { role = pick('직분'); pickOne(role, ['전도사', '강도사', '목사'].map(x => [x, x])); setOne(role, r.rank); }
    else if (staff) { role = pick('직분'); pickOne(role, [['lead', '담임 교사'], ['assist', '보조 교사'], ['teacher', '교사']], () => shape()); setOne(role, r.role); post = pick('교사 직분'); post.className = 'three'; pickOne(post, POSTS); setOne(post, r.rank); }
    else body.append(el('p', 'fixed', '직분: 학생'));
    if (!clergy) {
      const part = el('div'), grade = el('div'), g = el('div', 'pick'), k = el('div', 'pick'); room = el('div');
      g.append(el('span', '', staff ? '담당하는 학년' : '학년'), grade); k.append(el('span', '', staff ? '담당하는 반' : '반'), room);
      const held = r.set && r.cls ? el('p', 'fixed', `담당하는 반: ${CLASSES[r.cls]}`) : null;
      if (held) part.append(held); else part.append(g, k);
      body.append(part); setClass = pickClass(grade, room); if (r.cls) setClass(r.cls);
      shape = () => { part.hidden = staff && role.value === 'teacher'; if (post) post.parentNode.hidden = !part.hidden; }; shape();
    }
    const name = field('이름', { value: r.name, maxLength: 20, autocomplete: 'name' });
    const birth = field('생년월일', { inputMode: 'numeric', maxLength: 10, autocomplete: 'off', placeholder: r.birth ? '바꿀 때만 숫자 여덟 자리' : '숫자 여덟 자리' });
    const email = field('이메일', { value: r.email, inputMode: 'email', autocomplete: 'email', placeholder: '적지 않아도 됩니다' });
    const fresh = field('새 비밀번호', { type: 'password', autocomplete: 'new-password', placeholder: '바꿀 때만 적습니다' });
    const old = field('지금 비밀번호', { type: 'password', autocomplete: 'current-password', placeholder: '저장하려면 적어 주세요' });
    body.oninput = () => { say.textContent = ''; };
    send.hidden = false; box.scrollTop = 0;
    send.onclick = async () => {
      if (!old.value) { say.textContent = '지금 비밀번호를 적어 주세요.'; old.focus(); return; }
      send.disabled = true; say.textContent = '';
      const set = { name: name.value, birth: birth.value.replace(/\D/g, ''), email: email.value.trim(), pw: fresh.value, cls: room ? room.value : '', role: staff && !clergy ? role.value : '', rank: clergy ? role.value : post && role.value === 'teacher' ? post.value : '' };
      if (birth.value.trim() && set.birth.length !== 8) { say.textContent = WORDS.birth; send.disabled = false; return; }
      try {
        const x = await api({ do: 'page', token: me.token, old: old.value, set });
        if (x.ok) { body.replaceChildren(el('p', '', '저장했습니다.')); send.remove(); gone.remove(); then(x); return; }
        say.textContent = WORDS[x.error] || '저장하지 못했습니다. 잠시 뒤 다시 해 주세요.';
      } catch { say.textContent = WORDS.net; }
      send.disabled = false;
    };
  });
}
/* 스스로 계정 삭제하기. 비밀번호를 한 번 더 적어야 합니다 */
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
