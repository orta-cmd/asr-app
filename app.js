(function () {
  'use strict';
  const G = Graphics, E = Engine, PRICE = window.PAY.reel.price, X = window.EXPERT, MAX_CLIP = 60, MAX_CLIPS = 30, MAX_REEL = 300 /* 5 minutes, title slide and outro included */;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clock = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const PATHS = { cal: 'M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4', cut: 'M6.500 9a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM6.500 20a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM8.600 7.900L20 17M8.600 16.100L20 7', bell: 'M6 17v-6a6 6 0 0112 0v6l1.500 1.500h-15zM10 21h4', note: 'M9 18V5.500l10-2V16M9 18a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM19 16a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0z', shot: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 9.500h8M8 14.500h5', home: 'M4 11l8-7 8 7v9h-5.500v-5.500h-5V20H4z', filter: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', down: 'M6 9.500l6 6 6-6', mail: 'M3 6h18v12H3zM3.500 6.500L12 13l8.500-6.500', chat: 'M4 5h16v11H10l-5 4v-4H4z', spark: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z', up: 'M12 19V5M6 11l6-6 6 6', cloud: 'M7 18.500a4.500 4.500 0 01-.6-8.960 6 6 0 0111.500 1.560A3.800 3.800 0 0117.500 18.500z', film: 'M4 5h16v14H4zM8 5v14M16 5v14', zoom: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4M11 8v6M8 11h6', near: 'M12 3v9M8 8.500l4 4 4-4M6 20c.6-2.600 2.800-4 6-4s5.400 1.400 6 4', bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', target: 'M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v5M12 17v5M2 12h5M17 12h5', back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', undo: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 010 11h-3', plus: 'M12 5v14M5 12h14', check: 'M5 12.500l4.500 4.500L19 7.500', more: 'M5 12h.01M12 12h.01M19 12h.01', next: 'M9 5l7 7-7 7', play: 'M8 5.500v13l10.500-6.500z', pause: 'M8.500 6v12M15.500 6v12', warn: 'M12 4l9 16H3zM12 10v4M12 17v.01', person: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20c.8-4 3.800-6 7.500-6s6.700 2 7.500 6' };
  // A stat is a real number: digits, one dot for things like 0.85, four characters at most.
  const statNum = (v) => { const p = String(v).replace(/[^0-9.]/g, '').split('.'); return (p.length > 1 ? p[0] + '.' + p.slice(1).join('') : p[0]).slice(0, 4); };
  const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"${n === 'play' ? ' fill="currentColor"' : ''}/></svg>`;

  /* ---------- saved state ---------- */
  const blankInfo = () => ({ first: '', last: '', position: '', year: '', gpa: '', showGpa: false, also: [], college: '', team: '', stats: [{ n: '', l: 'Goals' }, { n: '', l: 'Assists' }], color: '#d6ac4e', coach: '', contact: '', photo: '', orig: '', cut: false, pz: 100, px: 0, py: 0, showSpots: false, form: '4-3-3', spots: [] });
  const blank = () => ({ clips: [], marker: { kind: 'arrow', color: '#e3222b', size: 100 }, info: blankInfo(), paid: false });
  const KEY = 'asr-reel-1';
  const blankHire = () => ({ name: '', position: '', year: '', spot: '', link: '', linkN: '', email: '', notes: '', files: [], pic: '', team: '', colors: '', height: '', weight: '', foot: '', stats: [{ n: '', l: '' }], honors: '', gpa: '', showGpa: false, contact: '', coach: '', coachContact: '', college: '', useClips: true, ok: false, sent: 0 });
  const blankMail = () => ({ from: '', all: false, pick: [], why: {}, body: null, link: '', sent: [], chat: [], pro: null, plan: null, goal: null, games: null, noGames: false });
  let P = { mine: blank(), sample: null, hire: blankHire(), mail: { mine: blankMail(), sample: blankMail() }, acct: null, vids: [], made: [], extra: 0, won: 0, joined: 0, bought: 0, bg: null, shirts: [], seen: 0, notify: null }, cur = 'sample';
  const R = () => P[cur];
  // Trim points, in seconds of the original file. Older saved clips have none, so they play in full.
  const IN = (c) => c.in || 0, OUT = (c) => c.out || c.dur, LEN = (c) => OUT(c) - IN(c);
  const tracked = (c) => { if (!c.track) return false; const k = c.track.keys, both = Math.min(k[k.length - 1][0], OUT(c)) - Math.max(k[0][0], IN(c)); return both > Math.min(0.4, LEN(c) * 0.3); };
  const GONE = 'Add this file again to bring it back', AWAY = 'Still saving on your other device', LOST = 'File not found. Add it again.';
  let saveT, last = '', fullTold = false, noteT;
  function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); }
  const label = () => (cur === 'sample' ? 'Sample reel' : 'Your reel');
  function saved(ok) { const n = $('#sv8'); if (!n) return; clearTimeout(noteT); n.textContent = ok ? 'Saved' : 'Not saved'; n.classList.toggle('bad', !ok); if (ok) noteT = setTimeout(() => { const q = $('#sv8'); if (q) q.textContent = label(); }, 1800); }
  // Every change lands here within a quarter second. If the small store is full or blocked, the big one takes over.
  let wiped = false, stale = false;
  // Open in two tabs? The one saved last wins, and the other one catches up when they come back to it, so old work never writes over new.
  const making = () => !!$('.veil.on .ring'), fresh1 = () => { if (stale && !making() && !document.hidden) location.reload(); };
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { stale = true; if (document.hasFocus()) fresh1(); } }); addEventListener('focus', fresh1); document.addEventListener('visibilitychange', fresh1);
  // Deleting an account erases everything the app keeps on this device: details, clips, videos and messages.
  const cleanAll = async () => { await DB.run('readwrite', (s) => s.clear()).catch(() => {}); Object.assign(P, { mine: blank(), hire: blankHire(), acct: null, vids: [], made: [], extra: 0, won: 0, joined: 0, bought: 0, bg: null, shirts: [], seen: 0, notify: null }); P.mail.mine = blankMail(); here.clear(); Object.keys(urls).forEach((k) => delete urls[k]); if (window.Cloud.forget) window.Cloud.forget(); };
  const EXTRA = () => { ['asr-call', 'asr-adv', 'asr-adv-set', 'asr-rev'].forEach((k) => localStorage.removeItem(k)); sessionStorage.removeItem('asr-call-draft'); };
  async function wipe() { wiped = true; clearTimeout(saveT); await DB.run('readwrite', (s) => s.clear()).catch(() => {}); try { localStorage.removeItem(KEY); localStorage.removeItem('asr-from'); if (window.Cloud.on) window.Cloud.forget(); localStorage.removeItem('asr-team'); EXTRA(); } catch (e) { /* storage blocked */ } location.hash = ''; location.reload(); }
  function saveNow() {
    if (wiped || stale) return; clearTimeout(saveT); const s = JSON.stringify({ P, cur }); if (s === last) return; const first = !last; last = s;
    try { localStorage.setItem(KEY, s); if (saveNow.big) { saveNow.big = false; DB.del('state'); } if (!first) saved(true); window.Cloud.push(); } catch (e) {
      saveNow.big = true; DB.put('state', s).then((ok) => { saved(ok); if (ok) return; last = ''; if (!fullTold) { fullTold = true; toast('This browser won’t save your work. Keep this page open until you export.'); } });
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  addEventListener('pagehide', saveNow);

  const here = new Set();   // the files that are on this device
  const DB = {
    open: () => DB.p || (DB.p = new Promise((ok, no) => { const r = indexedDB.open('asr-reel', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => { const d = r.result; d.onclose = () => (DB.p = null); d.onversionchange = () => { d.close(); DB.p = null; }; ok(d); }; r.onerror = () => { DB.p = null; no(r.error); }; r.onblocked = () => { DB.p = null; no(Error('blocked')); }; setTimeout(() => { no(Error('slow')); }, 5000); /* some phones never answer, and the app has to open anyway */ }).catch((e) => { DB.p = null; throw e; })),
    // Phones sometimes drop the connection in the background, so a failed start gets one fresh try. A write only counts once it is really on disk.
    once: (mode, fn) => DB.open().then((d) => new Promise((ok, no) => { const t = d.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q.result); t.onabort = t.onerror = () => no(t.error || q.error || Error('storage')); })),
    run: (mode, fn) => DB.once(mode, fn).catch((e) => { if (e && e.name !== 'InvalidStateError') throw e; DB.p = null; return DB.once(mode, fn); }),
    put: (k, v) => DB.run('readwrite', (s) => s.put(v, k)).then(() => { here.add(k); return true; }, () => false), get: (k) => DB.run('readonly', (s) => s.get(k)).catch(() => null), del: (k) => { here.delete(k); return DB.run('readwrite', (s) => s.delete(k)).catch(() => {}); }
  };
  const urls = {};
  function fileUrl(c) {
    if (urls[c.id]) return urls[c.id];
    const get = c.sample ? fetch('samples/' + c.sample + '.mp4').then((r) => { if (!r.ok) throw Error('missing'); return r.blob(); }) : DB.get(c.id).then((b) => { if (b || !window.Cloud.has(c.id)) return b; if (!making()) toast('Getting this clip from your account'); return window.Cloud.get(c.id); });
    return (urls[c.id] = get.then((b) => { if (!b) throw Error('missing'); return URL.createObjectURL(b.type ? b : new Blob([b], { type: 'video/mp4' })); }).catch((e) => { delete urls[c.id]; throw e; }));
  }

  /* ---------- video helpers ---------- */
  function mkVideo() { const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; return v; }
  const once = (v, ev, ms) => new Promise((ok, no) => { const t = setTimeout(() => end(() => (v.readyState >= 2 ? ok() : no(Error('slow')))), ms || 9000); const f = () => end(ok), b = () => end(() => no(Error('This video can’t be read here'))); function end(fn) { clearTimeout(t); v.removeEventListener(ev, f); v.removeEventListener('error', b); fn(); } v.addEventListener(ev, f); v.addEventListener('error', b); });
  async function seek(v, t) { t = Math.min(Math.max(0.001, t), Math.max(0.001, (v.duration || 1) - 0.02)); if (Math.abs(v.currentTime - t) < 0.004 && v.readyState >= 2) return; const w = once(v, 'seeked', 4000); v.currentTime = t; await w; }
  async function load(v, src, t) {
    const w = once(v, 'loadedmetadata', 20000); v.src = src; v.load(); await w;
    // Some recorders leave the length out of the file. Jumping to the far end makes the browser work it out.
    if (v.duration === Infinity) { const d = once(v, 'seeked', 8000); v.currentTime = 1e7; await d.catch(() => {}); }
    await seek(v, t || 0.001);
  }
  function drop(v) { v.pause(); v.removeAttribute('src'); v.load(); }
  function fit(cv, max) { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5), k = Math.min(d, (max || 1600) / Math.max(1, r.width)), w = Math.round(r.width * k), h = Math.round(r.height * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return { w: r.width, h: r.height, k }; }
  async function poster(v, at) { await seek(v, at); const c = document.createElement('canvas'); c.width = 480; c.height = 270; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 480, 270); const f = Math.max(480 / v.videoWidth, 270 / v.videoHeight); for (let i = 0; i < 4; i++) { x.drawImage(v, 240 - (v.videoWidth * f) / 2, 135 - (v.videoHeight * f) / 2, v.videoWidth * f, v.videoHeight * f); const d = x.getImageData(0, 0, 480, 270).data; let lit = false; for (let k = 0; k < d.length && !lit; k += 388) lit = d[k] + d[k + 1] + d[k + 2] > 40; if (lit) break; await new Promise((r) => setTimeout(r, 150)); } return c.toDataURL('image/jpeg', 0.72); }

  /* ---------- sample reel ---------- */
  async function makeSample() {
    const raw = await fetch('samples/tracks.json').then((r) => r.json());
    const list = [['pitt', 'Slide tackle', 0.06, 7.667], ['lasalle', 'Second slide tackle', 0.075, 4.733], ['dayton', 'First touch', 0.075, 6.733], ['wvu', 'Good read', 0.05, 5.267]];
    const s = blank();
    s.clips = list.map(([k, name, h, dur]) => ({ id: 's-' + k, sample: k, name, dur, aspect: 16 / 9, h, status: 'ready', track: k === 'wvu' ? null : E.process(raw[k].map((p) => ({ t: p[0] / 30, x: p[1], y: p[2] })), { aspect: 16 / 9, h }) }));
    s.clips.forEach((c) => { if (c.track) c.track.weak = []; });
    s.info = { first: 'Jordan', last: 'Reyes', position: 'Center back', year: '2027', gpa: '3.8', showGpa: false, team: 'Riverside United U17', stats: [{ n: '26', l: 'Starts' }, { n: '41', l: 'Tackles won' }, { n: '4', l: 'Goals' }], color: '#d6ac4e', showSpots: true, form: '4-3-3', spots: ['LCB', 'RCB', 'CDM', 'RB'], coach: 'Sam Whitfield', contact: 'sam@riversideunited.example', photo: '' };
    return s;
  }
  async function needPosters() {
    for (const c of R().clips) {
      if (c.poster || c.status !== 'ready') continue;
      const v = mkVideo();
      try { await load(v, await fileUrl(c), 0.1); if (!c.sample) { c.dur = v.duration; c.aspect = v.videoWidth / v.videoHeight; } c.poster = await poster(v, IN(c) + LEN(c) * 0.4); } catch (e) { c.status = 'bad'; c.why = LOST; if (!c.sample) marks(); }
      drop(v); save(); if (['clips', 'home', 'track', 'studio'].includes(screen)) paintPosters();
    }
  }
  function paintPosters() { $$('[data-poster]').forEach((n) => { const c = R().clips.find((q) => q.id === n.dataset.poster) || (P.sample && P.sample.clips.find((q) => q.id === n.dataset.poster)); if (c && c.poster && !n.querySelector('img')) { const i = new Image(); i.alt = ''; i.src = c.poster; n.prepend(i); const s = n.querySelector('.spin'); if (s) s.remove(); } }); }

  /* ---------- small UI pieces ---------- */
  const SHEETS = new Set(), forget = (id, stay) => { if (!stay) window.Cloud.drop(id); DB.del(id); const u = urls[id]; delete urls[id]; if (u) u.then((s) => URL.revokeObjectURL(s), () => {}); };
  let toastT, toastAt = 0; function toast(m) { const n = $('#toast'); toastAt = Date.now(); if (!m) { clearTimeout(toastT); return n.classList.remove('on'); } n.textContent = m; n.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove('on'), 3200); }
  let same9 = null;   // two taps on something slow would open the same box twice
  function sheet(html, opt) {
    if (same9 && same9.html === html && Date.now() - same9.at < 700 && SHEETS.has(same9.me.close)) return same9.me;
    opt = opt || {}; const v = document.createElement('div'), from = document.activeElement; v.className = 'veil';
    v.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" tabindex="-1"><div class="grab"></div>${html}</div>`;
    $('#over').append(v); const s = $('.sheet', v); s.offsetHeight; v.classList.add('on'); s.focus({ preventScroll: true });
    let open = true; const born = performance.now();
    v.addEventListener('click', (e) => { if (e.isTrusted && e.detail && performance.now() - born < 450) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);   // the second half of a double tap can't close it or press what just appeared
    const close = () => { if (!open) return; open = false; SHEETS.delete(close); v.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, true); v.classList.remove('on'); s.style.transform = ''; document.removeEventListener('keydown', key); setTimeout(() => v.remove(), calm.matches ? 0 : 460); if (from && from.isConnected) from.focus({ preventScroll: true }); if (opt.onClose) opt.onClose(); };
    const key = (e) => { if (e.key === 'Escape' && !opt.lock) close(); if (e.key === 'Tab') { const f = $$('button:not([disabled]),input,a[href]', s); if (!f.length) return e.preventDefault(); const a = f[0], b = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || document.activeElement === s)) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); } } };
    document.addEventListener('keydown', key); SHEETS.add(close);
    v.addEventListener('click', (e) => { if (e.target === v && !opt.lock) close(); });
    const g = $('.grab', v); let y0 = null, t0;
    g.addEventListener('pointerdown', (e) => { if (opt.lock || e.pointerType === 'touch') return; y0 = e.clientY; t0 = e.timeStamp; g.setPointerCapture(e.pointerId); s.style.transition = 'none'; });
    g.addEventListener('pointermove', (e) => { if (y0 != null) s.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
    const up = (e) => { if (y0 == null) return; const d = e.clientY - y0, sp = d / Math.max(1, e.timeStamp - t0); y0 = null; s.style.transition = ''; if (d > 120 || sp > 0.6) close(); else s.style.transform = ''; };
    g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    // Swipe down anywhere on it to close it. If the list is scrolled down, the first swipe scrolls it back up. The page behind never moves.
    s.addEventListener('scroll', () => s.classList.toggle('sc', s.scrollTop > 6), { passive: true });
    let d = null; const inner = (n) => { for (; n && n !== s; n = n.parentElement) if (n.scrollTop > 0) return true; return s.scrollTop > 0; };
    v.addEventListener('touchstart', (e) => { d = null; if (e.touches.length > 1) return; const t = e.touches[0]; d = { x: t.clientX, y: t.clientY, t: e.timeStamp, out: !s.contains(e.target), hold: !!e.target.closest('input[type=range],canvas') || (!e.target.closest('.grab') && inner(e.target)), go: 0 }; }, { passive: true });
    v.addEventListener('touchmove', (e) => {
      if (!d) return; const t = e.touches[0], dx = t.clientX - d.x, dy = t.clientY - d.y; if (d.out) { if (e.cancelable) e.preventDefault(); if (dy > 40 && !opt.lock) { d = null; close(); } return; }
      if (!d.go) { if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return; if (Math.abs(dx) > Math.abs(dy)) { d = null; return; } if (d.hold || dy < 0) { if (s.scrollHeight <= s.clientHeight + 1 && !e.target.closest('textarea') && e.cancelable) e.preventDefault(); if (d.hold || s.scrollHeight > s.clientHeight + 1) d = null; return; } d.go = 1; s.style.transition = 'none'; }
      if (e.cancelable) e.preventDefault(); d.dy = Math.max(0, dy); s.style.transform = `translateY(${opt.lock ? Math.min(24, d.dy / 5) : d.dy}px)`;
    }, { passive: false });
    const let1 = (e) => { const q = d; d = null; if (!q || !q.go) return; s.style.transition = ''; const sp = (q.dy || 0) / Math.max(1, e.timeStamp - q.t); if (!opt.lock && e.type === 'touchend' && (q.dy > 90 || (q.dy > 24 && sp > 0.35))) close(); else s.style.transform = ''; };
    v.addEventListener('touchend', let1); v.addEventListener('touchcancel', let1);
    v.addEventListener('mousedown', (e) => { if (e.detail > 1 && performance.now() - born < 450) e.preventDefault(); }, true);
    same9 = { html, at: Date.now(), me: { el: s, close } }; return same9.me;
  }
  const segHtml = (items, on, label) => `<div class="seg" role="group" aria-label="${label}"><i style="width:calc((100% - 6px)/${items.length});transform:translateX(${items.findIndex((q) => q[0] === on) * 100}%)"></i>${items.map((q) => `<button data-v="${q[0]}" aria-pressed="${q[0] === on}">${q[1]}</button>`).join('')}</div>`;
  function segOn(root, fn) { const b = $$('button', root); b.forEach((n, i) => n.addEventListener('click', () => { b.forEach((m) => m.setAttribute('aria-pressed', m === n)); $('i', root).style.transform = `translateX(${i * 100}%)`; fn(n.dataset.v); })); }
  const range = (n) => n.style.setProperty('--p', ((n.value - n.min) / (n.max - n.min)) * 100 + '%');

  /* ---------- moving between screens ---------- */
  const STEPS = [['clips', 'Clips'], ['track', 'Track'], ['marker', 'Marker'], ['edit', 'Edit'], ['details', 'Details'], ['export', 'Export']];
  const SIDE = { review: 'Video review', ctalk: 'Messages', feedback: 'Video review', mtalk: 'Messages', gtalk: 'Messages', alogin: 'Advisor login', clients: 'Your players', client: 'Player', myadvisor: 'Your advisor', advisor: 'Talk to a player', book: 'Book a call', expert: 'Hire an expert', hire: 'Your order', coaches: 'Email coaches', letter: 'Write', inbox: 'Advice', thread: 'Conversation', chat: 'Recruiting advice', profile: 'Player profile', games: 'Your games', majors: 'Schools for you', setup: 'Setting up', join: 'Create your account', login: 'Log in', pjoin: 'Parent login', account: 'Account', parent: 'Progress', pthread: 'Conversation', videos: 'My videos', flyer: 'Showcase flyer', invite: 'Invite friends', help: 'Help', studio: 'Edit', notes: 'Notifications', privacy: 'Privacy', terms: 'Terms' }, UP = { review: 'client', ctalk: 'client', feedback: 'myadvisor', mtalk: 'myadvisor', gtalk: 'parent', alogin: 'login', clients: 'alogin', client: 'clients', myadvisor: 'account', notes: 'home', privacy: 'account', terms: 'account', flyer: 'account', invite: 'account', help: 'account', videos: 'studio', join: 'home', login: 'home', account: 'home', parent: 'account', pthread: 'parent', hire: 'expert', advisor: 'inbox', book: 'advisor', letter: 'coaches', inbox: 'home', thread: 'inbox', chat: 'inbox', profile: 'coaches', games: 'profile', majors: 'coaches', setup: 'home' }; let backTo = 'home';   // pages outside the six steps
  let screen = '', leave = [], team = null, ask = null; const signed = () => !!(P.acct && P.acct.in);
  let going = false, navAt = 0, tapAt = [0, 0]; const go = (s) => { if (location.hash === '#' + s) show(s); else { going = true; location.hash = s; } };
  // The second half of a double tap can't press whatever lands in the same spot on the next page, or leave the page highlighted.
  document.addEventListener('click', (e) => { if (!e.isTrusted || !e.detail) return; const same = Math.hypot(e.clientX - tapAt[0], e.clientY - tapAt[1]) < 40; tapAt = [e.clientX, e.clientY]; if (same && performance.now() - navAt < 500) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('mousedown', (e) => { if (e.detail > 1 && !e.target.closest('input, textarea, p, [contenteditable]')) e.preventDefault(); });
  // If a page ever breaks, they see a way back instead of an empty screen. Their work is already saved.
  function show(name) {
    try { open1(name); } catch (e) {
      console.error(e); leave.forEach((f) => { try { f(); } catch (x) { /* already gone */ } }); leave = [];
      $('#view').innerHTML = '<div class="screen slim"><div class="head"><h1>That didn’t open</h1><p class="sub">Your work is saved. Try it again, or go back to Home.</p></div><div class="panel" style="gap:12px"><button class="btn gold wide" id="rt9">Try again</button><button class="btn soft wide" id="hm9">Go to Home</button></div></div>';
      $('#rt9').onclick = () => location.reload(); $('#hm9').onclick = () => { if (screen === 'home') { location.hash = 'help'; } else go('home'); };
    }
  }
  function open1(name) {
    if (!Object.prototype.hasOwnProperty.call(screens, name)) name = 'home';
    if (name === 'studio') cur = 'mine';
    let side = SIDE[name]; if (!side && !STEPS.some((s) => s[0] === name)) name = 'home';
    if (name !== 'home' && !side && R().paid) name = 'export';   // a paid reel is final
    if (signed() && P.acct.view === 'parent') name = ['privacy', 'terms', 'help', 'pthread', 'gtalk'].includes(name) ? name : 'parent';   // parents see progress and can read messages, nothing else
    else if (!signed() && (['account', 'myadvisor', 'mtalk', 'gtalk', 'parent', 'pthread', 'invite', 'notes', 'studio', 'videos'].includes(name) || (P.acct && cur === 'mine' && STEPS.some((s) => s[0] === name)) || (cur === 'mine' && ['coaches', 'letter', 'inbox', 'thread', 'chat', 'profile', 'games', 'majors', 'setup', 'flyer'].includes(name)))) name = P.acct ? 'login' : 'join';
    if (Date.now() - toastAt > 400) toast('');   // an old message never covers the next page. One that goes with this page stays
    document.body.classList.remove('typing');
    const dash = name === 'home' && signed();
    side = SIDE[name]; leave.splice(0).forEach((f) => { try { f(); } catch (e) { console.error(e); } }); const prev = screen; screen = name; if (prev && prev !== name || ['book', 'home'].includes(name)) navAt = performance.now(); { const q = getSelection(); if (q && !q.isCollapsed) q.removeAllRanges(); } document.body.classList.add('lux', 'look-gold'); document.body.classList.toggle('bench', !side && name !== 'home'); document.body.dataset.at = name; if (side && prev && !SIDE[prev]) backTo = prev;
    const bar = $('#bar'), i = STEPS.findIndex((s) => s[0] === name);
    bar.className = name === 'home' && !dash ? 'clear' : '';
    if (side || dash) {
      bar.innerHTML = `<div class="bar side">${TABS.some((t) => t[0] === name) || (name === 'parent' && P.acct.view === 'parent') ? (dash ? `<button class="round" id="bl" aria-label="Notifications${team.unread() ? ', ' + team.unread() + ' new' : ''}">${ic('bell')}${team.unread() ? '<i></i>' : ''}</button>` : name === 'parent' ? '<span></span>' : `<button class="text" id="bk">${ic('back')}${name === 'studio' ? 'Home' : 'Back'}</button>`) : `<button class="text" id="bk">${ic('back')}Back</button>`}${name === 'hire' ? `<b>${side}</b>` : `<b id="ttl8"><img src="mark.png" alt="${side || 'Home'}"></b>`}${signed() && cur === 'mine' && TABS.some((t) => t[0] === name) || dash ? `<button class="round" id="ac" aria-label="Your account">${myPic()}</button>` : name === 'join' || name === 'login' ? `<button class="tag1 on" id="sw">${name === 'join' ? 'Log in' : 'Sign up'}</button>` : '<span></span>'}</div>`; if ($('#sw', bar)) $('#sw', bar).onclick = () => go(name === 'join' ? 'login' : 'join'); if ($('#ac', bar)) $('#ac', bar).onclick = () => go('account'); if ($('#bl', bar)) $('#bl', bar).onclick = () => go('notes');
      if ($('#bk', bar)) $('#bk', bar).onclick = () => TABS.some((t) => t[0] === name) ? (name !== 'studio' && prev && prev !== name ? history.back() : go('home')) : go(['help', 'privacy', 'terms'].includes(name) && !signed() ? 'home' : UP[name] || backTo);
    } else if (name === 'home' || prev === 'home' || !$('.steps')) {
      bar.innerHTML = `<div class="bar${name === 'home' ? '' : ' ed'}">${name === 'home' ? '<button class="logo tap" aria-label="All Star Reelz home"><img src="mark.png" alt=""></button>' : `<button class="logo text" id="bk2">${ic('back')}Home</button>`}${name === 'home' ? '<span></span><span class="who"><button class="tag1" id="lg">Log in</button><button class="tag1 on" id="su">Sign up</button></span>' : `<nav class="steps" aria-label="Steps"><i></i>${STEPS.map((s) => `<button data-s="${s[0]}">${s[1]}</button>`).join('')}</nav><span id="sv8">${label()}</span>`}</div>`;
      $('.logo', bar).onclick = () => go('home'); if ($('#lg', bar)) $('#lg', bar).onclick = () => go('login'); if ($('#su', bar)) $('#su', bar).onclick = () => go('join'); $$('.steps button', bar).forEach((b) => (b.onclick = () => go(b.dataset.s)));
    }
    $$('.steps button', bar).forEach((b) => (b.dataset.s === name ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    $$('.steps button', bar).forEach((b) => (b.disabled = !!R().paid && b.dataset.s !== 'export'));
    const pill = $('.steps i', bar); if (pill) pill.style.transform = `translateX(${i * 100}%)`;
    const v = $('#view'); v.innerHTML = ''; scrollTo(0, 0); tabs(name); team.bg(!!side && signed() && cur === 'mine' || dash); screens[name](v); if (ask) ask.place(screen); v.focus({ preventScroll: true });
    save();
  }
  // The four places people come back to, always one tap away. Hidden while writing, replying or working on a clip.
  // Their own photo in the top right corner once they add one.
  const myPic = () => { const p = P.mine.info.photo; return p ? `<img src="${esc(p)}" alt="">` : ic('person'); };
  const TABS = [['home', 'Home', 'home'], ['studio', 'Edit', 'cut'], ['coaches', 'Coaches', 'mail'], ['inbox', 'Advice', 'chat'], ['profile', 'Profile', 'person']];
  // On a phone these sit in a bar at the bottom. On a computer they're a menu down the left side that's always there, with the rest of the app under it.
  const HOLDS = { myadvisor: 'inbox', feedback: 'inbox', mtalk: 'inbox', videos: 'studio', letter: 'coaches', majors: 'coaches', thread: 'inbox', chat: 'inbox', advisor: 'inbox', book: 'inbox', games: 'profile', clips: 'studio', track: 'studio', marker: 'studio', edit: 'studio', details: 'studio', export: 'studio' };
  function rail(name, on) {
    let n = $('#rail'); if (!n) { n = document.createElement('aside'); n.id = 'rail'; n.setAttribute('aria-label', 'More'); document.body.append(n); }
    document.body.classList.toggle('rail', on); n.hidden = !on; if (!on) return; const u = team.unread(), a = P.acct, item = (k, i, t, more) => `<button data-r="${k}" ${k === name ? 'aria-current="page"' : ''} title="${t}">${i}<span>${t}</span>${more || ''}</button>`;
    n.innerHTML = `<button class="rlogo" data-r="home" aria-label="Home"><img src="mark.png" alt="All Star Reelz"></button><div>${item('notes', ic('bell'), 'Notifications', u ? `<em aria-label="${u} new">${u}</em>` : '')}${item('ask', '<i class="rpic q">?</i>', 'Get help')}${item('account', `<i class="rpic">${myPic()}</i>`, esc(team.first() || 'Account'))}</div>`;
    $$('[data-r]', n).forEach((b) => (b.onclick = () => (b.dataset.r === 'ask' ? ask && ask.open() : go(b.dataset.r))));
  }
  function tabs(name) {
    let n = $('#tabs'); if (!n) { n = document.createElement('nav'); n.id = 'tabs'; n.setAttribute('aria-label', 'Main'); document.body.append(n); }
    const on = TABS.some((t) => t[0] === name) && (signed() || name !== 'home'), who = name === 'home' ? 'mine' : cur, fresh = P.mail[who].sent.filter((q) => q.fresh).length, side = signed() && P.acct.view !== 'parent' && !['alogin', 'clients', 'client', 'review', 'ctalk'].includes(name); n.hidden = !on && !side; document.body.classList.toggle('tabbed', on); rail(name, side);
    if (on || side) { const here = on ? name : HOLDS[name], at = Math.max(0, TABS.findIndex((t) => t[0] === here)), from = tabs.at == null ? at : tabs.at; tabs.at = at; n.innerHTML = `<i style="transform:translateX(${from * 100}%)"></i>` + TABS.map((t) => `<button data-t="${t[0]}" ${t[0] === here ? 'aria-current="page"' : ''} title="${t[1]}">${ic(t[2])}<span>${t[1]}</span>${t[0] === 'inbox' && fresh ? `<em aria-label="${fresh} new">${fresh}</em>` : ''}</button>`).join(''); $$('button', n).forEach((b) => (b.onclick = () => { if (name === 'home' || !on) cur = 'mine'; go(b.dataset.t); })); void n.offsetWidth; $('i', n).style.transform = `translateX(${at * 100}%)`; }
  }
  const ready = () => R().clips.filter((c) => c.status === 'ready');
  const reelLen = () => G.INTRO + G.OUTRO + (G.spotsOf(R().info).length ? G.SPOTS : 0) + ready().reduce((t, c) => t + LEN(c), 0), over = () => Math.max(0, Math.ceil(reelLen() - MAX_REEL));
  const todo = () => ready().filter((c) => !tracked(c));
  let editId = ''; const edit = (c) => { editId = c.id; go('edit'); };
  function loop(fn) { let on = true, last = 0; const f = (n) => { if (!on) return; const dt = Math.min(0.1, (n - (last || n)) / 1000); last = n; fn(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); const stop = () => (on = false); leave.push(stop); return stop; }

  // One clip on a loop with the marker drawn on top.
  function loopClip(cv, c, paint) {
    const v = mkVideo(); v.loop = true; let alive = true;
    leave.push(() => { alive = false; drop(v); });
    fileUrl(c).then((u) => load(v, u, calm.matches ? IN(c) + LEN(c) * 0.5 : IN(c))).then(() => { if (alive && !calm.matches) return v.play(); }).catch(() => {});
    loop(() => { if (v.readyState < 2) return; if (!calm.matches && !v.seeking && (v.currentTime > OUT(c) - 0.03 || v.currentTime < IN(c) - 0.1)) v.currentTime = IN(c); const s = fit(cv); paint(cv.getContext('2d'), cv.width, cv.height, v, s); });
    return v;
  }

  const screens = {};
  /* ---------- home ---------- */
  screens.home = (root) => {
    if (signed()) return team.home(root);
    const m = P.mine, n = m.clips.length, s = P.sample;
    root.innerHTML = `<section class="hero"><canvas aria-hidden="true"></canvas><div class="in enter"><h1>Your game.<br>Your reel.</h1><p>Make your highlight reel, then get it in front of college coaches. Building is free. It’s $${PRICE} when you’re ready to export.</p><div class="row"><button class="btn gold" id="new">Create your account</button><button class="btn soft" id="sam">Try the sample</button></div></div></section>
    <section class="screen" style="padding-bottom:60px"><button class="card hire lead" id="cm"><div class="av">${ic('mail')}</div><div class="txt"><h2>Get in front of coaches</h2><span class="sub">Email college coaches, each one about their own team, from your own email.</span></div>${ic('next')}</button>${window.quoteHtml(esc)}<div class="cards"><button class="card" id="c1"><div class="pic" data-poster="${s.clips[0].id}"></div><div class="txt"><h2>Sample reel</h2><span class="sub">4 clips, 3 already tracked. The last one is yours to try.</span></div></button>
    <button class="card" id="c2"><div class="pic" ${n ? `data-poster="${m.clips[0].id}"` : ''}>${n ? '' : ic('plus')}</div><div class="txt"><h2>${n ? 'Your reel' : 'New reel'}</h2><span class="sub">${n ? `${n} clip${n > 1 ? 's' : ''}, ${m.clips.filter(tracked).length} tracked` : 'Start with clips from your phone or computer.'}</span></div></button></div>
    <button class="card hire" id="hx">${face()}<div class="txt"><h2>Don’t want to make it yourself?</h2><span class="sub">Hire an expert. ${esc(X.first)} makes the reel for you for ${usd}.</span></div>${ic('next')}</button></section>`; $('#hx').onclick = () => go('expert'); $('#cm').onclick = () => { cur = 'mine'; go(P.mail[cur].sent.length ? 'inbox' : 'coaches'); };
    const open = (k) => { cur = k; $('#bar').innerHTML = ''; go('clips'); };
    $('#new').onclick = () => go(P.acct ? 'login' : 'join'); $('#c2').onclick = () => open('mine'); $('#sam').onclick = $('#c1').onclick = () => open('sample');
    const c = s.clips[0], cv = $('.hero canvas'); let cx = null;
    loopClip(cv, c, (x, W, H, v) => {
      const f = Math.max(W / v.videoWidth, H / v.videoHeight) * (W < H ? 1.12 : 1.16), w = v.videoWidth * f, h = v.videoHeight * f, p = E.at(c.track, v.currentTime, c.dur) || { x: 0.5, y: 0.5 };
      const want = { x: E.clamp(p.x, W / w / 2, 1 - W / w / 2), y: E.clamp(p.y + 0.06, H / h / 2, 1 - H / h / 2) };
      if (!cx || v.currentTime < 0.08) cx = want; else { cx.x += (want.x - cx.x) * 0.05; cx.y += (want.y - cx.y) * 0.05; }
      const ox = W / 2 - cx.x * w, oy = H / 2 - cx.y * h; x.drawImage(v, ox, oy, w, h);
      x.save(); x.translate(ox, oy); G.marker(x, w, h, p.keys === undefined && p.a ? p : null, { kind: 'arrow', color: '#e3222b', size: 100 }, c.track.h); x.restore();
    });
    const keep = cur; cur = 'sample'; needPosters().then(() => {}); cur = keep; paintPosters(); if (n) needPosters();
  };

  // A step with nothing in it yet. Shows a finished reel, so the page is never blank, and one button to get going.
  function blankStep(root, h, p, btn, to) {
    const own = cur === 'mine' && P.sample; root.innerHTML = `<div class="screen enter ghost"><div class="head"><h1>${h}</h1><p class="sub">${p}</p></div><button class="btn gold wide" id="gh1">${btn}</button>${own ? exCard() : ''}</div>`; $('#gh1', root).onclick = () => go(to); if (own) exOn(root);
  }
  const exCard = () => `<button class="card ex" id="ex1"><div class="pic" data-poster="${P.sample.clips[0].id}"><span class="round">${ic('play')}</span></div><div class="txt"><b>See a finished reel</b><span class="sub">This is how yours can look</span></div></button>`;
  const exOn = (root) => { $('#ex1', root).onclick = () => { cur = 'sample'; go('export'); }; const keep = cur; cur = 'sample'; needPosters().catch(() => {}); cur = keep; paintPosters(); };
  /* ---------- clips ---------- */
  screens.clips = (root) => {
    const r = R();
    const draw = () => {
      const t = todo().length, ok = ready().length, trim = ready().find((c) => c.long);
      root.innerHTML = `<div class="screen enter"><div class="head"><h1>${r.clips.length ? 'Your clips' : 'Add your clips'}</h1><p class="sub">Long videos are fine, you can trim them here. Your reel plays in this order, best first.${r.clips.length > 1 ? ' Tap the dots on a clip to move it.' : ''}</p></div>${ok ? `<div class="rlen ${over() ? 'bad' : ''}"><span><b>${clock(reelLen())}</b> of 5:00</span><small>${over() ? `Trim ${clock(over())} to fit` : '2 to 4 minutes is best'}</small><i><u style="width:${Math.min(100, (reelLen() / MAX_REEL) * 100)}%"></u></i></div>` : ''}${waiting(r).length ? `<div class="test" style="margin-top:18px"><b>Your edits are here.</b> Tap Add clips and pick the same ${waiting(r).length > 1 ? waiting(r).length + ' videos' : 'video'} from your phone.</div>` : ''}
      ${r === P.mine ? cloudRow() : ''}<div class="grid${r.clips.length ? '' : ' none'}">${r.clips.map((c, i) => `<div class="clip"><button class="open" data-i="${i}" ${c.status === 'ready' ? '' : 'disabled'}><div class="thumb" data-poster="${c.id}">${c.status === 'bad' ? '' : '<div class="spin"></div>'}${c.dur ? `<span class="pill">${clock(LEN(c))}</span>` : ''}</div><div class="name">${esc(c.name)}</div>${c.status === 'bad' ? `<div class="state bad">${ic('warn')}${esc(c.why)}</div>` : c.status === 'busy' ? '<div class="state">Getting it ready</div>' : c.long ? '<div class="state ok">Trim it first</div>' : tracked(c) ? `<div class="state ok">${ic('check')}Tracked</div>` : `<div class="state">${c.half ? 'Started. Tap to keep going' : 'Ready to track'}</div>`}</button><button class="more tap" data-m="${i}" aria-label="Options for ${esc(c.name)}">${ic('more')}</button></div>`).join('')}
      ${r.clips.length - waiting(r).length < MAX_CLIPS ? `<label class="add file">${ic('plus')}Add clips<input type="file" accept="video/*" multiple aria-label="Add clips"></label>` : ''}</div>
      <div class="from"><div class="lab">Bring clips in from</div><div class="group links"><button id="gd"><span>${ic('cloud')}Google Drive</span>${ic('next')}</button><button id="hudl"><span>${ic('film')}Hudl</span>${ic('next')}</button><button id="veo"><span>${ic('film')}Veo</span>${ic('next')}</button><button id="pst"><span>${ic('undo')}Paste a reel</span>${ic('next')}</button></div></div><div class="from"><div class="lab">Need a hand?</div><div class="group links"><button id="tip"><span>${ic('check')}How to organize your clips</span>${ic('next')}</button><button id="hx"><span>${ic('person')}Hire an expert, ${usd}</span>${ic('next')}</button></div></div></div>
      <div class="dock" ${ok ? '' : 'hidden'}><button class="btn gold" id="cta" ${ok ? '' : 'disabled'}>${!ok ? 'Add a clip to start' : trim ? 'Trim ' + esc(trim.name) : t ? `Track yourself in ${t} clip${t > 1 ? 's' : ''}` : 'Pick your marker'}</button></div>`; cloudOn();
      paintPosters();
      const inp = $('.add input'); if (inp) { inp.onchange = () => add([...inp.files]); const z = $('.add'); z.ondragover = (e) => { e.preventDefault(); z.classList.add('over'); }; z.ondragleave = () => z.classList.remove('over'); z.ondrop = (e) => { e.preventDefault(); add([...e.dataTransfer.files]); }; }
      $$('.open').forEach((b) => (b.onclick = () => { const c = r.clips[+b.dataset.i]; c.long || tracked(c) ? edit(c) : track(+b.dataset.i); }));
      $$('.more').forEach((b) => (b.onclick = () => menu(+b.dataset.m)));
      $('#pst').onclick = pasteSheet; $('#gd').onclick = () => drive(add); $('#tip').onclick = tipsSheet; $('#hx').onclick = () => go('expert');
      $('#cta').onclick = () => (trim ? edit(trim) : todo().length ? track(r.clips.indexOf(todo()[0])) : go('marker'));
      $('#hudl').onclick = () => help('Hudl', ['Open your highlight in Hudl on a computer or phone.', 'Look for Download in the menu on the video.', 'No download button? Ask your coach or team admin for the file.', 'Come back here and tap Add clips.']);
      $('#veo').onclick = () => help('Veo', ['Open the match in your team’s Veo account.', 'Save the moments you want as clips.', 'Download each clip. You need to be a member of the team, not just have a shared link.', 'Come back here and tap Add clips.']);
    };
    function help(n, steps) { const s = sheet(`<h2>Get clips from ${n}</h2><ol>${steps.map((q) => `<li>${q}</li>`).join('')}</ol><button class="btn gold wide">Got it</button>`); $('.btn', s.el).onclick = s.close; }
    function menu(i) {
      const c = r.clips[i], s = sheet(`<h2>${esc(c.name)}</h2><label class="group" style="display:block"><div class="f"><span>Name</span><input id="nm" value="${esc(c.name)}" maxlength="40"></div></label>${r.clips.length > 1 ? `<div class="pager mv9"><button class="round" id="m1" aria-label="Play it earlier">${ic('back')}</button><div class="mid"><b id="mo9"></b><button class="text" id="m0" style="min-height:0;padding:4px 0 0">Play it first</button></div><button class="round" id="m2" aria-label="Play it later">${ic('next')}</button></div>` : ''}${c.status === 'ready' ? '<button class="btn soft wide" id="tr">Trim and effects</button>' : ''}${c.track ? '<button class="btn soft wide" id="re">Track again</button>' : ''}<button class="btn soft wide" id="rm" style="color:var(--bad)">Remove clip</button>`, { onClose: () => { if (r.clips.includes(c)) { c.name = $('#nm', s.el).value.trim() || c.name; } save(); draw(); } });
      // Where it plays in the reel. The list behind redraws when this closes.
      if ($('#mo9', s.el)) { const say = () => { const at = r.clips.indexOf(c), n = r.clips.length; $('#mo9', s.el).textContent = `Plays ${at + 1} of ${n}`; $('#m1', s.el).disabled = !at; $('#m2', s.el).disabled = at === n - 1; $('#m0', s.el).style.visibility = at ? '' : 'hidden'; }, to = (d) => { const at = r.clips.indexOf(c); r.clips.splice(at, 1); r.clips.splice(d === 0 ? 0 : at + d, 0, c); save(); say(); }; say(); $('#m1', s.el).onclick = () => to(-1); $('#m2', s.el).onclick = () => to(1); $('#m0', s.el).onclick = () => to(0); }
      $('#rm', s.el).onclick = () => { const at = r.clips.indexOf(c); if (at >= 0) r.clips.splice(at, 1); if (!c.sample) forget(c.id); s.close(); toast('Clip removed'); };
      const re = $('#re', s.el); if (re) re.onclick = () => { s.close(); track(r.clips.indexOf(c), true); };
      $('#nm', s.el).oninput = (e) => { c.name = e.target.value.trim() || c.name; save(); }; const tr = $('#tr', s.el); if (tr) tr.onclick = () => { s.close(); edit(c); };
    }
    async function add(files) {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* optional */ }
      const vids = files.filter((f) => /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name)); if (!vids.length) return toast('That isn’t a video this app can use');
      const room = MAX_CLIPS - r.clips.length + waiting(r).length; if (room < 1) return toast(`Your reel is full. It holds ${MAX_CLIPS} clips.`); if (vids.length > room) toast(`A reel holds ${MAX_CLIPS} clips. Added the first ${room}.`);
      const jobs = vids.slice(0, room).map((f, i) => { const lost = r.clips.find((q) => q.status === 'bad' && q.file && q.file[0] === f.name && q.file[1] === f.size); if (lost) { lost.status = 'busy'; return [lost, f]; } const c = { id: 'u' + Date.now().toString(36) + i + Math.random().toString(36).slice(2, 6), file: [f.name, f.size], name: f.name.replace(/\.[^.]+$/, '').slice(0, 40), status: 'busy', track: null, h: 0.06 }; r.clips.push(c); return [c, f]; });
      draw();
      for (let [c, f] of jobs) {
        if (!r.clips.includes(c)) continue;   // removed while it was waiting its turn
        const v = mkVideo(), u = URL.createObjectURL(f);
        try {
          await load(v, u, 0.1); if (!v.videoWidth) throw Error('This file has no picture');
          if (!(v.duration >= 0.5)) throw Error('This clip is too short');
          if (!c.track && !c.moved && waiting(r).length) { const q = await twin(r, v); if (q) { r.clips.splice(r.clips.indexOf(c), 1); q.file = c.file; q.status = 'busy'; c = q; } else toast('That one didn’t match, so it’s in as a new clip'); }
          c.dur = v.duration; c.aspect = v.videoWidth / v.videoHeight; if (c.dur > MAX_CLIP + 1 && !c.out) { c.in = 0; c.out = MAX_CLIP; c.long = true; }
          c.poster = await poster(v, IN(c) + LEN(c) * 0.4); c.status = 'ready'; delete c.why; delete c.moved; delete c.see; urls[c.id] = Promise.resolve(u);
          // Very large files stay on the phone and are not copied, so they need adding again after a reload. Their tracking is kept.
          const kept = f.size < 5e8 && DB.put(c.id, f); Promise.resolve(kept).then((ok) => { if (!ok) toast(window.Cloud.on && signed() ? 'Big file added. Keep the app open while it saves.' : 'Big file added. Add it again if you close this page. Your tracking is saved.'); });
        } catch (e) { c.status = 'bad'; c.why = /slow/.test(e.message) ? 'This video couldn’t be read here' : e.message; if (c.track) c.file = [f.name, f.size]; URL.revokeObjectURL(u); }
        drop(v); if (!r.clips.includes(c)) forget(c.id); save(); if (screen === 'clips' && r === R()) draw();
      }
    }
    screens.clips.draw = draw; draw(); needPosters().then(() => screen === 'clips' && paintPosters());
  };

  /* ---------- track list ---------- */
  screens.track = (root) => {
    const r = R(), l = ready(), t = todo(), done = l.length - t.length; if (!l.length) return blankStep(root, 'Nothing to track yet', 'Add a clip first, then come back here.', 'Add clips', 'clips');
    const go1 = t.find((q) => q.half) || t[0];   // the one they started comes first
    root.innerHTML = `<div class="screen enter"><div class="head"><h1>${!l.length ? 'Nothing to track yet' : t.length ? 'Find yourself' : 'All locked on'}</h1><p class="sub">${!l.length ? 'Add a clip first, then come back here.' : t.length ? `Tap yourself, then hold while the clip plays slowly. ${done} of ${l.length} done.` : 'The marker follows you in every clip.'}</p></div>
    <div class="grid">${l.map((c) => `<div class="clip"><button class="open" data-i="${r.clips.indexOf(c)}"><div class="thumb" data-poster="${c.id}"><div class="spin"></div><span class="pill">${clock(LEN(c))}</span></div><div class="name">${esc(c.name)}</div>${tracked(c) ? `<div class="state ok">${ic('check')}Tracked</div>` : `<div class="state">${c.half ? 'Started. Tap to keep going' : 'Ready to track'}</div>`}</button></div>`).join('')}</div></div>
    <div class="dock"><button class="btn gold">${!l.length ? 'Add clips' : t.length ? (go1.half ? 'Keep tracking ' : 'Track ') + esc(go1.name) : 'Pick your marker'}</button></div>`;
    paintPosters(); needPosters();
    $$('.open').forEach((b) => (b.onclick = () => track(+b.dataset.i, false)));
    $('.dock .btn').onclick = () => (!l.length ? go('clips') : t.length ? track(r.clips.indexOf(go1)) : go('marker'));
  };

  /* ---------- hold to track ---------- */
  let openTracker = null;
  function track(index, again) {
    if (openTracker) return;
    const r = R(), c = r.clips[index]; if (!c || c.status !== 'ready') return show(screen); const num = ready().indexOf(c) + 1, tot = ready().length; let T0 = IN(c), T1 = OUT(c);
    const n = document.createElement('section'); n.className = 'trk'; n.setAttribute('role', 'dialog'); n.setAttribute('aria-modal', 'true'); n.setAttribute('aria-label', 'Track ' + c.name);
    n.innerHTML = `<header><button class="round" id="x" aria-label="Close">${ic('close')}</button><div><b>${esc(c.name)}</b><span>Clip ${num} of ${tot}</span></div><button class="round" id="un" aria-label="Undo last hold" disabled>${ic('undo')}</button></header><div class="tv"><canvas></canvas><div class="chip"></div><canvas class="map"></canvas></div><div class="ctl"></div>`;
    $('#over').append(n); document.body.style.overflow = 'hidden'; $('#x', n).focus({ preventScroll: true });
    const tv = $('.tv', n), cv = $('canvas', tv), map = $('.map', n), chip = $('.chip', n), ctl = $('.ctl', n), x = cv.getContext('2d'), mx = map.getContext('2d');
    const v = mkVideo(); let alive = true, loaded = false, mode = 'load', W = 1, H = 1, asp = c.aspect || 16 / 9, rate = 0.4;
    const cam = { x: 0.5, y: 0.5, s: 0 }, aim = { x: 0.5, y: 0.5, s: 0 };   // s = height of the whole picture on screen
    let p = { x: 0.5, y: 0.5 }, h = c.h || 0.06, samples = [], undo = [], fix = null, result = c.track, held = false, ptr = null, wait = 0, lag = 0.05, told = false, ringPx = 104;
    const toS = (q) => ({ x: W / 2 + (q.x - cam.x) * cam.s * asp, y: H / 2 + (q.y - cam.y) * cam.s }), toP = (sx, sy) => ({ x: cam.x + (sx - W / 2) / (cam.s * asp), y: cam.y + (sy - H / 2) / cam.s });
    const bound = (q) => { const hw = W / 2 / (q.s * asp), hh = H / 2 / q.s; q.x = hw >= 0.5 ? 0.5 : E.clamp(q.x, hw, 1 - hw); q.y = hh >= 0.5 ? 0.5 : E.clamp(q.y, hh, 1 - hh); };
    const whole = () => Math.min(H, W / asp), cover = () => Math.max(H, W / asp), closeS = () => ringPx / 1.3 / h;
    const size = () => { const f = fit(cv, 1800); W = f.w; H = f.h; ringPx = Math.min(112, Math.min(W, H) * 0.3); fit(map); };

    // Every time they let go, the work so far is kept with the clip, so a refresh or a closed app never loses it.
    const pack = (l) => l.map((q) => [+q.t.toFixed(3), +q.x.toFixed(4), +q.y.toFixed(4)]);
    function keep() { if (mode !== 'hold') return; if (!store().length) { if (!fix) delete c.half; } else c.half = { raw: pack(samples), h, t: +v.currentTime.toFixed(3), p: [+p.x.toFixed(4), +p.y.toFixed(4)], rate, ...(fix ? { fix: [fix.a, fix.b], fs: pack(fix.s) } : {}) }; save(); }
    function setMore() {
      const b = c.half, un = (l) => (l || []).map((q) => ({ t: q[0], x: q[1], y: q[2] })); mode = 'more'; aim.s = whole(); aim.x = aim.y = 0.5; ctl.className = 'ctl'; map.style.opacity = 0; chip.style.opacity = 0; v.pause();
      ctl.innerHTML = `<h2>Keep going?</h2><p class="sub">${b.done ? 'You already tracked this clip. Check it and you’re done.' : `Your tracking is saved up to ${clock(Math.max(0, b.t - T0))}.`}</p><div class="push"><button class="btn gold wide" id="mo">${b.done ? 'Check it' : 'Keep going'}</button><button class="btn soft wide" id="ov">Start over</button></div>`;
      seek(v, E.clamp(b.t || T0, T0, T1 - 0.08)).catch(() => {});
      $('#ov', ctl).onclick = async () => { delete c.half; save(); await seek(v, T0).catch(() => {}); setTap(); };
      $('#mo', ctl).onclick = () => {
        h = b.h; rate = b.rate || rate; samples = un(b.raw); if (b.done) { mode = 'hold'; return finish(); }
        fix = b.fix ? { a: b.fix[0], b: b.fix[1], s: un(b.fs) } : null; p = { x: b.p[0], y: b.p[1] }; aim.x = cam.x = p.x; aim.y = cam.y = p.y; v.play().then(() => v.pause()).catch(() => {}); setHold(); setHold.say();
      };
    }
    function close(next) { if (!alive) return; alive = false; openTracker = null; cancelAnimationFrame(raf); drop(v); n.classList.add('bye'); document.body.style.overflow = ''; document.removeEventListener('keydown', esck); ro.disconnect(); document.removeEventListener('visibilitychange', away); setTimeout(() => n.remove(), calm.matches ? 0 : 290); if (next) next(); else show(screen); }
    openTracker = close;
    const away = () => { if (document.hidden && held) { ptr = null; held = false; n.classList.remove('held'); clearTimeout(wait); v.pause(); setHold.say(); keep(); saveNow(); } }; document.addEventListener('visibilitychange', away);
    const esck = (e) => { if (e.key === 'Escape' && !$('.veil')) close(); }; document.addEventListener('keydown', esck); const ro = new ResizeObserver(size); ro.observe(tv);
    $('#x', n).onclick = () => close();

    /* step 1: tap yourself */
    function setTap() {
      mode = 'tap'; v.pause(); samples = []; undo = []; fix = null; $('#un', n).disabled = true; aim.s = cover(); aim.x = 0.5; aim.y = 0.5; ctl.className = 'ctl'; map.style.opacity = 0; chip.textContent = 'Drag to look around'; chip.style.opacity = 1;
      ctl.innerHTML = `<h2>Tap yourself</h2><p class="sub">Not in the play yet? Slide to the moment you show up.</p><input type="range" min="0" max="1000" value="${Math.round(((v.currentTime - T0) / (T1 - T0)) * 1000)}" aria-label="Find the moment you show up">`;
      const s = $('input', ctl); range(s); let want = null, busy = false; s.oninput = async () => { range(s); want = T0 + (s.value / 1000) * Math.max(0, T1 - T0 - 0.6); if (busy) return; busy = true; while (want != null && alive) { const t = want; want = null; await seek(v, t).catch(() => {}); } busy = false; };
    }
    /* step 2: confirm and fit the ring */
    function setFit(q) {
      mode = 'fit'; p = q; aim.x = q.x; aim.y = q.y; aim.s = closeS(); chip.style.opacity = 0;
      ctl.innerHTML = `<h2>Is this you?</h2><p class="sub">Zoom until you just fit inside the ring.</p><input type="range" min="0" max="100" value="${Math.round((Math.log(aim.s / H) / Math.log(7)) * 100)}" aria-label="Zoom"><div class="push"><button class="btn gold wide" id="yes">Yes, that's me</button><button class="text" id="no" style="justify-self:center">Pick again</button></div>`;
      const s = $('input', ctl); range(s); s.oninput = () => { range(s); aim.s = H * Math.pow(7, s.value / 100); h = ringPx / 1.3 / aim.s; };
      $('#no', ctl).onclick = setTap;
      $('#yes', ctl).onclick = () => { h = ringPx / 1.3 / aim.s; c.h = h; v.play().then(() => v.pause()).catch(() => {}); setHold(); };
    }
    /* step 3: hold */
    function setHold() {
      mode = 'hold'; held = false; aim.s = closeS(); map.style.opacity = 1; chip.style.opacity = 1; ctl.className = 'ctl pad'; const coarse = matchMedia('(pointer: coarse)').matches;
      ctl.innerHTML = `<div class="prog"><i></i></div><div class="thumbpad"><b id="msg"></b><span class="sub" id="hint"></span></div><div class="push" style="margin:0"><div id="sp">${segHtml([['0.25', 'Slowest'], ['0.4', 'Slow'], ['0.6', 'Faster']], String(rate), 'Playback speed')}</div></div>`;
      segOn($('#sp .seg', ctl), (q) => { rate = +q; v.playbackRate = rate; }); const b = $('#sp', ctl); b.addEventListener('pointerdown', (e) => e.stopPropagation());
      say(); function say0() { $('#msg', ctl).textContent = coarse ? 'Hold anywhere' : 'Hold the mouse on yourself'; $('#hint', ctl).textContent = coarse ? 'Slide your thumb to keep the ring on you' : 'Keep the button down and follow your run'; }
      function say() { say0(); }
      setHold.say = () => { if (held) { $('#msg', ctl).textContent = 'Stay on yourself'; $('#hint', ctl).textContent = 'Let go to pause'; } else if (samples.length > 8 || (fix && fix.s.length)) { $('#msg', ctl).textContent = 'Paused'; $('#hint', ctl).innerHTML = 'Hold again to keep going' + (fix ? '' : '. <button class="text" id="end">I leave the play here</button>'); const e = $('#end', ctl); if (e) { e.addEventListener('pointerdown', (q) => q.stopPropagation()); e.onclick = finish; } } else say0(); };
    }
    const store = () => (fix ? fix.s : samples);
    function record(t) { const s = store(), l = s[s.length - 1]; if (l && t <= l.t) return; s.push({ t, x: p.x, y: p.y }); if ((fix && t >= fix.b) || t >= T1 - 0.07) finish(); }
    const vfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
    function onFrame(_, m) { if (!alive) return; if (mode === 'hold' && held && !v.paused) record(m.mediaTime); v.requestVideoFrameCallback(onFrame); }
    v.addEventListener('ended', () => { if (mode === 'hold') finish(); });

    function finish() {
      if (mode !== 'hold') return; held = false; ptr = null; clearTimeout(wait); v.pause();
      if (fix) { const s = fix.s; if (s.length > 2) { const a = s[0].t, b = s[s.length - 1].t; samples = samples.filter((q) => q.t < a - 0.1 || q.t > b + 0.1).concat(s); } fix = null; }
      const out = E.process(samples, { aspect: asp, h, lag: lag * rate });
      if (!out) { toast('Hold a little longer'); return setHold(); }
      out.raw = samples.map((q) => [+q.t.toFixed(3), +q.x.toFixed(4), +q.y.toFixed(4)]); result = out; if (!tracked(c)) { c.track = out; c.h = h; delete c.half; } else c.half = { raw: out.raw, h, t: T0, p: [p.x, p.y], rate, done: 1 }; save(); setCheck();
    }
    /* step 4: check it */
    function setCheck() {
      mode = 'check'; aim.s = whole(); aim.x = aim.y = 0.5; map.style.opacity = 0; chip.style.opacity = 0; ctl.className = 'ctl'; $('#un', n).disabled = true; v.playbackRate = 1; h = result.h; samples = (result.raw || []).map((q) => ({ t: q[0], x: q[1], y: q[2] }));
      const w = result.raw ? result.weak : [], cut = Math.round(result.shakeCut * 100), left = todo().filter((q) => q !== c);
      ctl.innerHTML = `<div class="scrub" aria-hidden="true"><div class="t"></div>${w.map((q) => `<div class="w" style="left:${((q[0] - T0) / (T1 - T0)) * 100}%;width:${Math.max(3, ((q[1] - q[0]) / (T1 - T0)) * 100)}%"></div>`).join('')}<div class="k"></div></div><h2>${w.length ? (w.length > 1 ? w.length + ' spots to check' : 'One spot to check') : 'Locked on'}</h2><p class="sub">${w.length ? `Your hand jumped at ${clock(w[0][0] - T0)}. Hold again for just that part, or keep it if it looks right.` : cut > 20 ? `We took out ${cut}% of the shake from your hand.` : 'Watch it through. The marker should sit right on you.'}</p><div class="push">${w.length ? `<button class="btn gold wide" id="fx">Fix from ${clock(w[0][0] - T0)}</button><div class="two"><button class="btn soft" id="re">Start over</button><button class="btn soft" id="ok">Keep it</button></div>` : `<button class="btn gold wide" id="ok">${left.length ? 'Next clip' : 'Looks good'}</button><button class="btn soft wide" id="re">Start over</button>`}</div>`;
      $('#ok', ctl).onclick = () => { c.track = result; c.h = h; delete c.half; save(); const t = todo()[0]; close(() => { if (t) { show(screen); track(r.clips.indexOf(t)); } else if (screen === 'marker') show('marker'); else go('marker'); }); };
      $('#re', ctl).onclick = async () => { v.pause(); v.loop = false; await seek(v, T0).catch(() => {}); setTap(); };
      const f = $('#fx', ctl); if (f) f.onclick = async () => { v.pause(); v.loop = false; const a = Math.max(T0, w[0][0] - 0.25), q = E.at(result, Math.max(a, result.keys[0][0] + 0.01)); fix = { a, b: w[0][1] + 0.25, s: [] }; await seek(v, a).catch(() => {}); p = { x: q.x, y: q.y }; aim.x = cam.x = p.x; aim.y = cam.y = p.y; setHold(); toast('Hold through the highlighted part'); };
      const s = $('.scrub', ctl); let drag = false; const to = (e) => { const b = s.getBoundingClientRect(); v.currentTime = T0 + E.clamp((e.clientX - b.left) / b.width, 0, 0.995) * (T1 - T0); };
      s.onpointerdown = (e) => { drag = true; s.setPointerCapture(e.pointerId); v.pause(); to(e); }; s.onpointermove = (e) => drag && to(e); s.onpointerup = s.onpointercancel = () => { drag = false; if (mode === 'check') v.play().catch(() => {}); };
      v.currentTime = T0 + 0.001; v.loop = true; v.play().catch(() => {});
    }

    /* fingers and mouse */
    const ptrs = new Map(); let moved = 0, pinch = 0;
    function down(e) {
      if (mode === 'hold') {
        if (ptr != null || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault();
        ptr = e.pointerId; e.currentTarget.setPointerCapture(ptr); lag = 0.05; v.loop = false;
        const b = tv.getBoundingClientRect(), s = toS(p), inTv = e.currentTarget === tv; held = true; n.classList.add('held');
        down.mouse = e.pointerType === 'mouse' && inTv; down.rx = s.x; down.ry = s.y; down.px = e.clientX; down.py = e.clientY; down.sx = s.x; down.sy = s.y;
        if (down.mouse) { down.rx = e.clientX - b.left; down.ry = e.clientY - b.top; }
        else if (inTv && !told && Math.hypot(e.clientX - b.left - s.x, e.clientY - b.top - s.y) < ringPx * 0.75) { told = true; toast('Tip: hold lower down so your thumb doesn’t cover you'); }
        const st = store(), t = v.currentTime; undo.push({ t, n: st.length, x: p.x, y: p.y }); $('#un', n).disabled = false; setHold.say(); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(8);
        wait = setTimeout(() => { if (held) { v.playbackRate = rate; v.play().then(() => { v.playbackRate = rate; if (!held) v.pause(); }).catch(() => toast('Tap once more to start')); } }, 160);
        return;
      }
      if (e.currentTarget !== tv || (mode !== 'tap' && mode !== 'fit')) return;
      tv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) moved = 0; pinch = 0;
    }
    function move(e) {
      if (mode === 'hold') { if (e.pointerId !== ptr) return; const b = tv.getBoundingClientRect(); if (down.mouse) { down.rx = e.clientX - b.left; down.ry = e.clientY - b.top; } else { down.rx = down.sx + (e.clientX - down.px); down.ry = down.sy + (e.clientY - down.py); } down.rx = E.clamp(down.rx, 8, W - 8); down.ry = E.clamp(down.ry, 8, H - 8); return; }
      const q = ptrs.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; moved += Math.hypot(dx, dy);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { aim.s = E.clamp((aim.s * d) / pinch, whole(), H * 7); cam.s = aim.s; moved += 20; if (mode === 'fit') { h = ringPx / 1.3 / aim.s; const s = $('input', ctl); s.value = (Math.log(aim.s / H) / Math.log(7)) * 100; range(s); } } pinch = d; return; }
      if (moved > 8 && mode === 'tap') { aim.x -= dx / (cam.s * asp); aim.y -= dy / cam.s; bound(aim); cam.x = aim.x; cam.y = aim.y; }
    }
    function up(e) {
      if (mode === 'hold') { if (e.pointerId !== ptr) return; ptr = null; held = false; n.classList.remove('held'); clearTimeout(wait); v.pause(); setHold.say(); keep(); return; }
      if (!ptrs.delete(e.pointerId)) return; n.classList.remove('held');
      if (e.type === 'pointerup' && moved < 9 && !ptrs.size) { const b = tv.getBoundingClientRect(), q = toP(e.clientX - b.left, e.clientY - b.top); if (q.x >= 0 && q.x <= 1 && q.y >= 0 && q.y <= 1) setFit(q); }
    }
    [tv, ctl].forEach((el) => { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); });
    tv.addEventListener('wheel', (e) => { if (mode !== 'tap' && mode !== 'fit') return; e.preventDefault(); aim.s = E.clamp(aim.s * Math.exp(-e.deltaY * 0.0015), whole(), H * 7); if (mode === 'fit') { h = ringPx / 1.3 / aim.s; const s = $('input', ctl); s.value = (Math.log(aim.s / H) / Math.log(7)) * 100; range(s); } }, { passive: false });
    n.addEventListener('contextmenu', (e) => e.preventDefault());
    $('#un', n).onclick = async () => { const u = undo.pop(); if (!u) return; held = false; v.pause(); store().length = u.n; await seek(v, u.t).catch(() => {}); p = { x: u.x, y: u.y }; cam.x = p.x; cam.y = p.y; $('#un', n).disabled = !undo.length; setHold.say(); keep(); };

    let last = 0, raf;
    function tick(now) {
      if (!alive) return; raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!loaded || !W) return;
      const ez = calm.matches ? 1 : 1 - Math.exp(-dt * 9);
      if (mode === 'hold') {
        cam.s += (aim.s - cam.s) * ez;
        if (held) {
          // The view drifts toward the ring. The ring stays where the hand puts it, so a small push keeps up with a long run.
          if (!v.paused) { const k = 1 - Math.exp(-dt * 3); cam.x += (p.x - cam.x) * k; cam.y += (p.y - cam.y) * k; }
          bound(cam); p = toP(down.rx, down.ry); p.x = E.clamp(p.x, 0, 1); p.y = E.clamp(p.y, 0, 1);
          if (!vfc && !v.paused) record(v.currentTime);
        } else bound(cam);
        const bar = $('.prog i', ctl); if (bar) bar.style.transform = `scaleX(${E.clamp(fix ? (v.currentTime - fix.a) / (fix.b - fix.a) : (v.currentTime - T0) / (T1 - T0), 0, 1)})`;
        chip.textContent = held && !v.paused ? `${rate}x speed` : 'Paused';
      } else { bound(aim); cam.x += (aim.x - cam.x) * ez; cam.y += (aim.y - cam.y) * ez; cam.s += (aim.s - cam.s) * ez; }
      const k = cv.width / W; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      if (v.readyState >= 2) {
        const o = toS({ x: 0, y: 0 }), w = cam.s * asp; x.imageSmoothingQuality = 'high'; x.drawImage(v, o.x, o.y, w, cam.s);
        if (mode === 'check') { if (!v.paused && !v.seeking && v.currentTime > T1 - 0.03) v.currentTime = T0; const q = E.at(result, v.currentTime, T1, T0); x.save(); x.translate(o.x, o.y); G.marker(x, w, cam.s, q, r.marker, result.h, c.gap); x.restore(); const kn = $('.k', ctl); if (kn) kn.style.transform = `translateX(${E.clamp((v.currentTime - T0) / (T1 - T0), 0, 1) * $('.scrub', ctl).clientWidth}px)`; }
        if (mode === 'fit' || mode === 'hold') {
          const s = toS(p), st = store(), trail = st.slice(-26);
          if (trail.length > 2) { x.lineCap = 'round'; x.lineWidth = 3; for (let i = 1; i < trail.length; i++) { const a = toS(trail[i - 1]), b = toS(trail[i]); x.strokeStyle = `rgba(245,212,130,${(i / trail.length) * 0.8})`; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } }
          x.beginPath(); x.arc(s.x, s.y, ringPx / 2, 0, 7); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = held ? 8 : 6; x.stroke(); x.strokeStyle = held ? '#f5d482' : '#fff'; x.lineWidth = held ? 4 : 3; x.stroke();
        }
        if (mode === 'hold') { const mw = map.width, mh = map.height; mx.drawImage(v, 0, 0, mw, mh); const a = toP(0, 0), b = toP(W, H); mx.strokeStyle = '#f5d482'; mx.lineWidth = 3; mx.strokeRect(E.clamp(a.x, 0, 1) * mw, E.clamp(a.y, 0, 1) * mh, (E.clamp(b.x, 0, 1) - E.clamp(a.x, 0, 1)) * mw, (E.clamp(b.y, 0, 1) - E.clamp(a.y, 0, 1)) * mh); }
      }
    }
    size(); ctl.innerHTML = '<div class="spin" style="margin:auto"></div>';
    fileUrl(c).then((u) => load(v, u, T0)).then(() => { if (!alive) return; asp = v.videoWidth / v.videoHeight; c.dur = v.duration; T1 = Math.min(OUT(c), c.dur); size(); map.style.height = 112 / asp + 'px'; cam.s = aim.s = cover(); loaded = true; if (vfc) v.requestVideoFrameCallback(onFrame); if (c.half && !c.half.done && !(c.half.t > T0 - 0.1 && c.half.t < T1 + 0.1)) delete c.half; if (c.half) { cam.s = whole(); setMore(); } else if (tracked(c) && !again) { cam.s = whole(); setCheck(); } else setTap(); raf = requestAnimationFrame(tick); }).catch(() => { if (alive) { toast('This clip couldn’t be opened'); close(); } });
    track.debug = { get mode() { return mode; }, get p() { return p; }, get samples() { return samples; }, get cam() { return cam; }, get result() { return result; }, v };
  }

  /* ---------- marker ---------- */
  const COLORS = [['Red', '#e3222b'], ['Gold', '#d6ac4e'], ['White', '#f5f5f2'], ['Blue', '#2f7bff'], ['Orange', '#ff7a1a'], ['Pink', '#ff4fa3']];
  screens.marker = (root) => {
    const r = R(), m = r.marker, c = r.clips.find((q) => q.status === 'ready' && tracked(q));
    if (!c) return blankStep(root, 'Track a clip first', 'Then you can see each marker on yourself.', ready().length ? 'Go to tracking' : 'Add clips', ready().length ? 'track' : 'clips');
    root.innerHTML = `<div class="screen"><div class="duo enter"><div class="stick"><div class="stage"><canvas role="img" aria-label="Your clip with the marker"></canvas><div class="chip">Zoomed in</div></div></div><div class="panel"><h1>Pick your marker</h1><div>${segHtml([['arrow', 'Arrow'], ['spotlight', 'Spotlight'], ['circle', 'Circle']], m.kind, 'Marker')}</div><div><div class="lab">Color</div><div class="sw">${COLORS.map((q) => `<button data-c="${q[1]}" style="background:${q[1]}" aria-label="${q[0]}" aria-pressed="${q[1] === m.color}"></button>`).join('')}<label aria-label="Any color"><input type="color" value="${m.color}" aria-label="Any color"></label></div></div><label><div class="lab">Size<span id="sz"></span></div><input type="range" min="70" max="160" value="${m.size}" aria-label="Marker size"></label><label id="gp"><div class="lab">Height above your head<span></span></div><input type="range" min="0" max="100" value="${Math.round((m.gap == null ? 0.45 : m.gap) * 100)}" aria-label="Height above your head"></label></div></div></div><div class="dock"><button class="btn gold">Use on all clips</button></div>`;
    const gp = $('#gp', root), gi = $('input', gp), gs = () => { range(gi); $('span', gp).textContent = gi.value < 25 ? 'Close' : gi.value > 70 ? 'High' : 'Normal'; gp.style.display = m.kind === 'arrow' ? '' : 'none'; }; gi.oninput = () => { m.gap = gi.value / 100; gs(); save(); }; gs();
    segOn($('.seg', root), (v) => { m.kind = v; gs(); save(); });
    const col = (v) => { m.color = v; $$('.sw button', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === v)); save(); };
    $$('.sw button', root).forEach((b) => (b.onclick = () => col(b.dataset.c))); $('.sw input', root).oninput = (e) => col(e.target.value);
    const s = $('input[type=range]', root), sz = () => { range(s); m.size = +s.value; $('#sz').textContent = m.size < 90 ? 'Small' : m.size > 125 ? 'Large' : 'Medium'; }; s.oninput = () => { sz(); save(); }; sz();
    let cam = null; loopClip($('.stage canvas', root), c, (x, W, H, v) => {
      // Closer than the real video, so the marker is easy to judge on a phone.
      const z = 2.1, f = Math.max(W / v.videoWidth, H / v.videoHeight) * z, w = v.videoWidth * f, h = v.videoHeight * f, p = E.at(c.track, v.currentTime, OUT(c), IN(c)), q = p || cam || { x: 0.5, y: 0.5 }, k = !cam || v.currentTime < IN(c) + 0.08 ? 1 : 0.08;
      const tx = E.clamp(q.x, W / w / 2, 1 - W / w / 2), ty = E.clamp(q.y, H / h / 2, 1 - H / h / 2); cam = cam ? { x: cam.x + (tx - cam.x) * k, y: cam.y + (ty - cam.y) * k } : { x: tx, y: ty };
      const ox = W / 2 - cam.x * w, oy = H / 2 - cam.y * h; x.drawImage(v, ox, oy, w, h); x.save(); x.translate(ox, oy); G.marker(x, w, h, p, m, c.track.h); x.restore();
    });
    $('.dock .btn').onclick = () => go('edit');
  };

  /* ---------- edit: trim, zoom, arrow height ---------- */
  const tenth = (s) => Math.max(0, s).toFixed(1) + 's';
  screens.edit = (root) => {
    const r = R(), l = ready();
    if (!l.length) return blankStep(root, 'Nothing to edit yet', 'Add a clip first. Then you can trim it and add zooms here.', 'Add clips', 'clips');
    const c = l.find((q) => q.id === editId) || l.find((q) => q.long) || l[0]; editId = c.id; c.fx = c.fx || []; const wasLong = c.long; delete c.long;
    const big = c.dur > 90, span = big ? MAX_CLIP : c.dur; let w0 = big ? E.clamp(IN(c), 0, c.dur - span) : 0, sel = null, job = 0, dead = false;
    root.innerHTML = `<div class="screen"><div class="duo enter"><div class="stick"><div class="stage"><canvas role="img" aria-label="Your clip with effects"></canvas><button class="round play" aria-label="Pause">${ic('pause')}</button></div></div><div class="panel ed">
      ${l.length > 1 ? `<div class="strip" role="group" aria-label="Clips">${l.map((q) => `<button data-id="${q.id}" data-poster="${q.id}" aria-label="${esc(q.name)}" ${q === c ? 'aria-current="true"' : ''}></button>`).join('')}</div>` : ''}
      <div class="cap"><h2>${esc(c.name)}</h2><span id="ln"></span></div>
      ${big ? `<label><div class="lab">Find the play<span id="wt"></span></div><input id="win" type="range" min="0" max="1000" value="${(w0 / (c.dur - span)) * 1000}" aria-label="Find the play"></label>` : ''}
      <div><div class="tl"><canvas aria-hidden="true"></canvas><div class="dim l"></div><div class="dim r"></div><div class="cut"><button class="h l" role="slider" aria-label="Start of clip"></button><button class="h r" role="slider" aria-label="End of clip"></button></div><i class="ph"></i></div><div class="lane" data-k="zoom"></div><div class="lane" data-k="near"></div></div>
      <div id="pick"></div>
      <div class="tools"><button id="az">${ic('zoom')}Zoom in</button><button id="an">${ic('near')}Arrow closer</button><button id="tk">${ic('target')}${tracked(c) ? 'Track again' : 'Track'}</button></div>
      <label id="hg"><div class="lab">Arrow height in this clip<span></span></div><input type="range" min="0" max="100" aria-label="Arrow height in this clip"></label>
      </div></div></div><div class="dock"><button class="btn gold"></button></div>`;
    paintPosters(); needPosters();
    const cv = $('.stage canvas', root), tl = $('.tl', root), film = $('canvas', tl), cut = $('.cut', root), ph = $('.ph', root), pb = $('.play', root), v = mkVideo(), fv = mkVideo();
    let on = !calm.matches, want = null, busy = false, scrub = false;
    leave.push(() => { dead = true; drop(v); drop(fv); });
    const X = (t) => ((t - w0) / span) * 100, touch = () => { save(); };
    const jump = async (t) => { want = E.clamp(t, 0, c.dur - 0.03); if (busy) return; busy = true; while (want != null && !dead) { const q = want; want = null; await seek(v, q).catch(() => {}); } busy = false; };
    const btn = () => { pb.innerHTML = ic(on ? 'pause' : 'play'); pb.setAttribute('aria-label', on ? 'Pause' : 'Play'); };
    const run = (q) => { on = q; btn(); if (q) { if (v.currentTime < IN(c) - 0.05 || v.currentTime > OUT(c) - 0.1) v.currentTime = IN(c); v.play().catch(() => { on = false; btn(); }); } else v.pause(); };
    pb.onclick = () => run(!on); btn();

    function bars() {
      cut.style.left = X(IN(c)) + '%'; cut.style.width = (LEN(c) / span) * 100 + '%'; $('.dim.l', tl).style.width = E.clamp(X(IN(c)), 0, 100) + '%'; $('.dim.r', tl).style.width = E.clamp(100 - X(OUT(c)), 0, 100) + '%';
      $('#ln', root).textContent = tenth(LEN(c)) + (LEN(c) < c.dur - 0.05 && !big ? ' of ' + tenth(c.dur) : ''); const w = $('#wt', root); if (w) w.textContent = clock(w0) + ' to ' + clock(w0 + span);
      [['.h.l', IN(c), 0, OUT(c) - 1], ['.h.r', OUT(c), IN(c) + 1, c.dur]].forEach((q) => { const h = $(q[0], tl); h.setAttribute('aria-valuenow', q[1].toFixed(1)); h.setAttribute('aria-valuemin', Math.max(0, q[2]).toFixed(1)); h.setAttribute('aria-valuemax', q[3].toFixed(1)); h.setAttribute('aria-valuetext', tenth(q[1])); });
      $$('.lane', root).forEach((n) => { n.innerHTML = c.fx.map((f, i) => (f.k !== n.dataset.k || f.b <= IN(c) || f.a >= OUT(c) ? '' : `<button class="b ${f.k}" data-i="${i}" aria-pressed="${f === sel}" aria-label="${f.k === 'zoom' ? 'Zoom' : 'Arrow closer'} at ${tenth(f.a - IN(c))}" style="left:${X(Math.max(f.a, IN(c)))}%;width:${((Math.min(f.b, OUT(c)) - Math.max(f.a, IN(c))) / span) * 100}%">${ic(f.k)}<u></u><u></u></button>`)).join(''); });
      const miss = !tracked(c), next = l[l.indexOf(c) + 1]; $('#az', root).classList.toggle('off', miss); $('#an', root).classList.toggle('off', miss || r.marker.kind !== 'arrow');
      $('.dock .btn').textContent = wasLong || miss ? 'Track yourself' : next ? 'Next clip' : 'Add your details';
    }
    function trimTo(side, t) {
      if (side === 'in') c.in = E.clamp(t, Math.max(0, w0, OUT(c) - MAX_CLIP), OUT(c) - Math.min(1, c.dur * 0.6)); else c.out = E.clamp(t, IN(c) + Math.min(1, c.dur * 0.6), Math.min(c.dur, w0 + span, IN(c) + MAX_CLIP));
      touch(); bars();
    }
    function pick() {
      const n = $('#pick', root); if (!sel) { n.innerHTML = ''; return bars(); }
      const z = sel.k === 'zoom';
      n.innerHTML = `<div class="pick"><div class="top"><b>${z ? 'Zoom' : 'Arrow closer'}</b><button class="text">Remove</button></div>${z ? `${segHtml([['smooth', 'Smooth'], ['punch', 'Punch'], ['push', 'Slow push']], sel.s, 'Zoom style')}<label><div class="lab">How close<span></span></div><input type="range" min="115" max="220" value="${sel.z * 100}" aria-label="How close"></label>` : ''}<p class="sub" style="font-size:15px">Drag the bar to move it. Drag its ends to change the length.</p></div>`;
      $('.text', n).onclick = () => { c.fx.splice(c.fx.indexOf(sel), 1); sel = null; touch(); pick(); };
      if (z) { segOn($('.seg', n), (s) => { sel.s = s; touch(); play1(); }); const i = $('input', n), up = () => { range(i); sel.z = i.value / 100; $('.lab span', n).textContent = sel.z.toFixed(1) + 'x'; }; up(); i.oninput = () => { up(); touch(); if (on) run(false); const m = sel.s === 'push' && sel.b < OUT(c) - 0.05 ? sel.b - 0.45 : (sel.a + sel.b) / 2; if (Math.abs(v.currentTime - m) > 0.05) jump(m); }; i.onchange = play1; }
      bars();
    }
    const play1 = () => { if (!sel) return; v.currentTime = Math.max(IN(c), sel.a - 0.6); run(true); };
    function addFx(k) {
      if (!tracked(c)) return toast('Track yourself in this clip first'); if (k === 'near' && r.marker.kind !== 'arrow') return toast('This works with the arrow marker');
      const len = Math.min(k === 'zoom' ? 2.4 : 1.6, LEN(c)), same = c.fx.filter((f) => f.k === k && f.b > IN(c) && f.a < OUT(c)).sort((a, b) => a.a - b.a), t = E.clamp(v.currentTime, IN(c), OUT(c) - 0.6), hit = same.find((f) => t >= f.a - 0.1 && t < f.b);
      if (hit) { sel = hit; pick(); return toast(k === 'zoom' ? 'There’s already a zoom here' : 'The arrow is already closer here'); }
      const nx = same.find((f) => f.a > t), a = nx ? t : Math.min(t, OUT(c) - Math.min(len, OUT(c) - Math.max(IN(c), ...same.map((f) => f.b)))), b = Math.min(a + len, nx ? nx.a : OUT(c)); if (b - a < 0.5) return toast('Not enough room here. Move the white line first.');
      sel = k === 'zoom' ? { k, a, b, z: 1.5, s: 'smooth' } : { k, a, b }; c.fx.push(sel); touch(); pick(); play1();
    }
    $('#az', root).onclick = () => addFx('zoom'); $('#an', root).onclick = () => addFx('near'); $('#tk', root).onclick = () => { run(false); track(r.clips.indexOf(c), true); };

    /* dragging */
    const T = (e) => { const b = tl.getBoundingClientRect(); return w0 + ((e.clientX - b.left) / b.width) * span; };
    const hold = (n, e, mv, done) => { e.preventDefault(); e.stopPropagation(); const id = e.pointerId, was = on; try { n.setPointerCapture(id); } catch (q) { /* pointer already gone */ } run(false); scrub = true; const m = (q) => q.pointerId === id && mv(q), u = (q) => { if (q.pointerId !== id) return; n.removeEventListener('pointermove', m); n.removeEventListener('pointerup', u); n.removeEventListener('pointercancel', u); scrub = false; if (!dead) { if (done) done(); if (was) run(true); } }; n.addEventListener('pointermove', m); n.addEventListener('pointerup', u); n.addEventListener('pointercancel', u); };
    tl.addEventListener('pointerdown', (e) => {
      const h = e.target.closest('.h');
      if (!h) { jump(E.clamp(T(e), IN(c), OUT(c) - 0.05)); return hold(tl, e, (q) => jump(E.clamp(T(q), IN(c), OUT(c) - 0.05))); }
      const L = h.classList.contains('l'), off = T(e) - (L ? IN(c) : OUT(c)); hold(h, e, (q) => { trimTo(L ? 'in' : 'out', T(q) - off); jump(L ? IN(c) : OUT(c) - 0.05); }, () => { v.currentTime = L ? IN(c) : Math.max(IN(c), OUT(c) - 1.2); });
    });
    $$('.h', tl).forEach((h) => h.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key]; if (!d) return; e.preventDefault(); const L = h.classList.contains('l'); run(false); trimTo(L ? 'in' : 'out', (L ? IN(c) : OUT(c)) + d); jump(L ? IN(c) : OUT(c) - 0.05); }));
    const slide = (f, part, a, b) => { // keeps effects of one kind from running into each other
      const o = c.fx.filter((q) => q !== f && q.k === f.k), lo = Math.max(IN(c), ...o.filter((q) => q.b <= f.a + 0.001).map((q) => q.b)), hi = Math.min(OUT(c), ...o.filter((q) => q.a >= f.b - 0.001).map((q) => q.a));
      if (part === 'a') f.a = E.clamp(a, lo, f.b - 0.5); else if (part === 'b') f.b = E.clamp(b, f.a + 0.5, hi); else { const n = Math.min(f.b - f.a, hi - lo); f.a = E.clamp(a, lo, hi - n); f.b = f.a + n; } touch();
    };
    $$('.lane', root).forEach((n) => {
      n.addEventListener('pointerdown', (e) => { const b = e.target.closest('.b'); if (!b) return; const f = c.fx[+b.dataset.i], u = e.target.tagName === 'U' ? (e.target === $('u', b) ? 'a' : 'b') : '', g = T(e), a = f.a, z = f.b; if (sel !== f) { sel = f; pick(); } hold(n, e, (q) => { const d = T(q) - g; slide(f, u, a + d, z + d); bars(); jump(u === 'b' ? f.b - 0.05 : f.a); }, () => { v.currentTime = Math.max(IN(c), f.a - 0.4); }); });
      n.addEventListener('keydown', (e) => { const b = e.target.closest('.b'); if (!b) return; const i = +b.dataset.i, f = c.fx[i], d = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key]; if (d) { slide(f, e.shiftKey ? 'b' : '', f.a + d, f.b + d); sel = f; } else if (e.key === 'Enter' || e.key === ' ') sel = f; else if (e.key === 'Delete' || e.key === 'Backspace') { c.fx.splice(i, 1); sel = null; touch(); } else return; e.preventDefault(); pick(); const q = $(`.b[data-i="${i}"]`, root); if (q) q.focus(); });
    });

    /* arrow height for this clip */
    const hg = $('#hg', root), hi = $('input', hg), hs = () => { range(hi); $('span', hg).textContent = c.gap == null ? 'Same as all' : hi.value < 25 ? 'Close' : hi.value > 70 ? 'High' : 'Normal'; };
    hg.style.display = r.marker.kind === 'arrow' && tracked(c) ? '' : 'none'; hi.value = Math.round((c.gap == null ? (r.marker.gap == null ? 0.45 : r.marker.gap) : c.gap) * 100); hs(); hi.oninput = () => { c.gap = hi.value / 100; hs(); touch(); };

    /* picture strip behind the handles */
    async function strip() {
      const me = ++job, s = fit(film, 800), x = film.getContext('2d'), n = Math.max(4, Math.round(s.w / 64)), w = film.width / n, h = film.height;
      for (let i = 0; i < n && me === job && !dead; i++) { await seek(fv, w0 + (span * (i + 0.5)) / n).catch(() => {}); if (me !== job || dead || fv.readyState < 2) return; const f = Math.max(w / fv.videoWidth, h / fv.videoHeight), a = w / f, b = h / f; x.drawImage(fv, (fv.videoWidth - a) / 2, (fv.videoHeight - b) / 2, a, b, i * w, 0, w + 1, h); }
    }
    const win = $('#win', root); let wt;
    if (win) { range(win); win.oninput = () => { range(win); if (on) run(false); w0 = (win.value / 1000) * (c.dur - span); sel = null; c.in = w0; c.out = Math.min(c.dur, w0 + Math.min(MAX_CLIP, 15)); touch(); pick(); jump(w0); clearTimeout(wt); wt = setTimeout(strip, 180); }; win.onchange = () => { c.poster = ''; needPosters(); if (c.track && !tracked(c)) toast('You’ll need to track this part'); $('#tk', root).lastChild.textContent = tracked(c) ? 'Track again' : 'Track'; }; }
    $$('.strip button', root).forEach((b) => (b.onclick = () => { editId = b.dataset.id; show('edit'); })); const cu = $('.strip [aria-current]', root); if (cu) cu.parentNode.scrollLeft = cu.offsetLeft - cu.parentNode.clientWidth / 2 + 42;
    $('.dock .btn').onclick = () => { if (!tracked(c)) { run(false); return track(r.clips.indexOf(c)); } const nx = l[l.indexOf(c) + 1]; if (nx) { editId = nx.id; show('edit'); } else go('details'); };

    pick();
    fileUrl(c).then((u) => { load(fv, u, w0).then(strip).catch(() => {}); return load(v, u, IN(c)); }).then(() => { if (dead) return; if (on) run(true); }).catch(() => { if (!dead) toast('This clip couldn’t be opened'); });
    loop(() => {
      if (v.readyState >= 2) { if (on && !scrub && !v.seeking && (v.currentTime > OUT(c) - 0.03 || v.ended)) { v.currentTime = IN(c); if (v.paused) v.play().catch(() => {}); } fit(cv, 1280); G.clipFrame(cv.getContext('2d'), cv.width, cv.height, v, c, r.marker); }
      ph.style.left = E.clamp(X(v.currentTime || 0), 0, 100) + '%';
    });
    screens.edit.debug = { c, v };
  };

  /* ---------- hire an expert ---------- */
  const usd = '$' + X.price.toFixed(2), each = '$' + (X.extraClip % 1 ? X.extraClip.toFixed(2) : X.extraClip);
  const face = () => `<div class="av">${X.photo ? `<img src="${esc(X.photo)}" alt="${esc(X.first)}">` : '<img class="mk" src="mark.png" alt="">'}</div>`;
  const who = () => `<div class="who">${face()}<div><b>${esc(X.name)}</b><span class="sub">${esc(X.role)}</span></div></div>`;
  const tipsHtml = () => { const k = Object.keys(X.order); return `<div><div class="lab">Best order for your position</div><div class="ord">${segHtml(k.map((q) => [q, q]), k[0], 'Position')}</div><ol class="steps1"></ol></div><div><div class="lab">Before you send your clips</div><dl class="tips">${X.tips.map((q) => `<div><dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd></div>`).join('')}</dl></div>`; };
  function tipsOn(root) { const o = $('.steps1', root), put = (k) => (o.innerHTML = X.order[k].map((q) => `<li>${esc(q)}</li>`).join('')); segOn($('.ord .seg', root), put); put(Object.keys(X.order)[0]); }
  function tipsSheet() { const s = sheet(`<h2>How to organize your clips</h2>${tipsHtml()}<button class="btn gold wide" id="tk1">Got it</button>`); tipsOn(s.el); $('#tk1', s.el).onclick = s.close; }

  screens.expert = (root) => {
    const sent = P.hire.sent, demo = P.sample.clips.find(tracked);
    root.innerHTML = `<div class="screen hirepg enter"><section class="xtop"><div class="head"><h1>Don’t want to make it yourself?</h1><p class="sub">Hire an expert. Send your clips and ${esc(X.first)} makes the whole reel for you.</p></div>
      <div class="group pad">${who()}${X.quote ? `<p class="quote">${esc(X.quote)}</p>` : ''}</div>
      <div class="group">${X.resume.filter((q) => q[1]).map((q) => `<div class="kv"><span>${esc(q[0])}</span><b>${esc(q[1])}</b></div>`).join('')}</div></section>
    <section class="xwork"><h2>Work</h2><div id="wk">${segHtml([['hand', 'Made by hand'], ['app', 'Made with the app']], 'hand', 'Kind of work')}</div><div id="wv"></div></section>
    <section><h2>What you get</h2><ul class="ticks">${X.includes.map((q) => `<li>${ic('check')}<span>${esc(q)}</span></li>`).join('')}</ul></section>
    <section><h2>How it works</h2><ol class="steps1"><li>Send your clips and tell us how to spot you.</li><li>${esc(X.first)} makes the reel.</li><li>You get a finished 1080p video by email.</li></ol>${X.turnaround ? `<div class="group"><div class="kv"><span>Ready in</span><b>${esc(X.turnaround)}</b></div></div>` : ''}</section>
    <section class="xtips"><h2>How to organize your clips</h2><p class="sub">This helps whether you hire ${esc(X.first)} or make the reel yourself.</p><div class="xt">${tipsHtml()}</div></section></div>
    <div class="dock"><button class="btn gold" id="cta">${sent ? 'See your order' : `Hire ${esc(X.first)} for ${usd}`}</button></div>`;
    const wv = $('#wv', root); let off = [];
    const stop = () => { off.forEach((f) => f()); off = []; }; leave.push(stop);
    // Plays in place, one at a time. If the browser can't stream the file, fetch the whole thing first.
    const playWork = (w, box) => {
      off.forEach((f) => f()); off = [];
      const v = mkVideo(); v.controls = true; v.poster = w.img; v.setAttribute('aria-label', w.title); const cover = box.firstChild; box.replaceChildren(v); let url = '', dead = false;
      off.push(() => { dead = true; v.onerror = null; drop(v); box.replaceChildren(cover); if (url) URL.revokeObjectURL(url); });
      const bad = () => { if (!dead) toast('This reel couldn’t play. Try With sound.'); };
      v.onerror = async () => { if (dead || url) return; try { const r = await fetch(w.video); if (!r.ok) throw 0; url = URL.createObjectURL(await r.blob()); if (dead) return URL.revokeObjectURL(url); v.onerror = bad; v.src = url; v.play().catch(() => {}); } catch (e) { bad(); } };
      v.src = w.video; v.play().catch(() => {}); v.focus({ preventScroll: true });
    };
    const work = (k) => {
      stop();
      if (k === 'app') {
        if (!demo) return (wv.innerHTML = '<p class="sub">The sample reel couldn’t load.</p>');
        wv.innerHTML = `<div class="stage"><canvas role="img" aria-label="A play from the sample reel"></canvas></div><div class="wcap"><div><b>Sample reel</b><span class="sub">Tracked in this app</span></div><button class="text">Open it</button></div>`;
        $('.text', wv).onclick = () => { cur = 'sample'; go(P.sample.paid ? 'export' : 'clips'); };
        const n = leave.length; loopClip($('canvas', wv), demo, (x, W, H, v) => G.clipFrame(x, W, H, v, demo, P.sample.marker)); off = leave.splice(n);
      } else {
        wv.innerHTML = X.work.map((w, i) => `<div class="reel1"><div class="stage"><button data-i="${i}" aria-label="Play ${esc(w.title)}"><img src="${esc(w.img)}" alt=""><span class="round">${ic('play')}</span></button></div><div class="wcap"><div><b>${esc(w.title)}</b><span class="sub">${esc(w.sub)}</span></div><a class="text" href="${esc(w.link)}" target="_blank" rel="noopener">With sound</a></div></div>`).join('');
        $$('.stage button', wv).forEach((b) => (b.onclick = () => { if (b.parentNode) playWork(X.work[+b.dataset.i], b.parentNode); }));
      }
    };
    segOn($('#wk .seg', root), work); work('hand'); tipsOn($('.xt', root)); $('#cta', root).onclick = () => go('hire');
  };

  screens.hire = (root) => {
    const h = P.hire, mine = P.mine.clips.filter((c) => c.status === 'ready'), i = P.mine.info;
    const vids = () => h.files.length, linked = () => (h.link.trim() ? Math.max(0, Math.floor(+h.linkN) || 0) : 0), used = () => vids() + (h.useClips ? mine.length : 0) + linked(), over = `An order holds up to ${X.topClips} clips`, extra = () => Math.max(0, used() - X.maxClips), due = () => '$' + (X.price + extra() * X.extraClip).toFixed(2);
    const line = (a, b) => `<div class="kv"><span>${a}</span><b>${esc(b)}</b></div>`, clips = () => [vids() ? `${vids()} uploaded` : '', h.useClips && mine.length ? `${mine.length} from this app` : '', h.link ? `${linked()} by link` : ''].filter(Boolean).join(', ');
    if (h.sent) {
      root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Your order is in</h1><p class="sub">This was a test. Nothing was charged and nothing was sent. In the finished app, ${esc(X.first)} gets your clips and emails you the reel.</p></div><div class="group">${line('Player', h.name)}${line('Title slide', [h.position, G.klass(h), h.team].filter(Boolean).join(', '))}${line('Outro contact', h.contact || h.coachContact)}${line('How to spot you', h.spot)}${line('Clips', h.got || '')}${line('Email', h.email)}${h.link ? line('Link', h.link) : ''}${line('Total', h.due || usd)}</div></div><div class="dock"><button class="btn soft" id="cta">Clear this test order</button></div>`;
      $('#cta', root).onclick = () => { h.files.forEach((q) => DB.del(q.id)); DB.del('hpic'); P.hire = blankHire(); saveNow(); go('expert'); }; return;
    }
    if (!h.name && i.first) { h.name = `${i.first} ${i.last}`.trim(); h.position = h.position || i.position; h.year = h.year || i.year; h.team = h.team || i.team; h.coach = h.coach || i.coach; h.coachContact = h.coachContact || i.contact; h.gpa = h.gpa || i.gpa; const st = i.stats.filter((q) => q.n && q.l).map((q) => ({ ...q })); if (st.length) h.stats = st; }
    // Everything the profile already knows is filled in, unless they typed something else here.
    { const q = P.mail.mine.pro || {}; h.year = h.year || i.year; ['height', 'weight', 'foot'].forEach((k) => (h[k] = h[k] || (window.Check[k] && q[k] && !window.Check[k](q[k]) ? '' : q[k]) || '')); } h.college = i.college || '';
    const row = (k, label, a) => `<label class="f"><span>${label}</span><input data-k="${k}" value="${esc(h[k])}" ${a}></label>`, pick = (k, label, o) => `<label class="f"><span>${label}</span><select data-k="${k}"><option value="">Choose</option>${o.map((q) => `<option ${String(q) === String(h[k]) ? 'selected' : ''}>${q}</option>`).join('')}</select></label>`;
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Tell ${esc(X.first)} about you</h1><p class="sub">This is everything needed to make your reel, title slide and outro.</p></div><div class="panel">
      <section><div class="lab">Your clips<span id="fs"></span></div><label class="add up1 file" id="drop">${ic('plus')}<span>Upload clips</span><small>${X.maxClips} included, then ${each} each</small><input type="file" accept="video/*,.mov,.mp4,.m4v" multiple aria-label="Upload clips"></label><div class="group ups" id="fl"></div>
        <div class="group ups">${mine.length ? `<label class="f sw1"><span>Send the ${mine.length} clip${mine.length > 1 ? 's' : ''} you added here</span><input type="checkbox" role="switch" id="uc" ${h.useClips ? 'checked' : ''}></label>` : ''}${row('link', 'Or a link', 'type="url" inputmode="url" autocapitalize="off" placeholder="Drive, Hudl or Veo" maxlength="400"')}${row('linkN', 'Clips in link', `type="number" inputmode="numeric" min="1" max="${X.topClips}" placeholder="How many"`)}${row('spot', 'Find me by', 'placeholder="White 14" maxlength="60" aria-label="Jersey color and number"')}</div><p class="note">Find me by is your jersey color and number. If you use a link, make sure anyone can open it. <button class="text" id="ht" type="button">How to organize your clips</button></p></section>
      <section><div class="lab">Title slide</div><div class="group"><div class="photo"><div class="av" id="pv"></div><div><div class="btn soft file"><span id="pt"></span><input type="file" id="pi" accept="image/*" aria-label="Choose a player photo"></div></div></div>${row('name', 'Name', 'autocomplete="name" placeholder="Required" maxlength="48"')}${pick('position', 'Position', POS)}${pick('year', h.college ? 'HS grad year' : 'Grad year', gradYears(h.year))}${row('team', 'Team', 'placeholder="School or club" maxlength="60"')}${row('colors', 'Team colors', 'placeholder="Navy and white" maxlength="40"')}${row('height', 'Height', 'placeholder="5 ft 10" maxlength="16"')}${row('weight', 'Weight', 'placeholder="Optional" maxlength="16"')}${pick('foot', 'Strong foot', ['Right', 'Left', 'Both'])}</div><p class="note">Pick a sharp photo of only you in uniform. The background gets cut out.</p></section>
      <section><div class="lab">Stats and honors<span>Up to 4 stats</span></div><div class="group" id="st"></div><div class="group ups">${row('honors', 'Honors', 'placeholder="All State, captain" maxlength="160"')}${row('gpa', 'GPA', 'inputmode="decimal" placeholder="Optional" maxlength="5"')}<label class="f sw1"><span>Show GPA in the video</span><input type="checkbox" role="switch" id="sg" ${h.showGpa ? 'checked' : ''}></label></div></section>
      <section><div class="lab">Outro</div><div class="group">${row('contact', 'Your contact', 'placeholder="Email, phone or Instagram" maxlength="80"')}${row('coach', 'Coach name', 'placeholder="Optional" maxlength="48"')}${row('coachContact', 'Coach contact', 'placeholder="Email or phone" maxlength="80"')}</div><p class="note">This shows at the end of your video so coaches can reach you. Ask your coach first.</p></section>
      <section><div class="lab">Anything else<span>Optional</span></div><textarea data-k="notes" rows="3" maxlength="600" placeholder="Favorite plays, or what to leave out" aria-label="Anything else">${esc(h.notes)}</textarea></section>
      <section><div class="lab">Where to send the reel</div><div class="group">${row('email', 'Email', 'type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="Required" maxlength="120"')}</div></section>
      <div class="group"><label class="f sw1"><span>I have the right to share these clips and photo</span><input type="checkbox" role="switch" id="ok1" ${h.ok ? 'checked' : ''}></label></div></div></div>
      <div class="dock"><button class="btn gold" id="cta"></button></div>`;
    $$('[data-k]', root).forEach((n) => (n.oninput = () => { h[n.dataset.k] = n.value; save(); }));
    $('#sg', root).onchange = (e) => { h.showGpa = e.target.checked; save(); };

    /* clips */
    let wasExtra = extra();
    const count = () => { const x = extra(), tot = h.files.reduce((a, b) => a + b.size, 0); $('#fs', root).textContent = `${used()} clip${used() === 1 ? '' : 's'}${x ? `, ${x} extra` : ''}${tot ? ', ' + mb(tot) : ''}`; $('#cta', root).textContent = 'Review order, ' + due(); $('[data-k=linkN]', root).closest('.f').hidden = !h.link.trim(); if (x && !wasExtra) toast(`${X.maxClips} clips are included. Extra clips are ${each} each.`); wasExtra = x; };
    ['link', 'linkN'].forEach((k) => ($(`[data-k=${k}]`, root).oninput = (e) => { h[k] = e.target.value; save(); count(); }));
    const list = () => {
      const n = $('#fl', root); count(); n.hidden = !h.files.length;
      n.innerHTML = h.files.map((q, i) => `<div class="up"><div><b>${esc(q.name)}</b><small class="${q.gone ? 'bad' : ''}">${q.gone ? 'Add this file again' : mb(q.size)}</small></div><button data-i="${i}" aria-label="Remove ${esc(q.name)}">${ic('close')}</button></div>`).join('');
      $$('button', n).forEach((b) => (b.onclick = () => { const q = h.files.splice(+b.dataset.i, 1)[0]; DB.del(q.id); save(); list(); }));
    };
    const isPic = (f) => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name);
    const take = (fs) => {
      const ok = fs.filter((f) => f.size > 0 && !isPic(f) && (/^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(f.name))), bad = fs.length - ok.length; let full = false;
      ok.forEach((f, n) => {
        const was = h.files.find((q) => q.name === f.name && q.size === f.size); if (was && !was.gone) return; if (!was && used() >= X.topClips) return (full = true);
        const q = was || { id: 'h' + Date.now().toString(36) + n, name: f.name, size: f.size }; q.gone = false; if (!was) h.files.push(q);
        // Very large files are not copied into the browser, so they need adding again after a reload.
        Promise.resolve(f.size < 5e8 && DB.put(q.id, f)).then((kept) => { if (!kept && screen === 'hire') toast('Big file added. Keep this page open until you order.'); });
      });
      if (full) toast(over + (h.useClips && mine.length ? ', counting the ones from this app' : '')); else if (fs.some(isPic)) toast('Add your photo under Title slide'); else if (bad) toast(bad > 1 ? `${bad} files aren’t videos` : 'That file isn’t a video'); save(); list();
    };
    const dz = $('#drop', root), di = $('input', dz); di.onchange = () => { take([...di.files]); di.value = ''; }; dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over'); dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('over'); take([...e.dataTransfer.files]); }; list();

    /* player photo: the original is kept for the edit, the small copy is only for this page */
    const pic = () => { $('#pv', root).innerHTML = h.pic ? `<img src="${esc(h.pic)}" alt="Your photo">` : ic('person'); $('#pt', root).textContent = h.pic ? 'Change photo' : 'Add a player photo'; };
    const setPic = async (b) => {
      const u = URL.createObjectURL(b), im = new Image();
      try { im.src = u; await im.decode(); } catch (e) { URL.revokeObjectURL(u); return toast('That photo couldn’t be read. Try a JPG or PNG.'); }
      const s = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'); x.fillStyle = '#1c1c1e'; x.fillRect(0, 0, 180, 180); x.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) * 0.2, s, s, 0, 0, 180, 180); URL.revokeObjectURL(u);
      if (!(await DB.put('hpic', b))) return toast('That photo couldn’t be saved. Free up some space and try again.');
      h.pic = c.toDataURL('image/jpeg', 0.82); save(); if (screen === 'hire' && root.isConnected && $('#pv', root)) pic(); if (s < 600) toast('That photo is small and may look blurry. A bigger one is better.');
    };
    $('#pi', root).onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) setPic(f); }; pic();
    if (!h.pic && i.photo && !h.picAsked) { h.picAsked = true; fetch(i.orig || i.photo).then((r) => r.blob()).then(setPic).catch(() => {}); }

    const stats = () => {
      const b = $('#st', root); b.innerHTML = h.stats.map((s, n) => `<div class="stat"><input data-i="${n}" data-q="n" value="${esc(s.n)}" placeholder="12" aria-label="Stat ${n + 1} number" maxlength="4" inputmode="decimal"><input data-i="${n}" data-q="l" value="${esc(s.l)}" placeholder="Goals" aria-label="Stat ${n + 1} name" maxlength="18"><button data-i="${n}" aria-label="Remove stat ${n + 1}">${ic('close')}</button></div>`).join('') + (h.stats.length < 4 ? `<button class="text" style="padding:0 18px;min-height:52px;width:100%">${ic('plus')}Add a stat</button>` : '');
      $$('input', b).forEach((n) => (n.oninput = () => { if (n.dataset.q === 'n') { const v = statNum(n.value); if (v !== n.value) n.value = v; } h.stats[n.dataset.i][n.dataset.q] = n.value; save(); })); $$('.stat button', b).forEach((n) => (n.onclick = () => { h.stats.splice(+n.dataset.i, 1); stats(); save(); })); const a = $('.text', b); if (a) a.onclick = () => { h.stats.push({ n: '', l: '' }); stats(); const q = $$('input', b); q[q.length - 2].focus(); };
    }; stats();

    const uc = $('#uc', root); if (uc) uc.onchange = () => { h.useClips = uc.checked; if (used() > X.topClips) { h.useClips = uc.checked = false; toast(over + '. Remove some uploads first.'); } save(); list(); }; $('#ok1', root).onchange = (e) => { h.ok = e.target.checked; save(); }; $('#ht', root).onclick = tipsSheet;
    const stop = (sel, m) => { const n = $(sel, root); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); toast(m); };
    $('#cta', root).onclick = () => {
      ['name', 'spot', 'link', 'email', 'team', 'contact', 'coach', 'coachContact'].forEach((k) => (h[k] = h[k].trim()));
      if (h.link && !/^https?:\/\//i.test(h.link) && /^[\w-]+(\.[\w-]+)+/.test(h.link)) { h.link = 'https://' + h.link; $('[data-k=link]', root).value = h.link; }
      if (h.files.some((q) => q.gone)) return stop('#drop input', 'Add the missing files again, or remove them');
      if (h.link && !linked()) return stop('[data-k=linkN]', 'How many clips are in the link?');
      if (used() > X.topClips) return stop('#drop input', over + '. Remove a few to continue.');
      if (h.link && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(h.link)) return stop('[data-k=link]', 'That link doesn’t look right');
      if (!clips()) return stop('#drop input', 'Upload your clips or add a link');
      if (!h.spot) return stop('[data-k=spot]', 'Add your jersey color and number');
      if (!h.pic) return stop('#pi', 'Add a player photo for your title slide');
      if (!h.name) return stop('[data-k=name]', 'Add your name');
      if (!h.position) return stop('[data-k=position]', 'Choose your position');
      if (!h.year) return stop('[data-k=year]', 'Choose your grad year');
      if (!h.team) return stop('[data-k=team]', 'Add your school or club');
      if (h.gpa && !window.Check.gpa(h.gpa)) return stop('[data-k=gpa]', 'Type your GPA like 3.5');
      if (h.height && !window.Check.height(h.height)) return stop('[data-k=height]', 'Type your height like 5\'10"');
      if (h.weight && !window.Check.weight(h.weight)) return stop('[data-k=weight]', 'Type your weight like 150 lb');
      if (!h.contact && !h.coachContact) return stop('[data-k=contact]', 'Add a way for coaches to reach you');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(h.email)) return stop('[data-k=email]', h.email ? 'Check your email address' : 'Add your email');
      if (!h.ok) return stop('#ok1', 'Turn on the last switch to continue');
      save(); if ($('.veil.on')) return;
      const s = sheet(`<h2>Check your order</h2><div class="who"><div class="av"><img src="${esc(h.pic)}" alt="Your photo"></div><div><b>${esc(h.name)}</b><span class="sub">${esc([h.position, G.klass(h)].join(', '))}</span></div></div><div class="lines"><div><span>Team</span><b class="cut1">${esc(h.team)}</b></div><div><span>Outro contact</span><b class="cut1">${esc(h.contact || h.coachContact)}</b></div><div><span>Clips</span><b class="cut1">${esc(clips())}</b></div><div><span>Send reel to</span><b class="cut1">${esc(h.email)}</b></div><div><span>Made by ${esc(X.first)}, up to ${X.maxClips} clips</span><b>${usd}</b></div>${extra() ? `<div><span>${extra()} extra clip${extra() > 1 ? 's' : ''} at ${each}</span><b>$${(extra() * X.extraClip).toFixed(2)}</b></div><div><b>Total</b><b>${due()}</b></div>` : ''}<div><span>Payment</span><b>Online</b></div></div><p class="sub">Check the spelling, it goes in your video. This is a test: nothing is charged or sent.</p><button class="btn gold wide">Pay ${due()} online (test)</button>`);   // hiring is only ever paid online, never through the app store
      $('.btn', s.el).onclick = (e) => { e.target.disabled = true; e.target.textContent = 'Paying'; setTimeout(() => { if (!s.el.isConnected || !$('.veil.on')) return; h.got = clips(); h.due = due(); h.sent = Date.now(); saveNow(); s.close(); show('hire'); }, 700); };
    };
  };

  /* ---------- Google Drive ---------- */
  const DRIVE = 'Google Drive';
  let drv; const driveApi = () => drv || (drv = Promise.race([Promise.resolve().then(() => (window.claude && claude.use ? claude.use('mcp') : null)).catch(() => null), new Promise((ok) => setTimeout(ok, 9000, null))]));
  const mb = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB');
  const longest = (o, best) => { best = best || ''; if (typeof o === 'string') return o.length > best.length ? o : best; if (o && typeof o === 'object') for (const k in o) best = longest(o[k], best); return best; };
  function drive(add) {
    let box = null, dl = null;
    const s = sheet(`<h2>Google Drive</h2><div id="gb"><div class="spin" style="margin:24px auto"></div></div>`, { onClose: () => { box = null; if (dl) dl.abort(); } }); box = $('#gb', s.el); box.style.cssText = 'display:grid;gap:14px';
    const ios = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, droid = /Android/.test(navigator.userAgent);
    const files = (note) => {
      if (!box) return;
      const steps = ios ? ['Have the Google Drive app on this phone, signed in.', 'Tap Choose from Drive below, then Choose Files.', 'Tap Browse, then Google Drive. If you don’t see it, tap the three dots, Edit, and turn Drive on.', 'Pick your clips. Big files work too.'] : droid ? ['Tap Choose from Drive below.', 'Open the menu in the top corner and pick Drive.', 'Pick your clips. Big files work too.'] : ['Open drive.google.com and find your clip.', 'Right click it and choose Download.', 'Then choose it below, or drag it onto Add clips.'];
      box.innerHTML = `${note ? `<div class="test">${esc(note)}</div>` : ''}<ol>${steps.map((q) => `<li>${q}</li>`).join('')}</ol><div class="btn gold wide file"><span>${ios || droid ? 'Choose from Drive' : 'Choose the file'}</span><input type="file" accept="video/*,.mov,.mp4,.m4v" multiple aria-label="Choose clips from Google Drive"></div>`;
      $('input', box).onchange = (e) => { const f = [...e.target.files]; if (f.length) { s.close(); add(f); } };
    };
    const says = { needs_reauth: 'Your Google Drive needs reconnecting in your Claude settings, under Connectors.', server_not_connected: 'Google Drive isn’t connected to your Claude account, so here’s the other way.', selection_required: 'You have more than one Google Drive connected. Pick one when Claude asks, then try again.', approval_required: 'Drive needs your OK before this page can see your videos.', not_in_manifest: 'Drive is turned off for this page, so here’s the other way.', consent_required: 'Drive needs your OK before this page can see your videos.' };
    async function list(api, text) {
      const n = $('.files', box), me = (list.n = (list.n || 0) + 1); n.innerHTML = '<div class="spin" style="margin:24px auto"></div>';
      try {
        const q = `mimeType contains 'video/'` + (text ? ` and title contains '${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : '');
        const a = await api.callTool(DRIVE, 'search_files', { query: q, orderBy: 'modifiedTime desc', pageSize: 30, excludeContentSnippets: true }); if (!box || me !== list.n) return;
        let d = a.payload; if (typeof d === 'string') d = JSON.parse(d); const f = (d && d.files) || [];
        n.innerHTML = f.length ? f.map((q, i) => `<button data-i="${i}"><b>${esc(q.title)}</b><small>${mb(+q.fileSize || 0)}</small><i>Add</i></button>`).join('') : `<p class="sub" style="padding:14px 0">${text ? 'No videos with that name.' : 'No videos in your Drive yet.'}</p>`;
        $$('button', n).forEach((b) => (b.onclick = () => grab(api, f[+b.dataset.i], b)));
      } catch (e) { if (box && me === list.n) files(says[e.code] || 'Drive didn’t answer. Here’s the other way.'); }
    }
    const tooBig = (q) => { files(`${q.title} is ${mb(+q.fileSize || 0)}, too big to bring in directly.`); if (/^https:\/\/drive\.google\.com\//.test(q.viewUrl || '')) { const a = document.createElement('a'); a.className = 'btn soft wide'; a.href = q.viewUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open it in Drive'; box.append(a); } };
    async function grab(api, q, b) {
      if (+q.fileSize > 6e7) return tooBig(q);
      $$('.files button', box).forEach((n) => (n.disabled = true)); $('i', b).innerHTML = '<div class="spin"></div>'; dl = new AbortController();
      try {
        const a = await api.callTool(DRIVE, 'download_file_content', { fileId: q.id }, { cache: false, signal: dl.signal }); if (!box) return;
        const raw = longest([a.payload, a.content]).replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, ''), bin = atob(raw), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        if (+q.fileSize && u.length < +q.fileSize * 0.98) throw { code: 'response_too_large' };
        const name = /\.(mp4|mov|m4v|webm)$/i.test(q.title) ? q.title : q.title + '.mp4'; dl = null; s.close(); add([new File([u], name, { type: /^video\//.test(q.mimeType) ? q.mimeType : 'video/mp4' })]);
      } catch (e) { if (!box) return; if (says[e.code]) files(says[e.code]); else tooBig(q); }
    }
    driveApi().then((api) => {
      if (!box) return; if (!api) return files();
      box.innerHTML = `<input class="find" type="search" placeholder="Search your videos" aria-label="Search your videos" enterkeyhint="search"><div class="files"></div><button class="text" style="justify-self:center">Choose from my device instead</button>`;
      let t; $('.find', box).oninput = (e) => { clearTimeout(t); t = setTimeout(() => box && $('.files', box) && list(api, e.target.value.trim()), 400); }; $('.text', box).onclick = () => files(); list(api, '');
    });
  }

  /* ---------- details ---------- */
  const TEAM = [['Gold', '#d6ac4e'], ['Red', '#c8202f'], ['Blue', '#1f5fd6'], ['Navy', '#16305f'], ['Green', '#1b8a4b'], ['Purple', '#6b3fc4'], ['White', '#f5f5f2']];
  const POS = ['Goalkeeper', 'Center back', 'Left back', 'Right back', 'Left wing back', 'Right wing back', 'Defensive midfielder', 'Central midfielder', 'Attacking midfielder', 'Left midfielder', 'Right midfielder', 'Left winger', 'Right winger', 'Striker'];
  // This year and the next seven, plus the year they already saved. A transfer finished high school a while ago.
  const gradYears = (was) => { const y = new Date().getFullYear(), l = Array.from({ length: 8 }, (_, n) => y + n); return window.Check.year(was) && !l.includes(+was) ? [+was].concat(l).sort((a, b) => a - b) : l; };
  const photos = {}; function photo(info) { if (!info.photo) return null; if (photos.src !== info.photo) { const i = new Image(); i.src = info.photo; photos.src = info.photo; photos.img = i; } return photos.img; }
  // A still from the player's own clips, used far out of focus behind the intro and outro.
  const films = {}; function film(r) { const c = r.clips.find((q) => q.poster && tracked(q)) || r.clips.find((q) => q.poster); if (!c) return null; if (films.src !== c.poster) { const i = new Image(); i.src = c.poster; films.src = c.poster; films.img = i; } return films.img.complete ? films.img : null; }
  screens.details = (root) => {
    const r = R(), f = r.info;
    const row = (k, label, a) => `<label class="f"><span>${label}</span><input data-k="${k}" value="${esc(f[k])}" ${a || ''}></label>`;
    root.innerHTML = `<div class="screen"><div class="duo enter"><div class="stick"><div class="stage"><canvas role="img" aria-label="Live preview of your intro card"></canvas><div class="grabph" hidden></div><button class="round play" aria-label="Play the intro">${ic('play')}</button></div></div><div class="panel"><h1>About you</h1>
    <div class="group">${row('first', 'First name', 'autocomplete="given-name" placeholder="Required" maxlength="30"')}${row('last', 'Last name', 'autocomplete="family-name" placeholder="Required" maxlength="30"')}
    <label class="f"><span>Position</span><select data-k="position"><option value="">Choose</option>${POS.map((p) => `<option ${p === f.position ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    <label class="f"><span>${G.klass(f) === 'Transfer' ? 'HS grad year' : 'Grad year'}</span><select data-k="year"><option value="">Choose</option>${gradYears(f.year).map((q) => `<option ${String(q) === String(f.year) ? 'selected' : ''}>${q}</option>`).join('')}</select></label>${row('team', 'Team', 'placeholder="Club or school" maxlength="40"')}</div>
    <div><div class="lab">Positions on the pitch<span>Optional</span></div><div class="group"><label class="f sw1" id="spw"><span>Show where I play</span><input type="checkbox" role="switch" ${f.showSpots ? 'checked' : ''}></label><div id="spp"></div></div><p class="note">Plays for 3 seconds after your title slide.</p></div>
    <div><div class="group">${row('gpa', 'GPA', 'inputmode="decimal" placeholder="Optional" maxlength="5"')}<label class="f sw1"><span>Show GPA in the video</span><input type="checkbox" role="switch" ${f.showGpa ? 'checked' : ''}></label></div></div>
    <div><div class="lab">Stats<span>Up to 4</span></div><div class="group" id="st"></div></div>
    <div><div class="lab">Photo and color</div><div class="group"><div class="photo"><div class="av"></div><div class="btn soft file"><span id="pt"></span><input type="file" accept="image/*" aria-label="Choose a photo"></div></div><label class="f sw1" id="bgr" hidden><span>Remove background</span><input type="checkbox" role="switch"></label><div class="psz" hidden><div class="lab"><b>Size</b><span id="pzv"></span></div><input type="range" id="pz" max="200" step="1" aria-label="Photo size"><div class="lab"><b>Left or right</b><button class="text" id="prs">Reset</button></div><input type="range" id="px" min="-100" max="100" step="1" aria-label="Photo position, left or right"><div class="lab"><b>Up or down</b></div><input type="range" id="py" min="-100" max="100" step="1" aria-label="Photo position, down to up"><p class="note" style="padding:0 0 8px">Or drag the photo in the preview.</p></div><div style="padding:16px 18px"><div class="sw">${TEAM.map((q) => `<button data-c="${q[1]}" style="background:${q[1]}" aria-label="${q[0]}" aria-pressed="${q[1] === f.color}"></button>`).join('')}<label aria-label="Any color"><input type="color" value="${f.color}" aria-label="Any color"></label></div></div></div></div>
    <div><div class="lab">Coach contact</div><div class="group">${row('coach', 'Name', 'placeholder="Optional" maxlength="40"')}${row('contact', 'Email or phone', 'placeholder="Optional" maxlength="60"')}</div><p class="note">This shows at the end of your video. Ask your coach first.</p></div></div></div></div><div class="dock"><button class="btn gold">Watch my reel</button></div>`;
    const cv = $('.stage canvas', root), pb = $('.play', root); let t = 5.4, playing = false, dirty = true, look = 'intro'; const ch = () => { look = 'intro'; dirty = true; save(); };
    // Pick a formation, then tap the spots on a small pitch. Two center backs count as one position.
    const spp = (keep) => {
      const box = $('#spp', root), team = G.formOf(f); f.spots = (f.spots || []).filter((id) => team.some((q) => q.id === id)); box.hidden = !f.showSpots; if (!f.showSpots) return (box.innerHTML = ''); const on = G.spotsOf(f), old = $('.forms', box), sx = old ? old.scrollLeft : 0;
      box.innerHTML = `<div class="forms" role="group" aria-label="Formation">${Object.keys(G.FORMS).map((k) => `<button class="pl" data-f="${k}" aria-pressed="${k === f.form}">${k}</button>`).join('')}</div><div class="pit" role="group" aria-label="Tap where you play"><svg viewBox="0 0 68 105" preserveAspectRatio="none" aria-hidden="true"><path d="M0 52.500h68M13.800 0v16.500h40.400V0M13.800 105V88.500h40.400V105M24.800 0v5.500h18.400V0M24.800 105v-5.500h18.400v5.500"/><ellipse cx="34" cy="52.500" rx="9.150" ry="9.150"/></svg>${team.map((q) => { const s = on.find((x) => x.id === q.id); return `<button data-s="${q.id}" aria-pressed="${!!s}" class="${s && !s.n ? 'main' : ''}" aria-label="${q.name}" style="left:${((q.x + 34) / 68) * 100}%;bottom:${(q.z / 105) * 100}%">${q.tag}</button>`; }).join('')}</div><p class="note">${on.length ? 'Gold is your main position. Tap a spot to add it or take it off.' : 'Tap where you play. Your main position first.'}</p>`;
      $('.forms', box).scrollLeft = sx;
      $$('[data-f]', box).forEach((b) => (b.onclick = () => { const names = [...new Set(G.spotsOf(f).map((q) => q.name))]; f.form = b.dataset.f; f.spots = names.flatMap((n) => G.formOf(f).filter((q) => q.name === n).map((q) => q.id)); ch(); look = 'spots'; spp(`[data-f="${f.form}"]`); }));
      $$('[data-s]', box).forEach((b) => (b.onclick = () => { const id = b.dataset.s, n = f.spots.indexOf(id), q = team.find((x) => x.id === id), names = new Set(G.spotsOf(f).map((x) => x.name)); if (n >= 0) f.spots.splice(n, 1); else if (!names.has(q.name) && names.size > 2) return toast('Up to 3 positions. Tap one to take it off.'); else f.spots.push(id); ch(); look = 'spots'; spp(`[data-s="${id}"]`); }));
      if (keep && $(keep, box)) $(keep, box).focus({ preventScroll: true });
    }; spp();
    $('#spw input', root).onchange = (e) => { f.showSpots = e.target.checked; if (f.showSpots && !f.spots.length && f.position) { const has = (k) => G.FORMS[k].some((q) => q.name === f.position), k = has(f.form) ? f.form : Object.keys(G.FORMS).find(has); if (k) { f.form = k; f.spots = G.FORMS[k].filter((q) => q.name === f.position).map((q) => q.id); } } ch(); if (G.spotsOf(f).length) look = 'spots'; spp(); };
    $$('[data-k]', root).forEach((n) => (n.oninput = () => { if (n.dataset.k === 'gpa') { const g = window.Check.num(n.value); if (g !== n.value) n.value = g; } f[n.dataset.k] = n.value; ch(); })); $('[data-k=gpa]', root).onchange = (e) => { if (e.target.value && !window.Check.gpa(e.target.value)) { e.target.value = f.gpa = ''; ch(); toast('Type your GPA like 3.5'); } }; $('.sw1:not(#bgr):not(#spw) input', root).onchange = (e) => { f.showGpa = e.target.checked; ch(); };
    const stats = () => { const b = $('#st', root); b.innerHTML = f.stats.map((s, i) => `<div class="stat"><input data-i="${i}" data-q="n" value="${esc(s.n)}" placeholder="12" aria-label="Stat ${i + 1} number" maxlength="4" inputmode="decimal"><input data-i="${i}" data-q="l" value="${esc(s.l)}" placeholder="Goals" aria-label="Stat ${i + 1} name" maxlength="18"><button data-i="${i}" aria-label="Remove stat ${i + 1}">${ic('close')}</button></div>`).join('') + (f.stats.length < 4 ? `<button class="text" style="padding:0 18px;min-height:52px;width:100%">${ic('plus')}Add a stat</button>` : ''); $$('input', b).forEach((n) => (n.oninput = () => { if (n.dataset.q === 'n') { const v = statNum(n.value); if (v !== n.value) n.value = v; } f.stats[n.dataset.i][n.dataset.q] = n.value; ch(); })); $$('.stat button', b).forEach((n) => (n.onclick = () => { f.stats.splice(+n.dataset.i, 1); stats(); ch(); })); const a = $('.text', b); if (a) a.onclick = () => { f.stats.push({ n: '', l: '' }); stats(); const q = $$('input', b); q[q.length - 2].focus(); }; }; stats();
    const col = (v) => { f.color = v; $$('.sw button', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === v)); ch(); }; $$('.sw button', root).forEach((b) => (b.onclick = () => col(b.dataset.c))); $('.sw input', root).oninput = (e) => col(e.target.value);
    // A new photo shows at once, then the player is lifted out of it. The original stays, so the switch can bring it back.
    let job = 0, busy = false;
    const sizer = () => { const z = $('#pz', root), x = $('#px', root), y = $('#py', root); $('.grabph', root).hidden = $('.psz', root).hidden = !f.photo || busy; y.value = f.py; y.style.setProperty('--p', (f.py + 100) / 2 + '%'); z.min = 60; z.max = f.cut ? 200 : 400; if (f.pz > z.max) f.pz = +z.max; z.value = f.pz; x.value = f.px; z.style.setProperty('--p', ((f.pz - z.min) / (z.max - z.min)) * 100 + '%'); x.style.setProperty('--p', (f.px + 100) / 2 + '%'); $('#pzv', root).textContent = f.pz + '%'; $('#prs', root).disabled = f.pz === 100 && !f.px && !f.py; };
    $('#pz', root).oninput = (e) => { f.pz = +e.target.value; sizer(); ch(); }; $('#px', root).oninput = (e) => { f.px = Math.abs(+e.target.value) < 4 ? 0 : +e.target.value; sizer(); ch(); }; $('#prs', root).onclick = () => { f.pz = 100; f.px = 0; f.py = 0; sizer(); ch(); };
    $('#py', root).oninput = (e) => { f.py = Math.abs(+e.target.value) < 4 ? 0 : +e.target.value; sizer(); ch(); };
    { const g = $('.grabph', root); let s = null; g.onpointerdown = (e) => { if (playing) pb.onclick(); s = { x: e.clientX, y: e.clientY, px: f.px, py: f.py, k: 1920 / cv.getBoundingClientRect().width }; g.setPointerCapture(e.pointerId); e.preventDefault(); }; g.onpointermove = (e) => { if (!s) return; f.px = Math.round(E.clamp(s.px + ((e.clientX - s.x) * s.k) / 3.2, -100, 100)); f.py = Math.round(E.clamp(s.py - ((e.clientY - s.y) * s.k) / 4, -100, 100)); sizer(); ch(); }; g.onpointerup = g.onpointercancel = () => (s = null); }
    const face = () => { $('.av', root).innerHTML = busy ? '<div class="spin"></div>' : f.photo ? `<img src="${esc(f.photo)}" alt="Your photo">` : ic('person'); $('.av', root).classList.toggle('cut', !!f.cut && !busy); $('#pt', root).textContent = busy ? 'Removing background' : f.photo ? 'Change photo' : 'Add a photo'; const b = $('#bgr', root); b.hidden = !f.photo || (f.cut && !f.orig); $('input', b).checked = !!f.cut || busy; $('input', b).disabled = busy; sizer(); };
    const show = (src, cut) => { f.photo = src; f.cut = cut; const p = photo(f); if (p.complete) dirty = true; else p.onload = () => (dirty = true); face(); ch(); };
    const lift = async (img) => {
      const me = ++job, src = f.orig; busy = true; face(); let u = null, why = 'Couldn’t find you in that photo, so it’s staying as is';
      try { u = await Cutout.cut(img); } catch (e) { why = 'Couldn’t remove the background here, so your photo is staying as is'; }
      if (me !== job) return; busy = false; if (f.orig !== src) return; if (u) return show(u, true); face(); toast(why);
    };
    const open = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); face();
    $('.photo input', root).onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return; const u = URL.createObjectURL(file); let i; e.target.value = ''; job++; busy = false;
      try { i = await open(u); } catch (x) { URL.revokeObjectURL(u); face(); return toast('That photo couldn’t be read'); }
      const k = Math.min(1, 1200 / Math.max(i.naturalWidth, i.naturalHeight)), q = document.createElement('canvas'); q.width = i.naturalWidth * k; q.height = i.naturalHeight * k; q.getContext('2d').drawImage(i, 0, 0, q.width, q.height);
      const done = /png|webp/.test(file.type) && Cutout.clear(i), src = q.toDataURL(done ? 'image/webp' : 'image/jpeg', 0.84);
      f.orig = done ? '' : src; f.pz = 100; f.px = f.py = 0; show(src, done); if (!done) await lift(i); URL.revokeObjectURL(u);
    };
    $('#bgr input', root).onchange = async (e) => { if (!e.target.checked) return show(f.orig, false); if (!f.orig) f.orig = f.photo; try { await lift(await open(f.orig)); } catch (x) { face(); } };
    pb.onclick = () => { playing = !playing; if (playing) t = 0; else t = 5.4; pb.innerHTML = ic(playing ? 'pause' : 'play'); pb.setAttribute('aria-label', playing ? 'Stop' : 'Play the intro'); dirty = true; };
    const redo = () => (dirty = true); addEventListener('resize', redo); leave.push(() => removeEventListener('resize', redo)); if (document.fonts) Promise.all([document.fonts.load('40px Anton'), document.fonts.load('700 40px "Barlow Condensed"')]).then(redo).catch(() => {}); const ph = photo(f); if (ph && !ph.complete) ph.onload = redo; needPosters().then(redo);
    loop((dt) => { if (playing) { t += dt; if (t >= G.INTRO + (G.spotsOf(f).length ? G.SPOTS : 0)) pb.onclick(); dirty = true; } if (!dirty) return; dirty = false; fit(cv); const bg = film(r), late = playing && t >= G.INTRO; if (G.spotsOf(f).length && (late || (!playing && look === 'spots'))) G.spots(cv.getContext('2d'), cv.width, cv.height, late ? t - G.INTRO : 2.2, f); else G.intro(cv.getContext('2d'), cv.width, cv.height, t, f, photo(f), bg); if (!G.mark.complete || (!bg && r.clips.some((c) => c.poster))) dirty = true; });
    $('.dock .btn').onclick = () => { if (!f.first.trim() || !f.last.trim()) { const n = $(f.first.trim() ? '[data-k=last]' : '[data-k=first]', root); n.focus(); n.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); return toast('Add your name first'); } go('export'); };
  };

  /* ---------- the whole reel ---------- */
  class Reel {
    constructor(cv, o) {
      this.cv = cv; this.o = o; this.r = R(); this.x = cv.getContext('2d');
      this.snd = o.snd || null; this.segs = [{ k: 'intro', d: G.INTRO }, ...(G.spotsOf(this.r.info).length ? [{ k: 'spots', d: G.SPOTS }] : []), ...ready().map((c) => ({ k: 'clip', c, d: LEN(c) })), { k: 'outro', d: G.OUTRO }]; let t = 0; this.segs.forEach((s) => { s.at = t; t += s.d; }); this.total = t;
      this.v = [mkVideo(), mkVideo()]; this.has = [-1, -1]; this.i = 0; this.t = 0; this.on = false; this.busy = false; this.dead = false; this.job = 0;
    }
    async prep(i) { const s = this.segs[i]; if (!s || s.k !== 'clip') return null; let a = this.has.indexOf(i); if (a >= 0) { await this['p' + a]; return this.v[a]; } a = this.has[0] === this.i && this.segs[this.i].k === 'clip' ? 1 : 0; this.has[a] = i; this['p' + a] = fileUrl(s.c).then((u) => load(this.v[a], u, IN(s.c))); try { await this['p' + a]; } catch (e) { this.has[a] = -1; throw e; } return this.v[a]; }
    get video() { return this.v[this.has.indexOf(this.i)]; }
    // next = the reel moving on by itself, so the music keeps its place instead of jumping
    async goto(i, t, next) {
      const job = ++this.job; this.busy = true; if (this.snd) this.snd.off(); if (this.o.gap) this.o.gap(true); this.v.forEach((v) => v.pause());
      let v = null; try { v = await this.prep(i); if (v && job === this.job) await seek(v, IN(this.segs[i].c) + (t || 0)); } catch (e) { if (job !== this.job || this.dead) return; this.busy = false; this.fail = true; toast('One clip couldn’t play'); if (this.o.fail) return this.o.fail(this.segs[i].c); }
      if (job !== this.job || this.dead) return; this.i = i; this.t = t || 0; this.draw(); if (this.on && v) await v.play().catch(() => {}); this.busy = false; if (this.snd && !this.dead) { if (!next) this.snd.at(this.now); if (this.on) this.snd.on(); } if (this.o.gap) this.o.gap(false); this.prep(i + 1).catch(() => {});
    }
    play() { this.on = true; if (this.i === this.segs.length - 1 && this.t >= this.segs[this.i].d - 0.05) return this.goto(0, 0); if (this.snd && !this.busy) this.snd.on(); const v = this.segs[this.i].k === 'clip' && this.video; if (v) return v.play().catch(() => {}); this.prep(this.i + 1).catch(() => {}); }
    pause() { this.on = false; if (this.snd) this.snd.off(); this.v.forEach((v) => v.pause()); }
    tick(dt) { if (this.dead || this.busy || !this.on) return; if (this.snd) this.snd.level((this.total - this.now) / 2); const s = this.segs[this.i], v = s.k === 'clip' && this.video; if (v) this.t = Math.max(0, v.currentTime - IN(s.c)); else this.t += dt; if (this.t >= s.d - (v ? 0.045 : 0) || (v && v.ended)) { if (this.i < this.segs.length - 1) { this.goto(this.i + 1, 0, true); return; } this.t = s.d; this.draw(); this.on = false; if (this.snd) this.snd.off(); if (this.o.end) this.o.end(); return; } this.draw(); }
    draw() { const { x, cv, r } = this, s = this.segs[this.i], W = cv.width, H = cv.height; if (s.k === 'spots') G.spots(x, W, H, this.t, r.info); else if (s.k === 'intro') G.intro(x, W, H, this.t, r.info, photo(r.info), film(r)); else if (s.k === 'outro') G.outro(x, W, H, this.t, r.info, photo(r.info), film(r)); else if (this.video) { G.clipFrame(x, W, H, this.video, s.c, r.marker); G.bug(x, W, H, 1); } if (this.o.mark && !r.paid) G.watermark(x, W, H); }
    get now() { return this.segs[this.i].at + this.t; }
    music(snd) { if (this.snd) this.snd.kill(); this.snd = snd; if (!snd) return; snd.at(this.now); if (this.on && !this.busy) snd.on(); }
    kill() { this.dead = true; this.job++; if (this.snd) this.snd.kill(); this.v.forEach(drop); }
  }

  /* ---------- preview, pay, export ---------- */
  /* ---------- moving a reel to another phone or link ---------- */
  // Only the edits travel, as text. The videos stay on the phone and get picked again, then matched by length and picture.
  const MOVE = 'ASRREEL', WAIT = 'Pick this video again', waiting = (r) => r.clips.filter((c) => c.moved && c.status === 'bad');
  const inClaude = () => !!(window.claude && claude.use);
  async function look(src) { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 16; c.height = 9; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 16, 9); const d = x.getImageData(0, 0, 16, 9).data, o = []; for (let k = 0; k < d.length; k += 4) o.push(Math.round((d[k] + d[k + 1] + d[k + 2]) / 3)); return o; }
  const squeeze = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new S('deflate'))).arrayBuffer());
  async function packReel(r) {
    const clips = [];
    for (const c of r.clips) { if (!(c.dur > 0)) continue; const { name, file, dur, aspect, h, gap, fx, long } = c, t = c.track; clips.push({ name, file, dur, aspect, h, gap, fx, long, in: c.in, out: c.out, track: t && { keys: t.keys, h: t.h, shakeCut: t.shakeCut }, see: c.poster ? await look(c.poster).catch(() => null) : c.see }); }
    let u = new TextEncoder().encode(JSON.stringify({ clips, music: r.music, marker: r.marker, info: { ...r.info, orig: '' } })), z = 0; if (window.CompressionStream) { u = await squeeze(u, CompressionStream); z = 1; }
    let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return MOVE + z + ':' + btoa(s) + ':';
  }
  // Pasted text can be anything, so only known fields come in, each checked.
  async function unpackReel(text) {
    const m = String(text).replace(/\s/g, '').match(/ASRREEL([01]):([A-Za-z0-9+/=]+):/); if (!m) throw Error('code');
    let u = Uint8Array.from(atob(m[2]), (q) => q.charCodeAt(0)); if (m[1] === '1') u = await squeeze(u, DecompressionStream);
    const o = JSON.parse(new TextDecoder().decode(u)), b = blank(), T = (v, n) => String(v == null ? '' : v).slice(0, n), N = (v, a, z, d) => (typeof v === 'number' && isFinite(v) ? E.clamp(v, a, z) : d), HEX = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d), I = o.info || {}, M = o.marker || {};
    b.marker = { kind: ['arrow', 'spotlight', 'circle'].includes(M.kind) ? M.kind : 'arrow', color: HEX(M.color, '#e3222b'), size: N(M.size, 70, 160, 100) }; if (typeof M.gap === 'number') b.marker.gap = N(M.gap, 0, 1, 0.45);
    ['first', 'last', 'position', 'year', 'gpa', 'team', 'coach', 'contact'].forEach((k) => (b.info[k] = T(I[k], 60))); b.info.showGpa = I.showGpa === true; b.info.also = (Array.isArray(I.also) ? I.also : []).map((v) => T(v, 30)).filter((v) => v && v !== b.info.position).slice(0, 2); b.info.college = /^(19|20)\d\d$/.test(String(I.college || '')) ? String(I.college) : ''; b.info.showSpots = I.showSpots === true; if (G.FORMS[I.form]) b.info.form = I.form; if (Array.isArray(I.spots)) b.info.spots = I.spots.map(String).filter((s) => G.formOf(b.info).some((q) => q.id === s)); if (window.MUSIC.some((q) => q.k === o.music)) b.music = o.music; b.info.color = HEX(I.color, '#d6ac4e');
    if (Array.isArray(I.stats)) b.info.stats = I.stats.slice(0, 4).map((q) => ({ n: T(q && q.n, 8), l: T(q && q.l, 18) })); if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(I.photo)) { b.info.photo = I.photo; b.info.cut = I.cut === true; b.info.pz = N(I.pz, 60, 400, 100); b.info.px = N(I.px, -100, 100, 0); b.info.py = N(I.py, -100, 100, 0); }
    b.clips = (Array.isArray(o.clips) ? o.clips : []).slice(0, MAX_CLIPS).filter((c) => c && c.dur > 0).map((c, i) => {
      const dur = N(c.dur, 0.1, 36000, 1), t = c.track, keys = t && Array.isArray(t.keys) ? t.keys.filter((k) => Array.isArray(k) && k.length === 3 && k.every((n) => typeof n === 'number' && isFinite(n))) : [], h = N(c.h, 0.002, 2, 0.06);
      const n = { id: 'u' + Date.now().toString(36) + 'm' + i, name: T(c.name, 40) || 'Clip ' + (i + 1), dur, aspect: N(c.aspect, 0.1, 10, 16 / 9), h, status: 'bad', why: WAIT, moved: true, track: keys.length > 1 ? { keys, weak: [], h: N(t.h, 0.002, 2, h), shakeCut: N(t.shakeCut, 0, 1, 0) } : null };
      if (Array.isArray(c.file)) n.file = [T(c.file[0], 300), +c.file[1] || 0]; if (N(c.out, 0, dur, 0) > N(c.in, 0, dur, 0)) { n.in = N(c.in, 0, dur, 0); n.out = N(c.out, 0, dur, dur); } if (typeof c.gap === 'number') n.gap = N(c.gap, 0, 1, 0.45); if (c.long === true) n.long = true;
      n.fx = (Array.isArray(c.fx) ? c.fx : []).filter((f) => f && ['zoom', 'near'].includes(f.k) && f.b > f.a).slice(0, 40).map((f) => ({ k: f.k, a: N(f.a, 0, dur, 0), b: N(f.b, 0, dur, dur), ...(f.k === 'zoom' ? { z: N(f.z, 1, 3, 1.5), s: ['smooth', 'punch', 'push'].includes(f.s) ? f.s : 'smooth' } : {}) }));
      if (Array.isArray(c.see) && c.see.length === 144) n.see = c.see.map((q) => N(q, 0, 255, 0)); return n;
    });
    if (!b.clips.length) throw Error('empty'); return b;
  }
  // Phones often rename a video when it is picked, so the name can't be trusted. Same length and same picture can.
  async function twin(r, v) {
    let best = null, low = 22;
    for (const q of waiting(r)) { if (Math.abs(q.dur - v.duration) > 0.3 || Math.abs(q.aspect - v.videoWidth / v.videoHeight) > 0.06) continue; let d = 21; if (q.see) { const a = await look(await poster(v, IN(q) + LEN(q) * 0.4)).catch(() => null); if (a) d = a.reduce((s, n, i) => s + Math.abs(n - q.see[i]), 0) / a.length; } if (d < low) { low = d; best = q; } }
    return best;
  }
  function copySheet() {
    const s = sheet(`<h2>Move your reel</h2><p class="sub">This copies every cut, marker, zoom and detail. Open the other app link, go to Clips and tap Paste a reel. Then pick the same videos from your phone.</p><button class="btn gold wide" id="cp" disabled>Getting it ready</button><button class="btn soft wide" id="cx">Close</button>`), b = $('#cp', s.el); $('#cx', s.el).onclick = s.close;
    packReel(R()).then((code) => { b.disabled = false; b.textContent = 'Copy my reel'; b.onclick = async () => {
      let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { const t = document.createElement('textarea'); t.value = code; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0'; s.el.append(t); t.select(); t.setSelectionRange(0, code.length); try { ok = document.execCommand('copy'); } catch (q) { /* not allowed */ } t.remove(); }
      b.textContent = ok ? 'Copied. Now open the other link' : 'Copy my reel'; if (!ok) toast('This browser wouldn’t copy it. Try Safari or Chrome.');
    }; }).catch(() => { s.close(); toast('Your reel couldn’t be copied'); });
  }
  function pasteSheet() {
    const s = sheet(`<h2>Paste a reel</h2><p class="sub">In the other app, go to Export and tap Move my reel. Then paste it here.${P.mine.clips.length ? ' It replaces the reel you have here now.' : ''}</p><textarea id="pt1" rows="3" placeholder="Tap here, then Paste" aria-label="Paste your reel" autocapitalize="off" spellcheck="false"></textarea><button class="btn gold wide" id="pg">Bring it in</button>`), t = $('#pt1', s.el), b = $('#pg', s.el); let text = '';
    t.onpaste = (e) => { const d = e.clipboardData && e.clipboardData.getData('text'); if (!d) return; e.preventDefault(); text = d; t.value = d.length > 60 ? d.slice(0, 40) + '…' : d; b.focus(); }; t.oninput = () => (text = '');
    b.onclick = async () => {
      b.disabled = true; let n; try { n = await unpackReel(text || t.value); } catch (e) { b.disabled = false; return toast('That isn’t a full reel. Copy it again and paste it here.'); }
      const was = P.mine.info; if (!n.info.first) n.info = was; else if (!n.info.photo && was.photo) ['photo', 'orig', 'cut', 'pz', 'px', 'py'].forEach((k) => (n.info[k] = was[k])); if (P.mine.flyer) n.flyer = P.mine.flyer;
      P.mine.clips.forEach((c) => forget(c.id)); P.mine = n; cur = 'mine'; editId = ''; saveNow(); s.close(); show('clips');
    };
  }
  // Plays the finished file on its own, clean, so it can be screen recorded where saving is blocked.
  function watch(blob) {
    const u = URL.createObjectURL(blob), n = document.createElement('div'); n.className = 'watch'; n.setAttribute('role', 'dialog'); n.setAttribute('aria-label', 'Your finished reel');
    n.innerHTML = `<video controls preload="auto" aria-label="Your finished reel"></video><div class="two"><button class="btn soft">Close</button><button class="btn gold">Full screen</button></div>`; const v = $('video', n), [a, b] = $$('button', n); v.src = u; $('#over').append(n); b.focus();
    a.onclick = () => { v.pause(); n.remove(); URL.revokeObjectURL(u); };
    b.onclick = () => { try { const f = v.requestFullscreen ? v.requestFullscreen() : v.webkitEnterFullscreen && v.webkitEnterFullscreen(); if (f && f.catch) f.catch(() => {}); } catch (e) { /* plays in place */ } v.play().catch(() => {}); };
  }
  function stuck(blob) {
    const mine = cur === 'mine', s = sheet(`<h2>Can’t save it here?</h2><p class="sub">Claude, the site this test runs on, only lets some people save files. Your reel is safe.</p><button class="btn gold wide" id="wa">Watch full screen and record it</button>${mine ? '<button class="btn soft wide" id="mv">Move my reel to another link</button>' : ''}<p class="sub">To record it: start your phone’s screen recording, tap Full screen, then turn your phone sideways.</p>`);
    $('#wa', s.el).onclick = () => { s.close(); watch(blob); }; if (mine) $('#mv', s.el).onclick = () => { s.close(); copySheet(); };
  }

  const again = `<button id="last">My videos${ic('next')}</button><button id="anew">Start a new reel${ic('next')}</button>`;
  async function lastVideo() { if (cur === 'mine') return go('videos'); const r = R(), b = await DB.get('done-' + cur); if (b) return doneSheet(null, b); r.done = 0; save(); toast('That video isn’t on this device anymore. Export it again.'); if (screen === 'export') show('export'); }
  screens.export = (root) => {
    const r = R(), l = ready(), miss = todo().length, n = left();
    if (!l.length || !r.info.first) { const a = !l.length; blankStep(root, a ? 'No clips yet' : 'Almost there', a ? 'Add at least one clip to see your reel.' : 'Add your name to see your reel.', a ? 'Add clips' : 'Add details', a ? 'clips' : 'details'); if (r.done) { $('.screen', root).insertAdjacentHTML('beforeend', `<div class="group links" style="margin-top:22px">${again}</div>`); $('#last', root).onclick = lastVideo; $('#anew', root).onclick = fresh; } return; }
    root.innerHTML = `<div class="screen"><div class="duo enter"><div class="stick"><div class="stage"><canvas role="img" aria-label="Preview of your reel"></canvas><button class="round play" aria-label="Play">${ic('play')}</button></div></div><div class="panel"><div><div class="line"></div><div class="meta"><span id="nm">Intro</span><span id="tm"></span></div></div><div style="display:grid;gap:8px"><h1 id="ttl"></h1><p class="sub" id="ds"></p></div>
    ${lostText()}${miss ? `<div class="test">${miss} clip${miss > 1 ? 's have' : ' has'} no marker yet. <button class="text" id="ms" style="padding:0;min-height:30px">Track now</button></div>` : ''}<div class="price" id="pr"><div><b style="font-size:17px;letter-spacing:-.01em">Clean 1080p video</b><div class="sub">${n ? 'No watermark, yours to keep' : 'One payment, up to 3 exports'}</div></div><b>${n ? leftText(n) : '$' + price()}</b></div><div class="group links"><button id="mus"><span>${ic('note')}Music</span><em class="val" id="mun"></em>${ic('next')}</button><button data-g="details" id="spb"><span>${ic('target')}Positions on the pitch</span><em class="val">${G.spotsOf(r.info).length ? 'On' : 'Off'}</em>${ic('next')}</button><button data-g="edit">Trim, zoom or fix a clip${ic('next')}</button><button data-g="marker">Change the marker${ic('next')}</button><button data-g="details">Edit details${ic('next')}</button><button data-g="coaches">Email it to coaches${ic('next')}</button><button data-g="expert">Have an expert make it, ${usd}${ic('next')}</button>${cur === 'mine' ? `<button id="mvr">Move my reel${ic('next')}</button>` : ''}${r.done ? again : ''}</div></div></div></div><div class="dock"><button class="btn gold" id="cta"></button></div>`;
    const cv = $('.stage canvas', root), pb = $('.play', root), reel = new Reel(cv, { mark: true, end: () => btn() }); leave.push(() => reel.kill());
    $('.line', root).innerHTML = reel.segs.map((s, i) => `<button data-i="${i}" style="--d:${s.d}" aria-label="Go to ${s.k === 'clip' ? esc(s.c.name) : s.k}"><b><i></i></b></button>`).join(''); const bars = $$('.line i', root);
    const btn = () => { pb.innerHTML = ic(reel.on ? 'pause' : 'play'); pb.setAttribute('aria-label', reel.on ? 'Pause' : 'Play'); }; pb.onclick = () => { if (!reel.on && r.music && !reel.snd) reel.music(tune(r.music)); reel.on ? reel.pause() : reel.play(); btn(); };
    const mun = () => { const m = window.MUSIC.find((q) => q.k === r.music); $('#mun', root).textContent = m ? m.name : 'None'; }; mun();
    $('#mus', root).onclick = () => { reel.pause(); btn(); pickMusic(r, () => { reel.music(null); if (r.music) reel.music(tune(r.music)); mun(); }); };
    $$('.line button', root).forEach((b) => (b.onclick = () => reel.goto(+b.dataset.i, 0)));
    const paint = () => { $('#ttl', root).textContent = 'Your reel is ready'; $('#ds', root).textContent = 'Watch it all the way through. Check your name, grad year and coach contact.'; $('#cta', root).textContent = n ? (r.done ? 'Export again' : 'Export my video') : `Get my video, $${price()}`; if (!reel.t && !reel.i) { reel.t = 5.4; reel.draw(); reel.t = 0; } else reel.draw(); };
    const first = () => { fit(cv, 1280); paint(); }; first(); if (document.fonts) document.fonts.ready.then(() => { if (!reel.dead && !reel.on && reel.i === 0 && !reel.t) first(); }); reel.prep(1).catch(() => {});
    const rs = () => { fit(cv, 1280); paint(); }; addEventListener('resize', rs); leave.push(() => removeEventListener('resize', rs));
    loop((dt) => { reel.tick(dt); const n = reel.now; $('#tm', root).textContent = clock(n) + ' / ' + clock(reel.total); const s = reel.segs[reel.i], nm = s.k === 'clip' ? s.c.name : s.k === 'spots' ? 'Positions' : s.k === 'intro' ? 'Intro' : 'Outro'; if ($('#nm', root).textContent !== nm) $('#nm', root).textContent = nm; bars.forEach((b, i) => (b.style.transform = `scaleX(${i < reel.i ? 1 : i > reel.i ? 0 : E.clamp(reel.t / s.d, 0, 1)})`)); });
    $$('[data-g]', root).forEach((b) => (b.onclick = () => go(b.dataset.g))); if (miss) $('#ms', root).onclick = () => go('track');
    if ($('#mvr', root)) $('#mvr', root).onclick = () => { reel.pause(); btn(); copySheet(); };
    $('#cta', root).onclick = () => { reel.pause(); btn(); pay(reel.total, miss); };
    if (r.done) { $('#anew', root).onclick = fresh; $('#last', root).onclick = lastVideo; }
  };

  /* ---------- music: only tracks cleared for use in an app ---------- */
  const tune = (k, out) => { const m = Sound.track(k, out); m.ready.catch(() => toast('The music didn’t load. Check your connection.')); return m; };
  function pickMusic(r, then) {
    let now = null; const hush = () => { if (now) now.kill(); now = null; };
    const s = sheet(`<h2>Add music</h2><p class="sub">Tap one to hear it. They’re all free to use in your video.</p><div class="group links tunes">${[{ k: '', name: 'No music', feel: '' }, ...window.MUSIC].map((m) => `<button data-m="${m.k}" aria-pressed="${(r.music || '') === m.k}"><span><b>${m.name}</b>${m.feel ? `<small>${m.feel}</small>` : ''}</span>${ic('check')}</button>`).join('')}</div><button class="btn gold wide">Done</button>`, { onClose: () => { hush(); then(); } });
    $$('[data-m]', s.el).forEach((b) => (b.onclick = () => { hush(); r.music = b.dataset.m; save(); $$('[data-m]', s.el).forEach((q) => q.setAttribute('aria-pressed', q === b)); if (r.music) { now = tune(r.music); now.on(); } })); $('.btn', s.el).onclick = s.close;
  }

  function fresh() {
    const s = sheet(`<h2>Start a new reel?</h2><p class="sub">${cur === 'mine' ? 'Your finished videos stay in My videos. The clips and edits for this reel are cleared. Your profile stays.' : 'This puts the sample back how it was.'}</p><button class="btn gold wide" id="yes1">Start a new reel</button><button class="btn soft wide" id="no1">Not yet</button>`);
    $('#no1', s.el).onclick = s.close;
    $('#yes1', s.el).onclick = async () => { s.close(); if (cur === 'sample') DB.del('done-sample'); if (cur === 'sample') P.sample = await makeSample(); else { const was = P.mine; was.clips.forEach((c) => forget(c.id)); P.mine = blank(); P.mine.info = was.info; if (was.flyer) P.mine.flyer = was.flyer; } editId = ''; saveNow(); go('clips'); };
  }

  /* ---------- exports: the one payment gives 3, Starter gives 1 a month, Pro gives 5 a month (set in pay.js) ---------- */
  const DAY30 = 2592e6, onPlan = () => { const p = P.mail.mine.plan; if (!p) return 0; const from = p.at + Math.floor((Date.now() - p.at) / DAY30) * DAY30; return Math.max(0, perMonth(p.key) - P.made.filter((t) => t >= from).length); };
  const perMonth = (k) => (window.PAY.plans.find((q) => q.key === k) || {}).exports || 0;
  const left = () => (cur === 'sample' ? Infinity : onPlan() + P.extra);
  const useOne = () => { if (cur === 'sample') return; if (onPlan()) P.made.push(Date.now()); else if (P.extra) P.extra--; };   // only a finished video counts
  const known = () => !!(P.mail.mine.plan || P.bought), price = () => (known() ? window.PAY.again.price : window.TeamCode.on() && !window.TeamCode.live() ? window.PAY.team.price : PRICE);   // already a customer? The next video costs less
  const addThree = () => { P.extra += window.PAY.reel.exports; P.bought = 1; save(); };
  const paidUp = () => cur === 'sample' || !!P.mail.mine.plan || !!P.bought || P.extra > 0;
  const leftText = (n) => (n === Infinity ? 'Included' : `${n} export${n === 1 ? '' : 's'} left`);
  function pay(total, miss) {
    if (cur === 'mine') { const m = missing(); if (m.length) return bring(m, 'Getting your clips', () => pay(total, miss)); }
    if (over()) { const s = sheet(`<h2>Your reel is ${clock(over())} too long</h2><p class="sub">Reels stop at 5 minutes, because coaches move on. 2 to 4 minutes is best. Trim a few clips or take out the weakest ones.</p><button class="btn gold wide" id="pb">Go to my clips</button><button class="btn soft wide" id="nb">Not now</button>`); $('#nb', s.el).onclick = s.close; $('#pb', s.el).onclick = () => { s.close(); go('clips'); }; return; }
    const n = left(), ready = () => {
      const k = left(), s = sheet(`<h2>Ready to export?</h2>${lostText()}${miss ? `<div class="test">${miss} clip${miss > 1 ? 's have' : ' has'} no marker.</div>` : ''}${away() ? `<div class="test">${away()} clip${away() > 1 ? 's are' : ' is'} still saving on your other device, so ${away() > 1 ? 'they' : 'it'} won’t be in this video yet.</div>` : ''}<p class="sub">Making the video takes about ${clock(total)}. ${k === Infinity ? 'You can still make changes and export again.' : `This uses 1 of your ${k} export${k === 1 ? '' : 's'}. Check your name, grad year and coach contact first.`}</p><button class="btn gold wide" id="pb">Export my video</button><button class="btn soft wide" id="nb">Keep editing</button>`);
      $('#nb', s.el).onclick = s.close; $('#pb', s.el).onclick = () => { s.close(); exportReel(total); };
    }, after = () => { save(); show('export'); setTimeout(ready, 320); };
    if (n) return ready();
    checkout((p) => { P.mail.mine.plan = p; after(); }, 'reel', '', after);
  }

  /* ---------- the Edit tab: start, keep editing, buy and find your video ---------- */
  screens.studio = (root) => {
    const r = P.mine, l = ready(), n = r.clips.length, miss = todo().length, long = l.find((c) => c.long), k = onPlan() + P.extra, v = P.vids, name = r.info.first && r.info.last;
    // One button, always the next thing to do.
    const next = !n ? ['Start my video', 'clips', 'Add your clips and we’ll walk you through it.'] : !l.length || long ? ['Keep editing', 'clips', !l.length ? 'Your clips need to be added again.' : 'Next, trim your long clips.'] : miss ? ['Keep editing', 'track', `Next, track yourself in ${miss} clip${miss > 1 ? 's' : ''}.`] : !name ? ['Keep editing', 'details', 'Next, add your name and details.'] : ['Watch and export', 'export', 'Your video is ready to watch.'];
    // What this video costs them, going by the plan they're on.
    const pl = P.mail.mine.plan, more = pl && new Date(pl.at + (Math.floor((Date.now() - pl.at) / DAY30) + 1) * DAY30).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), nx = P.extra ? `${P.extra} export${P.extra > 1 ? 's' : ''}` : '';
    const top = window.PAY.plans[window.PAY.plans.length - 1], full = window.PAY.plans.find((q) => pl && q.key === pl.key) || top;
    const deal = !pl ? [nx ? ['', 'check', 'Your video is paid for', `${nx} left`] : ['by', 'film', `Buy ${P.bought ? 'another' : 'your'} video, $${price()}`, P.bought ? `Your price as a customer. It’s $${PRICE} for new players.` : 'Editing is free. Pay once, or it’s included with a monthly plan.']]
      : onPlan() ? [['', 'check', `Free with ${full.name}`, `${full.exports > 1 ? `${onPlan()} of ${full.exports} videos` : '1 video'} left until ${more}${nx ? `, plus ${nx} you bought` : ''}`]]
      : nx ? [['', 'check', 'Your video is paid for', `${nx} left. ${full.exports} more free on ${more}.`]]
      : [['by', 'film', `Buy another video, $${price()}`, `You used your ${full.exports > 1 ? `${full.exports} free ones` : 'free one'}. ${full.exports} more on ${more}.`], ...(top.key === pl.key ? [] : [['un', 'spark', `Go ${top.name}`, `${top.exports} free videos every month.`]])];
    root.innerHTML = `<div class="screen slim enter pair"><div class="head" id="st0"><h1>Your highlight video</h1><p class="sub">${next[2]}</p></div><div class="panel" style="gap:16px"><div class="c1">
      ${n ? `<button class="group now1" id="nw"><div class="pic" data-poster="${r.clips[0].id}"></div><span><b>${n} clip${n > 1 ? 's' : ''}</b><small>${clock(reelLen())} long</small></span>${ic('next')}</button>` : ''}<button class="btn gold wide" id="go1">${next[0]}</button>${n ? '' : exCard()}</div><div class="c2">
      ${deal.map((q) => `<${q[0] ? `button id="${q[0]}"` : 'div'} class="group prow deal"><div class="av">${ic(q[1])}</div><span><b>${q[2]}</b><small>${q[3]}</small></span>${q[0] ? ic('next') : ''}</${q[0] ? 'button' : 'div'}>`).join('')}
      ${v.length ? `<div><div class="lab">Finished videos</div><div class="group">${v.slice(0, 2).map((q, i) => `<button class="prow" data-i="${i}"><div class="av">${ic('play')}</div><span><b>${esc(q.name)}</b><small>${new Date(q.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></span>${ic('next')}</button>`).join('')}</div>${v.length > 2 ? `<button class="text" id="av" style="padding:0">See all ${v.length}</button>` : ''}</div>` : ''}
      <button class="group prow" id="hx">${face()}<span><b>Have an expert make it</b><small>${esc(X.first)} makes it for you, ${usd}</small></span>${ic('next')}</button></div></div></div>`; if (!n) exOn(root);
    $('#go1', root).onclick = () => (next[1] === 'track' ? track(r.clips.indexOf(todo()[0])) : go(next[1])); if (n) { $('#nw', root).onclick = () => go('clips'); needPosters(); paintPosters(); }
    if ($('#by', root)) $('#by', root).onclick = () => { const back = () => { save(); show('studio'); toast('You’re all set. Export when your video is ready.'); }; checkout((p) => { P.mail.mine.plan = p; back(); }, 'reel', '', back); }; if ($('#un', root)) $('#un', root).onclick = () => checkout((p) => { P.mail.mine.plan = p; save(); show('studio'); }, 'all');
    $$('[data-i]', root).forEach((b) => (b.onclick = () => openVid(v[+b.dataset.i]))); if ($('#av', root)) $('#av', root).onclick = () => go('videos'); $('#hx', root).onclick = () => go('expert');
  };

  /* ---------- finished videos stay here, even after a new reel is started ---------- */
  screens.videos = (root) => {
    const v = P.vids, day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), n = onPlan() + P.extra;
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>My videos</h1><p class="sub">${v.length ? 'Save them again any time. It doesn’t use an export.' : 'Your finished videos will be here.'}</p></div><div class="panel" style="gap:16px">${v.length ? `<div class="group">${v.map((q, i) => `<button class="prow" data-i="${i}"><div class="av">${ic('film')}</div><span><b>${esc(q.name)}</b><small>${day(q.at)}, ${Math.max(1, Math.round(q.size / 1048576))} MB</small></span>${ic('next')}</button>`).join('')}</div>${window.Cloud.on && signed() ? cloudRow() : '<p class="note" style="padding:0">Kept in this browser on this device. Save a copy to your phone too.</p>'}` : ''}<button class="btn ${v.length ? 'soft' : 'gold'} wide" id="mk">${v.length ? 'Go to my reel' : 'Make your reel'}</button>${n && n !== Infinity ? `<p class="note mid" style="padding:0">${leftText(n)}</p>` : ''}</div></div>`;
    cloudOn(); $('#mk', root).onclick = () => { cur = 'mine'; go(v.length && ready().length ? 'export' : 'clips'); };
    $$('[data-i]', root).forEach((b) => (b.onclick = () => openVid(v[+b.dataset.i])));
  };
  async function openVid(q) {
    const b = await DB.get(q.k); if (b) return doneSheet(null, b, q); if (window.Cloud.has(q.k)) return bring([q.k], 'Getting your video', async () => { const n = await DB.get(q.k) || bring.last; if (n) doneSheet(null, n, q); });
    if (window.Cloud.on && signed()) return toast('This video is still saving on your other device'); P.vids = P.vids.filter((x) => x !== q); save(); if (screen === 'videos') show('videos'); toast('That video isn’t on this device anymore');
  }
  async function exportReel(total, won) {
    if ($('.veil.on .ring')) return;
    const song = R().music, types = song ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'] : ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const type = window.MediaRecorder && types.find((t) => MediaRecorder.isTypeSupported(t)), cv = document.createElement('canvas');
    if (!type || !cv.captureStream) { const s = sheet('<h2>This browser can’t export</h2><p class="sub">Update your phone or your browser, then try again.</p><button class="btn gold wide">OK</button>'); $('.btn', s.el).onclick = s.close; return; }
    cv.width = 1920; cv.height = 1080; let rec, stopped = false, lock, raf, reel; const parts = [];
    // The music is mixed straight into the recording. It has to start here, inside the tap, or phones keep it silent.
    const dest = song ? Sound.context().createMediaStreamDestination() : null, snd = song ? tune(song, dest) : null;
    const s = sheet(`<h2 class="mid">Making your video</h2><div class="ring"><svg viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="58" stroke="#2c2c2e"/><circle class="p" cx="66" cy="66" r="58"/></svg><span>0%</span></div><p class="sub mid">About ${clock(total)}. Keep this screen open.</p><button class="btn soft wide">Cancel</button>`, { lock: true });
    const vis = () => { if (stopped || !rec) return; if (document.hidden) { reel.pause(); if (rec.state === 'recording') rec.pause(); } else { if (rec.state === 'paused') rec.resume(); reel.play(); } };
    cv.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none'; document.body.append(cv);   // some phones only record a canvas that is on the page
    const quit = () => { stopped = true; cv.remove(); cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); if (lock) lock.release().catch(() => {}); if (reel) reel.kill(); else if (snd) snd.kill(); };
    $('.btn', s.el).onclick = () => { quit(); if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } s.close(); };
    try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) { /* optional */ }
    if (snd) try { await snd.ready; } catch (e) { if (stopped) return; quit(); s.close(); return toast('The music didn’t load, so nothing was exported. Try again.'); }   // never spend an export on a silent video
    if (stopped) return;
    const end = () => setTimeout(() => { if (!stopped && rec.state !== 'inactive') rec.stop(); }, 120);
    const fail = (c) => {
      if (stopped) return; quit(); if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } s.close();
      const q = sheet(`<h2>The export stopped</h2><p class="sub">${c && c.name ? `“${esc(c.name)}” couldn’t play. Try again, or remove that clip.` : 'Your reel is saved. Close other apps and tabs, then try again.'}</p><button class="btn gold wide" id="ag">Try again</button><button class="btn soft wide" id="nt">Not now</button>`);
      $('#nt', q.el).onclick = q.close; $('#ag', q.el).onclick = () => { q.close(); exportReel(total, won); };
    };
    reel = new Reel(cv, { snd, end, fail, gap: (g) => { if (!rec || rec.state === 'inactive') return; if (g && rec.state === 'recording') rec.pause(); if (!g && rec.state === 'paused') rec.resume(); } });
    reel.draw(); await reel.prep(1).catch(() => {}); if (stopped) return;
    try { const film1 = cv.captureStream(30); if (dest) dest.stream.getAudioTracks().forEach((q) => film1.addTrack(q)); rec = new MediaRecorder(film1, { mimeType: type, videoBitsPerSecond: Math.min(14e6, 2.5e9 / total) /* a 5 minute video stays near 300 MB, so phones don't run out of memory */, audioBitsPerSecond: 192e3 }); } catch (e) { quit(); s.close(); return toast('Export isn’t available here'); }
    rec.onerror = () => fail();
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => { if (stopped) return; const blob = new Blob(parts, { type: type.split(';')[0] }); if (blob.size < 20000) return fail(); quit(); exportReel.last = blob; if (won) won(); const r = R(), mine = cur === 'mine', at = Date.now(), k = mine ? 'vid-' + at : 'done-sample'; useOne(); save(); DB.put(k, blob).then((ok) => { if (!ok) return toast('This device is too full to keep a copy here. Save the video now.'); r.done = blob.size; if (mine) P.vids.unshift({ k, at, size: blob.size, name: `${r.info.first} ${r.info.last}`.trim() + ' highlight reel' }); save(); if (screen === 'export') show('export'); }); doneSheet(s, blob); };
    document.addEventListener('visibilitychange', vis); try { rec.start(1000); } catch (e) { return fail(); } reel.play(); let last = performance.now(), mark = -1, still = last; const ring = $('.p', s.el), num = $('.ring span', s.el);
    const f = (n) => { if (stopped) return; if (n - last > 1000) still = n; reel.tick(Math.min(0.1, (n - last) / 1000)); last = n; const k = E.clamp(reel.now / reel.total, 0, 1); ring.style.strokeDashoffset = 364 * (1 - k); num.textContent = Math.round(k * 100) + '%'; if (reel.now !== mark) { mark = reel.now; still = n; } else if (k < 1 && n - still > 15000) return fail(); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
  }
  // q = a video from My videos. Without it, this is the moment the export finished.
  function doneSheet(s, blob, q) {
    const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', f = R().info, name = `${q ? q.name : `${f.first} ${f.last} highlight reel`}.${ext}`.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}_ .'’-]/gu, '').replace(/ +/g, ' ').trim(); let seenUrl = '';
    if (s) s.close(); const d = sheet(`${q ? `<video controls playsinline preload="metadata" style="display:block;width:100%;aspect-ratio:16/9;border-radius:16px;background:#000" aria-label="Your finished reel"></video><h2 class="mid">${esc(q.name)}</h2>` : `<svg class="check" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25"/><path d="M18 29l7 7 14-15"/></svg><h2 class="mid">Go get recruited</h2><p class="sub mid">Your 1080p video is done. ${Math.max(1, Math.round(blob.size / 1048576))} MB.${cur === 'mine' ? ' You’ll find it in My videos.' : ''}</p>`}<button class="btn gold wide" id="sv">Save video</button><button class="btn soft wide" id="cl">Done</button>${cur === 'mine' ? '<button class="text" id="yt9" style="justify-self:center">Put it on YouTube for coaches</button>' : ''}${q ? '' : window.followHtml()}${q ? '<button class="text" id="dv" style="justify-self:center">Delete this video</button>' : ''}${inClaude() ? '<button class="text" id="cs" style="justify-self:center">Can’t save it?</button>' : ''}`, { onClose: () => seenUrl && setTimeout(() => URL.revokeObjectURL(seenUrl), 1000) });
    if (q) { $('video', d.el).src = seenUrl = URL.createObjectURL(blob); let sure = false; $('#dv', d.el).onclick = (e) => { if (!sure) { sure = true; e.currentTarget.textContent = 'Tap again to delete it for good'; return; } forget(q.k); P.vids = P.vids.filter((x) => x !== q); save(); d.close(); show(screen === 'studio' ? 'studio' : 'videos'); }; }
    $('#cl', d.el).onclick = d.close; if ($('#yt9', d.el)) $('#yt9', d.el).onclick = () => { d.close(); setTimeout(coachApi.howTube, 320); }; if ($('#cs', d.el)) $('#cs', d.el).onclick = () => { d.close(); stuck(blob); };
    $('#sv', d.el).onclick = async (ev) => {
      const b = ev.currentTarget; b.disabled = true; b.textContent = 'Saving'; const back = (m) => { b.disabled = false; b.textContent = 'Save video'; if (m) toast(m); };
      const dl = await Promise.race([saver, new Promise((ok) => setTimeout(ok, 8000, null))]);
      if (dl) { try { await dl.save({ filename: name, data: blob }); return back('Saved'); } catch (e) { const c = e && e.code; if (c === 'declined') return back(); if (c === 'rate_limited') return back('Wait a few seconds, then tap Save video again'); } }
      if (inClaude()) { d.close(); return stuck(blob); }   // Claude blocks normal downloads, so never pretend one started
      const file = new File([blob], name, { type: blob.type });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return back('Saved'); } catch (e) { if (e.name === 'AbortError') return back(); } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      back('Check your downloads. If it’s not there, open this link in Safari or Chrome.');
    };
  }

  const saver = Promise.resolve().then(() => (window.claude && claude.use ? claude.use('downloads') : null)).catch(() => null);

  const checkout = Checkout({ $, $$, esc, ic, sheet, toast, again: known, credit: addThree, reel: () => { cur = 'mine'; go('clips'); toast('You have 3 exports. Let’s make your video.'); }, plan: () => P.mail.mine.plan, has: () => !!(P.mail.mine.plan || P.extra), cancel: () => { P.mail.mine.plan = null; save(); show(screen); } });
  let clients = null; /* The advisor pages are optional. Without their files, nothing about them shows. */ const none1 = { on: false, card: () => '', wire: () => {}, with: () => false, says: () => '' }, talk1 = !window.Advisor ? none1 : window.Advisor({ $, $$, esc, ic, sheet, toast, go, screens, info: () => P.mine.info });
  const advisor = { card: () => (clients && clients.card()) || talk1.card(), wire: (root) => { talk1.wire(root); if (clients) clients.wire(root); } };
  const coachApi = CoachMail({ advisor, $, $$, esc, ic, sheet, toast, segHtml, segOn, go, up: (s, p) => (UP[s] = p), save, screens, face: () => { const b = $('#ac'); if (b) b.innerHTML = myPic(); }, info: () => R().info, mail: () => P.mail[cur], boxes: () => [P.mail.mine, P.mail.sample], isSample: () => cur === 'sample', POS, checkout });
  // What the video review needs to play someone's clips the same way the editor does.
  const clipsOf = (id) => (id === 'me' ? P.mine : id === 's1' ? P.sample : { clips: [] }).clips.filter((c) => c.status === 'ready');
  const posters = async () => { for (const n of $$('.rvi[data-poster]')) { const c = clipsOf('me').concat(clipsOf('s1')).find((q) => q.id === n.dataset.poster); if (!c) continue; if (!c.poster) { const v = mkVideo(); try { await load(v, await fileUrl(c), 0.1); c.poster = await poster(v, IN(c) + LEN(c) * 0.4); save(); } catch (e) { /* no picture, still works */ } drop(v); } if (c.poster) $$(`.rvi[data-poster="${CSS.escape(c.id)}"]`).forEach((q) => { if (!q.firstChild) q.innerHTML = `<img src="${c.poster}" alt="">`; }); } };
  const kit = { mkVideo, load, drop, fit, fileUrl, loop, IN, LEN, posters, frame: G.clipFrame, leave: (f) => leave.push(f), up: (s, p) => (UP[s] = p), clips: clipsOf, marker: (id) => (id === 'me' ? P.mine : P.sample).marker, reelOf: () => P.mine, edit: (c) => { cur = 'mine'; edit(c); },
    order: (ids) => { const at = (c) => { const i = ids.indexOf(c.id); return i < 0 ? 1e6 : i; }; P.mine.clips = P.mine.clips.map((c, i) => [c, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map((q) => q[0]); save(); },
    see: (n) => { const r = n.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 90) scrollTo({ top: scrollY + r.top - 84, behavior: calm.matches ? 'auto' : 'smooth' }); } };
  clients = !window.Clients ? none1 : window.Clients({ $, $$, esc, ic, sheet, toast, go, screens, kit, coach: coachApi, state: () => P });
  // The sample, played start to finish the way a coach would see it.
  const watchSample = () => {
    const was = cur; let on = true, reel = null; const s = sheet(`<h2>A finished sample</h2><p class="sub">This is how yours can look.</p><div class="stage"><canvas role="img" aria-label="The sample reel playing"></canvas><button class="round play" aria-label="Pause">${ic('pause')}</button></div><button class="btn gold wide" id="mk">Make mine</button><button class="btn soft wide" id="ed">See how it was edited</button>`, { onClose: () => { on = false; if (reel) reel.kill(); } }), cv = $('canvas', s.el), pb = $('.play', s.el);
    const btn = () => { pb.innerHTML = ic(reel.on ? 'pause' : 'play'); pb.setAttribute('aria-label', reel.on ? 'Pause' : 'Play'); };
    cur = 'sample'; try { reel = new Reel(cv, { end: () => btn() }); } finally { cur = was; }
    pb.onclick = cv.onclick = () => { reel.on ? reel.pause() : reel.play(); btn(); }; fit(cv, 1280); reel.draw(); reel.prep(1).catch(() => {}); reel.play(); btn();
    let last = 0; const f = (n) => { if (!on) return; const dt = Math.min(0.1, (n - (last || n)) / 1000); last = n; fit(cv, 1280); reel.tick(dt); requestAnimationFrame(f); }; requestAnimationFrame(f);
    $('#mk', s.el).onclick = () => { s.close(); go('studio'); }; $('#ed', s.el).onclick = () => { s.close(); cur = 'sample'; go('clips'); };
  };
  team = Team({ watchSample, fresh: async () => { await cleanAll(); try { EXTRA(); } catch (e) { /* storage blocked */ } cur = 'mine'; saveNow(); }, clients, person: (t) => ask.person(t), wipe, price, $, $$, esc, ic, sheet, toast, go, save, screens, coach: coachApi, state: () => P, mine: () => P.mine, use: (k) => (cur = k), tracked, photo, exportsLeft: () => { const n = onPlan() + P.extra; return n ? leftText(n) : ''; } });

  ask = Ask({ $, $$, esc, ic, sheet, toast, state: () => P });
  Flyer({ $, $$, esc, ic, toast, go, save, screens, coach: coachApi, reel: R, photo, mark: G.mark, watermark: G.watermark, paid: paidUp, buy: (then) => checkout((p) => { P.mail.mine.plan = p; save(); then(); }, 'reel', '', then) });

  /* ---------- the player's clips, videos and reel, saved to their account (store.js does the work) ---------- */
  const lost = () => R().clips.filter((c) => c.status === 'bad' && c.why !== AWAY), lostText = () => { const l = lost(); return l.length ? `<div class="test"><b>${l.length === 1 ? `“${esc(l[0].name)}” can’t be read` : `${l.length} clips can’t be read`}.</b> ${l.length === 1 ? 'It' : 'They'} won’t be in your video. Add ${l.length === 1 ? 'it' : 'them'} again or take ${l.length === 1 ? 'it' : 'them'} out in Clips.</div>` : ''; };
  const mineClips = () => P.mine.clips.filter((c) => !c.sample), away = () => (window.Cloud.on ? mineClips().filter((c) => c.why === AWAY).length : 0), held = (id) => here.has(id) || !!urls[id], missing = () => mineClips().filter((c) => c.status === 'ready' && !held(c.id)).map((c) => c.id);
  // Which clips can be opened here: on this device, in the account, or still on their way.
  async function marks() {
    let n = 0; const acc = window.Cloud.on && signed();
    mineClips().forEach((c) => { const ok = held(c.id) || window.Cloud.has(c.id), was = c.status + c.why; if (ok && c.status === 'bad' && c.dur && [GONE, AWAY, LOST, WAIT].includes(c.why)) { c.status = 'ready'; delete c.why; delete c.moved; } else if (!ok && (c.status === 'ready' || [GONE, AWAY, LOST].includes(c.why))) { c.status = 'bad'; c.why = c.moved ? WAIT : acc ? AWAY : GONE; } if (was !== c.status + c.why) n++; }); if (n) save(); return n;
  }
  // Only what means the same on every device. How a clip is doing on this one stays here.
  const strip = (c) => { const { status, why, poster, ...q } = c; if (!q.moved) delete q.see; return q; }, whole1 = (c) => c.dur > 0 && !c.sample;
  const Hold = {
    db: DB, making, ids: () => mineClips().map((c) => c.id).concat(P.vids.map((q) => q.k)), missing, marks, away,
    wanted: () => mineClips().filter((c) => c.status === 'ready' && held(c.id)).map((c) => ({ id: c.id, kind: 'clip' })).concat(P.vids.filter((q) => held(q.k)).map((q) => ({ id: q.k, kind: 'video' }))),
    blob: async (id) => (await DB.get(id)) || (urls[id] ? urls[id].then((u) => fetch(u)).then((r) => r.blob()).catch(() => null) : null),
    keep: async (id, b) => { if (!(await DB.put(id, b)) && !urls[id]) urls[id] = Promise.resolve(URL.createObjectURL(b)); },
    busy: () => making() || SHEETS.size > 0 || ['track', 'marker', 'edit', 'details', 'export'].includes(screen) && cur === 'mine' || mineClips().some((c) => c.status === 'busy'),
    blank: (k) => (k === 'reel' ? { clips: [], marker: blank().marker, music: '', done: 0, vids: [] } : { photo: '', orig: '', bg: null, posters: {} }),
    pack: (k) => (k === 'reel' ? { clips: mineClips().filter(whole1).map(strip), marker: P.mine.marker, music: P.mine.music || '', done: P.mine.done || 0, vids: P.vids.map((q) => ({ ...q, id: q.k })) } : { photo: P.mine.info.photo, orig: P.mine.info.orig, bg: P.bg, posters: Object.fromEntries(mineClips().filter((c) => c.poster).map((c) => [c.id, c.poster])) }),
    // Everything that comes back is checked the same way as a save on this device. A clip that's open somewhere keeps being the same clip.
    fill: async (k, o) => {
      const mend = Mend({ info: blankInfo, reel: blank, mail: blankMail, hire: blankHire });
      if (k === 'reel') {
        const old = P.mine.clips, m = mend({ ...P, mine: { ...P.mine, clips: (o.clips || []).map((c) => ({ ...c, status: 'ready' })), marker: o.marker, music: o.music, done: o.done || undefined }, vids: o.vids }), ids = m.mine.clips.map((c) => c.id), vids = m.vids.map((q) => q.k);
        P.mine.clips = m.mine.clips.map((c) => { const q = old.find((x) => x.id === c.id); if (!q) return c; const keep = { status: q.status, why: q.why, poster: q.poster }; Object.keys(q).forEach((z) => delete q[z]); Object.assign(q, c, keep); if (!q.why) delete q.why; if (!q.poster) delete q.poster; return q; }).concat(old.filter((c) => c.sample || (!whole1(c) && !ids.includes(c.id))));
        old.forEach((c) => { if (whole1(c) && !ids.includes(c.id)) forget(c.id, 1); }); P.vids.forEach((q) => { if (!vids.includes(q.k)) forget(q.k, 1); });
        P.mine.marker = m.mine.marker; if (m.mine.music) P.mine.music = m.mine.music; else delete P.mine.music; if (m.mine.done) P.mine.done = m.mine.done; else delete P.mine.done; P.vids = m.vids.sort((a, b) => b.at - a.at); await marks();
      } else { const m = mend({ ...P, mine: { ...P.mine, info: { ...P.mine.info, photo: o.photo, orig: o.orig } }, bg: o.bg }); P.mine.info.photo = m.mine.info.photo; P.mine.info.orig = m.mine.info.orig; P.bg = m.bg; const p = o.posters || {}; mineClips().forEach((c) => { if (typeof p[c.id] === 'string' && /^data:image\//.test(p[c.id])) c.poster = p[c.id]; }); }
      save();
    },
    redraw: () => { if (!screen || making() || SHEETS.size || !signed() || P.acct.view === 'parent') return; if (screen === 'clips') { if (cur === 'mine') screens.clips.draw(); return; } if (!['home', 'studio', 'videos'].includes(screen)) return; const y = scrollY; show(screen); scrollTo(0, y); $$('.enter').forEach((n) => n.classList.remove('enter')); },
    line: (l) => { const n = $('#cl8'); if (!n) return; const t = document.createElement('div'); t.innerHTML = cloudRow(l); const q = t.firstElementChild; if (q.innerHTML !== n.innerHTML) { n.replaceWith(q); cloudOn(); } }
  };
  const cloudRow = (l) => { l = l || window.Cloud.line(); return l ? `<div class="cl8${l.bad ? ' bad' : ''}" id="cl8"><span>${l.ok ? ic('check') : ''}${l.t}</span>${l.b ? `<button class="text" data-k="${l.k}">${l.b}</button>` : ''}${l.n != null ? `<i><u style="width:${Math.round(l.n * 100)}%"></u></i>` : ''}</div>` : '<div id="cl8" hidden></div>'; };
  const cloudOn = () => { const b = $('#cl8 button'); if (b) b.onclick = () => window.Cloud.press(b.dataset.k); };
  // Waits for files from the account, then carries on.
  async function bring(ids, title, then) {
    let stop = false; const s = sheet(`<h2 class="mid">${title}</h2><div class="prog"><i></i></div><button class="btn soft wide">Cancel</button>`, { onClose: () => (stop = true) }), bar = $('.prog i', s.el); $('.btn', s.el).onclick = s.close; bring.last = null;
    try { for (let i = 0; i < ids.length; i++) { const b = await window.Cloud.get(ids[i], (n) => (bar.style.transform = `scaleX(${(i + n) / ids.length})`)); if (stop) return; if (!b && !held(ids[i])) throw Error('gone'); bring.last = b; } } catch (e) { if (!stop) { s.close(); toast('That didn’t load. Check your connection and try again.'); } return; }
    s.close(); setTimeout(then, 60);
  }

  /* ---------- start ---------- */
  // A save can be old, cut off or edited. Keep what makes sense and fill in the rest.
  async function start() {
    let text = null, s = null; const big = await DB.get('state').catch(() => null); try { text = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
    for (const t of [big, text]) { if (s || !t) continue; try { const o = JSON.parse(t); if (o && o.P && typeof o.P === 'object') s = o; } catch (e) { /* cut off, so try the other copy */ } }
    saveNow.big = !!big;
    if (s) try { P = Mend({ info: blankInfo, reel: blank, mail: blankMail, hire: blankHire })(s.P); cur = s.cur === 'mine' ? 'mine' : 'sample'; P.mine.clips.concat(P.sample ? P.sample.clips : []).forEach((c) => { if (c.status === 'busy') { c.status = 'bad'; c.why = 'Upload was interrupted. Add it again.'; } }); } catch (e) { /* fresh start */ }
    // Big files are not copied into the browser, so after a reload they are only a name. Say so, and wait for the file.
    const have = await DB.run('readonly', (s) => s.getAllKeys()).catch(() => []);
    if (have.includes('done-mine') && !P.vids.some((q) => q.k === 'done-mine')) P.vids.push({ k: 'done-mine', at: Date.now(), size: P.mine.done || 0, name: `${P.mine.info.first} ${P.mine.info.last}`.trim() + ' highlight reel' });   // a video finished before My videos existed
    have.forEach((k) => here.add(k)); const acc = window.Cloud.on && signed(); if (have.length && !acc) P.vids = P.vids.filter((q) => have.includes(q.k));
    P.hire.files.forEach((q) => (q.gone = !have.includes(q.id))); if (P.hire.pic && !have.includes('hpic')) P.hire.pic = '';
    P.mine.clips.concat(P.sample ? P.sample.clips : []).forEach((c) => { if (!c.sample && !have.includes(c.id) && (c.status === 'ready' || c.why === GONE)) { c.status = 'bad'; c.why = c.moved ? WAIT : GONE; } });
    await window.Cloud.boot({ $, esc, sheet, toast, go, save, store: Hold, state: () => P, load: (o) => Object.assign(P, Mend({ info: blankInfo, reel: blank, mail: blankMail, hire: blankHire })({ ...P, ...o })), clean: cleanAll }); if (acc) await marks(); if (acc && P.mine.clips.length && !s) cur = 'mine';
    if (!P.sample) { try { P.sample = await makeSample(); } catch (e) { P.sample = blank(); toast('The sample reel couldn’t load'); } }
    // While they type, the bottom bar stays out of the way. It only comes back once the finger is up and the tap has landed, so it can't slide in under it.
    { const typed = (n) => !!n && n.matches && n.matches('#view input:not([type=checkbox]):not([type=range]):not([type=file]), #view textarea'); let held = false, tm = 0;
      const off = () => { clearTimeout(tm); if (!held) tm = setTimeout(() => { if (!typed(document.activeElement)) document.body.classList.remove('typing'); }, 500); };
      document.addEventListener('focusin', (e) => { if (typed(e.target)) { clearTimeout(tm); document.body.classList.add('typing'); } }); document.addEventListener('focusout', off);
      document.addEventListener('pointerdown', () => { held = true; clearTimeout(tm); }, true); ['pointerup', 'pointercancel'].forEach((k) => document.addEventListener(k, () => { held = false; off(); }, true));
      document.addEventListener('input', (e) => { if (e.target.dataset && e.target.dataset.k === 'first') { const s = $('#rail [data-r=account] span'); if (s) s.textContent = team.first() || 'Account'; } }); }
    addEventListener('hashchange', () => {
      if (making()) { if (location.hash !== '#' + screen) { history.pushState(null, '', '#' + screen); toast('Still making your video. Tap Cancel to stop.'); } return; }   // the back button can't lose an export
      const back = !going; going = false; if (back && SHEETS.size && screen && !openTracker) { [...SHEETS].forEach((f) => f()); history.pushState(null, '', '#' + screen); return; }   // Back closes the popup and leaves the page under it alone
      if (openTracker) openTracker(() => {}); [...SHEETS].forEach((f) => { try { f(); } catch (e) { console.error(e); } }); $$('.veil').forEach((n) => n.remove()); show(location.hash.slice(1)); });
    const at = location.hash.slice(1); show(at || (signed() || !P.acct ? 'home' : 'login'));   // new here? The welcome page comes first, with Sign up one tap away
  }
  window.ASR = { get state() { return P; }, get cur() { return cur; }, track, exportReel, fileUrl };
  start();
})();
