const KEY = '창 창세기 출 출애굽기 레 레위기 민 민수기 신 신명기 수 여호수아 삿 사사기 룻 룻기 삼상 사무엘상 삼하 사무엘하 왕상 열왕기상 왕하 열왕기하 대상 역대상 대하 역대하 스 에스라 느 느헤미야 에 에스더 욥 욥기 시 시편 잠 잠언 전 전도서 아 아가 사 이사야 렘 예레미야 애 예레미야애가 겔 에스겔 단 다니엘 호 호세아 욜 요엘 암 아모스 옵 오바댜 욘 요나 미 미가 나 나훔 합 하박국 습 스바냐 학 학개 슥 스가랴 말 말라기 마 마태복음 막 마가복음 눅 누가복음 요 요한복음 행 사도행전 롬 로마서 고전 고린도전서 고후 고린도후서 갈 갈라디아서 엡 에베소서 빌 빌립보서 골 골로새서 살전 데살로니가전서 살후 데살로니가후서 딤전 디모데전서 딤후 디모데후서 딛 디도서 몬 빌레몬서 히 히브리서 약 야고보서 벧전 베드로전서 벧후 베드로후서 요일 요한일서 요이 요한이서 요삼 요한삼서 유 유다서 계 요한계시록'.split(' ');
let me = keep.get('me');               // { token, name, marks: [], wait: {} }
/* 교역자와 선생님은 같은 화면에서 본인 말씀을 읽습니다. 다른 탭은 staff.html 에 있습니다 */
let staff = keep.get('staff');
const reading = /[?&](read|open=)/.test(location.search) || location.hash.length > 1;
if (staff) me = own(staff);
/* 교역자와 선생님 화면 안에 미리 열어 두어, 탭을 누르면 기다리지 않고 바뀝니다 */
const host = parent !== window && parent.showTab ? parent : null;
let month = FIRST_MONTH, timer = 0, busy = false, tries = 0, fresh = '';

/* 그날 말씀만 열고 표시합니다. 날짜는 서버가 알려 주는 것을 따릅니다 */
let day = TODAY, free = new Date(Date.now() + 324e5).toISOString() < '2027-01-10';   // free: 시험해 보는 동안(한국 시간 1월 10일 0시까지) 모든 날짜가 열림
const CLOSED = '말씀은 그날에만 열고 표시할 수 있습니다.';
/* 복습하는 날에는 저마다 그동안 못 읽은 날의 말씀이 열립니다 */
let tried = '';   // 시험해 보는 동안 눌러 본 복습하는 날. 그날이 된 것처럼 못 읽은 말씀을 보여 줍니다
const turn = () => free && tried || day;
const resting = () => DAYS.some(x => x.key === turn() && x.text === '복습');
const missed = on => { const i = DAYS.findIndex(x => x.key === turn()); return resting() ? DAYS.slice(0, i).filter(x => x.text !== '복습' && !on.has(x.key)) : []; };
const canOpen = (x, on = marks()) => free || x.key === day || missed(on).includes(x);
const marks = () => marksOf(me);
/* 주일 강의도 그 주일에만 열립니다. 못 들은 강의는 복습하는 날에 들을 수 있습니다 */
const NOT_YET = '강의는 그 주일에 열립니다. 못 들은 강의는 복습하는 날에 들을 수 있습니다.';
const sunKey = w => dayKey(sunday(w));
const hasHeard = w => (me.heard || []).includes(sunKey(w)) || !!(me.hear || {})[sunKey(w)];
const unheard = () => { const r = resting() ? DAYS.find(x => x.key === turn()).w : 0; return PLAN.flatMap(([week], w) => w < r && FILMS[week] && !hasHeard(w) ? [w] : []); };
const canHear = w => free || sunKey(w) === day || unheard().includes(w);
/* 새로 시작하면 저장되기를 기다리지 않고 먼저 엽니다. 그동안 보낼 것은 번호를 받은 뒤에 보냅니다 */
let joining = null;
const store = () => { if (!me || me.token) keep.set('me', me); };

/* 들어가기: 학생은 읽기표로, 교역자와 선생님은 기록 화면으로 */
const SAY = {
  email: '이메일 주소를 다시 확인해 주세요.', code: '확인 번호가 다릅니다.', late: '확인 번호를 다시 받아 주세요.', mailno: '가입할 때 적은 이메일과 다릅니다. 이메일을 비우고 생년월일만으로 바꿀 수도 있습니다.', mailout: '지금은 메일을 보낼 수 없습니다. 내일 다시 하거나 건의사항으로 알려 주세요.',
  ...PW, birth: '생년월일을 숫자 여덟 자리로 적어 주세요.', old: '지금 비밀번호를 적어 주세요.', name: '이름은 한글이나 영어로 두 글자 이상 적어 주세요.', role: '직분을 골라 주세요.', kind: '담임 교사, 보조 교사, 교사 가운데 골라 주세요.', rank: '전도사, 강도사, 목사 가운데 골라 주세요.',
  cls: '학년과 반을 골라 주세요.', none: '가입한 기록을 찾지 못했습니다. 직분과 이름, 반을 확인해 주세요.'
};
function say(t, bad) { $('#say').textContent = t; $('#say').classList.toggle('bad', !!bad); }
function askAgain() { fresh = ''; $('#go').textContent = { in: '들어가기', join: '가입하기', lost: '비밀번호 변경' }[mode]; $('#whichBox').hidden = true; say(''); }
/* 비밀번호 바꾸기: 생년월일이 맞는 본인만 바꿉니다. 생년월일을 받기 전에 가입한 사람은 이 기기에서 로그인한 적이 있는지나
   지금 비밀번호를 봅니다. 기기에는 이름 없이 확인용 번호만 남깁니다 */
