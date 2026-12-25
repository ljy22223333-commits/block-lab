// 껍데기: 가족 비밀번호를 정하거나 넣고, 맞으면 서버에서 열쇠를 받아 잠긴 내용을 내려받음. 놀이 내용은 여기에 없음
import { ask, token, WHY, deviceName } from './api.js';
const box = document.querySelector('#in'), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /아이/.test(deviceName());
const el = (t, p = {}, ...kids) => { const e = document.createElement(t); for (const k in p) k in e && k !== 'list' ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...kids.filter(Boolean)); return e; };
const page = (...kids) => { box.textContent = ''; box.append(...kids); box.querySelector('input:not([hidden])')?.focus({ preventScroll: true }); }, h1 = () => el('h1', {}, '블록 과학 조립소'), tile = (t, f, c = '') => el('button', { type: 'button', className: 'tile ' + c, onclick: f }, t), link = (t, f) => el('button', { type: 'button', className: 'link', onclick: f }, t);
const field = (name, label, type, auto, more = {}) => el('label', {}, label, el('input', { name, type, autocomplete: auto, autocapitalize: 'off', spellcheck: false, required: true, ...more }));
function form(fields, go, send) {
  const err = el('p', { className: 'err', role: 'alert' }), b = el('button', { type: 'submit', className: 'tile' }, go), who = el('input', { name: 'user', autocomplete: 'username', value: '우리 가족', hidden: true, tabIndex: -1 }), pw = fields.some(f => f.querySelector('[type=password]')), sw = pw && el('label', { className: 'show' }, el('input', { type: 'checkbox', onchange: e => f.querySelectorAll('[data-p]').forEach(i => { i.type = e.target.checked ? 'text' : 'password'; }) }), '글자 보이기');
  const f = el('form', { method: 'post', onsubmit: async e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; err.textContent = ''; try { const r = await send(Object.fromEntries(new FormData(f))); if (r) err.textContent = r; } finally { b.disabled = false; } } }, who, ...fields, sw, err, el('div', { className: 'row' }, b)); f.querySelectorAll('[type=password]').forEach(i => { i.dataset.p = 1; }); return f;
}
const twice = v => [...v.pass].length < 6 ? '비밀번호는 여섯 글자부터예요.' : v.pass !== v.again ? '두 번 적은 비밀번호가 서로 달라요.' : '';
async function enter(r) { token.set(r.token); if (r.key) { await Pack.setKey(r.key); if (r.recovery) return keepCode(r.recovery); return fill(); } page(h1(), el('p', {}, '로그인은 되었지만 앱 내용을 여는 준비가 아직 안 되었어요. 잠시 뒤에 다시 열어 주세요.'), tile('다시 해 보기', start)); }

