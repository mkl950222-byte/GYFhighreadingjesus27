const KEY = '수 여호수아 삿 사사기 룻 룻기 스 에스라 느 느헤미야 에 에스더 전 전도서 아 아가 사 이사야 렘 예레미야 애 예레미야애가 겔 에스겔 호 호세아 욜 요엘 암 아모스 옵 오바댜 욘 요나 미 미가 나 나훔 합 하박국 습 스바냐 학 학개 슥 스가랴 막 마가복음 눅 누가복음 행 사도행전 살전 데살로니가전서 딛 디도서 몬 빌레몬서 히 히브리서'.split(' ');
let me = keep.get('me');               // { token, name, marks: [], wait: {} }
let month = FIRST_MONTH, timer = 0, busy = false, tries = 0, fresh = '';

const marks = () => { const s = new Set(me.marks); for (const [k, v] of Object.entries(me.wait)) v ? s.add(k) : s.delete(k); return s; };
const store = () => keep.set('me', me);

/* 들어가기: 학생은 읽기표로, 교역자와 선생님은 기록 화면으로 */
const SAY = {
  ...PW, name: '이름은 한글이나 영어로 두 글자 이상 적어 주세요.', role: '직분을 골라 주세요.',
  cls: '학년과 반을 골라 주세요.', none: '가입한 기록을 찾지 못했습니다. 직분과 이름, 반을 확인해 주세요.'
};
function say(t, bad) { $('#say').textContent = t; $('#say').classList.toggle('bad', !!bad); }
function askAgain() { fresh = ''; $('#go').textContent = lost ? '비밀번호 바꾸기' : '들어가기'; say(''); }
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
  const r = await api({ do: 'forgot', role, name, cls, pw });
  if (r.error) return say(SAY[r.error] || '바꾸지 못했습니다. 잠시 뒤 다시 해 주세요.', true);
  setLost(false);
  say(r.done ? '비밀번호를 바꿨습니다. 새 비밀번호로 들어와 주세요.' : '신청했습니다. 다른 교역자가 허용하면 새 비밀번호로 들어올 수 있습니다.');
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
function mark(key, v) {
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
/* 오늘 칸: 연속 일수, 오늘 말씀, 격려 메시지 */
function drawToday() {
  const now = new Date(), on = marks(), n = streak(on, now), { x, title } = today(now), did = !!x && on.has(x.key);
  $('#run').textContent = n || !x ? `연속 ${n}일` : '오늘부터 1일';
  $('#word').textContent = title;
  $('#word').disabled = !x || x.text === '복습';
  $('#word').onclick = () => { location.hash = x.key.replace('/', '-'); };
  $('#did').hidden = !x;
  $('#did').textContent = did ? '읽었습니다' : '읽음 표시';
  $('#did').setAttribute('aria-pressed', did);
  $('#did').onclick = () => { mark(x.key, !did); draw(); };
  $('#daily').textContent = daily(now);
  const bell = keep.get('bell');
  $('#bell').hidden = !BELL;
  $('#bell').textContent = bell ? `알림 ${bell.at}` : '알림 받기';
  if (navigator.setAppBadge) (x && !did ? navigator.setAppBadge(1) : navigator.clearAppBadge()).catch(() => {});
  if (window.caches) caches.open('mine').then(b => b.put('marks', new Response(JSON.stringify([...on])))).catch(() => {});
}
/* 읽기 알림: 정한 시간에 휴대폰으로 알려 줍니다 */
const clock = at => { const [h, m] = at.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`; };
async function bellOff() {
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (sub) {
    const r = await api({ do: 'bell', token: me.token, at: '', to: sub.endpoint });
    if (r.error && r.error !== 'auth') throw new Error(r.error);
    await sub.unsubscribe();
  }
  keep.set('bell', null);
}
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
      const reg = await navigator.serviceWorker.ready, { key } = await api({ do: 'bellkey' });
      const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
      const r = await api({ do: 'bell', token: me.token, at: at.value, to: sub.endpoint });
      if (!r.ok) return fail(r.error === 'auth' ? '나갔다가 다시 들어온 뒤 켜 주세요.' : r.error === 'to' ? '이 브라우저에서는 알림을 받을 수 없습니다. Chrome이나 Safari로 열어 주세요.' : '알림을 켜지 못했습니다. 잠시 뒤 다시 해 주세요.');
      keep.set('bell', { at: at.value });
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
/* 저작권이 있어 본문을 싣지 않고, 그 장이 펼쳐진 공식 사이트로 보냅니다 */
const BOOKS = '창세기 gen Genesis,출애굽기 exo Exodus,레위기 lev Leviticus,민수기 num Numbers,신명기 deu Deuteronomy,여호수아 jos Joshua,사사기 jdg Judges,룻기 rut Ruth,사무엘상 1sa 1+Samuel,사무엘하 2sa 2+Samuel,열왕기상 1ki 1+Kings,열왕기하 2ki 2+Kings,역대상 1ch 1+Chronicles,역대하 2ch 2+Chronicles,에스라 ezr Ezra,느헤미야 neh Nehemiah,에스더 est Esther,욥기 job Job,시편 psa Psalm,잠언 pro Proverbs,전도서 ecc Ecclesiastes,아가 sng Song+of+Solomon,이사야 isa Isaiah,예레미야 jer Jeremiah,예레미야애가 lam Lamentations,에스겔 ezk Ezekiel,다니엘 dan Daniel,호세아 hos Hosea,요엘 jol Joel,아모스 amo Amos,오바댜 oba Obadiah,요나 jnh Jonah,미가 mic Micah,나훔 nam Nahum,하박국 hab Habakkuk,스바냐 zep Zephaniah,학개 hag Haggai,스가랴 zec Zechariah,말라기 mal Malachi,마태복음 mat Matthew,마가복음 mrk Mark,누가복음 luk Luke,요한복음 jhn John,사도행전 act Acts,로마서 rom Romans,고린도전서 1co 1+Corinthians,고린도후서 2co 2+Corinthians,갈라디아서 gal Galatians,에베소서 eph Ephesians,빌립보서 php Philippians,골로새서 col Colossians,데살로니가전서 1th 1+Thessalonians,데살로니가후서 2th 2+Thessalonians,디모데전서 1ti 1+Timothy,디모데후서 2ti 2+Timothy,디도서 tit Titus,빌레몬서 phm Philemon,히브리서 heb Hebrews,야고보서 jas James,베드로전서 1pe 1+Peter,베드로후서 2pe 2+Peter,요한일서 1jn 1+John,요한이서 2jn 2+John,요한삼서 3jn 3+John,유다서 jud Jude,요한계시록 rev Revelation'
  .split(',').reduce((o, s) => { const [k, ko, en] = s.split(' '); o[k] = [ko, en]; return o; }, {});
/* 새번역, ESV, NIV는 성경 앱 유버전이 다른 화면 안에 띄우는 것을 허용하므로 그 화면을 이 안에 띄웁니다.
   개역개정은 대한성서공회 사이트에만 있고 그곳은 막아 두어서 새 창으로 엽니다 */
const you = n => (b, c) => `https://www.bible.com/ko/bible/${n}/${b === '요나' ? 'JON' : BOOKS[b][0].toUpperCase()}.${c}`;
const VER = {
  gae: ['개역개정', '개역개정은 대한성서공회 성경읽기에서 새 창으로 열립니다.', (b, c) => `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=${BOOKS[b][0]}&chap=${c}&sec=1`],
  snt: ['새번역', '', you(142)],
  esv: ['ESV', '', you(59)],
  niv: ['NIV', '', you(111)]
};
/* 개역개정: 잠긴 본문을 받아 로그인한 사람의 열쇠로 엽니다 */
async function nkr(day) {
  const file = await fetch(`nkr/${day}.bin`);
  if (!file.ok) throw new Error(file.status);
  if (!me.key) { const r = await api({ do: 'text', token: me.token }); if (!r.key) throw new Error(r.error); me.key = r.key; store(); }
  const raw = new Uint8Array(await file.arrayBuffer()), key = await crypto.subtle.importKey('raw', Uint8Array.from(me.key.match(/../g), h => parseInt(h, 16)), 'AES-GCM', false, ['decrypt']);
  const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12), additionalData: new TextEncoder().encode(day) }, key, raw.slice(12));
  return JSON.parse(new TextDecoder().decode(text));
}
function verses(list) {
  const out = [];
  for (const [b, c, rows] of list) {
    out.push(el('h2', '', chapter(b, c)));
    for (const [n, t, heads] of rows) {
      for (const h of heads) out.push(el('h3', '', h));
      if (t) { const p = el('p', n && !/-/.test(n) ? 'v' : 'v wide-no'); p.append(el('b', '', n), t); out.push(p); }
    }
  }
  out.push(el('p', 'src', NKR));
  return out;
}
/* 받은 본문에서 글과 모양 이름만 옮깁니다 */
const copy = (from, to) => {
  for (const n of from.childNodes) {
    if (n.nodeType === 3) to.append(n.data);
    else if (n.nodeType === 1 && !/^(script|style|iframe|object|link|img)$/i.test(n.tagName)) { const e = el(/^h[1-6]$/i.test(n.tagName) ? 'h3' : /^(p|div)$/i.test(n.tagName) ? 'div' : 'span', n.className); copy(n, e); to.append(e); }
  }
  return to;
};
const html = (t, name) => copy(new DOMParser().parseFromString(t, 'text/html').body, el('div', name));
/* ESV: 출판사 본문을 한 장씩 받습니다. 한 장짜리 책은 한 화면에 책의 절반까지라는 조건 때문에 성경 앱 화면으로 엽니다 */
const ONE = ['오바댜', '빌레몬서', '요한이서', '요한삼서', '유다서'];
async function esv(b, c) {
  const r = await api({ do: 'esv', token: me.token, at: `${BOOKS[b][1].replace(/\+/g, ' ')} ${c}` });
  if (!r.html) throw new Error(r.error);
  const link = el('a', '', 'www.esv.org'), note = el('p', 'src', 'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. ');
  link.href = 'https://www.esv.org'; link.target = '_blank'; link.rel = 'noopener noreferrer'; note.append(link);
  const box = el('div', 'text'); box.append(html(r.html, 'yv'), note);
  return box;
}
/* NIV: 성경 앱 유버전이 개발자에게 정식으로 주는 본문을 받아 바로 보여 줍니다(저장하지 않음) */
const YVN = { niv: 111 };
async function yvp(ver, list) {
  const get = async path => { const r = await fetch(`https://api.youversion.com/v1/bibles/${YVN[ver]}${path}`, { headers: { 'X-YVP-App-Key': YVP } }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const [info, ...all] = await Promise.all([get(''), ...list.map(([b, c]) => get(`/passages/${VER[ver][2](b, c).split('/').pop()}?format=html&include_headings=true`))]);
  const note = (info.copyright || info.promotional_content || '').trim();
  if (!note) throw new Error('note');
  return [...all.flatMap((p, i) => [el('h2', '', chapter(...list[i])), html(p.content, 'yv')]), el('p', 'src', note)];
}
const chapter = (b, c) => `${b} ${c}${b === '시편' ? '편' : '장'}`;
function fill(x, data) {
  const box = $('#dayBody'), done = el('button', 'solid');
  for (const b of $('#tabs').children) {
    b.setAttribute('aria-pressed', b.dataset.v === tab);
    b.onclick = () => { tab = b.dataset.v; fill(x, data); scrollTo(0, 0); };
  }
  box.replaceChildren();
  if (tab === 'read') {
    const ver = VER[keep.get('ver')] ? keep.get('ver') : 'gae', pick = el('div', 'ver');
    for (const v in VER) {
      const b = el('button', '', VER[v][0]);
      b.type = 'button'; b.setAttribute('aria-pressed', v === ver);
      b.onclick = () => { keep.set('ver', v); fill(x, data); scrollTo(0, 0); };
      pick.append(b);
    }
    box.append(pick);
    const text = el('div'), list = el('div');
    box.append(text, list);
    if (ver === 'gae' && NKR) {
      text.append(el('p', 'empty', '본문을 불러오고 있습니다.')); list.hidden = true;
      nkr(x.key.replace('/', '-')).then(r => text.replaceChildren(...verses(r)), () => { text.replaceChildren(); list.hidden = false; });
    } else if (YVN[ver] && YVP) {
      text.append(el('p', 'empty', '본문을 불러오고 있습니다.')); list.hidden = true;
      yvp(ver, data.r).then(r => text.replaceChildren(...r), () => { text.replaceChildren(); list.hidden = false; });
    }
    for (const [book, ch] of data.r) {
      const a = el('a', 'go', chapter(book, ch));
      a.href = VER[ver][2](book, ch); a.target = '_blank'; a.rel = 'noopener noreferrer';
      if (ver !== 'gae') a.onclick = e => { e.preventDefault(); page(data.r, data.r.findIndex(r => r[0] === book && r[1] === ch), ver); };
      list.append(a);
    }
    if (VER[ver][1]) list.append(el('p', 'src', VER[ver][1]));
  } else box.append(el('h2', '', '해설'), el('p', 'p', data.h), el('h2', '', '적용'), el('p', 'p', data.a));
  const paint = () => { const on = marks().has(x.key); done.setAttribute('aria-pressed', on); done.textContent = on ? '읽은 날로 표시했습니다' : '읽었습니다'; };
  done.type = 'button';
  done.onclick = () => { mark(x.key, !marks().has(x.key)); paint(); };
  paint();
  box.append(done);
}
/* 본문 띄우기: 뒤로 가기를 눌러도 닫힙니다 */
function page(list, i, ver) {
  const box = el('dialog', 'page'), bar = el('div', 'bar'), shut = el('button', '', '닫기'), title = el('h1'), hold = el('div', 'hold'), foot = el('div', 'turn'), prev = el('button', '', '이전 장'), next = el('button');
  shut.type = prev.type = next.type = 'button';
  const show = () => {
    const [b, c] = list[i], f = el('iframe'), wait = el('p', 'empty', '본문을 불러오고 있습니다.');
    title.textContent = `${chapter(b, c)} ${VER[ver][0]}`;
    f.title = title.textContent; f.referrerPolicy = 'no-referrer'; f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups');
    f.onload = () => wait.remove();
    const web = () => { f.src = VER[ver][2](b, c); hold.replaceChildren(wait, f); };
    if (ver === 'esv' && ESV && !ONE.includes(b)) { const at = i; hold.replaceChildren(wait); esv(b, c).then(t => { if (at === i) hold.replaceChildren(t); }, () => { if (at === i) web(); }); } else web();
    prev.disabled = !i;
    next.textContent = i < list.length - 1 ? '다음 장' : '다 읽었습니다';
  };
  const gone = () => { removeEventListener('popstate', gone); box.close(); box.remove(); };
  shut.onclick = () => history.back();
  box.oncancel = e => { e.preventDefault(); history.back(); };
  prev.onclick = () => { i--; show(); };
  next.onclick = () => { if (i < list.length - 1) { i++; show(); } else { shut.onclick(); if ($('#dayBody .solid').getAttribute('aria-pressed') !== 'true') $('#dayBody .solid').click(); } };
  bar.append(shut, title); foot.append(prev, next); box.append(bar, hold, foot);
  document.body.append(box); show();
  history.pushState({ page: 1 }, ''); addEventListener('popstate', gone);
  box.showModal();
}
$('#back').onclick = () => { location.hash = ''; };
addEventListener('hashchange', showDay);

function count() {
  const on = marks(), list = DAYS.filter(x => x.m === month);
  $('#month').textContent = `${month}월 ${list.filter(x => on.has(x.key)).length} / ${list.length}일`;
  drawToday();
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
  if (keep.get('bell')) try { await bellOff(); } catch { $('#out').close(); note('알림을 끄지 못해 아직 나갈 수 없습니다. 인터넷 연결을 확인해 주세요.'); return; }
  if (window.caches) caches.delete('mine');
  if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
  $('#cheer').hidden = true;
  me = null; store(); $('#out').close(); $('#name').value = ''; note(''); open();
};

/* 아이콘을 길게 눌러 오늘 말씀을 고르면 바로 그날 본문으로 */
if (/open=today/.test(location.search)) { const { x } = today(new Date()); history.replaceState(null, '', location.pathname + (me && x && x.text !== '복습' ? '#' + x.key.replace('/', '-') : '')); }
open();
sync();
