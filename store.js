/* SAVES CLIPS, FINISHED VIDEOS AND THE REEL TO THE PLAYER'S ACCOUNT, so a reel started on a phone can be finished on a computer.
   Works in the background. Files go up in pieces and carry on where they stopped. cloud.js starts and stops it.
   merge comes from cloud.js: when two devices changed the reel, both changes are kept. */
window.Store = function (merge) {
  'use strict';
  const L = 'asr-files', CHUNK = 16777216, MOST = 1e9; let A = null, who = '', live = false, files = {}, revs = {}, base = {}, drops = [], skip = {}, going = {}, work = null, more = false, now = null, hold = '', full = false, off = false, stuck = false, okData = false, seen = 0, t1 = 0, t2 = 0, t3 = 0, chain = Promise.resolve();
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), cell = () => !okData && !!navigator.connection && navigator.connection.type === 'cellular';
  // The same thing always comes out as the same text, whatever order it was built in.
  const sort = (v) => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => [k, sort(v[k])])) : v), text = (v) => JSON.stringify(sort(v));
  const note = () => { try { localStorage.setItem(L, JSON.stringify({ who, files, drops })); } catch (e) { /* storage blocked */ } };
  async function hit(path, o, ms) {
    let r; try { r = await fetch('/api/' + path, { ...(o || {}), signal: AbortSignal.timeout(ms || 15000) }); } catch (e) { off = true; paint(); throw Object.assign(Error('net'), { e: 'net' }); }
    off = false; if (!r.ok) { const j = await r.json().catch(() => ({})); if (r.status === 401) live = false; throw Object.assign(Error(j.e || 'server'), { e: j.e || 'server', code: r.status }); } return r;
  }
  const ask = (path, b) => hit(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json()), send = (path, blob, ms) => hit(path, { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: blob }, ms);
  const pack = async (s) => (window.CompressionStream ? new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob() : new Blob([s])), open = async (b) => { const h = new Uint8Array(await b.slice(0, 2).arrayBuffer()); return h[0] === 31 && h[1] === 139 ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text() : b.text(); };   // older phones can't squeeze it, so it goes up plain

  /* ---------- the reel itself: order, cuts, tracking, marker, music, photo ---------- */
  async function one(k) {
    for (let n = 0; n < 4 && live; n++) {
      let b = base[k] || (base[k] = (await A.db.get('sync-' + k)) || { rev: 0, s: '' }); if (b.who !== who || (b.rev && !revs[k])) b = base[k] = { rev: 0, s: '', who };
      if ((revs[k] || 0) !== b.rev) {
        if (A.busy()) return later(6000); const r = await hit('save?k=' + k, {}, 60000), rev = +r.headers.get('x-rev'), b1 = await r.blob(); let s; try { s = JSON.parse(await open(b1)); } catch (e) { revs[k] = rev; base[k] = { rev, s: '', who }; continue; } /* a damaged save is replaced by this device's copy */ if (!live) return; if (A.busy()) return later(6000);
        const m = merge(b.s ? JSON.parse(b.s) : A.blank(k), s, JSON.parse(text(A.pack(k)))), same = text(m) === text(s); await A.fill(k, m); revs[k] = rev; base[k] = { rev, s: same ? text(A.pack(k)) : text(s), who }; await A.db.put('sync-' + k, base[k]); A.redraw(); continue;
      }
      const s = text(A.pack(k)); if (s === (b.s || text(A.blank(k)))) return;
      try { const j = await (await send(`save?k=${k}&rev=${b.rev}`, await pack(s), 60000)).json(); revs[k] = j.rev; base[k] = { rev: j.rev, s, who }; await A.db.put('sync-' + k, base[k]); } catch (e) { if (e.e !== 'rev') throw e; await list(); }
    }
  }
  const later = (ms) => { clearTimeout(t1); t1 = setTimeout(sync, ms); };
  function sync() { clearTimeout(t1); return (chain = chain.then(async () => { if (!live || !seen) return; try { await one('reel'); await one('pics'); } catch (e) { if (live) later(e.e === 'net' ? 15000 : 60000); } })); }
  async function list() { const r = await (await hit('files')).json(); files = {}; r.files.forEach((f) => { if (!drops.includes(f.id)) files[f.id] = { ok: f.ok, at: f.at, size: f.size }; }); revs = r.saves; seen = Date.now(); note(); return r; }
  async function refresh() {
    if (!live) return; try { await list(); } catch (e) { clearTimeout(t2); if (live) t2 = setTimeout(refresh, 15000); return; }
    await sync(); if (!live) return; await A.marks(); const ids = A.ids(); Object.keys(files).forEach((id) => { if (files[id].ok && !ids.includes(id) && Date.now() - files[id].at > 6048e5) drop(id); });   // a week with no reel using it: tidy it away
    A.redraw(); run(); clearTimeout(t2); if (A.away()) t2 = setTimeout(refresh, 20000);   // their other device is still saving something
  }

  /* ---------- the files ---------- */
  const todo = () => A.wanted().filter((q) => !(files[q.id] && files[q.id].ok) && !skip[q.id]), gone = () => A.missing().filter((id) => files[id] && files[id].ok && !skip['d' + id]);
  function run() { if (work) more = true; else if (live) work = go().catch((e) => { if (live && e.e !== 'stop') { clearTimeout(t3); t3 = setTimeout(run, e.e === 'net' ? 10000 : 60000); stuck = e.e !== 'net'; } }).finally(() => { work = null; now = null; paint(); if (more) { more = false; if (!hold) run(); } }); return work; }
  const halt = async () => { while (live && !hold && A.making()) await wait(1000); if (!live || hold || cell()) throw Object.assign(Error('stop'), { e: 'stop' }); };   // making a video needs the whole phone
  async function go() {
    stuck = false; while (drops.length && live) { const id = drops[0]; await ask('files/gone', { id }); drops = drops.filter((q) => q !== id); note(); }
    if (cell() || hold) return;
    for (const id of gone()) { await halt(); now = { down: 1, n: 0 }; paint(); try { if (!(await get(id))) skip['d' + id] = 1; } catch (e) { if (e.e === 'net') throw e; skip['d' + id] = 1; } A.redraw(1); }
    for (;;) { const q = todo()[0]; if (!q || full) return; await halt(); await up(q); }
  }
  async function up(q, again) {
    now = { id: q.id, n: 0 }; paint(); const b = await A.blob(q.id); if (!b || b.size > MOST) { skip[q.id] = b ? 'big' : 'none'; return; } let s;
    try { s = await ask('files/start', { id: q.id, kind: q.kind, size: b.size, type: b.type }); } catch (e) { if (e.e === 'full') { full = true; return; } if (e.e === 'big' || e.e === 'file') { skip[q.id] = 'big'; return; } throw e; }
    if (!s.done) {
      const all = Math.ceil(b.size / s.part), left = Array.from({ length: all }, (_, i) => i + 1).filter((n) => !s.have.includes(n)); let done = all - left.length, bad = null; now = { id: q.id, n: done / all }; paint();
      const lane = async () => { while (left.length && !bad) { try { await halt(); if (!A.ids().includes(q.id)) throw Object.assign(Error('cut'), { e: 'cut' }); } catch (e) { bad = e; return; } const n = left.shift(); if (!n) return; for (let i = 0; ; i++) try { await send(`files/part?id=${q.id}&n=${n}`, b.slice((n - 1) * s.part, n * s.part, 'application/octet-stream'), 180000); break; } catch (e) { if (i > 1 || (e.code && e.code < 500)) { bad = e; return; } await wait(1500 * (i + 1)); } done++; now = { id: q.id, n: done / all }; paint(); } };
      await Promise.all([lane(), lane()]); if (bad) { if (bad.e === 'cut') return void drop(q.id); if (bad.e === 'gone' && !again) return up(q, 1); throw bad; }
      try { await ask('files/finish', { id: q.id }); } catch (e) { if ((e.e === 'gone' || e.e === 'parts') && !again) return up(q, 1); throw e; }
    }
    files[q.id] = { ok: 1, at: Date.now(), size: b.size }; note(); if (!A.ids().includes(q.id)) drop(q.id); paint();
  }
  // Brings a file back from the account, in pieces, and keeps a copy on this device. Asking twice for the same one waits for the first.
  function get(id, tell) {
    const f = files[id]; if (!f || !f.ok) return Promise.resolve(null); const g = going[id] || (going[id] = { say: [], n: 0 }); if (tell) { g.say.push(tell); tell(g.n); } if (g.p) return g.p;
    return (g.p = (async () => {
      const bits = []; let at = 0, type = 'video/mp4', size = f.size; while (at < size) {
        let r, b; for (let i = 0; ; i++) try { r = await hit('files/get?id=' + id, { headers: { range: `bytes=${at}-${Math.min(size, at + CHUNK) - 1}` } }, 180000); b = await r.blob(); break; } catch (e) { if (e.code === 404) { delete files[id]; note(); A.marks(); return null; } if (i > 1 || !live) throw e.e ? e : Object.assign(Error('net'), { e: 'net' }); await wait(1500 * (i + 1)); }
        type = r.headers.get('content-type') || type; if (!b.size) throw Object.assign(Error('net'), { e: 'net' }); bits.push(b); at += b.size; g.n = at / size; g.say.forEach((s) => s(g.n)); if (now && now.down) { now.n = g.n; paint(); }
      }
      const all = new Blob(bits, { type }); if (A.ids().includes(id)) await A.keep(id, all); return all;
    })().finally(() => delete going[id]));
  }
  function drop(id) { delete files[id]; if (live && !drops.includes(id)) drops.push(id); note(); if (live) run(); }

  /* ---------- the one line that says how it's going ---------- */
  function line() {
    if (!live) return null; const all = A.wanted(), up1 = todo().length, dn = gone().length, n = all.length - up1; if (!all.length && !dn && !A.away()) return null;
    if (dn) return cell() ? { t: 'Waiting for Wi-Fi to get your clips', b: 'Use data', k: 'data' } : off ? { t: 'No connection. We’ll keep trying.' } : { t: `Getting ${dn} clip${dn > 1 ? 's' : ''} from your account`, n: now ? now.n : 0 };
    if (up1) return full ? { t: 'Your account is full, so new clips stay on this device', bad: 1 } : cell() ? { t: 'Waiting for Wi-Fi to save your clips', b: 'Use data', k: 'data' } : hold ? { t: 'Saving is paused', b: 'Resume', k: 'go' } : off || stuck ? { t: 'Can’t save right now. We’ll keep trying.' } : { t: `Saving ${Math.min(n + 1, all.length)} of ${all.length}. Keep the app open.`, n: now ? now.n : 0, b: 'Pause', k: 'stop' };
    if (Object.values(skip).includes('big')) return { t: 'One video is too big to save, so it stays on this device', bad: 1 }; return all.length && !Object.values(skip).includes('none') ? { t: 'Saved to your account. Finish on any device.', ok: 1 } : null;
  }
  const paint = () => A && A.line(line());
  const press = (k) => { if (k === 'data') okData = true; hold = k === 'stop' ? 'you' : ''; paint(); if (!hold) run(); };

  addEventListener('online', () => { off = false; if (live) refresh(); }); document.addEventListener('visibilitychange', () => { if (!live) return; if (document.hidden) sync(); else if (Date.now() - seen > 15000) refresh(); }); addEventListener('focus', () => { if (live && Date.now() - seen > 15000) refresh(); });
  if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', () => { if (live) { paint(); run(); } });
  return {
    // What was saved last time, so the app knows it even with no signal.
    recall(a, id) { A = a; let o = {}; try { o = JSON.parse(localStorage.getItem(L)) || {}; } catch (e) { /* fresh */ } who = id; files = o.who === id && o.files ? o.files : {}; drops = o.who === id && Array.isArray(o.drops) ? o.drops : []; base = {}; revs = {}; skip = {}; seen = 0; full = false; hold = ''; },
    start() { live = true; return refresh(); }, stop() { live = false; clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); paint(); }, async flush() { if (live) await Promise.race([sync(), wait(6000)]); },
    push() { if (!live) return; clearTimeout(t1); t1 = setTimeout(sync, 3000); clearTimeout(t3); t3 = setTimeout(run, 800); }, forget() { live = false; files = {}; revs = {}; base = {}; drops = []; who = ''; try { localStorage.removeItem(L); } catch (e) { /* storage blocked */ } },
    has: (id) => !!(files[id] && files[id].ok), get, drop, line, press
  };
};