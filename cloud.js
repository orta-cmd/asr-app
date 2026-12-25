/* THE LINK TO OUR SERVER: accounts and profiles that follow the player to any phone or computer.
   It's only on where the server is: this computer's test copy for now, and app.allstarreelz.com later. Anywhere else (the GitHub test link) the app keeps everything on the device, like before.
   store.js does the same for the clips, videos, photo and the reel itself. */
window.Cloud = (function () {
  'use strict';
  const on = location.host === 'localhost:4177' || location.host === 'app.allstarreelz.com', S = 'asr-sync', B = 'asr-base'; let A = null, timer = 0, busy = false, base = {}, sync = {}, invite = '';
  if (!on) return { on, reels: () => 0, pic: () => 0, push() {}, boot: async () => {}, has: () => false, get: async () => null, drop() {}, line: () => null };
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), plain = (v) => v && typeof v === 'object' && !Array.isArray(v), ids = (l) => Array.isArray(l) && l.every((q) => q && typeof q === 'object' && q.id);
  // The parent's link opens the app at #pjoin=CODE. Keep the code out of the address bar and the history.
  const m = /^#pjoin=([0-9a-f]{64})$/.exec(location.hash); if (m) { invite = m[1]; history.replaceState(null, '', '#pjoin'); }

  async function call(path, body, method) {
    let r; try { r = await fetch('/api/' + path, body === undefined ? { signal: AbortSignal.timeout(9000) } : { method: method || 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) }); } catch (e) { throw Object.assign(Error('net'), { e: 'net' }); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(j.e || 'server'), j, { e: j.e || 'server', code: r.status }); return j;
  }
  const WHY = { net: 'No connection. Try again in a moment.', slow: 'Too many tries. Wait an hour and try again.', code: 'That code isn’t right', old: 'That code ran out. Send a new one.', gone: 'That code ran out. Send a new one.', phone: 'Check your phone number', send: 'We couldn’t text that number. Check it and try again.', busy: 'We can’t send texts right now. Try again later.', paused: 'This account is paused. Write to us for help.', email: 'Check your email address', parent: 'Check your parent’s email address', birth: 'Check your birthday', name: 'Add your first name', age: 'You need to be 13 or older', player: 'That number belongs to a player account. Use your own number.' };
  const why = (e) => WHY[e && e.e] || 'Something went wrong. Try again.';

  // What gets saved here is the profile and messages. The photo, clips and videos go through store.js.
  function doc() { const P = A.state(), i = { ...P.mine.info }, a = P.acct || {}; delete i.photo; delete i.orig; return JSON.parse(JSON.stringify({ info: i, mail: P.mail.mine, acct: { tour: a.tour ? 1 : 0, set: a.set ? 1 : 0, code: a.code || '' }, vids: Math.max(P.vids.length, P.mine.done ? 1 : 0, base.vids || 0), pic: P.mine.info.photo || base.pic ? 1 : 0, made: P.made, extra: P.extra, won: P.won, joined: P.joined, bought: P.bought, shirts: P.shirts, seen: P.seen, notify: P.notify })); }
  // Changed on two devices? Each change is kept. If both changed the very same thing, this device wins.
  function merge(b, s, l) {
    if (same(l, b)) return s; if (same(s, b) || same(s, l)) return l;
    if (ids(s) && ids(l)) { const o = Array.isArray(b) ? b : [], f = (x, id) => x.find((q) => q.id === id); return l.filter((q) => f(s, q.id) || !f(o, q.id) || !same(q, f(o, q.id))).map((q) => (f(s, q.id) ? merge(f(o, q.id), f(s, q.id), q) : q)).concat(s.filter((q) => !f(l, q.id) && !f(o, q.id))); }
    if (plain(s) && plain(l)) { const o = plain(b) ? b : {}, r = {}; for (const k of new Set([...Object.keys(s), ...Object.keys(l)])) { const v = merge(o[k], s[k], l[k]); if (v !== undefined) r[k] = v; } return r; }
    return l;
  }
  const Files = window.Store(merge), soon = (p, ms) => Promise.race([p, new Promise((ok) => setTimeout(ok, ms))]), begin = () => { const a = A.state().acct; if (!a || !a.id || !a.in || a.view === 'parent') return; Files.recall(A.store, a.id); return soon(Files.start(), 6000); };   // don't hold up the app for a slow connection
  const mark = (d, rev, dirty) => { base = d; sync = { id: A.state().acct.id, rev, dirty: dirty ? 1 : 0 }; set(B, base); set(S, sync); };
  function person(r) { const P = A.state(), a = P.acct || {}, q = r.me; return { ...(a.id === q.id ? a : {}), id: q.id, name: q.name, email: q.email, phone: q.phone, offers: q.offers, parent: q.parent, adult: q.adult, pin: q.pin, pname: q.pname, nudge: q.nudge || (a.id === q.id ? a.nudge : '') || '', at: q.at, in: 1, view: '' }; }
  function fill(d) { const P = A.state(), i = P.mine.info; A.load({ mine: { ...P.mine, info: { ...d.info, photo: i.photo, orig: i.orig } }, mail: { ...P.mail, mine: d.mail || {} }, acct: { ...P.acct, ...(d.acct || {}) }, made: d.made, extra: d.extra, won: d.won, joined: d.joined, bought: d.bought, shirts: d.shirts, seen: d.seen, notify: d.notify }); }
  // Puts what the server sent into the app.
  function take(r) {
    const P = A.state();
    if (r.role === 'parent') { const k = r.kids[0]; if (!k) throw Object.assign(Error('kids'), { e: 'kids' }); const d = k.data; P.acct = { id: r.me.id, kid: k.id, name: k.name, email: k.email, phone: r.me.phone, parent: r.me.email, adult: 0, pin: 1, pname: r.me.name, at: k.at, in: 1, tour: 0, reels: d.vids || 0, pic: d.pic || 0, view: 'parent', nudge: '', from: '', code: '' }; A.load({ mine: { ...P.mine, info: d.info || {} }, mail: { ...P.mail, mine: d.mail || {} } }); sync = {}; base = {}; return; }
    const has = Object.keys(r.data).length > 0, p = person(r), was = get(S), dirty = was.id === r.me.id && was.dirty; P.acct = p; if (r.me.nudge) call('read', {}).catch(() => {});
    if (!has) { mark({}, r.rev, 1); return push(); }   // a new account keeps whatever was already made on this device
    if (dirty) { const d = merge(get(B), r.data, doc()); fill(d); mark(r.data, r.rev, 1); return push(); }
    base = r.data; fill(r.data); mark(r.data, r.rev, 0);
  }
  function push() { Files.push(); const a = A && A.state().acct; if (!a || !a.id || !a.in || a.view === 'parent' || sync.id !== a.id) return; if (!sync.dirty && same(doc(), base)) return; if (!sync.dirty) { sync.dirty = 1; set(S, sync); } clearTimeout(timer); timer = setTimeout(send, 1200); }
  async function send() {
    if (busy) return void (timer = setTimeout(send, 1200)); const a = A.state().acct; if (!a || !a.in || sync.id !== a.id) return; busy = true; const d = doc(), id = a.id;
    try { const r = await call('data', { rev: sync.rev, data: d }, 'PUT'); if (sync.id === id) { mark(d, r.rev, 0); push(); } } catch (e) {
      if (sync.id !== id) return; if (e.e === 'rev') { const n = merge(base, e.data, doc()); mark(e.data, e.rev, 1); fill(n); A.save(); timer = setTimeout(send, 300); } else if (e.code === 401 || e.e === 'paused') { A.state().acct.in = 0; A.save(); A.toast(e.e === 'paused' ? why(e) : 'Please log in again'); A.go('login'); } else if (e.e === 'big') A.toast('Your profile is too big to save online'); else timer = setTimeout(send, 20000);
    } finally { busy = false; }
  }
  addEventListener('online', () => A && push()); document.addEventListener('visibilitychange', () => { if (A && document.hidden && sync.dirty && !busy) { clearTimeout(timer); send(); } });

  // Another person's account on this device: anything not saved online yet would be lost, so ask first.
  const ten = (v) => String(v || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), nice = (v) => ten(v).replace(/^(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3');
  function guard(r, then) {
    const a = A.state().acct; if (!a || !a.id || a.id === r.me.id) return then(); if (a.kid) return A.clean().then(then);
    const s = A.sheet(`<h2>Switch accounts on this device?</h2><p class="sub">Everything saved to ${A.esc(a.email)} is safe online. Clips or videos here that didn’t finish saving will be erased.</p><button class="btn danger wide" id="g1">Erase and switch</button><button class="btn soft wide" id="g2">Cancel</button>`);
    A.$('#g2', s.el).onclick = () => { s.close(); call('out', {}).catch(() => {}); }; A.$('#g1', s.el).onclick = async () => { s.close(); await A.clean(); then(); };
  }
  function askCode(title, sub, again, enter, next) {
    const s = A.sheet(`<h2>${title}</h2><p class="sub">${sub} It works for 10 minutes.</p><form novalidate><div class="group"><label class="f"><span>Code</span><input id="cd" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" style="letter-spacing:.2em"></label></div>${location.hostname === 'localhost' ? '<p class="note"><a href="/_mail" target="_blank" class="lnk">Open the test inbox</a></p>' : ''}<button class="btn gold wide" style="margin-top:14px">Continue</button></form><button class="btn soft wide" id="ca">Send a new code</button>`);
    const i = A.$('#cd', s.el), b = A.$('form .btn', s.el), f = A.$('form', s.el); setTimeout(() => i.focus({ preventScroll: true }), 350); let wait = false;
    i.oninput = () => { i.value = i.value.replace(/\D/g, ''); if (i.value.length === 6) f.requestSubmit(); };
    f.onsubmit = async (e) => { e.preventDefault(); if (wait) return; if (i.value.length !== 6) return A.toast('Type the 6 digit code'); wait = b.disabled = true; try { const r = await enter(i.value); s.close(); next(r); } catch (x) { A.toast(why(x)); if (x.e === 'send' || x.e === 'busy') s.close(); else { i.value = ''; i.focus(); } } wait = b.disabled = false; };
    A.$('#ca', s.el).onclick = async (e) => { e.target.disabled = true; try { await again(); A.toast('New code sent'); } catch (x) { A.toast(why(x)); } setTimeout(() => (e.target.disabled = false), 5000); };
  }
  const finish = (r, done) => { if (r.role === 'parent' && !r.kids.length) { call('out', {}).catch(() => {}); return A.toast('Your player deleted their account'); } guard(r, async () => { take(r); A.save(); await begin(); done(r); }); };
  // Signing up takes two codes: one to the email, then one to the phone. Logging in only takes the text.
  async function login(phone, join, done) {
    const texts = () => call('start', { phone }), code = (c) => call('code', { phone, code: c }), end = (r) => finish(r, done), to = A.esc(nice(phone));
    try {
      if (!join) { await texts(); return askCode('Check your texts', `If ${to} has an account, a 6 digit code is on its way.`, texts, code, end); }
      const mail = () => call('start', { phone, join }); await mail();
      askCode('Check your email', `Step 1 of 2. We sent a 6 digit code to ${A.esc(join.email)}.`, mail, (c) => call('email', { email: join.email, phone, code: c }), () => askCode('Now check your texts', `Step 2 of 2. We texted a 6 digit code to ${to}.`, texts, code, end));
    } catch (x) { A.toast(why(x)); }
  }
  return {
    // A parent, or a device still loading, may not have the videos and photo yet. These say they exist, so no screen asks for them again.
    reels: () => { const a = A && A.state().acct; return (a && a.view === 'parent' ? a.reels : base.vids) || 0; }, pic: () => { const a = A && A.state().acct; return a && a.view === 'parent' ? a.pic : 0; },
    on, push, has: Files.has, get: Files.get, drop: Files.drop, line: Files.line, press: Files.press, why, login, get invite() { return invite; },
    async boot(a) {
      A = a; sync = get(S); base = get(B); const P = A.state(), q = P.acct; if (!q || !q.id || !q.in || invite) return;
      Files.recall(A.store, q.id); try { take(await call('me')); await begin(); } catch (e) { if (e.code === 401 || e.e === 'paused' || e.e === 'kids') { P.acct.in = 0; if (e.e === 'paused') setTimeout(() => A.toast(why(e)), 800); } /* no signal: carry on with what's on this device, and try again soon */ else if (e.e === 'net') Files.start(); }
    },
    ten, nice, peek: () => call('parent', { token: invite }),
    claim: async (name, phone, done) => { const go = (code) => call('parent', { token: invite, name, phone, ...(code ? { code } : {}) }); try { await go(); askCode('Check your texts', `We texted a 6 digit code to ${A.esc(nice(phone))}.`, () => go(), go, (r) => finish(r, () => { invite = ''; done(); })); } catch (x) { A.toast(x.e === 'old' ? 'This link ran out. Ask your player to send a new one.' : why(x)); } },
    nudge: (t) => call('nudge', { kid: A.state().acct.kid, t }), resend: () => call('invite', {}), offers: (on) => call('offers', { on }),
    async out() { clearTimeout(timer); if (sync.dirty) await send(); clearTimeout(timer); await Files.flush(); Files.stop(); await call('out', {}).catch(() => {}); },
    async erase() { clearTimeout(timer); await call('delete', {}); Files.forget(); sync = {}; }, forget() { Files.forget(); sync = {}; base = {}; try { localStorage.removeItem(S); localStorage.removeItem(B); } catch (e) { /* storage blocked */ } }
  };
})();
