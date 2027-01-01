// 이름과 기록은 여기에 없습니다. 전용 주소의 열쇠가 있어야 구글 시트에서 받아 옵니다.
'use strict';
// 새 판으로 바뀌는 사이에 지난 화면과 새 코드가 섞이면 다시 받는다
if (typeof apple === 'undefined') { setTimeout(() => location.reload(), 1500); throw Error('다시 받는 중'); }
const $ = i => document.getElementById(i), STORE = 'chulseok-2027';
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const k in props) k in e ? e[k] = props[k] : e.setAttribute(k, props[k]); e.append(...kids); return e; };
const DAYS = []; for (let d = new Date(2027, 0, 3); d.getFullYear() === 2027; d.setDate(d.getDate() + 7)) DAYS.push([d.getMonth() + 1, d.getDate()]);
const now = new Date();
let month = now.getFullYear() === 2027 ? now.getMonth() + 1 : now.getFullYear() > 2027 ? 12 : 1;

/* ---------- 이 기기에 남겨 두는 것: 열쇠, 마지막으로 받은 기록, 아직 못 올린 것 ---------- */
let S = null;   // {key, data:{classes, students, marks, notes}, marks:{'학생|날':값}, notes:{'학생|달':글}, people:{학생:{...}}}
const read = () => { try { const s = JSON.parse(localStorage.getItem(STORE)); if (s) { s.notes ??= {}; s.data.notes ??= {}; } return s || null; } catch { return null; } };
const change = f => { S = read() || S; f(S); try { localStorage.setItem(STORE, JSON.stringify(S)); full = false; } catch { full = true; } };
const waiting = () => Object.keys(S.marks).length + Object.keys(S.notes).length + Object.keys(S.people).length;
const mark = (id, i) => S.marks[id + '|' + i] ?? (S.data.marks[id]?.[i] ?? '-');
const note = id => S.notes[id + '|' + month] ?? S.data.notes[id]?.[month] ?? '';
const people = () => {
  const all = Object.fromEntries(S.data.students.map(s => [s.id, s]));
  Object.assign(all, S.people);
  return Object.values(all);
};
const roster = () => people().filter(s => (!s.from || s.from <= month) && (!s.to || month < s.to)).sort((a, b) => a.name.localeCompare(b.name, 'ko') || (a.id < b.id ? -1 : 1));

/* ---------- 구글 시트와 주고받기 ---------- */
let busy = false, again = false, timer = 0, wait = 0, seen = 0, trouble = '', full = false;
async function call(q) {
  const r = await fetch(API, { method: 'POST', body: JSON.stringify(q), credentials: 'omit' });
  const o = await r.json();
  if (o.error) throw o;
  return o;
}
const pack = o => ({ classes: o.classes, students: o.students, marks: o.marks, notes: o.notes || {} });
async function sync() {
  clearTimeout(timer);
  if (busy) { again = true; return; }
  busy = true; again = false; state();
  const marks = { ...S.marks }, notes = { ...S.notes }, folk = { ...S.people }, q = { key: S.key, do: 'sync' };
  if (Object.keys(marks).length) q.marks = Object.entries(marks).map(([k, v]) => [...k.split('|'), v]);
  if (Object.keys(notes).length) q.notes = Object.entries(notes).map(([k, v]) => [...k.split('|'), v]);
  if (Object.keys(folk).length) q.people = Object.values(folk);
  try {
    const o = await call(q);
    change(s => {
      s.data = pack(o);
      for (const k in marks) if (s.marks[k] === marks[k]) delete s.marks[k];
      for (const k in notes) if (s.notes[k] === notes[k]) delete s.notes[k];
      for (const k in folk) if (JSON.stringify(s.people[k]) === JSON.stringify(folk[k])) delete s.people[k];
    });
    trouble = ''; wait = 0; seen = Date.now();
    draw();
  } catch (e) {
    if (e?.error === 'auth') { busy = false; return lost(); }
    trouble = e?.error === 'sheet' ? 'sheet' : navigator.onLine === false ? 'offline' : 'server';
    wait = Math.min(wait ? wait * 2 : 3000, 60000);
    timer = setTimeout(sync, wait);
  }
  busy = false; state();
  if (again && !trouble) sync();
}
const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 500); state(); };
function state() {
  const e = $('state'), n = waiting();
  const t = full ? '이 기기의 저장 공간이 가득 차 기록을 남기지 못합니다.' : trouble === 'sheet' ? '구글 시트의 "출석" 탭을 찾지 못했습니다.'
    : trouble ? (n ? '인터넷에 연결되면 올립니다. 지금은 이 기기에 남아 있습니다.' : '연결되지 않아 지난번 기록을 보여 드립니다.') : n ? '저장 중' : seen ? '저장됨' : '불러오는 중';
  if (e.textContent !== t) e.textContent = t;
  e.classList.toggle('bad', full || trouble === 'sheet');
}