const knows = r => { const a = keep.get('own') || []; if (r.own && !a.includes(r.own)) keep.set('own', [...a, r.own].slice(-5)); };
/* 로그인 화면(in)에는 이름과 비밀번호만 두고, 회원가입 화면을 가입(join)과 비밀번호 변경(lost) 두 탭으로 나눕니다. 로그인한 뒤에는 마이페이지에서도 바꿉니다 */
let mode = 'in', lost = false, again = false;
function setMode(to) {
  mode = to; lost = to === 'lost';
  const on = to !== 'in';
  $('#pw').value = $('#old').value = ''; see(false);
  $('#oldBox').hidden = $('#codeBox').hidden = true;
  $('#modes').hidden = $('#toLogin').hidden = $('#roleBox').hidden = $('#birthBox').hidden = !on;
  $('#signup').hidden = $('#toPrefs').hidden = on; $('#gate .head').classList.toggle('mid', on);
  $('#mailBox').hidden = !on; $('#terms').hidden = to !== 'join'; $('#holdBox').hidden = on;
  $('#toJoin').setAttribute('aria-pressed', to === 'join'); $('#lost').setAttribute('aria-pressed', lost);
  classes();
  $('#pw').autocomplete = on ? 'new-password' : 'current-password';
  $('#pwName').textContent = { in: '비밀번호', join: '비밀번호 (숫자, 문자, 특수 기호)', lost: '새로 쓸 비밀번호' }[to];
  askAgain();
}
/* 선생님은 담임 교사, 보조 교사, 교사 가운데 하나를 더 고릅니다 */
const roleOf = () => $('#role').value === 'staff' ? $('#kind').value : $('#role').value;
function classes() {
  $('#rankBox').hidden = mode === 'in' || roleOf() !== 'clergy';
  $('#postBox').hidden = mode === 'in' || roleOf() !== 'teacher';
  const has = mode !== 'in' && !!roleOf() && !alone(roleOf());
  $('#kindBox').hidden = mode === 'in' || $('#role').value !== 'staff';
  $('#gradeBox').hidden = !has; $('#roomBox').hidden = !has || !$('#room').children.length;
}
$('#signup').onclick = $('#toJoin').onclick = () => { if (mode !== 'join') setMode('join'); scrollTo(0, 0); };
$('#lost').onclick = () => { if (!lost) setMode('lost'); };
$('#toLogin').onclick = () => { setMode('in'); scrollTo(0, 0); };
const wrong = e => mode === 'in' && e === 'none' ? '가입한 이름을 찾지 못했습니다. 처음이라면 아래 회원가입을 눌러 주세요.' : e !== 'wrong' ? SAY[e] : mode === 'in' ? '비밀번호가 다릅니다. 잊었다면 회원가입에서 비밀번호 변경을 눌러 주세요.' : !lost ? '이미 가입한 이름입니다. 생년월일이나 비밀번호가 다릅니다. 잊었다면 비밀번호 변경을 눌러 주세요.' : $('#oldBox').hidden ? '생년월일이 다릅니다.' : '생년월일이나 지금 비밀번호가 다릅니다.';
/* 이름과 비밀번호로 들어가기 */
async function enter(name, pw, pick) {
  if (!pw) return say(SAY.pw, true);
  $('#go').disabled = true; say('잠시만 기다려 주세요.');
  try {
    const r = await api({ do: 'login', name, pw, pick });
    if (r.error === 'which') {
      say(''); $('#whichBox').hidden = false;
      $('#which').replaceChildren(...r.list.map(x => { const b = el('button', '', x.who); b.type = 'button'; b.onclick = () => enter(name, pw, x.id); return b; }));
      $('#which').children[0].focus();
    } else if (!r.token) { say(wrong(r.error) || '들어가지 못했습니다. 잠시 뒤 다시 해 주세요.', true); }
    else welcome(r, !r.staff);
  } catch { say('인터넷 연결을 확인하고 다시 해 주세요.', true); }
  $('#go').disabled = false;
}
function welcome(r, student) {
  knows(r); askAgain(); $('#pw').value = $('#birth').value = $('#email').value = ''; see(false);
  if (student) { arrive(r); open(); }
  else { keep.set('staff', { token: r.token, who: r.who }); keep.set('seen', r.data && !r.data.error ? r.data : null); own({ token: r.token, who: r.who }, r.data); location.replace('staff.html'); }
}
async function change(role, name, cls, pw, birth, code, email) {
  const r = await api({ do: 'forgot', role, name, cls, pw, birth, old: $('#old').value, own: keep.get('own') || [], code, email });
  if (r.error === 'mail') {
    $('#codeBox').hidden = false; $('#code').value = ''; $('#code').focus();
    return say(r.soon ? `조금 전에 ${r.to} 주소로 보냈습니다. 스팸함도 확인해 주세요.` : `${r.to} 주소로 확인 번호를 보냈습니다. 10분 안에 적어 주세요.`);
  }
  if (r.error === 'mailno') { $('#email').focus(); return say(SAY[r.error], true); }
  if (r.error === 'need') { $('#oldBox').hidden = false; $('#old').focus(); return say('이 기기에서는 본인인지 알 수 없습니다. 지금 비밀번호도 적어 주세요.', true); }
  if (r.error) return say(wrong(r.error) || '바꾸지 못했습니다. 잠시 뒤 다시 해 주세요.', true);
  $('#email').value = ''; setMode('in');
  say('비밀번호를 바꿨습니다. 새 비밀번호로 들어와 주세요.');
}
/* 이름이나 생년월일이 바뀌면 처음부터, 비밀번호만 고치면 물어본 칸은 그대로 둡니다 */
const startOver = () => { if (lost) $('#oldBox').hidden = $('#codeBox').hidden = true; askAgain(); };
$('#name').oninput = $('#birth').oninput = startOver;
$('#resend').onclick = () => { $('#code').value = ''; again = true; $('#gate').requestSubmit(); };
$('#pw').oninput = $('#old').oninput = $('#code').oninput = $('#email').oninput = () => lost ? say('') : askAgain();
function see(on) { $('#pw').type = $('#old').type = on ? 'text' : 'password'; $('#see').textContent = on ? '숨기기' : '보기'; $('#see').setAttribute('aria-pressed', on); }
$('#see').onclick = () => see($('#pw').type === 'password');
$('#hold').checked = !keep.get('brief'); $('#hold').onchange = () => keep.set('brief', $('#hold').checked ? null : 1);
$('#agree').checked = keep.get('agree') === 3;   // 생년월일과 이메일까지 동의한 적이 있을 때만
pickClass($('#grade'), $('#room'), startOver);
const alone = role => role === 'clergy' || role === 'teacher';   // 맡은 반을 고르지 않는 직분
const roled = () => {
  const role = roleOf(), has = !!role && !alone(role), mine = role === 'student';
  startOver();
  classes();
  $('#gradeName').textContent = mine ? '학년' : '담당하는 학년';
  $('#roomName').textContent = mine ? '반' : '담당하는 반';
  $('#items').textContent = `직분, 이름, 생년월일, ${has ? (mine ? '학년, 반, ' : '담당하는 학년과 반, ') : ''}비밀번호, 이메일(선택), 성경읽기 기록, 강의 들은 기록`;
};
pickOne($('#role'), [['clergy', '교역자'], ['staff', '선생님'], ['student', '학생']], roled);
pickOne($('#kind'), [['lead', '담임 교사'], ['assist', '보조 교사'], ['teacher', '교사']], roled);
pickOne($('#rank'), ['전도사', '강도사', '목사'].map(x => [x, x]), startOver);
pickOne($('#post'), POSTS, startOver); setOne($('#post'), '');
setMode('in');
$('#gate').onsubmit = async e => {
  e.preventDefault();
  const name = $('#name').value.trim(), role = roleOf(), cls = alone(role) ? '' : $('#room').value, rank = role === 'clergy' ? $('#rank').value || '' : role === 'teacher' ? $('#post').value : '';
  if (mode === 'in') return enter(name, $('#pw').value);
  const birth = $('#birth').value.replace(/\D/g, '');
  const email = $('#email').value.trim(), code = $('#codeBox').hidden || again ? '' : $('#code').value.replace(/\D/g, ''), coded = lost && !$('#codeBox').hidden && !again;
  again = false;
  const pw = $('#pw').value, same = JSON.stringify([name, role, cls, rank]);
  const lack = !role ? $('#role').value ? 'kind' : 'role' : role === 'clergy' && !rank ? 'rank' : !alone(role) && !cls ? 'cls' : !/^(19|20)\d{6}$/.test(birth) ? 'birth' : lost && !$('#oldBox').hidden && !$('#old').value ? 'old' : !pw ? 'pw' : coded && code.length !== 6 ? 'code' : email && !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(email) ? 'email' : !lost && !$('#agree').checked ? 'agree' : '';
  if (lack) return say(SAY[lack], true);
  $('#go').disabled = true;
  say('잠시만 기다려 주세요.');
  try {
    if (lost) { await change(role, name, cls, pw, birth, code, email); $('#go').disabled = false; return; }
    const first = fresh === same && !lost, ask = { do: role === 'student' ? 'join' : 'staff', role, rank, name, cls, pw, birth, email, agree: true, create: fresh === same };
    if (first) return begin(ask, role === 'student' ? name : called, role !== 'student');
    const r = await api(ask);
    if (r.fresh) {
      fresh = same; called = r.who || name;
      $('#go').textContent = '새로 시작하기';
      say(`${r.who || `${name}(${CLASSES[cls]})`}, 처음 시작합니다. 적은 것이 모두 맞는지 보고 비밀번호를 기억해 두세요.`);
    } else if (!r.token) say(wrong(r.error) || '들어가지 못했습니다. 잠시 뒤 다시 해 주세요.', true);
    else {
      keep.set('agree', 3); welcome(r, role === 'student');
    }
  } catch { say('인터넷 연결을 확인하고 다시 해 주세요.', true); }
  $('#go').disabled = false;
};

