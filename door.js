// 앱이 잘 켜지는지 지켜보는 것. 첫 화면(index.html, 게임)의 맨 앞에서 불리고, 기지가 열리면 body에 ok가 붙음(game.js)
{
  const root = document.documentElement;
  // 앱이 다 열리기 전에 꺼지고 다시 켜지기를 되풀이하는지 셈. 세 번째에는 앱을 안 부르고, 새 판이 있으면 받은 뒤 사람이 누르기를 기다림
  const OPEN = 'sci-open', count = () => { try { const c = JSON.parse(sessionStorage.getItem(OPEN) || 'null'); return c && Date.now() - c.t < 3e5 ? c.n : 0; } catch { return 0; } }, note = n => { try { n ? sessionStorage.setItem(OPEN, JSON.stringify({ n, t: Date.now() })) : sessionStorage.removeItem(OPEN); } catch { } };
  const trail = t => { try { const L = JSON.parse(localStorage.getItem('sci-log') || '[]'); L.push(new Date().toTimeString().slice(0, 8) + ' ' + t); localStorage.setItem('sci-log', JSON.stringify(L.slice(-14))); } catch { } }, well = () => { note(0); try { sessionStorage.removeItem('sci-back'); } catch { } };
  const times = count(), held = times >= 2; note(held ? 0 : times + 1); trail(held ? '앱 꺼짐 세 번' : '앱 켬 ' + times); if (times) try { localStorage.setItem('sci-lite', Date.now()); } catch { }      // 켜지다 꺼진 적이 있는 기기는 가볍게(sci-lite) 엶
  addEventListener('error', e => { if (e.message) trail('오류 ' + String(e.message).slice(0, 50)); }); addEventListener('unhandledrejection', e => trail('오류 ' + String(e.reason?.message || e.reason).slice(0, 50)));
  if (held) {
    window.stop?.(); const el = (t, css, text) => { const e = document.createElement(t); e.style.cssText = css; if (text) e.textContent = text; return e; }, b = document.body || root.appendChild(document.createElement('body')); b.textContent = '';
    const box = el('div', 'position:fixed;inset:0;z-index:9;display:grid;place-content:center;justify-items:center;gap:16px;padding:28px;text-align:center;background:#2b2c31;color:#fffaf0;font:600 17px/1.6 "Gothic A1",sans-serif'), h = el('h1', 'margin:0;font-size:26px;line-height:1.3', '앱이 여는 도중에 자꾸 꺼졌어요'), p = el('p', 'margin:0;max-width:30em', '아이들 기록과 비밀번호는 그대로 있어요. 새로 고친 판이 있는지 보고 있어요.'), go = el('button', 'font:inherit;font-size:19px;padding:12px 30px;border:0;border-radius:12px;background:#ffc800;color:#1d1c1a', '다시 열기');
    go.type = 'button'; go.onclick = () => location.replace('./'); let L = []; try { L = JSON.parse(localStorage.getItem('sci-log') || '[]').slice(-7); } catch { } const log = el('p', 'margin:0;font-size:13px;opacity:.75;white-space:pre-line', L.join('\n')); box.append(h, p, go, log); b.append(box);
    const s = document.createElement('script'); s.src = 'pack.js'; s.onload = async () => { try { const n = await self.Pack.fetchNew(); p.textContent = '아이들 기록과 비밀번호는 그대로 있어요. ' + (n ? '새로 고친 판을 받았으니 다시 열어 주세요.' : '다른 앱과 창을 닫은 뒤 다시 열어 주세요. 그래도 꺼지면 Claude에게 알려 주세요.'); } catch { p.textContent = '아이들 기록과 비밀번호는 그대로 있어요. 인터넷을 확인하고 다시 열어 주세요.'; } }; (document.head || root).append(s);
  } else { addEventListener('pagehide', () => { if (document.body?.classList.contains('ok')) { trail('나감'); well(); } }); setTimeout(() => { trail('45초 켜져 있음'); well(); }, 45000); }
}
