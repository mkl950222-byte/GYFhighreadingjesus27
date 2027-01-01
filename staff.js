let me = keep.get('staff'), people = null, team = [], view = { '#join': 'join', '#prefs': 'prefs', '#award': 'award' }[location.hash] || 'read', whose = 'kids', shut = false, chief = false, month = FIRST_MONTH, picked = null;

const SAY = {
  ...PW, name: '이름은 한글이나 영어로 두 글자 이상 적어 주세요.', cls: '학년과 반을 골라 주세요.',
  same: '그 반에 같은 이름이 이미 있습니다.', gone: '이미 삭제되었거나 다른 반으로 옮긴 사람입니다.'
};
function note(t) { $('#note').textContent = t; $('#note').hidden = !t; }
function open() {
  $('#app').hidden = !me;
  if (me) { $('#me').textContent = me.who; $('#views [data-v=join]').hidden = solo(me); if (solo(me)) { whose = 'me'; if (view === 'join') view = 'read'; } } else location.replace('./');
}
function leave(gone) { if (gone !== true) putBy(keep.get('me')); me = null; people = null; if (frame) frame.remove(); frame = null; forget(); keep.set('seen', null); keep.set('me', null); keep.set('staff', null); open(); }
/* 성경 읽기는 이 화면 안에 미리 열어 두고, 누르면 바로 보여 줍니다 */
let frame = null;
function ready(day) {
  if (frame || !me || shut) return;
  frame = el('iframe'); frame.id = 'reader'; frame.title = '성경 읽기'; frame.allow = 'fullscreen; encrypted-media; picture-in-picture';
  frame.src = './?read' + (day ? '#' + day : ''); document.body.append(frame);
}
function read(day) {
  if (shut) return note('교역자가 확인하면 읽을 수 있습니다.');
  ready(day); note(''); frame.classList.add('on'); document.documentElement.classList.add('under');
  history.replaceState(null, '', '#read'); frame.focus();
}
function showTab(v) {
  if (v === 'join' && solo(me)) v = 'read';
  if (frame) frame.classList.remove('on');
  document.documentElement.classList.remove('under');
  view = v; history.replaceState(null, '', v === 'read' ? location.pathname : '#' + v); draw(); scrollTo(0, 0); load();
}
$('#toRead').onclick = () => read();
/* 성경 읽기에서 표시하고 바로 넘어온 것을 마저 저장합니다 */
async function flush() {
  const m = own(me), set = { ...m.wait }, heard = { ...m.hear };
  if (!unsent(m)) return;
  const r = await api({ do: 'save', token: me.token, set, heard });
  if (r.error || !me) return;
  const now = own(me);
  now.marks = r.marks; now.heard = r.heard;
  for (const k in heard) if (now.hear) delete now.hear[k];
  for (const k in set) if (now.wait[k] === set[k]) delete now.wait[k];
  keep.set('me', now);
}

/* 지난번에 본 기록을 먼저 보여 주고, 새 기록은 뒤에서 받아 바꿉니다. 나가면 이 기기에서 지웁니다 */
let data = null, seq = 0;
const made = new Map();   // 한 번 그린 표는 두었다가 다시 씁니다
function put(r) {
  data = r; made.clear();
  $('#waiting').replaceChildren(...r.waiting.map(w => ask(w)));
  awards(); team = r.staff; chief = r.all;
  people = r.people.map(p => ({ ...p, on: new Set(p.marks), ear: new Set(p.heard || []) })).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  draw();
}
/* 누른 것을 화면에 먼저 반영하고 저장합니다. 저장하지 못하면 알리고 되돌립니다 */
async function quick(next, body, words) {
  const old = data; seq++;
  put(next);
  try {
    const r = await api({ ...body, token: me.token });
    if (r.error === 'auth') return leave();
    if (r.error) throw r.error;
    await load();
  } catch (e) { if (me) { put(old); note(words[e] || '저장하지 못했습니다. 누르면 다시 불러옵니다.'); } }
}
async function load() {
  if (!me) return;
  const who = me, mine = ++seq;
  if (!people) { draw(); $('#box').replaceChildren(el('p', 'empty', '기록을 불러오고 있습니다.')); }
  try {
    await flush();
    const r = await api({ do: 'all', token: who.token });
    if (me !== who || mine !== seq) return;
    if (r.error === 'auth') return leave();
    if (r.error === 'pending') {
      shut = true; people = null; if (frame) { frame.remove(); frame = null; document.documentElement.classList.remove('under'); if (location.hash === '#read') history.replaceState(null, '', location.pathname); } keep.set('seen', null); draw(); note('');
      return $('#box').replaceChildren(el('p', 'empty', '교역자가 확인하면 기록이 보입니다.'));
    }
    if (r.error) throw new Error(r.error);
    if (r.who !== me.who) { me.who = r.who; keep.set('staff', me); $('#me').textContent = me.who; }
    shut = false; keep.set('seen', r); note(''); own(me, r);
    if (JSON.stringify(r) !== JSON.stringify(data)) put(r);   // 달라진 것이 있을 때만 다시 그립니다
  } catch { if (me === who) { note('기록을 불러오지 못했습니다. 누르면 다시 불러옵니다.'); } }
}
$('#note').onclick = load;