function arrive(r) {
  me = { ...(me || { wait: {} }), token: r.token, name: r.name, marks: r.marks, heard: r.heard, key: r.key };
  takeBack(me);
  if (r.day) { day = r.day; free = !!r.open; }
  if (r.bell) keep.set('bellkey', r.bell);
  store(); ahead(); ring(); if (unsent(me)) later(0);
}
/* 교역자와 선생님도 같습니다. 본인 말씀 화면을 먼저 열고, 번호를 받으면 보던 곳 그대로 staff.html 로 옮깁니다 */
let called = '', want = '';
function begin(ask, name, lead) {
  staff = lead ? { who: name } : null; want = '';
  const mine = me = { token: '', name, marks: [], wait: {} };
  const job = joining = api(ask).then(r => { if (!r.token) throw r.error || 'server'; return r; });
  keep.set('agree', 3); askAgain(); $('#pw').value = $('#birth').value = $('#email').value = ''; see(false); $('#go').disabled = false; open();
  job.then(r => { if (me !== mine) return;
    knows(r);
    if (lead) {
      const s = { token: r.token, who: r.who }, m = own(s, r.data && !r.data.error ? r.data : null);
      m.wait = mine.wait; if (mine.hear) m.hear = mine.hear;
      keep.set('me', m); keep.set('staff', s); keep.set('seen', r.data && !r.data.error ? r.data : null);
      return location.replace('staff.html' + (want === 'read' ? '' : '#' + (want || 'read' + (location.hash.length > 1 ? '/' + location.hash.slice(1) : ''))));
    }
    arrive(r); $('#me').textContent = me.name; if ($('#day').hidden) draw(); if (unsent(me)) later(0); },
    e => { if (me !== mine) return; me = staff = null; location.hash = ''; open(); say(SAY[e] || '시작하지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요.', true); })
    .finally(() => { if (joining === job) joining = null; });
}