/* ---------- 표: 엑셀 출석표와 같은 구성. 왼쪽에 고1, 오른쪽에 고2와 고3, 아래에 고등부 전체 ---------- */
const LINES = 7;   // 반마다 이름 줄 일곱. 빈 줄은 새로 온 학생 자리
let rows = [], sums = [], shape = '', at = null;   // at: {id, i}
const cols = () => DAYS.map((d, i) => [d, i]).filter(([d]) => d[0] === month);
function draw() {
  const list = roster(), cs = S.data.classes, k = JSON.stringify([month, cs, list]);
  if (k !== shape) { shape = k; build(cs, list); }
  paint();
}
function build(cs, list) {
  const days = cols(), half = Math.ceil(cs.length / 2), th = (t, c = '') => h('th', { scope: 'col', className: c }, t);
  rows = []; sums = [];
  const wide = () => h('colgroup', {}, h('col', { className: 'w1' }), h('col', { className: 'w2' }), ...days.map(() => h('col')), h('col', { className: 'w3' }), h('col', { className: 'w4' }));
  const total = (who, label, first, last, cls = 'foot') => {
    const tds = [...days, 0].map(() => h('td')); sums.push({ who: who.map(s => s.id), tds });
    return h('tr', { className: cls }, ...first, h('th', { scope: 'row' }, label), ...tds, last);
  };
  const side = (part, name) => h('table', { ariaLabel: name }, wide(),
    h('thead', {}, h('tr', {}, th('반'), th('이름'), ...days.map(([d]) => th(d[1] + '일')), th('합계'), th('심방'))),
    ...part.map((c, k) => {
      const mine = list.filter(s => s.cls === c.name), n = Math.max(LINES, mine.length + (mine.length >= LINES)), group = h('th', { scope: 'rowgroup', rowSpan: n + 1, className: 'cls' }, h('b', {}, c.name), h('span', {}, c.teachers ? c.teachers + ' 선생님' : ''));
      const trs = Array.from({ length: n }, (_, x) => {
        const s = mine[x], first = x ? [] : [group];
        if (!s) return h('tr', {}, ...first, h('th', { className: 'n' }, h('button', { type: 'button', ariaLabel: c.name + ' 학생 추가', onclick: () => card(null, c.name) })), ...days.map(() => h('td')), h('td'), h('td'));
        const bs = days.map(([, i]) => h('button', { type: 'button', className: 'c', onclick: () => pick(s.id, i) })), sum = h('td'), txt = h('span');
        rows.push({ s, bs, sum, txt, days });
        return h('tr', {}, ...first, h('th', { scope: 'row', className: 'n' }, h('button', { type: 'button', ariaLabel: s.name + ' 이름과 반 고치기', onclick: () => card(s) }, s.name)), ...bs.map(b => h('td', {}, b)), sum,
          h('td', { className: 'v' }, h('button', { type: 'button', ariaLabel: `${s.name} ${month}월 심방`, onclick: () => visit(s) }, txt)));
      });
      return h('tbody', {}, ...trs, total(mine, '출석 인원', [], k < part.length - 1 ? h('th', { className: 'again', ariaHidden: 'true' }, '심방') : h('td')));
    }));
  const here = list.filter(s => cs.some(c => c.name === s.cls)), no = () => h('td', { className: 'none' });
  $('main').replaceChildren(side(cs.slice(0, half), cs.slice(0, half).map(c => c.name).join(', ')), side(cs.slice(half), cs.slice(half).map(c => c.name).join(', ')),
    h('table', { className: 'all', ariaLabel: '고등부 전체' }, wide(), h('tbody', {},
      total(here.filter(s => s.sex === 'm'), '남자', [h('th', { scope: 'rowgroup', rowSpan: 3, className: 'cls' }, '고등부 전체')], no()), total(here.filter(s => s.sex === 'f'), '여자', [], no()), total(here, '총합', [], no(), 'foot end'))));
  if (at && !cell()) pick(null);
}
const put = (td, n) => { td.textContent = n; td.classList.toggle('zero', !n); };
function paint() {
  const days = cols(), SAY = { 1: '출석', 0: '결석', '-': '아직 적지 않음' };
  for (const r of rows) {
    let n = 0;
    r.days.forEach(([d, i], x) => {
      const v = mark(r.s.id, i), b = r.bs[x]; n += v === '1';
      if (b.dataset.v !== v) { b.dataset.v = v; b.textContent = v === '-' ? '' : v; b.ariaLabel = `${r.s.name} ${d[0]}월 ${d[1]}일, ${SAY[v]}`; }
      b.classList.toggle('on', !!at && at.id === r.s.id && at.i === i);
    });
    put(r.sum, n);
    const t = note(r.s.id); if (r.txt.textContent !== t) r.txt.textContent = t;
  }
  for (const s of sums) {
    let all = 0;
    days.forEach(([, i], x) => { const n = s.who.filter(id => mark(id, i) === '1').length; all += n; put(s.tds[x], n); });
    put(s.tds[days.length], all);
  }
  state();
}
function tabs() {
  const box = $('months');
  if (!box.children.length) for (let m = 1; m <= 12; m++) box.append(h('button', { type: 'button', onclick: () => { if (m === month) return; pick_(); month = m; tabs(); draw(); } }, m + '월'));
  [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === month));
}