/* 처음 들어온 교역자와 선생님을 먼저 허용된 교역자가 확인합니다 */
function ask(w) {
  const row = el('div', 'ask'), yes = el('button', '', '허용'), no = el('button', '', '거절');
  const send = ok => quick({ ...data, waiting: data.waiting.filter(x => x.id !== w.id) }, { do: 'allow', id: w.id, ok }, {});
  yes.type = no.type = 'button';
  yes.onclick = () => send(true); no.onclick = () => send(false);
  row.append(el('span', '', w.who), yes, no);
  return row;
}

/* 시상: 연말에만 탭이 나옵니다. 동점인 학생은 같은 등수에 함께 놓습니다 */
function awards() {
  const on = !!(data && data.top || []).length, far = frame && frame.contentDocument && frame.contentDocument.querySelector('#toAward');
  $('#views [data-v=award]').hidden = !on; if (far) far.hidden = !on;
  if (!on && data && view === 'award') { view = 'read'; history.replaceState(null, '', location.pathname); }
}
function award() {
  const box = el('div', 'award');
  if (data.demo) box.append(el('p', 'demo', '미리 보는 화면입니다. 실제 학생이 아니며, 1월 10일 0시에 사라졌다가 연말에 실제 결과로 나옵니다.'));
  for (const n of [1, 2, 3]) {
    const list = data.top.filter(p => p.rank === n), ul = el('ul');
    if (!list.length) continue;
    for (const p of list) {
      const row = el('li'), who = el('div'), all = el('div', 'all');
      who.append(el('strong', '', p.name), el('span', '', CLASSES[p.cls]));
      all.append(el('b', '', String(p.days + p.heard)), el('span', '', `말씀 ${p.days}일, 강의 ${p.heard}회`));
      row.append(who, all); ul.append(row);
    }
    const part = el('section', 'rank' + n), head = el('h2', '', n + '등');
    if (list.length > 1) head.append(el('small', '', `동점 ${list.length}명`));
    part.append(head, ul); box.append(part);
  }
  box.append(el('p', 'how-so', '말씀을 읽은 날과 강의를 들은 횟수를 더한 결과입니다.'));
  $('#box').replaceChildren(box);
}

/* 읽기 기록과 가입 현황 */
for (const b of document.querySelectorAll('#views [data-v]')) b.onclick = () => showTab(b.dataset.v);
function joined() {
  if (made.has('join')) return $('#box').replaceChildren(made.get('join'));
  const out = [], line = (name, state, act) => {
    const row = el('li'), b = el(act ? 'button' : 'span', 'who', name);
    if (act) { b.type = 'button'; b.onclick = act; }
    row.append(b, el('span', /가입$/.test(state) ? 'yes' : '', state));
    return row;
  };
  const part = (title, rows) => { const list = el('ul'); list.append(...rows); out.push(el('h2', '', title), list); };
  for (const c of Object.keys(CLASSES).sort()) {
    const group = people.filter(p => p.cls === c);
    if (group.length) part(`${CLASSES[c]} ${group.filter(p => p.at).length} / ${group.length}명`, group.map(p => line(p.name, p.at ? p.at + ' 가입' : '아직', () => show(p))));
  }
  if (team.length) part(`교역자와 선생님 ${team.filter(p => p.state === '허용').length} / ${team.length}명`, team.map(p => line(p.who, p.state === '대기' ? '허용 기다림' : p.at ? p.at + ' 가입' : '아직', p.id && p.id !== me.token.split('.')[0] ? () => other(p) : null)));
  const box = el('div', 'joined');
  box.append(...out); made.set('join', box);
  $('#box').replaceChildren(box);
}

