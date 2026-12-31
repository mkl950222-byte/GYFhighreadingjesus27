const KEY = '수 여호수아 삿 사사기 룻 룻기 스 에스라 느 느헤미야 에 에스더 전 전도서 아 아가 사 이사야 렘 예레미야 애 예레미야애가 겔 에스겔 호 호세아 욜 요엘 암 아모스 옵 오바댜 욘 요나 미 미가 나 나훔 합 하박국 습 스바냐 학 학개 슥 스가랴 막 마가복음 눅 누가복음 행 사도행전 살전 데살로니가전서 딛 디도서 몬 빌레몬서 히 히브리서'.split(' ');
let me = keep.get('me');               // { token, name, marks: [], wait: {} }
let month = FIRST_MONTH, timer = 0, busy = false, tries = 0, fresh = '';

const marks = () => { const s = new Set(me.marks); for (const [k, v] of Object.entries(me.wait)) v ? s.add(k) : s.delete(k); return s; };
const store = () => keep.set('me', me);

/* 들어가기: 학생은 읽기표로, 교역자와 선생님은 기록 화면으로 */
const SAY = {
  ...PW, name: '이름은 한글이나 영어로 두 글자 이상 적어 주세요.', role: '직분을 골라 주세요.',
  cls: '학년과 반을 골라 주세요.', none: '가입한 기록을 찾지 못했습니다. 직분과 이름, 반을 확인해 주세요.',
  code: '숫자가 다릅니다. 메일을 다시 확인해 주세요.', late: '숫자를 쓸 수 있는 시간이 지났습니다. 처음부터 다시 신청해 주세요.', many: '오늘은 더 신청할 수 없습니다. 내일 다시 해 주세요.'
};
function say(t, bad) { $('#say').textContent = t; $('#say').classList.toggle('bad', !!bad); }
function askAgain() { fresh = ''; $('#go').textContent = lost ? '비밀번호 바꾸기' : '들어가기'; $('#codeBox').hidden = true; $('#code').value = ''; say(''); }
/* 비밀번호를 잊었을 때: 같은 칸에 새 비밀번호를 적어 신청합니다 */
let lost = false;
function setLost(on) {
  lost = on; $('#pw').value = '';
  $('#pw').autocomplete = on ? 'new-password' : 'current-password';
  $('#pwName').textContent = on ? '새로 쓸 비밀번호' : '비밀번호 (숫자, 문자, 특수 기호)';
  $('#terms').hidden = on;
  $('#lost').textContent = on ? '로그인으로 돌아가기' : '비밀번호를 잊었어요';
  askAgain();
}
$('#lost').onclick = () => { setLost(!lost); if (lost) say('직분과 이름, 반을 적고 새로 쓸 비밀번호를 정해 주세요.'); };
async function change(role, name, cls, pw) {
  const code = !$('#codeBox').hidden;
  if (code && !$('#code').value.trim()) return say('메일로 받은 숫자를 적어 주세요.', true);
  const r = await api(code ? { do: 'code', name, code: $('#code').value } : { do: 'forgot', role, name, cls, pw });
  if (r.error) return say(SAY[r.error] || '바꾸지 못했습니다. 잠시 뒤 다시 해 주세요.', true);
  if (r.code) { $('#codeBox').hidden = false; $('#go').textContent = '확인'; $('#code').focus(); return say('관리자 메일로 여섯 자리 숫자를 보냈습니다. 30분 안에 적어 주세요.'); }
  setLost(false);
  say(code ? '비밀번호를 바꿨습니다. 새 비밀번호로 들어와 주세요.' : `신청했습니다. ${role === 'student' ? '담당 선생님이나 교역자께' : '교역자께'} 말씀해 주세요. 허용하면 새 비밀번호로 들어올 수 있습니다.`);
}
$('#name').oninput = $('#pw').oninput = askAgain;
function see(on) { $('#pw').type = on ? 'text' : 'password'; $('#see').textContent = on ? '숨기기' : '보기'; $('#see').setAttribute('aria-pressed', on); }
$('#see').onclick = () => see($('#pw').type === 'password');
$('#agree').checked = !!keep.get('agree');
pickClass($('#grade'), $('#room'), askAgain);
pickOne($('#role'), [['student', '학생'], ['clergy', '교역자'], ['lead', '담임 교사'], ['assist', '보조 교사']], role => {
  const has = role !== 'clergy', mine = role === 'student';
  askAgain();
  $('#gradeBox').hidden = !has;
  $('#room').parentNode.hidden = !has || !$('#room').children.length;
  $('#gradeName').textContent = mine ? '학년' : '담당하는 학년';
  $('#roomName').textContent = mine ? '반' : '담당하는 반';
  $('#items').textContent = `직분, 이름, ${has ? (mine ? '학년, 반, ' : '담당하는 학년과 반, ') : ''}비밀번호${mine ? ', 성경읽기 기록' : ''}`;
});
$('#gate').onsubmit = async e => {
  e.preventDefault();
  const name = $('#name').value.trim(), role = $('#role').value, cls = role === 'clergy' ? '' : $('#room').value;
  const pw = $('#pw').value, same = JSON.stringify([name, role, cls]);
  const lack = !role ? 'role' : role !== 'clergy' && !cls ? 'cls' : !pw ? 'pw' : !lost && !$('#agree').checked ? 'agree' : '';
  if (lack) return say(SAY[lack], true);
  $('#go').disabled = true;
  say('잠시만 기다려 주세요.');
  try {
    if (lost) { await change(role, name, cls, pw); $('#go').disabled = false; return; }
    const r = await api({ do: role === 'student' ? 'join' : 'staff', role, name, cls, pw, agree: true, create: fresh === same });
    if (r.fresh) {
      fresh = same;
      $('#go').textContent = '새로 시작하기';
      say(`${r.who || `${CLASSES[cls]} ${name}`}, 처음 시작합니다. 적은 것이 모두 맞는지 보고 비밀번호를 기억해 두세요.`);
    } else if (!r.token) say(SAY[r.error] || '들어가지 못했습니다. 잠시 뒤 다시 해 주세요.', true);
    else {
      keep.set('agree', 1); askAgain(); $('#pw').value = ''; see(false);
      if (role === 'student') { me = { token: r.token, name: r.name, marks: r.marks, wait: {} }; store(); open(); }
      else { keep.set('staff', { token: r.token, who: r.who }); open(); }
    }
  } catch { say('인터넷 연결을 확인하고 다시 해 주세요.', true); }
  $('#go').disabled = false;
};

