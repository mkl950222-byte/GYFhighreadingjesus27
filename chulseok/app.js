// 이름과 기록은 여기에 없습니다. 전용 주소의 열쇠가 있어야 구글 시트에서 받아 옵니다.
'use strict';
const $ = i => document.getElementById(i), STORE = 'chulseok-2027';
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const k in props) k in e ? e[k] = props[k] : e.setAttribute(k, props[k]); e.append(...kids); return e; };
const DAYS = []; for (let d = new Date(2027, 0, 3); d.getFullYear() === 2027; d.setDate(d.getDate() + 7)) DAYS.push([d.getMonth() + 1, d.getDate()]);
const now = new Date();
let month = now.getFullYear() === 2027 ? now.getMonth() + 1 : now.getFullYear() > 2027 ? 12 : 1;

/* ---------- 이 기기에 남겨 두는 것: 열쇠, 마지막으로 받은 기록, 아직 못 올린 것 ---------- */
let S = null;   // {key, data:{classes, students, marks}, marks:{'학생|날':값}, people:{학생:{...}}}
const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || null; } catch { return null; } };
const change = f => { S = read() || S; f(S); try { localStorage.setItem(STORE, JSON.stringify(S)); full = false; } catch { full = true; } };
const waiting = () => Object.keys(S.marks).length + Object.keys(S.people).length;
const mark = (id, i) => S.marks[id + '|' + i] ?? (S.data.marks[id]?.[i] ?? '-');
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
async function sync() {
  clearTimeout(timer);
  if (busy) { again = true; return; }
  busy = true; again = false; state();
  const marks = { ...S.marks }, folk = { ...S.people }, q = { key: S.key, do: 'sync' };
  if (Object.keys(marks).length) q.marks = Object.entries(marks).map(([k, v]) => [...k.split('|'), v]);
  if (Object.keys(folk).length) q.people = Object.values(folk);
  try {
    const o = await call(q);
    change(s => {
      s.data = { classes: o.classes, students: o.students, marks: o.marks };
      for (const k in marks) if (s.marks[k] === marks[k]) delete s.marks[k];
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
  $('hint').hidden = !!trouble || full;
}

/* ---------- 표 ---------- */
let rows = [], sums = [], shape = '', at = null;   // at: {id, i}
const cols = () => DAYS.map((d, i) => [d, i]).filter(([d]) => d[0] === month);
function draw() {
  const list = roster(), cs = S.data.classes, k = JSON.stringify([month, cs, list]);
  if (k !== shape) { shape = k; build(cs, list); }
  paint();
}
function build(cs, list) {
  const days = cols(), t = new Date(), near = days.find(([d]) => { const gap = (new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(2027, d[0] - 1, d[1])) / 864e5; return gap >= 0 && gap < 7; });
  rows = []; sums = [];
  const head = first => h('thead', {}, h('tr', {}, h('th', { className: 'n', scope: 'col' }, first), ...days.map(x => h('th', { scope: 'col', className: x === near ? 'now' : '' }, x[0][1] + '일')), h('th', { className: 's', scope: 'col' }, '합계')));
  const foot = (who, label) => { const tds = [...days, 0].map(() => h('td')); sums.push({ who: who.map(s => s.id), tds }); return h('tr', { className: 'foot' }, h('th', { scope: 'row' }, label), ...tds); };
  $('main').replaceChildren(...cs.map(c => {
    const mine = list.filter(s => s.cls === c.name);
    return h('section', {}, h('div', { className: 'name' }, h('h2', {}, c.name), h('span', {}, c.teachers ? c.teachers + ' 선생님' : '')),
      h('table', {}, head('이름'), h('tbody', {}, ...mine.map(s => {
        const bs = days.map(([, i]) => h('button', { type: 'button', className: 'c', onclick: () => pick(s.id, i) })), sum = h('td', { className: 'sum' });
        rows.push({ s, bs, sum, days });
        return h('tr', {}, h('th', { scope: 'row', className: 'n' }, h('button', { type: 'button', ariaLabel: s.name + ' 이름과 반 고치기', onclick: () => card(s) }, s.name)), ...bs.map(b => h('td', {}, b)), sum);
      }), foot(mine, '출석 인원'))),
      h('button', { type: 'button', className: 'add', ariaLabel: c.name + ' 학생 추가', onclick: () => card(null, c.name) }, '학생 추가'));
  }), h('section', { id: 'all' }, h('div', { className: 'name' }, h('h2', {}, '고등부 전체')), h('table', {}, head(''), h('tbody', {}, foot(list.filter(s => cs.some(c => c.name === s.cls)), '출석 인원')))));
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
  const b = box.children[month - 1]; box.scrollLeft = b.offsetLeft - box.offsetLeft - (box.clientWidth - b.offsetWidth) / 2;
}

/* ---------- 1과 0 넣기: 한 칸을 고르면 같은 날 다음 학생으로 저절로 내려간다 ---------- */
const row = () => rows.findIndex(r => r.s.id === at?.id);
const cell = () => { const r = rows[row()], x = r ? r.days.findIndex(([, i]) => i === at.i) : -1; return x < 0 ? null : r.bs[x]; };
function pick(id, i) {
  at = id === null ? null : { id, i };
  const b = at && cell();
  document.body.classList.toggle('typing', !!b); $('pad').hidden = !b;
  if (b) {
    const r = rows[row()], d = DAYS[i];
    $('pname').textContent = r.s.name; $('pday').textContent = `${r.s.cls}, ${d[0]}월 ${d[1]}일`;
    b.focus({ preventScroll: true });
    const q = b.getBoundingClientRect(), low = innerHeight - $('pad').offsetHeight - 70, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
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
addEventListener('keydown', e => {
  if (!at || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const go = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  const v = { 1: '1', 0: '0', Backspace: '-', Delete: '-' }[e.key] ?? { Digit1: '1', Digit0: '0', Numpad1: '1', Numpad0: '0' }[e.code];
  if (go) move(...go); else if (v) type(v); else if (e.key === 'Escape') pick(null); else return;
  e.preventDefault();
});

/* ---------- 학생 추가, 이름과 반 고치기, 명단에서 빼기 ---------- */
let now_ = null, tick;
function toast(t, undo) {
  const e = $('toast'); e.firstElementChild.textContent = t; e.lastElementChild.hidden = !undo; e.lastElementChild.onclick = () => { undo(); e.hidden = true; };
  e.hidden = false; clearTimeout(tick); tick = setTimeout(() => e.hidden = true, undo ? 12000 : 4000);
}
const keep = s => { change(o => o.people[s.id] = s); draw(); soon(); };
function card(s, cls) {
  pick(null); now_ = s;
  $('chead').textContent = s ? '이름과 반 고치기' : '학생 추가'; $('cname').value = s?.name ?? ''; $('cerr').hidden = true;
  $('cclass').replaceChildren(...S.data.classes.map(c => h('option', { value: c.name }, c.name))); $('cclass').value = s?.cls ?? cls;
  $('cdrop').hidden = !s; $('cdrop').textContent = month + '월부터 명단에서 빼기';
  $('card').showModal(); $('cname').focus();
}
$('cform').onsubmit = e => {
  e.preventDefault();
  const name = $('cname').value.trim().replace(/\s+/g, ' '), cls = $('cclass').value, bad = t => { $('cerr').textContent = t; $('cerr').hidden = false; };
  if (!name) return bad('이름을 적어 주세요.');
  if (roster().some(s => s.name === name && s.cls === cls && s.id !== now_?.id)) return bad('같은 반에 같은 이름이 있습니다. 구분할 수 있게 적어 주세요.');
  $('card').close();
  if (!now_) keep({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cls, name, from: month, to: 0 });
  else if (name !== now_.name || cls !== now_.cls) keep({ ...now_, name, cls });
};
$('cno').onclick = () => $('card').close();
$('cdrop').onclick = () => { const s = now_; $('card').close(); keep({ ...s, to: month }); toast(`${s.name} 학생을 ${month}월부터 뺐습니다.`, () => keep(s)); };

/* ---------- 열기 ---------- */
const KEY = /([A-Za-z0-9_-]{32,64})\s*$/;
function show() { $('gate').hidden = true; $('book').hidden = false; $('months').hidden = false; shape = ''; tabs(); draw(); }
function gate(t) { pick_(); $('book').hidden = $('months').hidden = true; $('gate').hidden = false; $('gerr').hidden = !t; $('gerr').textContent = t || ''; }
const pick_ = () => { at = null; $('pad').hidden = true; document.body.classList.remove('typing'); };
function lost() { S = null; localStorage.removeItem(STORE); gate('전용 주소가 맞지 않습니다. 받으신 주소를 다시 확인해 주세요.'); }
async function enter(key) {
  const b = $('gform').querySelector('.main'); b.disabled = true; b.textContent = '여는 중'; $('gerr').hidden = true;
  try {
    const o = await call({ key, do: 'sync' });
    S = { key, data: { classes: o.classes, students: o.students, marks: o.marks }, marks: {}, people: {} }; seen = Date.now(); change(() => {}); $('gkey').value = '';
    navigator.storage?.persist?.().catch(() => {});
    show(); return true;
  } catch (e) { gate(e?.error === 'auth' ? '전용 주소가 맞지 않습니다. 받으신 주소를 다시 확인해 주세요.' : '연결하지 못했습니다. 인터넷을 확인하고 다시 열어 주세요.'); $('gkey').value = key; }
  finally { b.disabled = false; b.textContent = '열기'; }
}
$('gform').onsubmit = e => { e.preventDefault(); const k = $('gkey').value.match(KEY)?.[1]; k ? enter(k) : gate('전용 주소를 끝까지 붙여 넣어 주세요.'); };
function start() {
  const key = location.hash.slice(1).match(KEY)?.[1]; S = read();
  // 앱 안의 작은 창에서는 "Chrome에서 열기"로 옮겨 갈 수 있게 주소를 그대로 둔다
  if (key && !/; wv\)/.test(navigator.userAgent)) history.replaceState(null, '', location.pathname);
  if (S && (!key || key === S.key)) { show(); sync(); }
  else if (key) { $('gate').hidden = false; $('gkey').value = key; enter(key); }
  else gate();
}
addEventListener('hashchange', start);
addEventListener('online', () => { if (S) { wait = 0; sync(); } });
addEventListener('storage', e => { if (e.key === STORE && S) { const n = read(); if (n) { S = n; draw(); } else location.reload(); } });
document.addEventListener('visibilitychange', () => { if (S && (document.hidden ? waiting() : Date.now() - seen > 15000)) sync(); });

/* ---------- 홈 화면에 추가 ---------- */
let ask = null;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/.test(navigator.userAgent);
const inside = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('home').hidden = inside; });
addEventListener('appinstalled', () => { $('home').hidden = true; toast('홈 화면에 추가했습니다.'); });
$('home').hidden = inside || !(ios || droid);
$('home').onclick = async () => {
  if (ask) { const a = ask; ask = null; return a.prompt(); }
  $('htext').textContent = ios ? 'Safari의 공유 버튼을 누르고 "홈 화면에 추가"를 골라 주세요.' : 'Chrome 오른쪽 위의 점 세 개를 누르고 "홈 화면에 추가"를 골라 주세요. 메뉴에 없으면 먼저 "Chrome에서 열기"를 눌러 주세요.';
  $('how').showModal();
};
$('hok').onclick = () => $('how').close();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
document.fonts?.ready.then(() => S && tabs());
start();
