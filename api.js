// 서버와 말하는 한 곳. 시험판(SERVER 없음)에서는 아무 데도 보내지 않음
import { SERVER } from './config.js';
export const online = !!SERVER; const TK = 'sci-token';
export const token = { get() { try { return localStorage.getItem(TK) || ''; } catch { return ''; } }, set(t) { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch { } } };
export async function ask(q) {
  if (!SERVER) return { ok: false, why: 'none' }; const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
  try { const r = await fetch(SERVER, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...q, token: token.get() || undefined }), signal: c.signal, cache: 'no-store', credentials: 'omit' }); return await r.json(); } catch { return { ok: false, why: 'offline' }; } finally { clearTimeout(t); }
}
const mins = s => s >= 60 ? Math.ceil(s / 60) + '분' : s + '초';
export const WHY = r => ({ offline: '인터넷에 연결되지 않았어요. 연결을 확인하고 다시 해 주세요.', pass: '비밀번호가 달라요.', code: '번호가 다르거나 이미 쓴 번호예요.', short: '비밀번호는 여섯 글자부터예요.', wait: `여러 번 틀려서 잠시 막혔어요. ${mins(r.wait || 60)} 뒤에 다시 해 주세요.`, login: '이 기기는 로그아웃되었어요. 다시 들어와 주세요.', empty: '아직 가족 비밀번호를 정하지 않았어요.' }[r.why] || '서버가 답하지 못했어요. 잠시 뒤에 다시 해 주세요.');
export const deviceName = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? '아이폰' : /iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? '아이패드' : /Macintosh/.test(u) ? '맥' : /Android/.test(u) ? '안드로이드' : /Windows/.test(u) ? '윈도우 컴퓨터' : '다른 기기'; };
