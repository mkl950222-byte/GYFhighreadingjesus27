const key = location.hash.slice(1), kind = key[0];
let me = keep.get('staff'), people = null, month = FIRST_MONTH, picked = null, fresh = '';
if (me && key && me.key !== key) me = null;   // 다른 링크로 열면 새로 들어갑니다

const SAY = {
  ...PW, wrong: '비밀번호가 다릅니다. 잊었다면 기록 시트를 맡은 교역자께 말씀해 주세요.',
  key: '쓸 수 없는 링크입니다. 새 링크를 받아 주세요.', name: '이름은 한글이나 영어로 두 글자 이상 적어 주세요.',
  cls: '학년과 반을 골라 주세요.', blank: '빈칸을 모두 채워 주세요.',
  same: '그 반에 같은 이름이 이미 있습니다.', gone: '이미 명단에서 빠졌거나 다른 반으로 옮긴 학생입니다.'
};
function say(t, bad) { $('#say').textContent = t; $('#say').classList.toggle('bad', !!bad); }
function note(t) { $('#note').textContent = t; $('#note').hidden = !t; }
function open() {
  $('#gate').hidden = !!me; $('#app').hidden = !me;
  if (me) $('#me').textContent = me.who;
}
function leave(t) { me = null; people = null; keep.set('staff', null); $('#box').replaceChildren(); $('#waiting').replaceChildren(); $('#card').close(); note(''); open(); say(t || ''); }

$('#kind').textContent = kind === 'p' ? '교역자' : kind === 't' ? '선생님' : '';
$('#clergy').hidden = kind !== 'p';
$('#teacher').hidden = kind !== 't';
$('#items').textContent = kind === 'p' ? '부서, 직분, 비밀번호' : '이름, 담당하는 학년과 반, 담임·보조 구분, 비밀번호';
const askAgain = () => { fresh = ''; $('#go').textContent = '들어가기'; say(''); };
pickClass($('#grade'), $('#room'), askAgain);
pickOne($('#role'), [['lead', '담임'], ['assist', '보조교사']], askAgain);
for (const s of ['#dept', '#title', '#name', '#pw']) $(s).oninput = askAgain;
if (kind !== 'p' && kind !== 't') { $('#go').hidden = $('#pwBox').hidden = $('#terms').hidden = true; say('받으신 교역자용 또는 선생님용 링크로 열어 주세요.'); }

$('#gate').onsubmit = async e => {
  e.preventDefault();
  if (!$('#agree').checked) return say(SAY.agree, true);
  $('#go').disabled = true;
  say('잠시만 기다려 주세요.');
  const form = kind === 'p'
    ? { dept: $('#dept').value, title: $('#title').value }
    : { name: $('#name').value, cls: $('#room').value, role: $('#role').value };
  form.pw = $('#pw').value;
  const same = JSON.stringify(form);
  try {
    const r = await api({ do: 'staff', key, ...form, agree: true, create: fresh === same });
    if (r.fresh) {
      fresh = same;
      $('#go').textContent = '새로 시작하기';
      say(`${r.who}, 처음 시작합니다. 맞는지 보고 비밀번호를 기억해 두세요.`);
    } else if (r.token) { me = { key, token: r.token, who: r.who }; keep.set('staff', me); $('#pw').value = ''; askAgain(); open(); load(); }
    else say(SAY[r.error] || '들어가지 못했습니다. 잠시 뒤 다시 해 주세요.', true);
  } catch { say('인터넷 연결을 확인하고 다시 해 주세요.', true); }
  $('#go').disabled = false;
};

async function load() {
  if (!me) return;
  const who = me;
  if (!people) { draw(); $('#box').replaceChildren(el('p', 'empty', '기록을 불러오고 있습니다.')); }
  try {
    const r = await api({ do: 'all', token: me.token });
    if (me !== who) return;
    if (r.error === 'auth') return leave('다시 들어와 주세요.');
    if (r.error === 'pending') {
      people = null; draw(); note('');
      return $('#box').replaceChildren(el('p', 'empty', '교역자가 확인하면 기록이 보입니다.'));
    }
    if (r.error) throw new Error(r.error);
    $('#waiting').replaceChildren(...r.waiting.map(ask));
    people = r.people.map(p => ({ ...p, on: new Set(p.marks) })).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    note(''); draw();
  } catch { if (me === who) { note('기록을 불러오지 못했습니다. 누르면 다시 불러옵니다.'); } }
}
$('#note').onclick = load;

/* 처음 들어온 선생님을 교역자가 확인합니다 */
function ask(w) {
  const row = el('div', 'ask'), yes = el('button', '', '허용'), no = el('button', '', '거절');
  const send = async ok => {
    yes.disabled = no.disabled = true;
    try { const r = await api({ do: 'allow', token: me.token, id: w.id, ok }); if (r.error === 'auth') return leave('다시 들어와 주세요.'); await load(); }
    catch { yes.disabled = no.disabled = false; note('저장하지 못했습니다. 잠시 뒤 다시 해 주세요.'); }
  };
  yes.type = no.type = 'button';
  yes.onclick = () => send(true); no.onclick = () => send(false);
  row.append(el('span', '', w.who), yes, no);
  return row;
}

function draw() {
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
  $('#eSay').textContent = ''; $('#drop').textContent = '명단에서 빼기'; $('#drop').dataset.sure = '';
  $('#card').showModal();
}
async function change(body) {
  $('#save').disabled = $('#drop').disabled = true;
  try {
    const r = await api({ ...body, token: me.token, id: picked.id });
    if (r.error === 'auth') leave('다시 들어와 주세요.');
    else if (r.error) $('#eSay').textContent = SAY[r.error] || '저장하지 못했습니다. 잠시 뒤 다시 해 주세요.';
    else { $('#card').close(); await load(); }
  } catch { $('#eSay').textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
  $('#save').disabled = $('#drop').disabled = false;
}
$('#save').onclick = () => $('#eRoom').value ? change({ do: 'edit', name: $('#eName').value, cls: $('#eRoom').value }) : $('#eSay').textContent = SAY.cls;
$('#drop').onclick = () => {
  if ($('#drop').dataset.sure) return change({ do: 'drop' });
  $('#drop').dataset.sure = '1'; $('#drop').textContent = '정말 뺄까요? 한 번 더 누르면 빠집니다';
};
$('#reset').onclick = async () => {
  $('#reset').disabled = true;
  try {
    const r = await api({ do: 'reset', token: me.token, id: picked.id });
    if (r.error === 'auth') leave('다시 들어와 주세요.');
    else if (r.pw) $('#eSay').replaceChildren('새 비밀번호', el('b', '', r.pw));
    else $('#eSay').textContent = SAY[r.error] || '만들지 못했습니다. 잠시 뒤 다시 해 주세요.';
  } catch { $('#eSay').textContent = '인터넷 연결을 확인하고 다시 해 주세요.'; }
  $('#reset').disabled = false;
};
$('#close').onclick = () => $('#card').close();
$('#leave').onclick = () => leave();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('#card').open) load(); });

open();
load();