/* 본인 기록: 본인에게만 보입니다 */
for (const b of $('#who').children) b.onclick = () => { whose = b.dataset.w; draw(); };
function mine(list) {
  const on = marksOf(own(me)), ear = heardOf(own(me)), box = el('div', 'own');
  $('#month').textContent = `${month}월 ${list.filter(x => on.has(x.key)).length} / ${list.length}일`;
  $('#people').textContent = `강의 ${ear.size} / ${SUNDAYS.length}편, 전체 ${on.size} / ${DAYS.length}일`;
  let w = -1, grid;
  const put = (x, did, say, top) => {
    const cell = el('div', [did ? 'did' : '', x.film ? 'film-day' : '', x.key === TODAY ? 'now' : ''].join(' ').trim());
    cell.style.gridColumn = x.film ? 1 : '월화수목금토'.indexOf(x.wd) + 2;
    cell.setAttribute('role', 'img'); cell.setAttribute('aria-label', say);
    cell.append(el('small', '', top), el('b', '', String(x.d)));
    grid.append(cell);
  };
  for (const x of list) {
    if (x.w !== w) {
      w = x.w; grid = el('div', 'six'); box.append(el('h2', '', x.week), grid);
      const s = SUNDAYS.find(s => s.w === w);
      if (s) put(s, ear.has(s.key), `${s.key} 강의 ${ear.has(s.key) ? '들음' : '듣지 않음'}`, '강의');
    }
    put(x, on.has(x.key), `${x.key} ${x.text} ${on.has(x.key) ? '읽음' : '읽지 않음'}`, x.wd);
  }
  $('#box').replaceChildren(box);
}

function draw() {
  for (const b of document.querySelectorAll('#views [data-v]')) b.setAttribute('aria-pressed', b.dataset.v === view);
  $('#app').classList.toggle('setting', view === 'prefs');
  if (view === 'prefs') return paging();
  $('#months').hidden = view !== 'read';
  $('#who').hidden = view !== 'read' || !people;
  if (view === 'award') {
    $('#waiting').hidden = true; $('#month').textContent = '2027 시상'; $('#people').textContent = '';
    if (people) award();
    return;
  }
  $('#waiting').hidden = false;
  if (view === 'join') {
    $('#month').textContent = '학생 가입';
    $('#people').textContent = people ? `${people.filter(p => p.at).length} / ${people.length}명` : '';
    if (people) joined();
    return;
  }
  monthTabs($('#months'), month, m => { month = m; draw(); });
  const list = DAYS.filter(x => x.m === month), self = whose === 'me' && !!people;
  $('#who').hidden = solo(me) || !people;
  $('#mineName').textContent = chief ? '교역자' : '선생님';
  for (const b of $('#who').children) b.setAttribute('aria-pressed', b.dataset.w === whose);
  $('#waiting').hidden = self;
  if (self) return mine(list);
  $('#month').textContent = `${month}월`;
  $('#people').textContent = people ? `${people.length}명` : '';
  if (!people) return;
  if (!people.length) return $('#box').replaceChildren(el('p', 'empty', '아직 들어온 학생이 없습니다.'));
  if (made.has(month)) return $('#box').replaceChildren(made.get(month));
  const cls = x => [x.film || (x.wd === '월' && !SUNDAYS.some(s => s.w === x.w && s.m === x.m)) ? 'mon' : '', x.key === TODAY ? 'now' : ''].join(' ').trim();
  const cols = [...list, ...SUNDAYS.filter(x => x.m === month)].sort((a, b) => a.d - b.d);
  const table = el('table'), h = el('tr'), body = el('tbody'), thead = el('thead');
  h.append(el('th', '', '이름'), el('th', '', '이달'), el('th', '', '강의'), el('th', '', '전체'));
  for (const x of cols) { const t = el('th', cls(x), String(x.d)); t.append(el('br'), x.film ? '강의' : x.wd); h.append(t); }
  thead.append(h);
  const num = (a, z) => { const c = el('td', 'n', String(a)); c.append(el('small', '', '/' + z)); return c; };
  for (const c of Object.keys(CLASSES).sort()) {
    const group = people.filter(p => p.cls === c);
    if (!group.length) continue;
    const r = el('tr', 'room'), rest = el('td');
    rest.colSpan = cols.length + 3;
    r.append(el('th', '', CLASSES[c]), rest);
    body.append(r);
    for (const p of group) {
      const tr = el('tr'), th = el('th'), b = el('button', '', p.name);
      b.type = 'button'; b.onclick = () => show(p); th.append(b);
      tr.append(th, num(list.filter(x => p.on.has(x.key)).length, list.length), num(p.ear.size, SUNDAYS.length), num(p.on.size, DAYS.length));
      for (const x of cols) {
        const d = el('td', cls(x));
        if ((x.film ? p.ear : p.on).has(x.key)) { const i = el('i', x.film ? 'ear' : ''); i.setAttribute('role', 'img'); i.setAttribute('aria-label', x.film ? '들음' : '읽음'); d.append(i); }
        tr.append(d);
      }
      body.append(tr);
    }
  }
  table.append(thead, body);
  made.set(month, table);
  $('#box').replaceChildren(table);
}

