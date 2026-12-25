// 로그인한 기기에서만 잠긴 내용을 풀어서 보여 줌. 열쇠가 없으면 로그인 화면(껍데기)만 나감
importScripts('pack.js');
const ROOT = new URL('./', location).pathname, SHELL = ['index.html', 'shell.js', 'pack.js', 'api.js', 'config.js', 'shell.css', 'gate.js', 'door.js', 'door.css', 'manifest.webmanifest', 'f/b.woff2', 'f/g.woff2', 'i/180.png', 'i/192.png', 'i/tile.webp', ...['wall', 'edge', 'sign', 'bed', 'locks', 'lockb', 'k_white', 'k_red', 'k_teal', 'k_orange', 'k_sky', 'k_lime'].map(n => `i/${n}.webp`)];
let M = null, film = null;
const load = async () => ({ key: await Pack.get('meta', 'key'), cur: await Pack.get('meta', 'cur') });
addEventListener('install', e => e.waitUntil((async () => { for (const p of SHELL) { const r = await fetch(p, { cache: 'reload' }); if (r.ok) await Pack.put('file', 'shell:' + p, { t: r.headers.get('content-type'), b: await r.arrayBuffer() }); } await skipWaiting(); })()));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(ROOT)) return; const p = decodeURIComponent(u.pathname.slice(ROOT.length)); if (p.startsWith('p/') || p === 'pack.json' || p === 'sw.js') return; e.respondWith(serve(e, p)); });
async function serve(e, p) {
  const nav = e.request.mode === 'navigate'; if (nav || !M) { if (nav) await Pack.promote().catch(() => { }); M = await load(); } if (p === '' || p.endsWith('/')) p += 'index.html'; const f = M.key && M.cur?.files[p]; if (f) try { return await content(e.request, f, M.key); } catch (x) { if (!nav) return new Response('', { status: 504 }); }
  return shell(e.request, nav ? 'index.html' : p);
}
async function content(q, [name, type, size, group], key) {
  let b; if (film?.name === name) b = film.b; else { b = await Pack.unlock(await Pack.bytes(name), key); if (/film$/.test(group || '')) film = { name, b }; } const H = { 'content-type': type, 'cache-control': 'no-cache', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' }, r = /^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range') || '');
  if (r && (r[1] || r[2])) { const n = b.byteLength, s = r[1] ? +r[1] : Math.max(0, n - +r[2]), t = r[1] && r[2] ? Math.min(+r[2], n - 1) : n - 1; if (s >= n) return new Response('', { status: 416, headers: { 'content-range': `bytes */${n}` } }); return new Response(b.slice(s, t + 1), { status: 206, headers: { ...H, 'content-range': `bytes ${s}-${t}/${n}`, 'content-length': String(t - s + 1) } }); }
  return new Response(b, { headers: { ...H, 'content-length': String(b.byteLength) } });
}
async function shell(q, p) {
  const kept = async () => { const f = await Pack.get('file', 'shell:' + p); return f ? new Response(f.b, { headers: { 'content-type': f.t || '' } }) : null; };
  if (/^(i\/|door\.)/.test(p)) { const k = await kept(); if (k) { fetch(p, { cache: 'no-cache' }).then(async r => { if (r.ok) await Pack.put('file', 'shell:' + p, { t: r.headers.get('content-type'), b: await r.arrayBuffer() }); }).catch(() => { }); return k; } }      // 문 그림은 기기에 있는 것을 먼저 내보내고 뒤에서 새것으로 바꿈
  if (SHELL.includes(p)) { const c = new AbortController(), t = setTimeout(() => c.abort(), 4000); try { const r = await fetch(p, { cache: 'no-cache', signal: c.signal }); if (r.ok) { const b = await r.arrayBuffer(), y = r.headers.get('content-type'); await Pack.put('file', 'shell:' + p, { t: y, b }); return new Response(b, { headers: { 'content-type': y || '' } }); } } catch { } finally { clearTimeout(t); } return await kept() || new Response('', { status: 504 }); }
  return fetch(q).catch(() => new Response('', { status: 504 }));
}
