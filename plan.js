// 2027 리딩지저스 성경 읽기표: [주 이름, 권, 월~토 본문]
const PLAN = [
["창세기 1","제1권 창세기 – 여호수아",["창 1–4","창 5–8","창 9–12","창 13–16","창 17–20","창 21–24"]],
["창세기 2","제1권 창세기 – 여호수아",["창 25–28","창 29–32","창 33–36","창 37–40","창 41–45","창 46–50"]],
["출애굽기","제1권 창세기 – 여호수아",["출 1–6","출 7–12","출 13–19","출 20–26","출 27–33","출 34–40"]],
["레위기","제1권 창세기 – 여호수아",["레 1–5","레 6–10","레 11–15","레 16–20","레 21–25","레 26–27"]],
["복습 주간","제1권 창세기 – 여호수아",["복습","복습","복습","복습","복습","복습"]],
["민수기","제1권 창세기 – 여호수아",["민 1–6","민 7–12","민 13–18","민 19–24","민 25–30","민 31–36"]],
["신명기","제1권 창세기 – 여호수아",["신 1–6","신 7–12","신 13–18","신 19–24","신 25–29","신 30–34"]],
["여호수아","제1권 창세기 – 여호수아",["수 1–4","수 5–8","수 9–12","수 13–16","수 17–20","수 21–24"]],
["사사기·룻기","제2권 사사기 – 에스더",["삿 1–4","삿 5–8","삿 9–12","삿 13–16","삿 17–21","룻 1–4"]],
["사무엘상","제2권 사사기 – 에스더",["삼상 1–5","삼상 6–10","삼상 11–15","삼상 16–20","삼상 21–25","삼상 26–31"]],
["복습 주간","제2권 사사기 – 에스더",["복습","복습","복습","복습","복습","복습"]],
["사무엘하","제2권 사사기 – 에스더",["삼하 1–4","삼하 5–8","삼하 9–12","삼하 13–16","삼하 17–20","삼하 21–24"]],
["열왕기상","제2권 사사기 – 에스더",["왕상 1–4","왕상 5–7","왕상 8–10","왕상 11–14","왕상 15–18","왕상 19–22"]],
["열왕기하","제2권 사사기 – 에스더",["왕하 1–4","왕하 5–8","왕하 9–12","왕하 13–16","왕하 17–20","왕하 21–25"]],
["역대상","제2권 사사기 – 에스더",["대상 1–5","대상 6–10","대상 11–15","대상 16–20","대상 21–25","대상 26–29"]],
["역대하","제2권 사사기 – 에스더",["대하 1–6","대하 7–12","대하 13–18","대하 19–24","대하 25–30","대하 31–36"]],
["에스라–에스더","제2권 사사기 – 에스더",["스 1–5","스 6–10","느 1–6","느 7–13","에 1–5","에 6–10"]],
["욥기","제3권 욥기 – 아가",["욥 1–7","욥 8–14","욥 15–21","욥 22–28","욥 29–35","욥 36–42"]],
["시편 1","제3권 욥기 – 아가",["시 1–6","시 7–12","시 13–18","시 19–24","시 25–30","시 31–36"]],
["시편 2","제3권 욥기 – 아가",["시 37–42","시 43–48","시 49–54","시 55–60","시 61–66","시 67–72"]],
["시편 3","제3권 욥기 – 아가",["시 73–78","시 79–84","시 85–90","시 91–96","시 97–102","시 103–109"]],
["시편 4","제3권 욥기 – 아가",["시 110–115","시 116–120","시 121–125","시 126–130","시 131–140","시 141–150"]],
["잠언","제3권 욥기 – 아가",["잠 1–5","잠 6–10","잠 11–15","잠 16–20","잠 21–25","잠 26–31"]],
["전도서·아가","제3권 욥기 – 아가",["전 1–3","전 4–6","전 7–9","전 10–12","아 1–4","아 5–8"]],
["복습 주간","제3권 욥기 – 아가",["복습","복습","복습","복습","복습","복습"]],
["이사야 1","제4권 이사야 – 말라기",["사 1–5","사 6–10","사 11–15","사 16–20","사 21–25","사 26–30"]],
["이사야 2","제4권 이사야 – 말라기",["사 31–36","사 37–42","사 43–48","사 49–54","사 55–60","사 61–66"]],
["예레미야 1","제4권 이사야 – 말라기",["렘 1–5","렘 6–10","렘 11–15","렘 16–20","렘 21–25","렘 26–30"]],
["예레미야 2·애가","제4권 이사야 – 말라기",["렘 31–35","렘 36–40","렘 41–45","렘 46–50","렘 51–52","애 1–5"]],
["에스겔 1","제4권 이사야 – 말라기",["겔 1–4","겔 5–8","겔 9–12","겔 13–16","겔 17–20","겔 21–24"]],
["에스겔 2","제4권 이사야 – 말라기",["겔 25–28","겔 29–32","겔 33–36","겔 37–40","겔 41–44","겔 45–48"]],
["다니엘·호세아","제4권 이사야 – 말라기",["단 1–4","단 5–8","단 9–12","호 1–5","호 6–10","호 11–14"]],
["소선지서 1","제4권 이사야 – 말라기",["욜 1–암 3","암 4–9","옵 1–욘 4","미 1–7","나 1–합 3","습 1–3"]],
["소선지서 2","제4권 이사야 – 말라기",["학 1–2","슥 1–5","슥 6–10","슥 11–14","말 1–2","말 3–4"]],
["복음서 1","제5권 마태복음 – 로마서",["마 1–3","마 4–6","마 7–9","마 10–12","마 13–15","마 16–18"]],
["복습 주간","제5권 마태복음 – 로마서",["복습","복습","복습","복습","복습","복습"]],
["복음서 2","제5권 마태복음 – 로마서",["마 19–21","마 22–24","마 25–28","막 1–5","막 6–10","막 11–16"]],
["복음서 3","제5권 마태복음 – 로마서",["눅 1–4","눅 5–8","눅 9–12","눅 13–16","눅 17–20","눅 21–24"]],
["복음서 4","제5권 마태복음 – 로마서",["요 1–4","요 5–8","요 9–12","요 13–16","요 17–19","요 20–21"]],
["복습 주간","제5권 마태복음 – 로마서",["복습","복습","복습","복습","복습","복습"]],
["사도행전 1","제5권 마태복음 – 로마서",["행 1–3","행 4–5","행 6–8","행 9–10","행 11–13","행 14–15"]],
["사도행전 2","제5권 마태복음 – 로마서",["행 16–18","행 19–20","행 21–22","행 23–24","행 25–26","행 27–28"]],
["로마서","제5권 마태복음 – 로마서",["롬 1–3","롬 4–6","롬 7–8","롬 9–11","롬 12–14","롬 15–16"]],
["바울서신 1","제6권 고린도전서 – 계시록",["고전 1–4","고전 5–8","고전 9–12","고전 13–16","고후 1–3","고후 4–6"]],
["바울서신 2","제6권 고린도전서 – 계시록",["고후 7–9","고후 10–13","갈 1–6","엡 1–3","엡 4–6","빌 1–4"]],
["바울서신 3","제6권 고린도전서 – 계시록",["골 1–4","살전 1–5","살후 1–3","딤전 1–6","딤후 1–4","딛·몬"]],
["일반서신 1","제6권 고린도전서 – 계시록",["히 1–3","히 4–6","히 7–9","히 10–13","약 1–3","약 4–5"]],
["일반서신 2","제6권 고린도전서 – 계시록",["벧전 1–5","벧후 1–3","요일 1–3","요일 4–5","요이·요삼","유1"]],
["요한계시록","제6권 고린도전서 – 계시록",["계 1–4","계 5–8","계 9–12","계 13–15","계 16–18","계 19–22"]]
];
const WD = '월화수목금토';
const DAYS = PLAN.flatMap(([week, part, read], w) => read.map((text, d) => {
  const x = new Date(2027, 0, 11 + w * 7 + d);
  return { key: `${x.getMonth() + 1}/${x.getDate()}`, m: x.getMonth() + 1, d: x.getDate(), wd: WD[d], w, week, part, text };
}));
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
  ['로그인', ['직분을 고릅니다.', '이름을 적고 학년과 반을 고릅니다. 교역자는 이름만 적습니다.', '비밀번호를 적습니다. 처음이면 쓰고 싶은 비밀번호를 정해 적습니다. 보기를 누르면 적은 것이 보입니다.', '개인정보 동의에 체크하고 들어가기를 누릅니다.', '처음이면 버튼이 새로 시작하기로 바뀝니다. 이름과 반을 확인하고 한 번 더 누릅니다.', '비밀번호를 잊었다면 변경해 주세요.']],
  ['비밀번호를 잊었을 때', ['들어가기 화면에서 비밀번호를 잊었어요를 누릅니다.', '직분과 이름, 반을 적고 새로 쓸 비밀번호를 정합니다.', '비밀번호 바꾸기를 누릅니다. 학생은 바로 바뀌니 새 비밀번호로 들어옵니다.', '담임 교사와 보조 교사는 교역자가 허용하면 바뀝니다.', '교역자는 관리자 메일로 받은 여섯 자리 숫자를 적으면 바뀝니다.']],
  ['비밀번호를 바꾸고 싶을 때', ['로그인한 뒤 화면 맨 아래 비밀번호 바꾸기를 누릅니다.', '새 비밀번호를 적고 바꾸기를 누르면 바로 바뀝니다. 언제든지 누구의 허락 없이 바꿀 수 있습니다.']],
  ['성경 읽기 (학생)', ['위에서 월을 고릅니다.', '오늘 날짜의 본문을 누르면 말씀이 열립니다. 개역한글, 개역개정, 새번역, ESV 가운데 고를 수 있습니다.', '해설과 적용을 눌러 이어서 읽습니다.', '다 읽으면 맨 아래 읽었습니다를 누릅니다. 목록에서 동그라미를 눌러도 됩니다. 한 번 더 누르면 지워집니다.'], '이달과 전체에서 며칠을 읽었는지는 목록 위쪽에 나옵니다.'],
  ['기록 보기 (교역자, 선생님)', ['처음 가입하면 교역자가 허용한 뒤에 기록이 보입니다.', '월을 고르면 학생마다 읽은 날이 표로 나옵니다. 교역자는 모든 반을, 선생님은 담당하는 반을 봅니다.', '가입 현황을 누르면 누가 가입했는지 보입니다.', '학생 이름을 누르면 이름과 반을 고치거나 새 비밀번호를 정해 줄 수 있습니다. 학생 삭제는 교역자만 합니다.', '새로 가입한 선생님은 교역자 화면 위쪽에 나옵니다. 허용이나 거절을 누릅니다.', '선생님의 새 비밀번호 신청도 위쪽에 나옵니다. 본인에게 확인한 뒤 허용해 주세요.']],
  ['휴대폰 홈 화면에 두기', ['아이폰은 Safari로 열어 공유 버튼을 누르고 홈 화면에 추가를 고릅니다.', '안드로이드는 Chrome으로 열어 오른쪽 위 점 세 개를 누르고 홈 화면에 추가를 고릅니다.']]
];
for (const open of document.querySelectorAll('.guide')) open.onclick = () => {
  const box = el('dialog', 'how'), close = el('button', 'solid', '닫기'), top = el('h2', '', '이용 방법');
  top.tabIndex = -1; top.autofocus = true;
  box.append(top);
  for (const [title, steps, more] of GUIDE) {
    const list = el('ol');
    list.append(...steps.map(s => el('li', '', s)));
    box.append(el('h3', '', title), list);
    if (more) box.append(el('p', '', more));
  }
  close.type = 'button'; close.onclick = () => box.close();
  box.onclose = () => box.remove();
  box.append(close); document.body.append(box); box.showModal(); box.scrollTop = 0;
};
/* 홈 화면에 추가: 안드로이드는 바로 설치 창을, 그 밖에는 방법을 보여 줍니다 */
let install = null;
const added = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
for (const b of document.querySelectorAll('.install')) {
  b.hidden = !!added;
  b.onclick = async () => {
    if (install) { const ask = install; install = null; ask.prompt(); return; }
    const box = el('dialog'), close = el('button', 'solid', '닫기'), list = el('ol');
    const kakao = /KAKAOTALK/i.test(navigator.userAgent), apple = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const steps = apple ? ['아래 공유 버튼을 누릅니다.', '홈 화면에 추가를 고릅니다.', '오른쪽 위 추가를 누릅니다.'] : ['오른쪽 위 점 세 개를 누릅니다.', '홈 화면에 추가를 고릅니다.', '추가를 누릅니다.'];
    if (kakao) steps.unshift(`카카오톡 화면의 메뉴에서 다른 브라우저로 열기를 눌러 ${apple ? 'Safari' : 'Chrome'}로 엽니다.`);
    list.append(...steps.map(s => el('li', '', s)));
    box.className = 'how'; close.type = 'button';
    close.onclick = () => box.close(); box.onclose = () => box.remove();
    box.append(el('h2', '', '홈 화면에 추가'), list, close);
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
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