/* 이름이나 반을 잘못 적은 학생 고치기 */
const setClass = pickClass($('#eGrade'), $('#eRoom'));
function show(p) {
  picked = p;
  $('#eName').value = p.name; setClass(p.cls);
  $('#drop').hidden = !chief;
  $('#eSay').textContent = ''; $('#drop').textContent = '학생 삭제'; $('#drop').dataset.sure = '';
  $('#card').showModal();
}
function change(body) {
  const id = picked.id, rest = data.people.filter(p => p.id !== id), flat = s => s.normalize('NFC').replace(/\s+/g, '').toLowerCase();
  if (body.do === 'edit') {
    if (!/^[가-힣A-Za-z][가-힣A-Za-z0-9 ]{1,19}$/.test(body.name.trim())) return $('#eSay').textContent = SAY.name;
    if (rest.some(p => p.cls === body.cls && flat(p.name) === flat(body.name))) return $('#eSay').textContent = SAY.same;
    rest.push({ ...data.people.find(p => p.id === id), name: body.name.trim(), cls: body.cls });
  }
  $('#card').close();
  quick({ ...data, people: rest }, { ...body, id }, SAY);
}
$('#save').onclick = () => $('#eRoom').value ? change({ do: 'edit', name: $('#eName').value, cls: $('#eRoom').value }) : $('#eSay').textContent = SAY.cls;
$('#drop').onclick = () => {
  if ($('#drop').dataset.sure) return change({ do: 'drop' });
  $('#drop').dataset.sure = '1'; $('#drop').textContent = '기록까지 지워집니다. 한 번 더 누르면 삭제';
};
/* 교역자가 다른 교역자와 선생님의 계정을 지웁니다 */
function other(p) {
  const b = $('#oDrop');
  $('#oName').textContent = p.who; b.textContent = '계정 삭제'; b.dataset.sure = '';
  b.onclick = () => {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = '기록까지 지워집니다. 한 번 더 누르면 삭제'; return; }
    $('#other').close();
    quick({ ...data, staff: data.staff.filter(x => x.id !== p.id), waiting: data.waiting.filter(x => x.id !== p.id) }, { do: 'drop', id: p.id }, SAY);
  };
  $('#other').showModal();
}
$('#oClose').onclick = () => $('#other').close();
$('#close').onclick = () => $('#card').close();
$('#leave').onclick = async () => {
  const m = own(me);
  if (unsent(m)) {
    try { await flush(); } catch {}
    if (unsent(own(me))) return note('저장되지 않은 기록이 있어 아직 나갈 수 없습니다.');
  }
  if (keep.get('bell')) try { await bellOff(true); } catch { return note('알림을 끄지 못해 아직 나갈 수 없습니다. 인터넷 연결을 확인해 주세요.'); }
  leave();
};
$('#myPage').onclick = () => myPage(r => {
  const m = own(me); me = { ...me, token: r.token, who: r.who };
  keep.set('staff', me); keep.set('me', { ...m, token: r.token, name: r.who });
  if (frame) { frame.remove(); frame = null; }
  people = null; data = null; keep.set('seen', null); open(); load(); ready();
});
$('#quit').onclick = () => quitting('계정을 지우면 되돌릴 수 없습니다. 이름과 비밀번호, 그동안의 성경읽기 기록이 모두 지워집니다.', async () => {
  const bell = keep.get('bell');
  if (bell) try { keep.set('bell', null); await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch {}
  leave(true);
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('#card').open && !$('#other').open) load(); });

open();
if (me && keep.get('seen')) put(keep.get('seen'));
load();
if (me && /^#read/.test(location.hash)) read(location.hash.split('/')[1]); else setTimeout(() => (window.requestIdleCallback || setTimeout)(() => ready()), 700);
