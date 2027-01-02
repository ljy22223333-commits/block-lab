// 시험용 흉내 서버(이 기기 안에서만)
import { SERVER } from './config.js';
export const online = !!SERVER; const TK = 'sci-token', KV = 't-srv', db = () => { try { return JSON.parse(localStorage.getItem(KV)) || { docs: {} }; } catch { return { docs: {} }; } }, put = d => localStorage.setItem(KV, JSON.stringify(d));
export const token = { get() { try { return localStorage.getItem(TK) || ''; } catch { return ''; } }, set(t) { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch { } } };
export async function ask(q) {
  await new Promise(r => setTimeout(r, 120)); const d = db(); if (q.do === 'status') return { ok: true, ready: true }; if (q.do === 'login') { if (!/^[0-9a-f]{64}$/.test(q.pass)) return { ok: false, why: 'pass' }; d.key = q.pass; d.in = 1; put(d); return { ok: true, token: 'test', key: q.pass }; }
  if (!d.in || token.get() !== 'test') return { ok: false, why: 'login' }; if (q.do === 'key') return { ok: true, key: d.key }; if (q.do === 'logout') { d.in = 0; put(d); return { ok: true }; } if (q.do === 'devices') return { ok: true, list: [{ id: 1, name: '아이패드', me: true, seen: Date.now() }, { id: 2, name: '아이폰', seen: Date.now() - 9e6 }] };
  if (q.do === 'pull') return { ok: true, docs: Object.entries(d.docs).filter(([id, x]) => x.ver > ((q.have || {})[id] || 0)).map(([id, x]) => ({ id, ver: x.ver, doc: x.doc })) }; if (q.do === 'push') { const x = d.docs[q.id]; if (x && x.ver !== q.ver) return { ok: false, why: 'newer', ver: x.ver, doc: x.doc }; d.docs[q.id] = { ver: (x?.ver || 0) + 1, doc: q.doc }; put(d); return { ok: true, ver: d.docs[q.id].ver }; }
  return { ok: false, why: 'server' };
}
const mins = s => s >= 60 ? Math.ceil(s / 60) + '분' : s + '초';
export const WHY = r => ({ offline: '인터넷에 연결되지 않았어요. 연결을 확인하고 다시 해 주세요.', pass: '비밀번호가 달라요.', code: '번호가 다르거나 이미 쓴 번호예요.', short: '비밀번호는 여섯 글자부터예요.', wait: `여러 번 틀려서 잠시 막혔어요. ${mins(r.wait || 60)} 뒤에 다시 해 주세요.`, login: '이 기기는 로그아웃되었어요. 다시 들어와 주세요.', empty: '아직 가족 비밀번호를 정하지 않았어요.' }[r.why] || '서버가 답하지 못했어요. 잠시 뒤에 다시 해 주세요.');
export const deviceName = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? '아이폰' : /iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? '아이패드' : /Macintosh/.test(u) ? '맥' : /Android/.test(u) ? '안드로이드' : /Windows/.test(u) ? '윈도우 컴퓨터' : '다른 기기'; };
