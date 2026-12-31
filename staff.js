let me = keep.get('staff'), people = null, team = [], view = 'read', chief = false, month = FIRST_MONTH, picked = null;

const SAY = {
  ...PW, name: '이름은 한글이나 영어로 두 글자 이상 적어 주세요.', cls: '학년과 반을 골라 주세요.',
  same: '그 반에 같은 이름이 이미 있습니다.', gone: '이미 삭제되었거나 다른 반으로 옮긴 학생입니다.'
};
function note(t) { $('#note').textContent = t; $('#note').hidden = !t; }
function open() {
  $('#app').hidden = !me;
  if (me) $('#me').textContent = me.who; else location.replace('./');
}
function leave() { me = null; people = null; keep.set('staff', null); open(); }

async function load() {
  if (!me) return;
  const who = me;
  if (!people) { draw(); $('#box').replaceChildren(el('p', 'empty', '기록을 불러오고 있습니다.')); }
  try {
    const r = await api({ do: 'all', token: me.token });
    if (me !== who) return;
    if (r.error === 'auth') return leave();
    if (r.error === 'pending') {
      people = null; draw(); note('');
      return $('#box').replaceChildren(el('p', 'empty', '교역자가 확인하면 기록이 보입니다.'));
    }
    if (r.error) throw new Error(r.error);
    if (r.who !== me.who) { me.who = r.who; keep.set('staff', me); $('#me').textContent = me.who; }
    $('#waiting').replaceChildren(...r.waiting.map(w => ask(w)), ...r.asks.map(w => ask(w, true)));
    best(r.top || []); team = r.staff; chief = r.all;
    people = r.people.map(p => ({ ...p, on: new Set(p.marks) })).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    note(''); draw();
  } catch { if (me === who) { note('기록을 불러오지 못했습니다. 누르면 다시 불러옵니다.'); } }
}
$('#note').onclick = load;

/* 처음 들어온 교역자와 선생님을 먼저 허용된 교역자가 확인합니다 */
function ask(w, pw) {
  const row = el('div', 'ask'), yes = el('button', '', '허용'), no = el('button', '', '거절');
  const send = async ok => {
    yes.disabled = no.disabled = true;
    try { const r = await api({ do: pw ? 'newpw' : 'allow', token: me.token, id: w.id, ok }); if (r.error === 'auth') return leave(); await load(); }
    catch { yes.disabled = no.disabled = false; note('저장하지 못했습니다. 잠시 뒤 다시 해 주세요.'); }
  };
  yes.type = no.type = 'button';
  yes.onclick = () => send(true); no.onclick = () => send(false);
  row.append(pw ? el('span', '', `${w.who}, 새 비밀번호 신청 (${w.at}). 본인에게 확인한 뒤 허용해 주세요.`) : el('span', '', w.who), yes, no);
  return row;
}

/* 연말 1, 2, 3등 */
function best(top) {
  $('#top').hidden = !top.length;
  if (!top.length) return;
  const list = el('ol');
  for (const p of top) {
    const row = el('li');
    row.append(el('b', '', p.rank + '등'), el('strong', '', p.name), el('span', '', CLASSES[p.cls]), el('i', '', p.days + '일'));
    list.append(row);
  }
  $('#top').replaceChildren(el('h2', '', '2027 성경읽기 1, 2, 3등'), list, el('p', '', `전체 ${DAYS.length}일 가운데 읽은 날 수입니다. 날 수가 같으면 같은 등수입니다.`));
}

/* 읽기 기록과 가입 현황 */
for (const b of $('#views').children) b.onclick = () => { view = b.dataset.v; draw(); scrollTo(0, 0); };
function joined() {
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
  if (team.length) part(`교역자와 선생님 ${team.filter(p => p.state === '허용').length} / ${team.length}명`, team.map(p => line(p.who, p.state === '대기' ? '허용 기다림' : p.at ? p.at + ' 가입' : '아직')));
  const box = el('div', 'joined');
  box.append(...out);
  $('#box').replaceChildren(box);
}