/* 월별 화면 */
function open() {
  if (staff && staff.token && !host) return location.replace('staff.html' + (reading ? '#read' + (location.hash.length > 1 ? '/' + location.hash.slice(1) : /open=today/.test(location.search) ? '/' + TODAY.replace('/', '-') : '') : ''));
  $('#gate').hidden = !!me;
  $('#pages').hidden = !!staff; $('#staffPages').hidden = !staff; $('#staffPages').children[2].hidden = !!staff && solo(staff);
  $('#toAward').hidden = !((keep.get('seen') || {}).top || []).length;
  $('#app').hidden = !me;
  if (me) { $('#me').textContent = me.name; draw(); }
  showDay();
}
function draw() {
  monthTabs($('#months'), month, m => { month = m; draw(); scrollTo(0, 0); });
  const on = marks(), list = DAYS.filter(x => x.m === month), box = $('#weeks'), late = new Set(missed(on));
  box.replaceChildren();
  let part = '', w = -1, grid;
  for (const x of list) {
    if (x.part !== part) {
      part = x.part;
      const [no, ...rest] = part.split(/\s+/), p = el('p', 'part');
      p.append(el('i', '', no), rest.join(' '));
      box.append(p);
    }
    if (x.w !== w) {
      w = x.w;
      const s = el('section', x.text === '복습' ? 'week rest' : 'week');
      grid = el('div', 'grid');
      s.append(el('h2', '', x.week), ...(FILMS[x.week] && x.wd === '월' ? [filmRow(x)] : []), grid);
      box.append(s);
    }
    const today = x.key === day, now = free || today || late.has(x), cell = el('div', today ? 'day today' : now ? 'day' : 'day shut'), b = el('button', 'c'), t = el('button', 't');
    b.type = t.type = 'button';
    b.setAttribute('aria-label', `${x.key} ${x.text} 읽음`);
    b.setAttribute('aria-pressed', on.has(x.key));
    t.append(el('small', '', `${x.key}(${x.wd})`), el('strong', '', x.text));
    b.append(el('span', 'o'));
    if (!now) { b.setAttribute('aria-disabled', true); t.setAttribute('aria-disabled', true); }
    if (x.text === '복습') { t.disabled = !free; t.onclick = () => { tried = x.key; draw(); $('#missed').scrollIntoView({ block: 'center' }); }; } else if (!now) t.onclick = () => hail(0, CLOSED); else t.onclick = () => { location.hash = x.key.replace('/', '-'); };
    b.onclick = () => {
      if (!now) return hail(0, CLOSED);
      if (x.text !== '복습') { location.hash = x.key.replace('/', '-'); return; }
      const v = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', v);
      mark(x.key, v);
    };
    cell.append(b, t);
    grid.append(cell);
  }
  const used = new Set(list.flatMap(x => x.text.match(/[가-힣]+/g)));
  $('#key').replaceChildren();
  for (let i = 0; i < KEY.length; i += 2) if (used.has(KEY[i])) {
    const s = el('span'); s.append(el('b', '', KEY[i]), KEY[i + 1]); $('#key').append(s, ' ');
  }
  count();
}
function mark(key, v) {
  if (!canOpen(DAYS.find(x => x.key === key))) return hail(0, CLOSED);
  me.wait[key] = v ? 1 : 0; store(); count(); later(700);
  const on = marks(), n = streak(on, new Date());
  if (v) hail(n, cheer(n, on.size)); else $('#cheer').hidden = true;
}
/* 읽었다고 표시할 때마다 응원 한마디 */
let hailing = 0;
function hail(n, t) {
  const box = $('#cheer');
  box.replaceChildren(...(n ? [el('b', '', `연속 ${n}일`)] : []), t);
  box.hidden = false; clearTimeout(hailing);
  hailing = setTimeout(() => { box.hidden = true; }, 5000);
}
/* 주일 강의: 그 주 첫 줄에 놓고, 누르면 앱 안에서 영상을 엽니다. 누르기 전에는 유튜브에 연결하지 않습니다 */
function filmRow(x) {
  const row = el('div', 'film'), c = el('button', 'c'), t = el('button', 't'), s = sunday(x.w), list = FILMS[x.week], can = canHear(x.w), did = hasHeard(x.w), name = '강의 ' + list.map(f => f[1]).join(', ');
  c.type = t.type = 'button'; c.onclick = t.onclick = () => lecture(x.week);
  c.setAttribute('aria-label', `${sunKey(x.w)} ${name} 들음`); c.setAttribute('aria-pressed', did); c.append(el('span', 'o'));
  if (!can) { row.classList.add('shut'); c.setAttribute('aria-disabled', true); t.setAttribute('aria-disabled', true); }
  t.append(el('small', '', `${s.getMonth() + 1}/${s.getDate()}(주일)`), el('strong', '', name), el('span', '', did ? '들었습니다' : !can ? '주일에 열림' : list.every(watched) ? '퀴즈 풀기' : list.some(f => share(f)) ? '이어 보기' : '영상 보기'));
  row.append(c, t);
  return row;
}
/* 실제로 튼 구간만 모아 둡니다. 건너뛴 곳은 세지 않고, 닫았다가 다시 열어도 이어집니다 */
const YT = 'https://www.youtube-nocookie.com', ENOUGH = .95;
const parts = id => (me.film || {})[id] || [];
const share = ([id, , long]) => { const [m, s] = long.split(':').map(Number); return Math.min(1, parts(id).reduce((n, [a, z]) => n + z - a, 0) / (m * 60 + s)); };
const watched = f => share(f) >= ENOUGH;
function played(id, from, to) {
  const out = [];
  for (const [a, z] of [...parts(id), [from, to]].sort((p, q) => p[0] - q[0])) {
    const end = out.at(-1);
    if (end && a <= end[1] + 1) end[1] = Math.max(end[1], z); else out.push([a, z]);
  }
  me.film = { ...me.film, [id]: out };
}
function lecture(week) {
  const w = PLAN.findIndex(p => p[0] === week), films = FILMS[week];
  if (!canHear(w)) return hail(0, NOT_YET);
  const box = el('dialog', 'films'), close = el('button', 'plain', '닫기'), end = el('button', 'solid'), views = [];
  const paint = () => {
    const on = hasHeard(w), all = films.every(watched);
    end.disabled = on || !all; end.textContent = on ? '들은 강의로 표시했습니다' : all ? '퀴즈 풀기' : '영상을 끝까지 보면 퀴즈가 열립니다';
    for (const v of views) v.how.textContent = watched(v.film) ? '다 보았습니다' : share(v.film) ? `${Math.floor(share(v.film) * 100)}% 보았습니다` : '';
  };
  let saved = Date.now();
  const hear = e => {
    const v = e.origin === YT && views.find(v => v.frame.contentWindow === e.source);
    if (!v || !me) return;
    let info; try { info = JSON.parse(e.data).info; } catch { return; }
    v.on = true;
    if (info && typeof info.playerState === 'number') { if (info.playerState !== v.state) v.last = null; v.state = info.playerState; }
    if (v.state !== 1) return;   // 광고가 나오는 동안은 1(재생)이 아닙니다. 광고 시간은 세지 않습니다
    const t = info && info.currentTime, at = performance.now(), was = v.last;
    if (typeof t !== 'number') return;
    v.last = { t, at };
    if (!was || t <= was.t || t - was.t > Math.min(6, (at - was.at) / 1000 * 2.2 + .6)) return;
    played(v.film[0], was.t, t); paint();
    if (Date.now() - saved > 4000) { saved = Date.now(); store(); }
  };
  /* 영상에 지금 어디를 보고 있는지 알려 달라고 합니다. 답이 올 때까지 되풀이합니다 */
  const call = setInterval(() => { for (const v of views) if (!v.on && v.ready) v.frame.contentWindow.postMessage('{"event":"listening"}', YT); }, 500);
  const stop = () => { clearInterval(call); removeEventListener('message', hear); if (me) store(); };
  addEventListener('message', hear);
  end.type = close.type = 'button';
  end.onclick = () => { stop(); quiz(box, w, films, close); };
  close.onclick = () => box.close(); box.onclose = () => { stop(); box.remove(); if (me) draw(); };
  box.append(el('h2', '', `${week} 강의`));
  for (const film of films) {
    const [id, name, long] = film, frame = el('iframe'), p = el('p', '', `리딩지저스 ${name} · ${long}`), how = el('b'), first = parts(id)[0];
    const from = !watched(film) && first && first[0] < 5 && first[1] > 15 ? Math.floor(first[1]) - 3 : 0, v = { film, frame, how };
    frame.src = `${YT}/embed/${id}?rel=0&playsinline=1&hl=ko&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${from ? `&start=${from}` : ''}`; frame.title = `${name} 강의 영상`;
    frame.allow = 'fullscreen; encrypted-media; picture-in-picture'; frame.allowFullscreen = true; frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.onload = () => { v.ready = true; };
    views.push(v); p.append(how); box.append(frame, p);
  }
  paint(); box.append(end, close); document.body.append(box); box.showModal(); box.scrollTop = 0;
}
/* 영상을 다 보면 그 강의에서 무작위로 한 문제. 틀리면 다른 문제를 냅니다 */
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function quiz(box, w, films, close) {
  const all = shuffle(films.flatMap(f => QUIZ[f[0]])), say = el('p', 'told'), head = el('h2', '', '강의 퀴즈'), title = el('p', 'ask-it'), list = el('div', 'picks');
  say.setAttribute('role', 'status'); head.tabIndex = -1;
  let n = 0;
  const show = () => {
    const [text, right, ...wrong] = all[n % all.length];
    title.textContent = text;
    list.replaceChildren(...shuffle([right, ...wrong]).map(t => {
      const b = el('button', '', t); b.type = 'button';
      b.onclick = () => {
        if (t !== right) { n++; show(); say.textContent = '답이 아닙니다. 다른 문제를 풀어 보세요.'; head.focus(); return; }
        me.hear = { ...me.hear, [sunKey(w)]: 1 };
        if (me.film) for (const f of films) delete me.film[f[0]];
        store(); draw(); later(700);
        b.classList.add('right'); for (const o of list.children) o.disabled = true;
        say.textContent = '맞았습니다. 들은 강의로 표시했습니다.'; close.className = 'solid';
      };
      return b;
    }));
  };
  show(); box.classList.add('quiz'); box.replaceChildren(head, title, list, say, close); head.focus();
}
/* 오늘 칸: 연속 일수, 오늘 말씀, 격려 메시지 */
function drawToday() {
  const now = new Date(), on = marks(), n = streak(on, now), { x, title, film } = today(now), did = !!x && on.has(x.key), open = !!x && (free || x.key === day);
  $('#run').textContent = n || !x ? `연속 ${n}일` : '오늘부터 1일';
  $('#word').textContent = title;
  $('#word').disabled = !film && (!open || x.text === '복습');
  $('#word').onclick = film ? () => lecture(film) : () => { location.hash = x.key.replace('/', '-'); };
  $('#did').hidden = !open && !film;
  const rest = !!x && x.text === '복습';
  $('#did').textContent = film ? hasHeard(PLAN.findIndex(p => p[0] === film)) ? '들었습니다' : '강의 보기' : did ? '읽었습니다' : rest ? '복습 표시' : '말씀 읽기';
  $('#did').disabled = did && !rest;
  $('#did').setAttribute('aria-pressed', did);
  $('#did').onclick = film ? () => lecture(film) : () => { if (rest) { mark(x.key, !did); draw(); } else location.hash = x.key.replace('/', '-'); };
  $('#daily').textContent = daily(now);
  $('#pray').hidden = !rest || !did;
  if (rest) $('#pray').replaceChildren(...prayer(PRAY[x.wd]));
  const late = missed(on), grid = el('div', 'grid');
  $('#missed').hidden = !resting();
  for (const l of late.slice(0, 12)) {
    const cell = el('div', 'day'), t = el('button', 't');
    t.type = 'button'; t.append(el('small', '', `${l.key}(${l.wd})`), el('strong', '', l.text));
    t.onclick = () => { location.hash = l.key.replace('/', '-'); };
    cell.append(t); grid.append(cell);
  }
  $('#missed').replaceChildren(el('h2', '', late.length ? `못 읽은 말씀 ${late.length}일` : '못 읽은 말씀이 없습니다'), el('p', '', (free && tried ? `${tried.replace('/', '월 ')}일 복습하는 날이 되면 이렇게 보입니다. ` : '') + (late.length ? `복습하는 날에만 열립니다. 읽고 한 구절을 쓰면 그날로 표시됩니다.${late.length > 12 ? ' 앞에서부터 열두 날씩 보입니다.' : ''}` : '그동안의 말씀을 모두 읽었습니다.')), ...(late.length ? [grid] : []), ...lessons());
  const bell = keep.get('bell');
  $('#bell').hidden = !BELL;
  $('#bell').textContent = bell ? `알림 ${bell.at}` : '알림 받기';
  if (navigator.setAppBadge) (x && !did ? navigator.setAppBadge(1) : navigator.clearAppBadge()).catch(() => {});
  if (window.caches) caches.open('mine').then(b => b.put('marks', new Response(JSON.stringify([...on])))).catch(() => {});
}
/* 복습하는 날: 못 들은 강의도 모아 보여 줍니다 */
function lessons() {
  const list = unheard();
  return [el('h2', 'more', list.length ? `못 들은 강의 ${list.length}편` : '못 들은 강의가 없습니다'), ...list.map(w => filmRow(DAYS[w * 6]))];
}
/* 읽기 알림: 정한 시간에 휴대폰으로 알려 줍니다 */
const clock = at => { const [h, m] = at.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`; };
$('#bell').onclick = () => {
  const box = el('dialog'), say = el('p', 'bad'), close = el('button', 'plain', '닫기'), old = keep.get('bell');
  close.type = 'button'; close.onclick = () => box.close(); box.onclose = () => box.remove();
  say.setAttribute('role', 'status');
  box.append(el('h2', '', '읽기 알림'));
  if (!('PushManager' in window) || !('Notification' in window)) {
    const kakao = /KAKAOTALK/i.test(navigator.userAgent), apple = /iPhone|iPad|iPod/.test(navigator.userAgent);
    box.append(el('p', '', kakao ? `카카오톡 안에서는 알림을 받을 수 없습니다. 메뉴에서 다른 브라우저로 열기를 눌러 ${apple ? 'Safari' : 'Chrome'}로 열어 주세요.` : apple ? '아이폰은 홈 화면에 추가한 뒤 그 아이콘으로 열면 알림을 켤 수 있습니다. Safari에서 공유 버튼을 누르고 홈 화면에 추가를 골라 주세요.' : '이 브라우저에서는 알림을 받을 수 없습니다. Chrome으로 열어 주세요.'), close);
    document.body.append(box); box.showModal(); return;
  }
  const label = el('label', '', '알림 받을 시간'), at = el('input'), send = el('button', 'solid', old ? '시간 바꾸기' : '알림 켜기'), off = el('button', 'plain', '알림 끄기');
  at.type = 'time'; at.value = old ? old.at : '07:00'; label.append(at);
  send.type = off.type = 'button';
  box.append(label, el('p', 'small', '날마다 이 시간에 오늘 말씀과 격려 메시지를 보냅니다. 시간과 이 휴대폰의 알림 주소만 저장하고, 끄면 지웁니다.'), say, send, ...(old ? [off] : []), close);
  const end = t => { box.replaceChildren(el('h2', '', '읽기 알림'), el('p', '', t), close); drawToday(); };
  const fail = t => { say.textContent = t; send.disabled = off.disabled = false; };
  at.oninput = () => { say.textContent = ''; };
  send.onclick = async () => {
    if (!at.value) return fail('시간을 골라 주세요.');
    send.disabled = off.disabled = true; say.textContent = '';
    try {
      if (await Notification.requestPermission() !== 'granted') return fail('휴대폰에서 알림이 막혀 있습니다. 설정에서 리딩지저스의 알림을 허용한 뒤 다시 눌러 주세요.');
      const reg = await navigator.serviceWorker.ready, key = keep.get('bellkey') || (await api({ do: 'bellkey' })).key;
      const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
      // 먼저 켠 것으로 보여 주고, 저장하지 못하면 되돌립니다
      const was = keep.get('bell'), saved = api({ do: 'bell', token: me.token, at: at.value, to: sub.endpoint });
      keep.set('bell', { at: at.value }); say.textContent = ''; $('#bell').textContent = `알림 ${at.value}`; send.textContent = '켰습니다';
      const r = await saved.catch(e => { keep.set('bell', was); drawToday(); send.textContent = '알림 켜기'; throw e; });
      if (!r.ok) { keep.set('bell', was); drawToday(); send.textContent = '알림 켜기'; }
      if (!r.ok) return fail(r.error === 'auth' ? '나갔다가 다시 들어온 뒤 켜 주세요.' : r.error === 'to' ? '이 브라우저에서는 알림을 받을 수 없습니다. Chrome이나 Safari로 열어 주세요.' : '알림을 켜지 못했습니다. 잠시 뒤 다시 해 주세요.');
      reg.showNotification('알림을 켰습니다', { body: `날마다 ${clock(at.value)}에 알려 드리겠습니다.`, icon: 'icon-192.png', tag: 'today', lang: 'ko' }).catch(() => {});
      end(`날마다 ${clock(at.value)}에 알려 드리겠습니다.`);
    } catch { fail('알림을 켜지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요.'); }
  };
  off.onclick = async () => {
    send.disabled = off.disabled = true;
    try { await bellOff(); end('알림을 껐습니다.'); } catch { fail('알림을 끄지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요.'); }
  };
  document.body.append(box); box.showModal();
};

/* 나갈 때 껐던 알림을 다시 들어오면 같은 시간으로 켭니다 */
async function ring() {
  const at = keep.get('ring');
  if (!at || !me || !me.token) return;
  keep.set('ring', null);
  if (keep.get('bell') || !window.Notification || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.ready, key = keep.get('bellkey') || (await api({ do: 'bellkey' })).key;
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) });
    if (!(await api({ do: 'bell', token: me.token, at, to: sub.endpoint })).ok) return;
    keep.set('bell', { at }); if (me && $('#bell')) drawToday();
  } catch { keep.set('ring', at); }
}

/* 하루 화면: 본문, 해설과 적용 */
let tab = 'read', listY = 0;
async function showDay() {
  const x = me && DAYS.find(d => d.key === location.hash.slice(1).replace('-', '/') && d.text !== '복습');
  if (x && !canOpen(x)) { history.replaceState(null, '', location.pathname + location.search); showDay(); return hail(0, CLOSED); }
  const was = !$('#day').hidden;
  if (x && !was) listY = scrollY;
  hush();
  $('#day').hidden = !x;
  $('#app').hidden = !me || !!x;
  if (!x) { if (me && was) { draw(); scrollTo(0, listY); } return; }
  month = x.m;
  tab = 'read';
  $('#dayTitle').textContent = `${x.key}(${x.wd}) ${x.text}`;
  $('#dayBody').replaceChildren(); page = null;
  const slow = setTimeout(() => $('#dayBody').replaceChildren(el('p', 'empty', '불러오고 있습니다.')), 200);
  for (const v of picks) nkr(x.key.replace('/', '-'), v).catch(() => {});
  scrollTo(0, 0);
  try {
    const data = await notes(x.key.replace('/', '-'));
    clearTimeout(slow);
    if (location.hash.slice(1) === x.key.replace('/', '-')) fill(x, data);
  } catch { clearTimeout(slow); $('#dayBody').replaceChildren(el('p', 'empty', '본문을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요.')); }
}
/* 네 가지 성경. 잠긴 본문을 받아 로그인한 사람의 열쇠로 엽니다 */
let picks = (keep.get('bibles') || []).filter(v => BIBLES[v]);
if (!picks.length) picks = ['nkr'];
const texts = new Map(), said = new Map();
function notes(day) {
  if (!said.has(day)) { const job = fetch(`day/${day}.json?v=3`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); said.set(day, job); job.catch(() => said.delete(day)); }
  return said.get(day);
}
function nkr(day, v = 'nkr') {
  const k = v + day;
  if (!texts.has(k)) { const job = unlock(day, v); texts.set(k, job); job.catch(() => texts.delete(k)); }
  return texts.get(k);
}
async function unlock(day, v) {
  const file = await fetch(`${v}/${day}.bin`);
  if (!file.ok) throw new Error(file.status);
  if (!me.key) { const r = await api({ do: 'text', token: me.token }); if (!r.key) throw new Error(r.error); me.key = r.key; store(); }
  const raw = new Uint8Array(await file.arrayBuffer()), key = await crypto.subtle.importKey('raw', Uint8Array.from(me.key.match(/../g), h => parseInt(h, 16)), 'AES-GCM', false, ['decrypt']);
  const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12), additionalData: new TextEncoder().encode(v === 'nkr' ? day : `${v}:${day}`) }, key, raw.slice(12));
  return JSON.parse(new TextDecoder().decode(text));
}
const GAP = '이 절은 아직 실리지 않았습니다.';
function verses(list) {
  const out = [];
  for (const [b, c, rows] of list) {
    out.push(el('h2', '', chapter(b, c)));
    if (rows.every(r => !r[1])) { out.push(el('p', 'p', '이 장은 아직 실리지 않았습니다.')); continue; }
    for (const [n, t, heads] of rows) {
      for (const h of heads) out.push(el('h3', '', h));
      const p = el('p', n && !/-/.test(n) ? 'v' : 'v wide-no'); p.append(el('b', '', n), t || GAP); out.push(p);
    }
  }
  return out;
}
/* 둘 이상 고르면 절마다 나란히 놓습니다 */
function beside(lists, names) {
  const out = [];
  lists[0].forEach(([b, c, first], i) => {
    out.push(el('h2', '', chapter(b, c)));
    const all = new Map(), heads = new Map(first.filter(r => r[0]).map(r => [parseInt(r[0]), r[2]]));
    lists.forEach((list, k) => {
      let last = 1;
      for (const [n, t] of list[i][2]) {
        if (n) last = parseInt(n);
        if (!all.has(last)) all.set(last, []);
        const line = all.get(last), text = (/-/.test(n) ? `(${n}절) ` : '') + (t || GAP);
        line[k] = line[k] ? `${line[k]} ${text}` : text;
      }
    });
    for (const n of [...all.keys()].sort((p, q) => p - q)) {
      for (const h of heads.get(n) || []) out.push(el('h3', '', h));
      const box = el('div', 'v pair');
      box.append(el('b', '', n));
      all.get(n).forEach((t, k) => { const p = el('p'); p.append(el('small', '', names[k]), t); box.append(p); });
      out.push(box);
    }
  });
  return out;
}
const chapter = (b, c) => /^[\dA-Z]/.test(b) ? `${b} ${c}` : `${b} ${c}${b === '시편' ? '편' : '장'}`;
/* 해설과 적용 아래에 두는 기도. 글은 mk.py 가 pray/ 에서 가져옵니다 */
const prayer = t => [el('h2', '', '기도'), el('p', '', t), el('p', '', '예수님의 이름으로 기도합니다. 아멘.')];
function fill(x, data) {
  const box = $('#dayBody'), done = el('button', 'solid');
  for (const b of $('#tabs').children) {
    b.setAttribute('aria-pressed', b.dataset.v === tab);
    b.onclick = () => { tab = b.dataset.v; fill(x, data); scrollTo(0, 0); };
  }
  hush(); box.replaceChildren(); page = null; $('#day').classList.remove('booked');
  if (tab !== 'read') { box.append(el('h2', '', '해설'), el('p', 'p', data.h), el('h2', '', '적용'), el('p', 'p', data.a)); if (data.p) { const pray = el('section', 'pray'); pray.append(...prayer(data.p)); box.append(pray); } return; }
  const text = el('div', 'text'), bar = el('div', 'bibles'), ear = el('div', 'ear'), day = x.key.replace('/', '-');
  bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '성경 고르기');
  let turn = 0;
  const draw = async () => {
    const now = ++turn, on = picks.slice(); hush(); ear.hidden = true;
    for (const b of bar.children) b.setAttribute('aria-pressed', on.includes(b.dataset.v));
    const slow = setTimeout(() => { text.replaceChildren(el('p', 'empty', '본문을 불러오고 있습니다.')); done.hidden = true; }, 200);
    try {
      const lists = [];
      for (const [i, job] of on.map(v => nkr(day, v)).map(j => j.then(r => [r], e => [null, e])).entries()) { const [r, e] = await job; if (e) throw e; lists[i] = r; }
      clearTimeout(slow);
      if (now !== turn) return;
      const nodes = on.length > 1 ? beside(lists, on.map(v => BIBLES[v][0])) : verses(lists[0]);
      page = at => lay(box, text, done, nodes, at);
      if (canSpeak) aloud(ear, nodes, /^(esv|niv)$/.test(on[0]) ? 'en-US' : 'ko-KR'); page(0); done.onclick = () => typing(x.key, lists[0], paint);
    } catch {
      clearTimeout(slow);
      if (now !== turn) return;
      page = null; $('#day').classList.remove('booked');
      const again = el('button', 'plain', '다시 불러오기');
      again.type = 'button'; again.onclick = draw;
      text.replaceChildren(el('p', 'empty', '본문을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'), again);
    }
  };
  for (const v in BIBLES) {
    const b = el('button', '', BIBLES[v][0]);
    b.type = 'button'; b.dataset.v = v;
    b.onclick = () => {
      const next = Object.keys(BIBLES).filter(k => k === v ? !picks.includes(k) : picks.includes(k));
      if (!next.length) return;
      picks = next; keep.set('bibles', picks); draw();
    };
    bar.append(b);
  }
  const paint = () => { const on = marks().has(x.key); done.disabled = on; done.setAttribute('aria-pressed', on); done.textContent = on ? '읽은 날로 표시했습니다' : '끝까지 읽었습니다'; };
  done.type = 'button';
  paint(); box.append(bar, ear, text, done); draw();
}
/* 태블릿과 펼친 폴드에서는 두 쪽을 나란히 놓고 책장처럼 넘깁니다. 휴대폰과 컴퓨터는 아래로 읽습니다 */
const wide = matchMedia('(min-width: 600px) and (min-height: 480px) and (pointer: coarse)');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let page = null, spot = 0, shape = '', seek = null;
function lay(box, text, done, nodes, at) {
  const on = wide.matches;
  $('#day').classList.toggle('booked', on);
  shape = `${on} ${innerWidth} ${on ? innerHeight : ''}`;
  seek = null;
  if (!on) { text.replaceChildren(...nodes); if (done.parentNode !== box) text.after(done); done.hidden = false; return; }
  spot = 0;
  scrollTo(0, 0);
  const book = el('div', 'book'), leaf = el('div', 'leaf'), bar = el('div', 'turn'), back = el('button', 'plain', '이전 쪽'), next = el('button', 'plain', '다음 쪽');
  const sheet = side => {
    const p = el('div', 'page ' + side), flow = el('div', 'flow'), shade = el('i'), no = el('span', 'no');
    flow.append(...(side === 'left' ? nodes : nodes.map(n => n.cloneNode(true))));
    if (side !== 'left' && side !== 'right') p.setAttribute('aria-hidden', true);
    p.append(flow, no, shade);
    return { p, flow, shade, no };
  };
  const L = sheet('left'), R = sheet('right'), F = sheet('front'), B = sheet('back');
  leaf.append(F.p, B.p); book.append(L.p, R.p, leaf); bar.append(back, next);
  back.type = next.type = 'button';
  text.replaceChildren(book, bar); bar.append(done);
  const top = book.getBoundingClientRect().top + scrollY, w = book.clientWidth / 2;
  book.style.height = Math.max(320, innerHeight - top - 76) + 'px';
  const inner = L.flow.clientWidth, count = Math.max(1, Math.round((L.flow.scrollWidth + w - inner) / w)), last = Math.floor((count - 1) / 2);
  let k = Math.min(last, Math.round(at * last)), way = 0, t = 0, timer = 0;
  const put = (s, n) => { s.flow.style.transform = `translate3d(${-n * w}px,0,0)`; s.flow.style.visibility = n >= 0 && n < count ? '' : 'hidden'; s.no.textContent = n >= 0 && n < count ? `${n + 1}/${count}` : ''; };
  const bend = v => {
    t = v;
    leaf.style.transform = `rotateY(${-180 * (way > 0 ? v : 1 - v)}deg)`;
    const open = way > 0 ? v : 1 - v;
    F.shade.style.opacity = open; B.shade.style.opacity = 1 - open;
    R.shade.style.opacity = Math.max(0, 1 - 2 * open) * .7; L.shade.style.opacity = Math.max(0, 2 * open - 1) * .7;
  };
  const rest = () => {
    clearTimeout(timer); way = 0; leaf.classList.remove('go'); leaf.style.visibility = 'hidden';
    put(L, 2 * k); put(R, 2 * k + 1); L.shade.style.opacity = R.shade.style.opacity = 0;
    spot = last ? k / last : 0;
    back.disabled = !k; next.hidden = k === last; done.hidden = k !== last;
  };
  const start = d => {
    if (way) finish();
    if (k + d < 0 || k + d > last) return false;
    way = d; leaf.classList.remove('go');
    const a = d > 0 ? k : k - 1;   // 넘어가는 장의 앞면은 a의 오른쪽, 뒷면은 그다음 왼쪽
    put(F, 2 * a + 1); put(B, 2 * a + 2);
    if (d > 0) put(R, 2 * k + 3); else put(L, 2 * k - 2);
    bend(0); leaf.style.visibility = 'visible';
    return true;
  };
  let going = false;
  const finish = () => { if (going) k += way; going = false; rest(); };
  const settle = ok => {
    going = ok;
    if (still.matches) return finish();
    leaf.getBoundingClientRect(); leaf.classList.add('go');
    const ms = Math.round(160 + 300 * (ok ? 1 - t : t));
    book.style.setProperty('--ms', ms + 'ms');
    bend(ok ? 1 : 0);
    timer = setTimeout(finish, ms + 20);
  };
  const flip = d => { if (start(d)) settle(true); };
  /* 읽어 주는 절이 있는 쪽으로 넘깁니다 */
  seek = n => {
    if (way) return;
    const to = Math.floor(Math.round((n.getBoundingClientRect().left - L.flow.getBoundingClientRect().left) / w - .05) / 2);
    if (to === k + 1) flip(1); else if (to !== k && to >= 0 && to <= last) { k = to; rest(); }
  };
  back.onclick = () => flip(-1); next.onclick = () => flip(1);
  let from = null;
  book.onpointerdown = e => { if (e.isPrimary) from = { x: e.clientX, y: e.clientY, at: e.timeStamp, d: 0 }; else from = null; };
  book.onpointermove = e => {
    if (!from || !e.isPrimary) return;
    const dx = e.clientX - from.x;
    if (!from.d) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - from.y)) return;
      if (!start(dx < 0 ? 1 : -1)) { from = null; return; }
      from.d = way; from.x = e.clientX; book.setPointerCapture(e.pointerId); return;
    }
    bend(Math.min(1, Math.max(0, -dx * from.d / (w * 1.5))));
  };
  book.onpointerup = e => {
    if (!from) return;
    const f = from, dx = e.clientX - f.x; from = null;
    if (f.d) return settle(t > .33 || -dx * f.d / Math.max(1, e.timeStamp - f.at) > .35);
    if (Math.abs(dx) > 8 || Math.abs(e.clientY - f.y) > 8) return;
    const x = (e.clientX - book.getBoundingClientRect().left) / (2 * w);
    if (x > .75) flip(1); else if (x < .25) flip(-1);
  };
  book.onpointercancel = () => { if (from && from.d) settle(false); from = null; };
  rest();
}
/* 접거나 펴거나 돌리면 읽던 자리를 지키며 다시 놓습니다 */
addEventListener('resize', () => {
  if (!page || $('#day').hidden || document.querySelector('dialog[open]')) return;
  const on = wide.matches;
  if (shape !== `${on} ${innerWidth} ${on ? innerHeight : ''}` && (on || shape.startsWith('true'))) page(spot);
});
if (document.fonts) document.fonts.ready.then(() => { if (page && wide.matches && !$('#day').hidden) page(spot); });

/* 본문 듣기: 휴대폰이나 컴퓨터에 들어 있는 목소리로 한 절씩 읽습니다. 멈췄다가 누르면 그 절부터 이어 읽습니다 */
const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let quiet = null, awake = null;
function hush() { if (quiet) quiet(); }
function aloud(ear, nodes, lang) {
  const b = el('button', '', '본문 듣기'), say = el('p'), list = [];
  nodes.forEach((n, i) => {
    if (n.tagName === 'H2') list.push([i, n.textContent]);
    else if (n.classList.contains('v')) {
      const p = (n.classList.contains('pair') ? n.querySelector('p') : n).cloneNode(true);
      for (const x of p.querySelectorAll('b, small')) x.remove();
      if (p.textContent.trim() && p.textContent !== GAP) list.push([i, p.textContent]);
    }
  });
  let at = 0, run = 0, wait = 0, now = null;   // now 를 잡아 두지 않으면 어떤 브라우저는 끝났다고 알려 주지 않습니다
  const light = i => {
    for (const x of document.querySelectorAll('.saying')) x.classList.remove('saying');
    const n = nodes[i]; if (!n || n.tagName === 'H2') return;
    for (const f of document.querySelectorAll('.book .flow')) f.children[i].classList.add('saying');
    n.classList.add('saying');
    if (seek) return seek(n);
    const r = n.getBoundingClientRect();
    if (r.top < 120 || r.bottom > innerHeight - 110) scrollTo({ top: scrollY + r.top - innerHeight * .3, behavior: still.matches ? 'auto' : 'smooth' });
  };
  const stop = t => {
    run++; clearTimeout(wait); quiet = null; speechSynthesis.cancel(); light(-1);
    b.textContent = at ? '이어 듣기' : '본문 듣기'; b.setAttribute('aria-pressed', false); ear.classList.remove('on'); say.textContent = t || '';
    if (awake) { awake.then(w => w && w.release()).catch(() => {}); awake = null; }
  };
  const next = () => {
    if (at >= list.length) { at = 0; return stop(); }
    const mine = ++run, [i, t] = list[at], cut = t.match(/.{1,110}(?=\s|$)|.{1,110}/gs).filter(x => x.trim());
    light(i);
    const one = j => {
      if (mine !== run) return;
      if (j === cut.length) { at++; return next(); }
      now = new SpeechSynthesisUtterance(cut[j].trim()); now.lang = lang; now.rate = .95;
      const voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').slice(0, 2) === lang.slice(0, 2) && v.localService);
      if (voice) now.voice = voice;
      now.onstart = () => clearTimeout(wait);
      now.onend = () => one(j + 1);
      now.onerror = () => { if (mine === run) stop('이 기기에서는 본문을 읽어 줄 수 없습니다. 휴대폰 설정에서 음성(TTS)을 확인해 주세요.'); };
      speechSynthesis.speak(now);
    };
    one(0);
  };
  b.type = 'button'; b.setAttribute('aria-pressed', false); say.setAttribute('role', 'status');
  b.onclick = () => {
    if (quiet) return stop();
    hush(); quiet = stop; say.textContent = ''; b.textContent = '멈추기'; b.setAttribute('aria-pressed', true); ear.classList.add('on');
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    clearTimeout(wait); wait = setTimeout(() => stop('이 기기에서는 본문을 읽어 줄 수 없습니다. 휴대폰 설정에서 음성(TTS)을 확인해 주세요.'), 6000);
    if (navigator.wakeLock) awake = navigator.wakeLock.request('screen').catch(() => null);
    next();
  };
  ear.replaceChildren(b, say); ear.hidden = !list.length;
}
addEventListener('pagehide', () => hush());

/* 끝까지 읽은 뒤 그날 본문에서 고른 한 구절을 직접 써야 읽은 날로 인정합니다. 띄어쓰기와 문장 부호는 보지 않습니다 */
const bare = t => t.normalize('NFC').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9]/g, '').toLowerCase();
function pickVerse(list) {
  const all = list.flatMap(([b, c, rows]) => rows.filter(r => /^\d+$/.test(r[0]) && r[1] && !/[()[\]]/.test(r[1])).map(r => ({ at: `${chapter(b, c)}${/^[\dA-Z]/.test(b) ? `:${r[0]}` : ` ${r[0]}절`}`, t: r[1] })));
  const fit = all.filter(v => { const n = bare(v.t).length, en = /[a-z]/.test(v.t) ? 2 : 1; return n >= 15 * en && n <= 45 * en; }), from = fit.length ? fit : all;
  return from[Math.floor(Math.random() * from.length)];
}
function typing(key, list, then) {
  const v = pickVerse(list), goal = bare(v.t), box = el('dialog', 'typing'), verse = el('p', 'verse'), say = el('p', 'bad'), input = el('textarea'), send = el('button', 'solid', '확인'), close = el('button', 'plain', '닫기');
  const right = () => { const t = bare(input.value); let n = 0; while (n < goal.length && t[n] === goal[n]) n++; return n; };
  const paint = () => {
    let left = right(), i = 0;
    while (i < v.t.length && left) if (bare(v.t[i++])) left--;
    verse.replaceChildren(el('b', '', v.t.slice(0, i)), v.t.slice(i));
  };
  input.rows = 4; input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('autocorrect', 'off'); input.setAttribute('aria-label', `${v.at} 말씀 쓰기`);
  input.placeholder = '위 말씀을 그대로 써 주세요.';
  input.onpaste = input.ondrop = e => { e.preventDefault(); say.textContent = '붙여 넣지 말고 직접 써 주세요.'; };
  input.oninput = () => { say.textContent = ''; paint(); };
  verse.oncopy = verse.oncontextmenu = e => e.preventDefault();
  say.setAttribute('role', 'status'); send.type = close.type = 'button';
  send.onclick = () => {
    if (bare(input.value) !== goal) { say.textContent = right() === goal.length ? '말씀 뒤에 더 적은 글자가 있습니다.' : '아직 다른 글자가 있습니다. 색이 바뀌지 않은 곳부터 다시 써 주세요.'; input.focus(); return; }
    box.close(); mark(key, true); then();
  };
  close.onclick = () => box.close(); box.onclose = () => box.remove();
  box.append(el('h2', '', '오늘 말씀 한 구절 쓰기'), el('p', 'small', v.at), verse, input, say, send, close);
  paint(); document.body.append(box); box.showModal(); input.focus();
}
$('#back').onclick = () => { location.hash = ''; };
addEventListener('hashchange', showDay);

function count() {
  const on = marks(), list = DAYS.filter(x => x.m === month);
  $('#month').textContent = `${month}월 ${list.filter(x => on.has(x.key)).length} / ${list.length}일`;
  drawToday();
  $('#year').textContent = `강의 ${heardOf(me).size} / ${SUNDAYS.length}편, 전체 ${on.size} / ${DAYS.length}일`;
}

/* 저장: 누른 것은 휴대폰에 먼저 남기고, 연결되면 보냅니다 */
function note(t) { $('#note').textContent = t; $('#note').hidden = !t; }
function later(ms) { clearTimeout(timer); timer = setTimeout(sync, ms); }
async function sync() {
  if (!me || busy || !me.token) return;
  const who = me, set = { ...me.wait }, heard = { ...me.hear }, any = unsent(me);
  busy = true;
  try {
    const r = await api(any ? { do: 'save', token: me.token, set, heard } : { do: 'load', token: me.token });
    if (me !== who) return;
    if (r.error === 'pending') return host ? host.showTab('read') : location.replace('staff.html');
    if (r.error === 'auth' && host) return host.leave();
    if (r.error === 'auth') { putBy(me); me = staff = null; keep.set('staff', null); keep.set('seen', null); store(); note(''); open(); say('다시 들어와 주세요.'); return; }
    if (r.error) throw new Error(r.error);
    me.marks = r.marks; me.heard = r.heard || [];
    const lost = Object.keys(set).some(k => set[k] && !r.marks.includes(k)) || Object.keys(heard).some(k => !me.heard.includes(k)), turned = !!r.day && (r.day !== day || !!r.open !== free);
    if (turned) { day = r.day; free = !!r.open; }
    knows(r);
    if (r.key) me.key = r.key;
    if (r.bell) keep.set('bellkey', r.bell);
    if (r.name) { me.name = r.name; $('#me').textContent = r.name; }
    for (const k in set) if (me.wait[k] === set[k]) delete me.wait[k];
    for (const k in heard) delete me.hear[k];
    store(); tries = 0; note(lost ? '날짜가 지나 저장되지 않은 표시가 있습니다. 말씀과 강의는 그날에만 표시할 수 있습니다.' : '');
    if (turned && !$('#day').hidden) showDay(); else if ((!any || lost || turned) && $('#day').hidden) draw();
  } catch {
    if (me !== who) return;
    if (any) note('아직 저장되지 않았습니다. 인터넷에 연결되면 저장됩니다.');
    if (any) later(Math.min(60000, 4000 * 2 ** tries++));
    return;
  } finally {
    busy = false;
  }
  if (unsent(me)) later(300);
}
addEventListener('online', () => later(0));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' || (me && unsent(me))) later(0);
});

const go = v => host ? host.showTab(v) : joining ? want = v : location.href = 'staff.html#' + v;
if (host) $('#staffPages .install').onclick = () => { $('#staffPages .install').hidden = true; host.document.querySelector('#views .install').click(); };
/* 성경 읽기와 설정 */
[...document.querySelectorAll('#pages [aria-pressed]')].forEach((b, i, all) => { b.onclick = () => { all.forEach(x => x.setAttribute('aria-pressed', x === b)); $('#app').classList.toggle('setting', i === 1); if (i === 1) paging(); scrollTo(0, 0); }; });
$('#me').onclick = () => { $('#outName').textContent = me.name; $('#out').showModal(); };
$('#stay').onclick = () => $('#out').close();
$('#leave').onclick = async () => {
  if (unsent(me)) {
    await sync();
    if (me && unsent(me)) { $('#out').close(); note('저장되지 않은 기록이 있어 아직 나갈 수 없습니다.'); return; }
  }
  if (keep.get('bell')) try { await bellOff(true); } catch { $('#out').close(); note('알림을 끄지 못해 아직 나갈 수 없습니다. 인터넷 연결을 확인해 주세요.'); return; }
  bye();
};
function bye(gone) {
  if (host) return host.leave(gone);
  if (!gone) putBy(me);
  forget();
  $('#cheer').hidden = true;
  me = staff = null; keep.set('staff', null); keep.set('seen', null); store(); $('#out').close(); $('#name').value = ''; note(''); setMode('in'); open();
  $('#pages').children[0].click();
}
const quit = () => quitting('계정을 지우면 되돌릴 수 없습니다. 이름과 비밀번호, 그동안의 성경읽기 기록이 모두 지워집니다.', async () => {
  bye(true);
  if (keep.get('bell')) try { keep.set('bell', null); await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch {}
});
$('#myPage').onclick = () => myPage(quit, r => { me = { ...me, token: r.token, name: r.name }; store(); $('#me').textContent = me.name; later(0); });
$('#toPrefs').onclick = () => $('#gatePrefs').showModal();
$('#gatePrefsOff').onclick = () => $('#gatePrefs').close();
/* 아이콘을 길게 눌러 오늘 말씀을 고르면 바로 그날 본문으로 */
if (/open=today/.test(location.search)) { const { x } = today(new Date()); history.replaceState(null, '', location.pathname + (me && x && x.text !== '복습' ? '#' + x.key.replace('/', '-') : '')); }
open();
sync();
ring();
/* 기다리지 않게 미리 받아 둡니다: 오늘과 다음 날의 본문, 해설 */
const calm = window.requestIdleCallback || (f => setTimeout(f, 600));
function ahead() {
  if (!me || !me.key) return;
  const i = DAYS.findIndex(x => x.key === day), near = i < 0 ? DAYS.slice(0, 1) : [...DAYS.slice(i, i + 2), ...missed(marks()).slice(0, 3)];
  for (const x of near) if (x.text !== '복습') {
    const d = x.key.replace('/', '-');
    notes(d).catch(() => {});
    for (const v of picks) nkr(d, v).catch(() => {});
  }
}
setTimeout(() => calm(ahead), 1500);
/* 로그인 화면이면 서버를 미리 깨워 둡니다 */
if (!me && !keep.get('staff')) fetch(API, { credentials: 'omit' }).catch(() => {});
