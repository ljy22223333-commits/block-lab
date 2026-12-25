// 잠긴 묶음 다루기. 화면과 뒤에서 일하는 sw.js가 함께 씀. 파일은 잠긴 채로 기기에 두고, 쓸 때만 품
self.Pack = (() => {
  let D; const open = () => D ||= new Promise((ok, no) => { const r = indexedDB.open('sci-app', 1); r.onupgradeneeded = () => { r.result.createObjectStore('meta'); r.result.createObjectStore('file'); }; r.onsuccess = () => { r.result.onclose = () => { D = null; }; ok(r.result); }; r.onerror = () => { D = null; no(r.error); }; });
  const run = async (s, mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(s, mode), q = f(t.objectStore(s)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
  const get = (s, k) => run(s, 'readonly', o => o.get(k)), put = (s, k, v) => run(s, 'readwrite', o => o.put(v, k)), del = (s, k) => run(s, 'readwrite', o => o.delete(k)), keys = s => run(s, 'readonly', o => o.getAllKeys());
  const unlock = async (buf, key) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12) }, key, new Uint8Array(buf, 12));
  async function bytes(name) { let b = await get('file', name); if (b) return b; const r = await fetch('p/' + name + '.bin'); if (!r.ok) throw new Error('download ' + r.status); b = await r.arrayBuffer(); await put('file', name, b).catch(() => { }); return b; }
  const setKey = async hex => put('meta', 'key', await crypto.subtle.importKey('raw', Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)), 'AES-GCM', false, ['decrypt']));
  // 새 판이 있으면 바탕 파일을 모두 받아 두고 next에 적음. 받는 도중에 끊기면 다음에 이어 받음
  async function fetchNew(step) {
    const key = await get('meta', 'key'); if (!key) return null; const r = await fetch('pack.json', { cache: 'no-store' }); if (!r.ok) throw new Error('pack ' + r.status); const p = await r.json(), cur = await get('meta', 'cur'), nx = await get('meta', 'next'); if (cur?.index === p.index) { if (nx) await del('meta', 'next'); return null; } if (nx?.index === p.index) return nx;
    const files = JSON.parse(new TextDecoder().decode(await unlock(await (await fetch('p/' + p.index + '.bin')).arrayBuffer(), key))), old = new Set(await keys('file')), used = new Set(Object.values(cur?.files || {}).filter(f => f[3] && f[3] !== 'film' && old.has(f[0])).map(f => f[3])), L = [...new Map(Object.values(files).filter(f => !f[3] || used.has(f[3])).map(f => [f[0], f[2]]))], all = L.reduce((s, f) => s + f[1], 0); let done = 0, i = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (i < L.length) { const [n, z] = L[i++]; await bytes(n); done += z; step?.(done / all); } })); const have = new Set(await keys('file')); if (!L.every(f => have.has(f[0]))) throw new Error('storage'); const m = { v: p.v, d: p.d, index: p.index, files }; await put('meta', 'next', m); return m;
  }
  async function promote() { const n = await get('meta', 'next'); if (!n) return get('meta', 'cur'); await put('meta', 'cur', n); await del('meta', 'next'); const keep = new Set(Object.values(n.files).map(f => f[0])); for (const k of await keys('file')) if (!keep.has(k) && !/^(shell|v):/.test(k)) await del('file', k); return n; }
  // 나중에 받아도 되는 것: 작품 묶음을 먼저, 영상은 맨 나중. 이미 받아 둔 작품은 새 판에서도 바탕과 함께 받음
  async function extra() { const c = await get('meta', 'cur'); if (!c) return; const film = f => f[3] === 'film'; for (const f of Object.values(c.files).filter(f => f[3]).sort((a, b) => film(a) - film(b))) await bytes(f[0]); }
  // 작품 하나를 통째로 받아 둠. 다 있으면 바로 끝남
  async function part(group, step) { const c = await get('meta', 'cur'), have = new Set(await keys('file')), L = Object.values(c?.files || {}).filter(f => f[3] === group && !have.has(f[0])), all = L.reduce((s, f) => s + f[2], 0); let i = 0, done = 0; if (L.length) step?.(0); await Promise.all([0, 1, 2, 3].map(async () => { while (i < L.length) { const f = L[i++]; await bytes(f[0]); done += f[2]; step?.(done / all); } })); return L.length; }
  return { get, put, del, keys, unlock, bytes, setKey, fetchNew, promote, extra, part, lock: async () => { await del('meta', 'key'); for (const k of await keys('file')) if (String(k).startsWith('v:')) await del('file', k); } };
})();