function draw() {
  for (const b of $('#views').children) b.setAttribute('aria-pressed', b.dataset.v === view);
  $('#months').hidden = view === 'join';
  if (view === 'join') {
    $('#month').textContent = '학생 가입';
    $('#people').textContent = people ? `${people.filter(p => p.at).length} / ${people.length}명` : '';
    if (people) joined();
    return;
  }
  monthTabs($('#months'), month, m => { month = m; draw(); });
  const list = DAYS.filter(x => x.m === month);
  $('#month').textContent = `${month}월`;
  $('#people').textContent = people ? `${people.length}명` : '';
  if (!people) return;
  if (!people.length) return $('#box').replaceChildren(el('p', 'empty', '아직 들어온 학생이 없습니다.'));
  const cls = x => [x.wd === '월' ? 'mon' : '', x.key === TODAY ? 'now' : ''].join(' ').trim();
  const table = el('table'), h = el('tr'), body = el('tbody'), thead = el('thead');
  h.append(el('th', '', '이름'), el('th', '', '이달'), el('th', '', '전체'));
  for (const x of list) { const t = el('th', cls(x), String(x.d)); t.append(el('br'), x.wd); h.append(t); }
  thead.append(h);
  const num = (a, z) => { const c = el('td', 'n', String(a)); c.append(el('small', '', '/' + z)); return c; };
  for (const c of Object.keys(CLASSES).sort()) {
    const group = people.filter(p => p.cls === c);
    if (!group.length) continue;
    const r = el('tr', 'room'), rest = el('td');
    rest.colSpan = list.length + 2;
    r.append(el('th', '', CLASSES[c]), rest);
    body.append(r);
    for (const p of group) {
      const tr = el('tr'), th = el('th'), b = el('button', '', p.name);
      b.type = 'button'; b.onclick = () => show(p); th.append(b);
      tr.append(th, num(list.filter(x => p.on.has(x.key)).length, list.length), num(p.on.size, DAYS.length));
      for (const x of list) {
        const d = el('td', cls(x));
        if (p.on.has(x.key)) { const i = el('i'); i.setAttribute('role', 'img'); i.setAttribute('aria-label', '읽음'); d.append(i); }
        tr.append(d);
      }
      body.append(tr);
    }
  }
  table.append(thead, body);
  $('#box').replaceChildren(table);
}

/* 이름이나 반을 잘못 적은 학생 고치기 */
const setClass = pickClass($('#eGrade'), $('#eRoom'));
function show(p) {
  picked = p;
  $('#eName').value = p.name; setClass(p.cls);
  $('#ePw').value = ''; $('#drop').hidden = !chief;
  $('#eSay').textContent = ''; $('#drop').textContent = '학생 삭제'; $('#drop').dataset.sure = '';
  $('#card').showModal();
}
async function change(body) {
  $('#save').disabled = $('#drop').disabled = true;
  try {
    const r = await api({ ...body, token: me.token, id: picked.id });
    if (r.error === 'auth') leave();
    else if (r.error) $('#eSay').textContent = SAY[r.error] || '저장하지 못했습니다. 잠시 뒤 다시 해 주세요.';
    else { $('#card').close(); await load(); }
  } catch { $('#eSay').textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
  $('#save').disabled = $('#drop').disabled = false;
}
$('#save').onclick = () => $('#eRoom').value ? change({ do: 'edit', name: $('#eName').value, cls: $('#eRoom').value }) : $('#eSay').textContent = SAY.cls;
$('#drop').onclick = () => {
  if ($('#drop').dataset.sure) return change({ do: 'drop' });
  $('#drop').dataset.sure = '1'; $('#drop').textContent = '기록까지 지워집니다. 한 번 더 누르면 삭제';
};
$('#reset').onclick = async () => {
  $('#reset').disabled = true;
  try {
    const r = await api({ do: 'reset', token: me.token, id: picked.id, pw: $('#ePw').value });
    if (r.error === 'auth') leave();
    else if (r.pw) { $('#ePw').value = ''; $('#eSay').replaceChildren('바꾼 비밀번호', el('b', '', r.pw)); }
    else $('#eSay').textContent = SAY[r.error] || '만들지 못했습니다. 잠시 뒤 다시 해 주세요.';
  } catch { $('#eSay').textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
  $('#reset').disabled = false;
};
$('#close').onclick = () => $('#card').close();
$('#leave').onclick = () => leave();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('#card').open) load(); });

open();
load();