// ── 화면들 ──
const login = () => page(h1(), el('p', {}, '가족 비밀번호를 넣으면 열려요.'), form([field('pass', '비밀번호', 'password', 'current-password')], '들어가기', async v => { const r = await ask({ do: 'login', pass: v.pass, name: deviceName() }); if (!r.ok) return r.why === 'empty' ? setup() : WHY(r); await enter(r); }), link('비밀번호를 잊었어요', forgot), home());
const setup = () => page(h1(), el('p', {}, '처음 여셨네요. 받은 설정 번호를 넣고 가족 비밀번호를 정해 주세요.'), form([field('code', '설정 번호', 'text', 'one-time-code', { autocapitalize: 'characters' }), field('pass', '새 비밀번호 (여섯 글자부터)', 'password', 'new-password'), field('again', '한 번 더', 'password', 'new-password')], '정하기', async v => { const bad = twice(v); if (bad) return bad; const r = await ask({ do: 'setup', code: v.code, pass: v.pass, name: deviceName() }); if (!r.ok) return WHY(r); await enter(r); }), home());
const forgot = () => page(el('h2', {}, '비밀번호 새로 정하기'), el('p', { className: 'sm' }, '처음 정할 때 적어 둔 복구 번호를 넣어 주세요. 새로 정하면 다른 기기는 모두 로그아웃돼요. 아이들 기록은 그대로 있어요.'), form([field('code', '복구 번호나 새 설정 번호', 'text', 'off', { autocapitalize: 'characters' }), field('pass', '새 비밀번호 (여섯 글자부터)', 'password', 'new-password'), field('again', '한 번 더', 'password', 'new-password')], '바꾸기', async v => { const bad = twice(v); if (bad) return bad; const n = v.code.replace(/[^0-9a-z]/gi, '').length, r = await ask({ do: n === 12 ? 'setup' : 'reset', code: v.code, pass: v.pass, name: deviceName() }); if (!r.ok) return WHY(r); await enter(r); }), el('p', { className: 'sm' }, '복구 번호도 없으면 Claude에게 새 설정 번호를 달라고 하세요.'), link('돌아가기', login));
const keepCode = c => page(el('h2', {}, '복구 번호를 적어 두세요'), el('p', {}, '비밀번호를 잊었을 때 쓰는 번호예요. 지금 한 번만 보여요. 종이에 적거나 화면을 찍어 두세요.'), el('div', { className: 'code' }, c), el('div', { className: 'row' }, tile('적어 두었어요', fill)));
const home = () => standalone ? null : link('홈 화면에 넣는 법', () => page(el('h2', {}, '홈 화면에 넣기'), el('p', { className: 'sm' }, ios ? '홈 화면에 먼저 넣고, 거기서 연 다음에 비밀번호를 넣으면 한 번만 로그인하면 돼요.' : '넣어 두면 따로 창이 열리고 인터넷이 끊겨도 열려요.'), el('ol', {}, ...(ios ? ['사파리로 이 주소를 열어요.', '네모에서 화살표가 나오는 공유 단추를 눌러요.', '홈 화면에 추가를 눌러요.', '홈 화면에 생긴 블록 그림을 눌러 열어요.'] : ['맥의 사파리에서는 위쪽 메뉴의 파일에서 Dock에 추가를 눌러요.', '크롬에서는 주소 줄 오른쪽의 설치 단추를 눌러요.']).map(t => el('li', {}, t))), link('돌아가기', start)));
async function fill() {
  const bar = el('i'), p = el('p', { role: 'status' }, '블록을 꺼내 오는 중이에요.'); page(h1(), p, el('div', { className: 'bar' }, bar)); navigator.storage?.persist?.().catch(() => { });
  try { const cur = await Pack.get('meta', 'cur'); try { await Pack.fetchNew(x => { bar.style.width = Math.round(x * 100) + '%'; }); } catch (e) { if (!cur) throw e; } bar.style.width = '100%'; await swReady(); location.replace('./'); } catch (e) { console.error(e); if (e.name === 'OperationError') { await Pack.lock(); } page(h1(), el('p', {}, navigator.onLine ? '내용을 다 받지 못했어요. 다시 누르면 받던 데부터 이어서 받아요.' : '인터넷이 끊겼어요. 연결되면 받던 데부터 이어서 받아요.'), tile('이어서 받기', fill)); }
}
const swReady = async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 4000); }); };
async function start() {
  page(h1(), el('p', {}, '여는 중이에요.'));
  if (!('serviceWorker' in navigator) || !crypto?.subtle) return page(h1(), el('p', {}, '이 창에서는 앱을 열 수 없어요. 비공개 창이면 보통 창에서 열어 주세요.'));
  try { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); if (await Pack.get('meta', 'key')) return fill(); } catch (e) { console.error(e); return page(h1(), el('p', {}, '이 창에는 저장할 수가 없어요. 비공개 창이면 보통 창에서 열어 주세요.'), tile('다시 해 보기', start)); }
  if (token.get()) { const r = await ask({ do: 'key' }); if (r.ok && r.key) { await Pack.setKey(r.key); return fill(); } if (r.why === 'login') token.set(''); }
  const r = await ask({ do: 'status' }); if (!r.ok) return page(h1(), el('p', {}, WHY(r)), tile('다시 해 보기', start), home()); r.ready ? login() : setup();
}
start();
