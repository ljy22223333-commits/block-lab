// 껍데기: 가족 비밀번호를 정하거나 넣고, 맞으면 서버에서 열쇠를 받아 잠긴 내용을 내려받음. 놀이 내용은 여기에 없음. 그리는 일은 gate.js(조립소 문)
import { ask, token, WHY, deviceName } from './api.js';
import { Gate } from './gate.js';
const gate = new Gate(document.querySelector('#box')), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /아이/.test(deviceName()), wait = ms => new Promise(r => setTimeout(r, ms));
let turn = 0; const show = p => { turn++; return gate.show(p); }, say = (title, text, more = {}) => show({ title, text, ...more });
const long = v => [...v].length < 6 ? '비밀번호는 여섯 글자부터예요.' : '', home = () => standalone ? [] : [['홈 화면에 넣는 법', howto]];
// 맞았을 때: 열쇠를 넣어 두고 다음으로. 복구 번호가 왔으면 먼저 보여 줌
async function enter(r, step) { token.set(r.token); try { sessionStorage.removeItem('door'); } catch { } if (!r.key) return say('조금만 기다려 주세요', '로그인은 되었지만 앱 내용을 여는 준비가 아직 안 되었어요. 잠시 뒤에 다시 열어 주세요.', { ok: '다시 해 보기', send: start }); await Pack.setKey(r.key); await gate.unlock(); if (r.recovery) return keep(r.recovery, step); return fill(); }
// 서버가 안 된다고 했을 때. 막혔으면 남은 시간을 보여 주는 화면으로
async function no(r) { if (r.why === 'wait') { await gate.wrong(''); return block(r.wait || 60); } if (r.why === 'pass' || r.why === 'code') return gate.wrong(WHY(r)); return gate.bad(WHY(r)); }

