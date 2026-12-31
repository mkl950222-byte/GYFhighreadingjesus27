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
  wrong: '비밀번호가 다릅니다. 잊었다면 비밀번호를 잊었어요를 눌러 주세요.',
  asked: '새 비밀번호가 아직 허용되지 않았습니다. 교역자께 말씀해 주세요.',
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
async function api(body) {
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
const GUIDE = [
  ['사이트 소개', '2027년 1월 11일부터 12월 18일까지 고등부가 함께 성경을 한 번 읽습니다. 날마다 읽을 말씀과 해설, 적용이 나오고 읽은 날을 표시할 수 있습니다.'],
  ['로그인 방법', ['직분, 이름, 학년, 반을 넣습니다. 교역자는 이름만 적습니다.', '비밀번호를 적습니다. 처음이면 쓰고 싶은 것으로 정합니다.', '개인정보 동의에 체크하고 들어가기를 누릅니다.', '비밀번호를 잊었다면 변경해 주세요.']],
  ['이용 방법', /staff/.test(location.pathname) ? [
    '월을 고르면 학생마다 읽은 날이 보입니다. 처음에는 교역자가 허용해야 보입니다.',
    '가입 현황에서 누가 가입했는지 봅니다.',
    '학생 이름을 누르면 이름과 반, 비밀번호를 고칠 수 있습니다.',
    '내 비밀번호는 화면 맨 아래에서 언제든지 바꿉니다.'
  ] : [
    '오늘 날짜의 본문을 눌러 말씀을 읽습니다.',
    '해설과 적용을 읽고 읽었습니다를 누릅니다.',
    '놓친 날도 읽고 표시하면 연속 일수가 이어집니다.',
    ...(BELL ? ['알림 받기에서 날마다 알림 받을 시간을 정합니다. 아이폰은 홈 화면에 추가한 아이콘으로 열어야 합니다.'] : []),
    '비밀번호는 화면 맨 아래에서 언제든지 바꿉니다.'
  ]]
];
for (const open of document.querySelectorAll('.guide')) open.onclick = () => {
  const box = el('dialog', 'how'), close = el('button', 'solid', '닫기'), top = el('h2', '', '리딩지저스');
  top.tabIndex = -1; top.autofocus = true;
  box.append(top);
  for (const [title, body] of GUIDE) {
    box.append(el('h3', '', title));
    if (typeof body === 'string') { box.append(el('p', '', body)); continue; }
    const list = el('ol');
    list.append(...body.map(s => el('li', '', s)));
    box.append(list);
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
  b.hidden = !!added;
  if (desk) b.textContent = '컴퓨터에 설치';
  b.onclick = async () => {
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
/* 들어와 있는 사람의 비밀번호 바꾸기 */
for (const open of document.querySelectorAll('.mypw')) open.onclick = () => {
  const box = el('dialog'), label = el('label', '', '새 비밀번호 (숫자, 문자, 특수 기호)'), pw = el('input'), say = el('p', 'bad');
  const send = el('button', 'solid', '바꾸기'), close = el('button', 'plain', '닫기');
  pw.maxLength = 100; pw.autocomplete = 'new-password'; pw.autocapitalize = 'off'; pw.spellcheck = false; label.append(pw);
  say.setAttribute('role', 'status'); send.type = close.type = 'button';
  box.append(el('h2', '', '비밀번호 바꾸기'), label, say, send, close);
  pw.oninput = () => { say.textContent = ''; };
  close.onclick = () => box.close(); box.onclose = () => box.remove();
  send.onclick = async () => {
    if (!pw.value) { say.textContent = PW.pw; return; }
    send.disabled = true;
    try {
      const r = await api({ do: 'setpw', token: me.token, pw: pw.value });
      if (r.token) {
        me = { ...me, token: r.token }; keep.set(document.querySelector('#gate') ? 'me' : 'staff', me);
        label.replaceWith(el('p', '', '비밀번호를 바꿨습니다. 다음에 들어올 때 새 비밀번호를 적어 주세요.')); send.remove(); say.remove(); return;
      }
      say.textContent = r.error === 'auth' ? '나갔다가 다시 들어온 뒤 바꿔 주세요.' : '바꾸지 못했습니다. 잠시 뒤 다시 해 주세요.';
    } catch { say.textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
    send.disabled = false;
  };
  document.body.append(box); box.showModal();
};
/* 불편 사항 접수: 어느 화면에서든 같은 창을 엽니다 */
for (const open of document.querySelectorAll('.report')) open.onclick = () => {
  const user = keep.get('me') || keep.get('staff'), box = el('dialog'), label = el('label', '', '내용'), text = el('textarea');
  const say = el('p', 'bad'), send = el('button', 'solid', '보내기'), close = el('button', 'plain', '닫기');
  say.setAttribute('role', 'status'); send.type = close.type = 'button';
  text.maxLength = 1000; text.rows = 5; label.append(text);
  box.append(el('h2', '', '불편 사항 접수'),
    el('p', '', user ? '적은 내용은 이름과 함께 고등부 담당자에게 메일로 갑니다.' : '적은 내용은 고등부 담당자에게 메일로 갑니다. 답이 필요하면 이름도 적어 주세요.'), label, say, send, close);
  text.oninput = () => { say.textContent = ''; };
  close.onclick = () => box.close();
  box.onclose = () => box.remove();
  send.onclick = async () => {
    if (!text.value.trim()) { say.textContent = '내용을 적어 주세요.'; return; }
    send.disabled = true; say.textContent = '';
    try {
      const r = await api({ do: 'report', text: text.value, token: user ? user.token : '' });
      if (r.ok) { label.remove(); send.remove(); say.remove(); box.children[1].textContent = '접수되었습니다. 알려 주셔서 고맙습니다.'; return; }
      say.textContent = { many: '오늘은 더 접수할 수 없습니다. 내일 다시 보내 주세요.', auth: '나갔다가 다시 들어온 뒤 보내 주세요.' }[r.error] || '보내지 못했습니다. 잠시 뒤 다시 해 주세요.';
    } catch { say.textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
    send.disabled = false;
  };
  document.body.append(box); box.showModal();
};
/* 앱을 켜 둔 채 날이 바뀌면 오늘 날짜로 다시 엽니다 */
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && new Date().toDateString() !== NOW.toDateString()) location.reload(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