/* 월별 화면 */
function open() {
  if (!me && keep.get('staff')) return location.replace('staff.html');
  $('#gate').hidden = !!me;
  $('#app').hidden = !me;
  if (me) { $('#me').textContent = me.name; draw(); }
  showDay();
}
function draw() {
  monthTabs($('#months'), month, m => { month = m; draw(); scrollTo(0, 0); });
  const on = marks(), list = DAYS.filter(x => x.m === month), box = $('#weeks');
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
      s.append(el('h2', '', x.week), grid);
      box.append(s);
    }
    const cell = el('div', x.key === TODAY ? 'day today' : 'day'), b = el('button', 'c'), t = el('button', 't');
    b.type = t.type = 'button';
    b.setAttribute('aria-label', `${x.key} ${x.text} 읽음`);
    b.setAttribute('aria-pressed', on.has(x.key));
    t.append(el('small', '', `${x.key}(${x.wd})`), el('strong', '', x.text));
    b.append(el('span', 'o'));
    if (x.text === '복습') t.disabled = true; else t.onclick = () => { location.hash = x.key.replace('/', '-'); };
    b.onclick = () => {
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
function mark(key, v) { me.wait[key] = v ? 1 : 0; store(); count(); later(700); }

/* 하루 화면: 본문, 해설과 적용 */
let tab = 'read', listY = 0;
async function showDay() {
  const x = me && DAYS.find(d => d.key === location.hash.slice(1).replace('-', '/') && d.text !== '복습');
  const was = !$('#day').hidden;
  if (x && !was) listY = scrollY;
  $('#day').hidden = !x;
  $('#app').hidden = !me || !!x;
  if (!x) { if (me && was) { draw(); scrollTo(0, listY); } return; }
  month = x.m;
  tab = 'read';
  $('#dayTitle').textContent = `${x.key}(${x.wd}) ${x.text}`;
  $('#dayBody').replaceChildren(el('p', 'empty', '불러오고 있습니다.'));
  scrollTo(0, 0);
  try {
    const r = await fetch(`day/${x.key.replace('/', '-')}.json`);
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    if (location.hash.slice(1) === x.key.replace('/', '-')) fill(x, data);
  } catch { $('#dayBody').replaceChildren(el('p', 'empty', '본문을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요.')); }
}
/* 개역한글 말고는 저작권이 있어 본문을 싣지 않고, 그 장이 펼쳐진 공식 사이트로 보냅니다 */
const BOOKS = '창세기 gen Genesis,출애굽기 exo Exodus,레위기 lev Leviticus,민수기 num Numbers,신명기 deu Deuteronomy,여호수아 jos Joshua,사사기 jdg Judges,룻기 rut Ruth,사무엘상 1sa 1+Samuel,사무엘하 2sa 2+Samuel,열왕기상 1ki 1+Kings,열왕기하 2ki 2+Kings,역대상 1ch 1+Chronicles,역대하 2ch 2+Chronicles,에스라 ezr Ezra,느헤미야 neh Nehemiah,에스더 est Esther,욥기 job Job,시편 psa Psalm,잠언 pro Proverbs,전도서 ecc Ecclesiastes,아가 sng Song+of+Solomon,이사야 isa Isaiah,예레미야 jer Jeremiah,예레미야애가 lam Lamentations,에스겔 ezk Ezekiel,다니엘 dan Daniel,호세아 hos Hosea,요엘 jol Joel,아모스 amo Amos,오바댜 oba Obadiah,요나 jnh Jonah,미가 mic Micah,나훔 nam Nahum,하박국 hab Habakkuk,스바냐 zep Zephaniah,학개 hag Haggai,스가랴 zec Zechariah,말라기 mal Malachi,마태복음 mat Matthew,마가복음 mrk Mark,누가복음 luk Luke,요한복음 jhn John,사도행전 act Acts,로마서 rom Romans,고린도전서 1co 1+Corinthians,고린도후서 2co 2+Corinthians,갈라디아서 gal Galatians,에베소서 eph Ephesians,빌립보서 php Philippians,골로새서 col Colossians,데살로니가전서 1th 1+Thessalonians,데살로니가후서 2th 2+Thessalonians,디모데전서 1ti 1+Timothy,디모데후서 2ti 2+Timothy,디도서 tit Titus,빌레몬서 phm Philemon,히브리서 heb Hebrews,야고보서 jas James,베드로전서 1pe 1+Peter,베드로후서 2pe 2+Peter,요한일서 1jn 1+John,요한이서 2jn 2+John,요한삼서 3jn 3+John,유다서 jud Jude,요한계시록 rev Revelation'
  .split(',').reduce((o, s) => { const [k, ko, en] = s.split(' '); o[k] = [ko, en]; return o; }, {});
const VER = {
  krv: ['개역한글'],
  gae: ['개역개정', '누르면 대한성서공회 성경읽기에서 열립니다.', (b, c) => `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=${BOOKS[b][0]}&chap=${c}&sec=1`],
  snt: ['새번역', '누르면 대한성서공회 성경읽기에서 열립니다.', (b, c) => `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=SAENEW&book=${BOOKS[b][0]}&chap=${c}&sec=1`],
  esv: ['ESV', '누르면 ESV 공식 사이트(esv.org)에서 열립니다.', (b, c) => `https://www.esv.org/${BOOKS[b][1]}+${c}/`]
};
const chapter = (b, c) => `${b} ${c}${b === '시편' ? '편' : '장'}`;
function fill(x, data) {
  const box = $('#dayBody'), done = el('button', 'solid');
  for (const b of $('#tabs').children) {
    b.setAttribute('aria-pressed', b.dataset.v === tab);
    b.onclick = () => { tab = b.dataset.v; fill(x, data); scrollTo(0, 0); };
  }
  box.replaceChildren();
  if (tab === 'read') {
    const ver = VER[keep.get('ver')] ? keep.get('ver') : 'krv', pick = el('div', 'ver');
    for (const v in VER) {
      const b = el('button', '', VER[v][0]);
      b.type = 'button'; b.setAttribute('aria-pressed', v === ver);
      b.onclick = () => { keep.set('ver', v); fill(x, data); scrollTo(0, 0); };
      pick.append(b);
    }
    box.append(pick);
    if (ver !== 'krv') {
      for (const [book, ch] of data.r) {
        const a = el('a', 'go', chapter(book, ch));
        a.href = VER[ver][2](book, ch); a.target = '_blank'; a.rel = 'noopener noreferrer';
        box.append(a);
      }
      box.append(el('p', 'src', VER[ver][1]));
    } else {
    for (const [book, ch, verses] of data.r) {
      box.append(el('h2', '', chapter(book, ch)));
      verses.forEach((t, i) => { const p = el('p', 'v'); p.append(el('b', '', i + 1), t); box.append(p); });
    }
    box.append(el('p', 'src', '성경전서 개역한글판, 대한성서공회'));
    }
  } else box.append(el('h2', '', '해설'), el('p', 'p', data.h), el('h2', '', '적용'), el('p', 'p', data.a));
  const paint = () => { const on = marks().has(x.key); done.setAttribute('aria-pressed', on); done.textContent = on ? '읽은 날로 표시했습니다' : '읽었습니다'; };
  done.type = 'button';
  done.onclick = () => { mark(x.key, !marks().has(x.key)); paint(); };
  paint();
  box.append(done);
}
$('#back').onclick = () => { location.hash = ''; };
addEventListener('hashchange', showDay);

function count() {
  const on = marks(), list = DAYS.filter(x => x.m === month);
  $('#month').textContent = `${month}월 ${list.filter(x => on.has(x.key)).length} / ${list.length}일`;
  $('#year').textContent = `전체 ${on.size} / ${DAYS.length}일`;
}

/* 저장: 누른 것은 휴대폰에 먼저 남기고, 연결되면 보냅니다 */
function note(t) { $('#note').textContent = t; $('#note').hidden = !t; }
function later(ms) { clearTimeout(timer); timer = setTimeout(sync, ms); }
async function sync() {
  if (!me || busy) return;
  const who = me, set = { ...me.wait }, any = Object.keys(set).length;
  busy = true;
  try {
    const r = await api(any ? { do: 'save', token: me.token, set } : { do: 'load', token: me.token });
    if (me !== who) return;
    if (r.error === 'auth') { me = null; store(); note(''); open(); say('다시 들어와 주세요.'); return; }
    if (r.error) throw new Error(r.error);
    me.marks = r.marks;
    if (r.name) { me.name = r.name; $('#me').textContent = r.name; }
    for (const k in set) if (me.wait[k] === set[k]) delete me.wait[k];
    store(); tries = 0; note('');
    if (!any && $('#day').hidden) draw();
  } catch {
    if (me !== who) return;
    if (any) note('아직 저장되지 않았습니다. 인터넷에 연결되면 저장됩니다.');
    if (any) later(Math.min(60000, 4000 * 2 ** tries++));
    return;
  } finally {
    busy = false;
  }
  if (Object.keys(me.wait).length) later(300);
}
addEventListener('online', () => later(0));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' || (me && Object.keys(me.wait).length)) later(0);
});

$('#me').onclick = () => { $('#outName').textContent = me.name; $('#out').showModal(); };
$('#stay').onclick = () => $('#out').close();
$('#leave').onclick = async () => {
  if (Object.keys(me.wait).length) {
    await sync();
    if (me && Object.keys(me.wait).length) { $('#out').close(); note('저장되지 않은 기록이 있어 아직 나갈 수 없습니다.'); return; }
  }
  me = null; store(); $('#out').close(); $('#name').value = ''; note(''); open();
};

open();
sync();
