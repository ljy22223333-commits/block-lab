// 잠긴 묶음 다루기. 화면과 뒤에서 일하는 sw.js가 함께 씀. 파일은 잠긴 채로 기기에 두고, 쓸 때만 품
self.Pack = (() => {
  // 사파리는 오래 쉬고 나면 저장소와 이어진 줄이 끊긴 채로 남을 수 있음: 안 되면 줄을 새로 잇고 한 번 더 해 봄
  let D; const late = (p, ms, name) => new Promise((ok, no) => { const t = setTimeout(() => no(Object.assign(new Error(name), { name })), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
  const open = () => D ||= late(new Promise((ok, no) => { const r = indexedDB.open('sci-app', 1); r.onupgradeneeded = () => { r.result.createObjectStore('meta'); r.result.createObjectStore('file'); }; r.onsuccess = () => { const d = r.result; d.onclose = () => { D = null; }; ok(d); }; r.onerror = () => no(r.error); }), 10000, 'StoreOpen').catch(e => { D = null; throw e; });
  const once = async (s, mode, f) => { const d = await open(); return late(new Promise((ok, no) => { const t = d.transaction(s, mode), q = f(t.objectStore(s)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || q?.error || new Error('store')); }), 30000, 'StoreWait'); };
  const run = async (s, mode, f) => { try { return await once(s, mode, f); } catch (e) { if (e?.name === 'QuotaExceededError') throw e; const d = D; D = null; d?.then(d => d.close()).catch(() => { }); return once(s, mode, f); } };
  const get = (s, k) => run(s, 'readonly', o => o.get(k)), put = (s, k, v) => run(s, 'readwrite', o => o.put(v, k)), del = (s, k) => run(s, 'readwrite', o => o.delete(k)), keys = s => run(s, 'readonly', o => o.getAllKeys());
  const unlock = async (buf, key) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12) }, key, new Uint8Array(buf, 12));
  const down = async (name, cache) => { const r = await fetch('p/' + name + '.bin', cache ? { cache } : undefined); if (!r.ok) throw new Error('download ' + r.status); return r.arrayBuffer(); };
  async function bytes(name, cache) { let b = await get('file', name); if (b) return b; b = await down(name, cache); await put('file', name, b).catch(() => { }); return b; }
  // 풀어서 줌. 기기에 둔 것이 깨져 안 풀리면 그 조각만 버리고 새로 받음
  async function plain(name, key) { const b = await bytes(name); try { return await unlock(b, key); } catch { await del('file', name).catch(() => { }); return unlock(await bytes(name, 'reload'), key); } }
  // 여는 열쇠. 사파리는 CryptoKey를 넣어 두면 뒤에서 일하는 쪽(sw.js)에서 빈 값으로 읽힐 수 있어서(12-26 실제로 겪음), 글자 그대로의 바이트를 raw에 두고 쓸 때마다 열쇠로 바꿈. 옛 key는 raw가 없을 때만 씀
  // 뒤에서 일하는 쪽에 한마디 건네고 들었다는 답을 기다림. 답이 없어도 2초면 넘어감
  const tell = m => new Promise(ok => { const c = self.navigator?.serviceWorker?.controller; if (!c?.postMessage) return ok(); const h = new MessageChannel(); h.port1.onmessage = () => { h.port1.close(); ok(); }; setTimeout(ok, 2000); c.postMessage(m, [h.port2]); });
  let hold = null; const make = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const raw = async () => hold || await get('meta', 'raw') || null, theKey = async () => { const b = await raw(); return b ? make(b) : await get('meta', 'key') || null; };
  const setKey = async hex => { const b = Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)); hold = b; await put('meta', 'raw', b).catch(e => console.error(e)); await make(b).then(k => put('meta', 'key', k)).catch(() => { }); }, take = b => { hold = b; };
  // 새 판이 있으면 바탕 파일을 모두 받아 두고 next에 적음. 받는 도중에 끊기면 다음에 이어 받음
  // fix: 판이 같아도 목록부터 다시 받고, 기기에 둔 바탕 조각이 정말 풀리는지 하나씩 보아 안 풀리는 것만 새로 받음
  async function fetchNew(step, fix) {
    const key = await theKey(); if (!key) return null; const r = await fetch('pack.json', { cache: 'no-store' }); if (!r.ok) throw new Error('pack ' + r.status); const p = await r.json(), cur = await get('meta', 'cur'), nx = await get('meta', 'next');
    if (!fix) { if (cur?.index === p.index) { if (nx) await del('meta', 'next'); return null; } if (nx?.index === p.index) return nx; }
    const files = JSON.parse(new TextDecoder().decode(await unlock(await down(p.index, fix ? 'reload' : 'default'), key))), old = new Set(await keys('file')), used = new Set(Object.values(cur?.files || nx?.files || {}).filter(f => f[3] && !film(f) && old.has(f[0])).map(f => f[3])), L = [...new Map(Object.values(files).filter(f => !f[3] || used.has(f[3])).map(f => [f[0], f[2]]))], all = L.reduce((s, f) => s + f[1], 0); let done = 0, i = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (i < L.length) { const [n, z] = L[i++]; if (fix || !old.has(n)) await plain(n, key); done += z; step?.(done / all); } })); const have = new Set(await keys('file')); if (!L.every(f => have.has(f[0]))) throw new Error('storage'); const m = { v: p.v, d: p.d, index: p.index, files }; await put('meta', 'next', m); return m;
  }
  // 받아 둔 판으로 갈아 끼움. 적는 일과 치우는 일은 저마다 한 번에 해서, 도중에 끊겨도 반만 바뀌지 않음
  async function promote() { const n = await get('meta', 'next'); if (!n) return get('meta', 'cur'); await run('meta', 'readwrite', o => { o.put(n, 'cur'); return o.delete('next'); }); try { const keep = new Set(Object.values(n.files).map(f => f[0])), gone = (await keys('file')).filter(k => !keep.has(k) && !/^(shell|v):/.test(k)); if (gone.length) await run('file', 'readwrite', o => { for (const k of gone) o.delete(k); }); } catch { } return n; }
  // 나중에 받아도 되는 것. 틈날 때(extra): 표지, 한 번이라도 연 작품에서 빠진 것, 로켓 영상과 연 작품의 영상. 안 연 작품은 받지 않음
  const film = f => /film$/.test(f[3] || ''), base = f => f[3].split('~')[0];
  async function pull(L, step) { const all = L.reduce((s, f) => s + f[2], 0); let i = 0, done = 0; if (L.length) step?.(0); await Promise.all([0, 1, 2, 3].map(async () => { while (i < L.length) { const f = L[i++]; await bytes(f[0]); done += f[2]; step?.(done / all); } })); return L.length; }
  const lacks = async test => { const c = await get('meta', 'cur'), have = new Set(await keys('file')); return Object.values(c?.files || {}).filter(f => f[3] && !have.has(f[0]) && test(f, have, c)); };
  async function extra() { const c = await get('meta', 'cur'); if (!c) return; const have = new Set(await keys('file')), used = new Set(Object.values(c.files).filter(f => f[3] && !film(f) && have.has(f[0])).map(f => f[3])); for (const f of (await lacks(f => f[3] === 'film' || f[3] === 'cover' || used.has(f[3]) || film(f) && used.has(base(f)))).sort((a, b) => film(a) - film(b))) await bytes(f[0]); }
  // 작품 하나를 통째로 받아 둠(groups: 묶음 이름들). 다 있으면 바로 끝남
  async function part(groups, step) { const g = new Set([].concat(groups)); return pull(await lacks(f => g.has(f[3])), step); }
  // 모든 작품. size: 이 기기가 쓰는 그림('~s' 폰, '~l' 큰 화면). left는 남은 크기만 셈
  const mine = size => f => !/~[sl]$/.test(f[3]) || f[3].endsWith(size), whole = async (size, step) => pull((await lacks(mine(size))).sort((a, b) => film(a) - film(b)), step), left = async size => (await lacks(mine(size))).reduce((s, f) => s + f[2], 0);
  return { get, put, del, keys, unlock, bytes, plain, setKey, raw, theKey, take, tell, fetchNew, promote, extra, part, whole, left, lock: async () => { hold = null; await tell({ bye: 1 }); await del('meta', 'raw'); await del('meta', 'key'); for (const k of await keys('file')) if (String(k).startsWith('v:')) await del('file', k); } };
})();