/* ---------- 1과 0 넣기: 한 칸을 고르면 같은 날 다음 학생으로 저절로 내려간다 ---------- */
const touch = matchMedia('(any-pointer:coarse)');
const row = () => rows.findIndex(r => r.s.id === at?.id);
const cell = () => { const r = rows[row()], x = r ? r.days.findIndex(([, i]) => i === at.i) : -1; return x < 0 ? null : r.bs[x]; };
function pick(id, i) {
  at = id === null ? null : { id, i };
  const b = at && cell();
  document.body.classList.toggle('typing', !!b && touch.matches); $('pad').hidden = !b || !touch.matches;
  if (b) {
    const r = rows[row()], d = DAYS[i];
    $('pname').textContent = r.s.name; $('pday').textContent = `${r.s.cls}, ${d[0]}월 ${d[1]}일`;
    b.focus({ preventScroll: true });
    const q = b.getBoundingClientRect(), low = innerHeight - $('pad').offsetHeight - 50, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (q.top < 70 || q.bottom > low) scrollBy({ top: q.top - (70 + low) / 2 + q.height, behavior: calm ? 'auto' : 'smooth' });
  }
  paint();
}
function move(dy, dx = 0) {
  const r = row(), days = rows[r].days, x = days.findIndex(([, i]) => i === at.i) + dx, y = r + dy;
  if (rows[y] && days[x]) pick(rows[y].s.id, days[x][1]);
  return !!rows[y];
}
function type(v) {
  if (!at) return;
  const { id, i } = at, k = id + '|' + i;
  if (mark(id, i) !== v) { change(s => { s.marks[k] = v; if ((s.data.marks[id]?.[i] ?? '-') === v && !busy) delete s.marks[k]; }); if (waiting()) soon(); }
  if (v === '-') return paint();
  if (!move(1)) { const d = DAYS[i]; pick(null); toast(`${d[0]}월 ${d[1]}일 마지막 학생까지 넣었습니다.`); }
}
for (const [b, v] of [['k1', '1'], ['k0', '0'], ['kx', '-']]) { $(b).onpointerdown = e => e.preventDefault(); $(b).onclick = () => type(v); }
$('pclose').onclick = () => pick(null);
let hop = 0;
addEventListener('keydown', e => {
  if (!at || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const go = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  const v = { 1: '1', 0: '0', Backspace: '-', Delete: '-' }[e.key] ?? { Digit1: '1', Digit0: '0', Numpad1: '1', Numpad0: '0' }[e.code];
  const habit = e.timeStamp - hop < 900 && (e.key === 'ArrowDown' || e.key === 'Enter');   // 엑셀에서처럼 1을 치고 바로 아래로 내려도 한 칸을 건너뛰지 않게
  hop = 0;
  if (habit || e.key === 'Enter') { if (!habit) move(1); } else if (go) move(...go); else if (v) { type(v); if (at && v !== '-') hop = e.timeStamp; } else if (e.key === 'Escape') pick(null); else return;
  e.preventDefault();
});

/* ---------- 심방, 학생 추가, 이름과 반 고치기, 명단에서 빼기 ---------- */
let now_ = null, tick;
function toast(t, undo) {
  const e = $('toast'); e.firstElementChild.textContent = t; e.lastElementChild.hidden = !undo; e.lastElementChild.onclick = () => { undo(); e.hidden = true; };
  e.hidden = false; clearTimeout(tick); tick = setTimeout(() => e.hidden = true, undo ? 12000 : 4000);
}
let who = null;
function visit(s) { pick(null); who = s.id + '|' + month; $('vhead').textContent = `${s.name} ${month}월 심방`; $('vtext').value = note(s.id); $('visit').showModal(); $('vtext').focus(); }
$('vform').onsubmit = e => {
  e.preventDefault(); const k = who, t = $('vtext').value.trim(), [id, m] = k.split('|'); $('visit').close();
  if ((S.notes[k] ?? S.data.notes[id]?.[m] ?? '') !== t) { change(s => s.notes[k] = t); draw(); soon(); }
};
$('vno').onclick = () => $('visit').close();
const sex = () => document.querySelector('#csex input:checked')?.value || '';
const keep = s => { change(o => o.people[s.id] = s); draw(); soon(); };
function card(s, cls) {
  pick(null); now_ = s;
  $('chead').textContent = s ? '이름과 반 고치기' : '학생 추가'; $('cname').value = s?.name ?? ''; $('cerr').hidden = true;
  $('cclass').replaceChildren(...S.data.classes.map(c => h('option', { value: c.name }, c.name))); $('cclass').value = s?.cls ?? cls;
  $('csex').hidden = !!s?.sex; for (const x of document.querySelectorAll('#csex input')) x.checked = false;
  $('cdrop').hidden = !s; $('cdrop').textContent = month + '월부터 명단에서 빼기';
  $('card').showModal(); $('cname').focus();
}
$('cform').onsubmit = e => {
  e.preventDefault();
  const name = $('cname').value.trim().replace(/\s+/g, ' '), cls = $('cclass').value, bad = t => { $('cerr').textContent = t; $('cerr').hidden = false; };
  if (!name) return bad('이름을 적어 주세요.');
  if (roster().some(s => s.name === name && s.cls === cls && s.id !== now_?.id)) return bad('같은 반에 같은 이름이 있습니다. 구분할 수 있게 적어 주세요.');
  if (!now_ && !sex()) return bad('남자와 여자 가운데 하나를 골라 주세요. 남자, 여자 합계를 계산할 때만 쓰입니다.');
  const mf = now_?.sex || sex();
  $('card').close();
  if (!now_) keep({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cls, name, from: month, to: 0, sex: mf });
  else if (name !== now_.name || cls !== now_.cls || mf !== (now_.sex || '')) keep({ ...now_, name, cls, sex: mf });
};
$('cno').onclick = () => $('card').close();
$('cdrop').onclick = () => { const s = now_; $('card').close(); keep({ ...s, to: month }); toast(`${s.name} 학생을 ${month}월부터 뺐습니다.`, () => keep(s)); };

/* ---------- 열기 ---------- */
const KEY = /([A-Za-z0-9_-]{32,64})\s*$/;
function show() {
  if (apple && location.hash.slice(1) !== S.key) history.replaceState(null, '', location.pathname + '#' + S.key);
  $('gate').hidden = true; $('book').hidden = $('state').hidden = false; $('home').hidden = inside(); shape = ''; tabs(); draw();
}
function gate(t) { pick_(); $('book').hidden = $('state').hidden = $('home').hidden = true; $('gate').hidden = false; $('gerr').hidden = !t; $('gerr').textContent = t || ''; }
const pick_ = () => { at = null; $('pad').hidden = true; document.body.classList.remove('typing'); };
function lost() { S = null; localStorage.removeItem(STORE); gate('전용 주소가 맞지 않습니다. 받으신 주소를 다시 확인해 주세요.'); }
async function enter(key) {
  const b = $('gform').querySelector('.main'); b.disabled = true; b.textContent = '여는 중'; $('gerr').hidden = true;
  try {
    const o = await call({ key, do: 'sync' });
    S = { key, data: pack(o), marks: {}, notes: {}, people: {} }; seen = Date.now(); change(() => {}); $('gkey').value = '';
    navigator.storage?.persist?.().catch(() => {});
    show(); return true;
  } catch (e) { gate(e?.error === 'auth' ? '전용 주소가 맞지 않습니다. 받으신 주소를 다시 확인해 주세요.' : '연결하지 못했습니다. 인터넷을 확인하고 다시 열어 주세요.'); $('gkey').value = key; }
  finally { b.disabled = false; b.textContent = '열기'; }
}
$('gform').onsubmit = e => { e.preventDefault(); const k = $('gkey').value.match(KEY)?.[1]; k ? enter(k) : gate('전용 주소를 끝까지 붙여 넣어 주세요.'); };
function start() {
  const key = location.hash.slice(1).match(KEY)?.[1]; S = read();
  // 앱 속 화면에서는 "Chrome에서 열기"로 옮겨 갈 수 있게 주소를 그대로 둔다
  if (key && !apple && !inapp) history.replaceState(null, '', location.pathname);
  if (S && (!key || key === S.key)) { show(); sync(); }
  else if (key) { $('gate').hidden = false; $('gkey').value = key; enter(key); }
  else gate();
}
addEventListener('hashchange', start);
addEventListener('online', () => { if (S) { wait = 0; sync(); } });
addEventListener('storage', e => { if (e.key === STORE && S) { const n = read(); if (n) { S = n; draw(); } else location.reload(); } });
document.addEventListener('visibilitychange', () => { if (S && (document.hidden ? waiting() : Date.now() - seen > 15000)) sync(); });

/* ---------- 홈 화면에 추가(휴대폰), 앱 추가(Mac) ---------- */
const NAME = ios || droid ? '홈 화면에 추가' : '앱 추가', own = () => location.origin + location.pathname + '#' + S.key;
const SHARE = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS(s.namespaceURI, 'use'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#share'); s.append(u); return s; };
const steps = () => inapp && droid ? [['아래의 "Chrome에서 열기"를 누릅니다. 열리지 않으면 전용 주소를 복사해 Chrome 주소창에 붙여 넣습니다.'], ['열린 화면에서 "홈 화면에 추가"를 누릅니다.']]
  : inapp ? [['아래의 "전용 주소 복사"를 누릅니다.'], ['Safari를 열고 주소창에 붙여 넣습니다.'], ['열린 화면에서 "홈 화면에 추가"를 누릅니다.']]
  : /CriOS/.test(UA) ? [['주소창 오른쪽의 공유 ', SHARE(), ' 를 누릅니다.'], ['목록을 아래로 내려 "홈 화면에 추가"를 누릅니다.'], ['"추가"를 누릅니다.']]
  : ios ? [['공유 ', SHARE(), ' 를 누릅니다. 보이지 않으면 주소창 옆의 점 세 개를 먼저 누릅니다.'], ['목록을 아래로 내려 "홈 화면에 추가"를 누릅니다.'], ['"추가"를 누릅니다. "웹 앱으로 열기"가 보이면 켜 둔 채로 둡니다.']]
  : /SamsungBrowser/.test(UA) ? [['오른쪽 아래의 메뉴를 누릅니다.'], ['"현재 페이지 추가"를 누르고 "홈 화면"을 고릅니다.'], ['"추가"를 누릅니다.']]
  : droid ? [['Chrome 오른쪽 위의 점 세 개를 누릅니다.'], ['"홈 화면에 추가"를 누릅니다. 보이지 않으면 "Chrome에서 열기"를 먼저 누릅니다.'], ['"설치"를 누릅니다.']]
  : safari ? [['화면 맨 위 메뉴에서 "파일"을 누릅니다.'], ['"Dock에 추가"를 누릅니다.'], ['"추가"를 누릅니다.']]
  : [['Chrome 오른쪽 위의 점 세 개를 누릅니다.'], ['"전송, 저장, 공유"에서 "페이지를 앱으로 설치"를 누릅니다.'], ['"설치"를 누릅니다.']];
const put_in = () => { const a = ask; ask = null; $('how').close(); return a.prompt(); };
$('home').textContent = $('hhead').textContent = NAME;
$('home').onclick = () => {
  if (ask) return put_in();
  clearTimeout(ready);
  // Chrome은 화면을 30초쯤 본 뒤에야 바로 설치할 수 있게 해 준다. 그때까지 기다렸다가 단추를 켠다
  const left = !inapp && 'onbeforeinstallprompt' in window ? 36000 - performance.now() : 0;
  left > 0 ? soon_() : guide();
  if (left > 0) ready = setTimeout(guide, Math.max(left, 4000));
  $('how').showModal();
};
let ready = 0;
const soon_ = () => { $('hsteps').replaceChildren(); $('hwait').hidden = false; $('hcopy').hidden = $('hgo').hidden = true; $('hok').hidden = false; $('hok').disabled = true; $('hok').textContent = '준비 중'; };
function guide() {
  $('hwait').hidden = true; $('hsteps').replaceChildren(...steps().map(t => h('li', {}, h('span', {}, ...t))));
  $('hcopy').hidden = !inapp; $('hgo').hidden = !(inapp && droid); $('hok').hidden = inapp && droid; $('hok').disabled = false; $('hcopy').textContent = '전용 주소 복사'; $('hok').textContent = '확인';
  $('hgo').href = `intent://${location.host}${location.pathname}#${S.key}#Intent;scheme=https;package=com.android.chrome;end`;
}
asked = () => { clearTimeout(ready); if (!$('how').open) return; soon_(); $('hwait').hidden = true; $('hok').disabled = false; $('hok').textContent = '설치'; };
$('how').onclose = () => clearTimeout(ready);
addEventListener('appinstalled', () => { $('home').hidden = true; toast(NAME === '앱 추가' ? '앱을 추가했습니다.' : '설치했습니다. 홈 화면의 "고등부 출석"으로 여세요.'); });
$('hcopy').onclick = async () => { try { await navigator.clipboard.writeText(own()); $('hcopy').textContent = '복사했습니다'; } catch { prompt_(); } };
const prompt_ = () => { const i = h('input', { type: 'text', value: own(), readOnly: true, ariaLabel: '전용 주소' }); $('hsteps').append(h('li', {}, i)); i.select(); };
$('hok').onclick = () => ask ? put_in() : $('how').close();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
start();
