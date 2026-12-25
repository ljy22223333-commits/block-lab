// 앱을 켤 때의 문. 앱 첫 화면(index.html)의 맨 앞에서 불리고, 화면이 준비되면(body에 ok) 문이 올라감. 창을 연 뒤 첫 번째에만 나옴
{
  const root = document.documentElement, KEY = 'door'; let seen = false; try { seen = !!sessionStorage.getItem(KEY); } catch { }
  if (!seen && location.hash !== '#works') {
    root.classList.add('shut'); const set = (k, v) => root.style.setProperty(k, v.toFixed(2) + 'px');
    // 값은 gate.js의 닫힌 모습, gate_splash.py의 시작 그림과 같아야 함
    const size = () => { const W = innerWidth, H = innerHeight, p = Math.max(30, Math.min(54, Math.max(W, H) / 26)), s = Math.min(W / 17.2, 52, H * .5 / 4.7708); set('--dp', p); set('--dx', (W / 2) % (16 * p)); set('--de', W / 2 - 2 * p); set('--dw', 17.6 * s); set('--dl', W / 2 - 8.8 * s); set('--dt', H * .42 - 4.7708 * s / 2); }; size(); addEventListener('resize', size);
    const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let done = false;
    const end = () => { removeEventListener('resize', size); root.classList.remove('shut', 'lift', 'rise'); document.getElementById('door')?.remove(); };
    const lift = () => { if (done) return; done = true; try { sessionStorage.setItem(KEY, '1'); } catch { } setTimeout(() => { root.classList.add('lift'); setTimeout(() => root.classList.add('rise'), still ? 0 : 330); setTimeout(end, still ? 200 : 1000); }, still ? 0 : Math.max(60, 360 - (performance.now() - t0))); };      // 너무 빨리 열려도 문이 한 번은 보이게
    const begin = () => {
      const wait = document.getElementById('wait'), said = document.querySelector('#door p'), first = wait?.textContent || '', look = () => { if (document.body.classList.contains('ok')) return lift(); const t = wait?.textContent || ''; if (said && t !== first) { said.textContent = t; said.hidden = false; } };
      new MutationObserver(look).observe(document.body, { attributes: true, attributeFilter: ['class'] }); if (wait) new MutationObserver(look).observe(wait, { childList: true, characterData: true, subtree: true }); look(); setTimeout(() => { if (!done && said) { said.textContent ||= first; said.hidden = false; } }, 2500);
    }; document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', begin) : begin();
  }
}