// ── 화면들 ──
const login = () => show({ title: '가족 비밀번호를 넣어 주세요', text: '이 기기에서는 한 번만 넣으면 돼요.', lock: true, field: { name: 'pass', label: '가족 비밀번호', auto: 'current-password' }, ok: '열기', links: [['비밀번호를 잊었어요', forgot], ...home()], async send(v) { if (!v) return '비밀번호를 넣어 주세요.'; const r = await ask({ do: 'login', pass: v, name: deviceName() }); if (r.ok) return void await enter(r); if (r.why === 'empty') return void await setup(); await no(r); } });
const setup = err => show({ step: 1, title: '설정 번호를 넣어 주세요', text: '받은 번호 열두 자예요. 줄표는 안 넣어도 돼요.', lock: true, field: { name: 'code', label: '설정 번호', code: 12, auto: 'one-time-code' }, ok: '다음', links: home(), async send(v) { if (v.length !== 12) return '열두 자를 모두 넣어 주세요.'; await make(v, 'setup'); } }).then(() => { if (err) gate.bad(err); });
// 번호가 맞는지는 비밀번호와 함께 보내야 알 수 있음. 틀렸으면 번호 화면으로 돌아감
const make = (code, how, step = how === 'setup' && !make.lost ? 2 : 0) => show({ step, title: step ? '가족 비밀번호를 정해요' : '새 비밀번호를 정해요', text: step ? '여섯 글자부터예요. 적은 글자가 보이니 한 번만 넣으면 돼요.' : '여섯 글자부터예요. 정하면 다른 기기는 모두 로그아웃돼요.', lock: true, field: { name: 'pass', label: '새 비밀번호', show: true, auto: 'new-password' }, ok: '정하기', links: [['돌아가기', () => step ? setup() : forgot()]], async send(v) { const bad = long(v); if (bad) return bad; gate.let.in.type = 'password'; const r = await ask({ do: how, code, pass: v, name: deviceName() }); if (r.ok) return void await enter(r, step); gate.let.in.type = 'text'; if (r.why === 'code') return void await (step ? setup(WHY(r)) : forgot(WHY(r))); await no(r); } });
const forgot = err => { make.lost = true; return show({ title: '복구 번호를 넣어 주세요', text: '처음 정할 때 적어 둔 열여섯 자예요. 아이들 기록은 그대로 있어요. 복구 번호도 없으면 Claude에게 새 설정 번호를 달라고 해서 넣어 주세요.', field: { name: 'code', label: '복구 번호나 새 설정 번호', code: 16, auto: 'off' }, ok: '다음', links: [['돌아가기', () => { make.lost = false; return login(); }]], async send(v) { if (v.length !== 16 && v.length !== 12) return '열여섯 자를 모두 넣어 주세요. 새 설정 번호는 열두 자예요.'; await make(v, v.length === 12 ? 'setup' : 'reset'); } }).then(() => { if (err) gate.bad(err); }); };
const keep = (c, step) => show({ step: step ? 3 : 0, title: '복구 번호를 적어 두세요', text: '비밀번호를 잊었을 때 써요. 지금 한 번만 보여요. 종이에 적거나 화면을 찍어 두세요.', reco: c, ok: '적어 두었어요', send: fill });
async function block(s) { await show({ title: '잠시 쉬었다 해요', text: '여러 번 틀려서 막혔어요. 시간이 되면 저절로 다시 넣을 수 있어요.', time: clock(s), links: [['비밀번호를 잊었어요', forgot]] }); const me = turn, end = Date.now() + s * 1000; while (me === turn) { const n = Math.ceil((end - Date.now()) / 1000); if (n <= 0) return start(); gate.time.textContent = clock(n); await wait(500); } }
const clock = s => s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
const howto = () => say('홈 화면에 넣기', ios ? '먼저 넣고, 거기서 연 다음에 비밀번호를 넣으면 한 번만 로그인하면 돼요.' : '넣어 두면 따로 창이 열리고 인터넷이 끊겨도 열려요.', { list: ios ? ['사파리로 이 주소를 열어요.', '네모에서 화살표가 나오는 공유 단추를 눌러요.', '홈 화면에 추가를 눌러요.', '홈 화면에 생긴 블록 그림을 눌러 열어요.'] : ['맥의 사파리에서는 위쪽 메뉴의 파일에서 Dock에 추가를 눌러요.', '크롬에서는 주소 줄 오른쪽의 설치 단추를 눌러요.'], ok: '돌아가기', send: start });
// 인터넷이 이어지면 저절로 다시 함
async function until(p, f) { await p; const me = turn; addEventListener('online', () => { if (me === turn) f(); }, { once: true }); }
const off = () => until(say('인터넷이 끊겼어요', '와이파이를 확인해 주세요. 이어지면 저절로 다시 해요.', { ok: '다시 해 보기', send: start, links: home() }), start);
let got = 0, busy = false;
async function fill() {
  if (busy) return; busy = true; try { await say('블록을 꺼내 오고 있어요', '처음 한 번만 받아요.', { bar: got || true }); navigator.storage?.persist?.().catch(() => { });
    const cur = await Pack.get('meta', 'cur'); try { await Pack.fetchNew(x => { got = x; gate.bar?.set(x); }); } catch (e) { if (!cur) throw e; } gate.bar?.set(1); await swReady(); await gate.leave(); location.replace('./'); } catch (e) { console.error(e); if (e.name === 'OperationError') { await Pack.lock(); } busy = false; until(say('받다가 끊겼어요', navigator.onLine ? '받은 것은 그대로 있어요. 누르면 이어서 받아요.' : '받은 것은 그대로 있어요. 인터넷이 이어지면 저절로 이어서 받아요.', { bar: got || true, ok: '이어서 받기', send: fill }), fill); } finally { busy = false; }
}
const swReady = async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 4000); }); };
async function start() {
  if (!('serviceWorker' in navigator) || !crypto?.subtle) return say('이 창에서는 열 수 없어요', '비공개 창이면 보통 창에서 열어 주세요.');
  try { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); if (await Pack.get('meta', 'key')) return fill(); } catch (e) { console.error(e); return say('이 창에는 저장할 수 없어요', '비공개 창이면 보통 창에서 열어 주세요.', { ok: '다시 해 보기', send: start }); }
  if (token.get()) { const r = await ask({ do: 'key' }); if (r.ok && r.key) { await Pack.setKey(r.key); return fill(); } if (r.why === 'login') token.set(''); }
  const r = await ask({ do: 'status' }); if (!r.ok) return r.why === 'offline' ? off() : say('서버가 답하지 않아요', WHY(r), { ok: '다시 해 보기', send: start, links: home() }); return r.ready ? login() : setup();
}
start();
