/* Checks everything that comes back from a save before the app uses it.
   A save can be old, cut off or damaged. Each value is kept if it makes sense and replaced with a safe one if it doesn't, so a bad save can never stop the app from opening. */
/* What counts as a real grad year, GPA and height. Used wherever a player types one. */
window.Check = {
  num: (v) => { const p = String(v).replace(',', '.').replace(/[^\d.]/g, '').split('.'); return (p.length > 1 ? p[0] + '.' + p.slice(1).join('') : p[0]).slice(0, 5); },
  year: (v) => /^\d{4}$/.test(String(v).trim()) && +v >= new Date().getFullYear() - 10 && +v <= new Date().getFullYear() + 8,   // far enough back for a transfer
  weight: (v) => { const m = /^(\d{2,3})(?:\.\d+)?\s*(lbs?\.?|pounds?|kgs?\.?|kilos?)?$/i.exec(String(v).trim()), k = m && /^k/i.test(m[2] || ''); return !!m && +m[1] >= (k ? 30 : 60) && +m[1] <= (k ? 180 : 400); },
  gpa: (v) => /^\d?(\.\d{1,3})?$/.test(String(v).trim()) && +v > 0 && +v <= 6,   // some schools weight past 5
  height: (v) => /^(?:[3-7]\s*(?:'|’|′|ft\.?|feet|foot|-|\.)?\s*(?:1[01]|\d)?(?:\.\d+|\s?½)?\s*(?:"|“|”|″|''|’’|in\.?|inch(?:es)?)?|[4-8]\d\s*(?:"|”|in\.?|inch(?:es)?)|(?:1[2-9]\d|2[0-2]\d)\s*(?:cm)?|[12][.,]\d{1,2}\s*m)$/i.test(String(v).trim())
};
window.Mend = function (blank) {
  'use strict';
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = (v) => (Array.isArray(v) ? v : []), fin = (v) => typeof v === 'number' && isFinite(v);
  const str = (v, n) => (typeof v === 'string' ? v : fin(v) && Math.abs(v) < 1e15 ? String(v) : '').slice(0, n || 4000), num = (v, a, z, d) => (fin(v) ? Math.min(z, Math.max(a, v)) : d), count = (v) => Math.floor(num(+v, 0, 1e6, 0)), hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const BIG = 2e7, pic = (v) => (typeof v === 'string' && /^data:image\//.test(v) && v.length < BIG ? v : '');
  // Same keys as the empty version, with each one the right kind of thing.
  const like = (base, v) => { const o = obj(v), out = { ...base }; for (const k in base) { const b = base[k]; if (!(k in o)) continue; if (typeof b === 'string') out[k] = str(o[k]); else if (typeof b === 'boolean') out[k] = o[k] === true; else if (typeof b === 'number') out[k] = fin(o[k]) ? o[k] : b; } return out; };
  const stats = (v, d) => (Array.isArray(v) ? v.filter((q) => q && typeof q === 'object').slice(0, 6).map((q) => ({ n: str(q.n, 20), l: str(q.l, 40) })) : d);

  function info(v) {
    const b = blank.info(), o = obj(v), r = like(b, o); r.photo = pic(o.photo); r.orig = pic(o.orig); r.stats = stats(o.stats, b.stats); r.color = hex(o.color, b.color); r.pz = num(o.pz, 60, 400, 100); r.px = num(o.px, -100, 100, 0); r.py = num(o.py, -100, 100, 0);
    if (!Graphics.FORMS[r.form] || !Object.prototype.hasOwnProperty.call(Graphics.FORMS, r.form)) r.form = b.form; r.spots = arr(o.spots).filter((s) => typeof s === 'string'); r.also = arr(o.also).filter((s) => typeof s === 'string' && s).map((s) => s.slice(0, 30)).slice(0, 2); r.college = /^(19|20)\d\d$/.test(r.college) ? r.college : ''; if (r.gpa && !window.Check.gpa(r.gpa)) r.gpa = ''; return r;
  }
  const three1 = (l) => arr(l).filter((k) => Array.isArray(k) && k.length === 3 && k.every(fin));
  function track(t) {
    if (!t || typeof t !== 'object') return null; const three = (l) => arr(l).filter((k) => Array.isArray(k) && k.length >= 3 && k.slice(0, 3).every(fin)), keys = three(t.keys).sort((a, b) => a[0] - b[0]); if (keys.length < 2) return null;
    const r = { ...t, keys, h: num(t.h, 0.002, 2, 0.06), shakeCut: num(t.shakeCut, 0, 1, 0), weak: arr(t.weak).filter((w) => Array.isArray(w) && w.length > 1 && w.every(fin)) }, raw = three(t.raw); if (raw.length) r.raw = raw; else delete r.raw; return r;
  }
  function clip(c) {
    if (!c || typeof c !== 'object') return null; const id = str(c.id, 80), status = ['ready', 'bad', 'busy'].includes(c.status) ? c.status : 'bad', dur = num(c.dur, 0.1, 36000, 0); if (!id || (!dur && status === 'ready')) return null;
    const r = { ...c, id, status, dur, name: str(c.name, 60) || 'Clip', aspect: num(c.aspect, 0.1, 10, 16 / 9), h: num(c.h, 0.002, 2, 0.06), track: track(c.track) };
    const hf = obj(c.half), hr = three1(hf.raw); delete r.half; if (fin(hf.t) && fin(hf.h) && Array.isArray(hf.p) && hf.p.length === 2 && hf.p.every(fin) && (hr.length || Array.isArray(hf.fix))) r.half = { raw: hr, h: num(hf.h, 0.002, 2, 0.06), t: num(hf.t, 0, 36000, 0), p: hf.p.map((q) => num(q, 0, 1, 0.5)), rate: [0.25, 0.4, 0.6].includes(hf.rate) ? hf.rate : 0.4, ...(hf.done ? { done: 1 } : {}), ...(Array.isArray(hf.fix) && hf.fix.length === 2 && hf.fix.every(fin) ? { fix: hf.fix, fs: three1(hf.fs) } : {}) };
    delete r.in; delete r.out; if (fin(c.out) && c.out > num(c.in, 0, dur, 0) && c.out <= dur + 1) { r.in = num(c.in, 0, dur, 0); r.out = Math.min(dur, c.out); }
    r.fx = arr(c.fx).filter((f) => f && ['zoom', 'near'].includes(f.k) && fin(f.a) && fin(f.b) && f.b > f.a).map((f) => (f.k === 'zoom' ? { ...f, z: num(f.z, 1, 3, 1.5), s: ['smooth', 'punch', 'push'].includes(f.s) ? f.s : 'smooth' } : f));
    if (c.poster) { r.poster = pic(c.poster); if (!r.poster) delete r.poster; } if (c.why) r.why = str(c.why, 200); if (!fin(c.gap)) delete r.gap; if (!(Array.isArray(c.file) && typeof c.file[0] === 'string')) delete r.file; if (!(Array.isArray(c.see) && c.see.length === 144 && c.see.every(fin))) delete r.see; if ('sample' in c && !/^[a-z]+$/.test(c.sample)) return null; return r;
  }
  function reel(v) {
    const b = blank.reel(), o = obj(v), m = obj(o.marker), ids = new Set(), r = { ...b, clips: arr(o.clips).map(clip).filter((c) => c && !ids.has(c.id) && ids.add(c.id)).slice(0, 60), info: info(o.info), paid: 0 };
    r.marker = { kind: ['arrow', 'spotlight', 'circle'].includes(m.kind) ? m.kind : 'arrow', color: hex(m.color, '#e3222b'), size: num(m.size, 70, 160, 100) }; if (fin(m.gap)) r.marker.gap = num(m.gap, 0, 1, 0.45);
    if (window.MUSIC.some((q) => q.k === o.music)) r.music = o.music; if (fin(o.done)) r.done = o.done;
    const f = o.flyer; if (f && typeof f === 'object' && Array.isArray(f.games)) r.flyer = { look: ['dark', 'clean', 'games'].includes(f.look) ? f.look : 'dark', event: str(f.event, 50), num: str(f.num, 3), auto: str(f.auto, 2000), ev: str(f.ev, 60), games: f.games.filter((g) => g && typeof g === 'object').slice(0, 5).map((g) => ({ t: str(g.t, 24), w: str(g.w, 30), v: str(g.v, 30) })) }; return r;
  }
  const plan = (v) => { const p = obj(v); return window.PAY.plans.some((q) => q.key === p.key) && p.at > 0 ? { ...p, at: num(p.at, 1, 9e15, Date.now()) } : null; };
  function box(v) {
    const b = blank.mail(), o = obj(v), r = { ...b }; r.from = ['gmail', 'outlook'].includes(o.from) ? o.from : ''; r.all = o.all === true; r.side = o.side === 'w' ? 'w' : 'm'; if (o.sideOk) r.sideOk = 1; const names = (l) => [...new Set(arr(l).filter((s) => typeof s === 'string'))]; r.pick = names(o.pick); r.kept = { m: names(obj(o.kept).m), w: names(obj(o.kept).w) }; for (const k in obj(o.why)) if (typeof o.why[k] === 'string') r.why[k] = o.why[k].slice(0, 600); r.body = typeof o.body === 'string' ? o.body.slice(0, 4000) : null; r.link = str(o.link, 500); r.plan = plan(o.plan);
    const ids = new Set();
    r.sent = arr(o.sent).map((q) => { if (!q || typeof q !== 'object' || q.practice) return null; const at = num(q.at, 0, 9e15, 0), msgs = arr(q.msgs).filter((x) => x && typeof x === 'object' && typeof x.t === 'string').map((x) => ({ ...(x.me ? { me: 1 } : {}), t: x.t.slice(0, 20000), at: num(x.at, 0, 9e15, at), ...(str(x.c, 200) ? { c: str(x.c, 200) } : {}), ...(fin(x.on) ? { on: x.on } : {}) })), id = str(q.id, 80); if (!msgs.length || !id || ids.has(id)) return null; ids.add(id); return { ...q, fresh: 0, id, at, msgs, school: str(q.school, 200).trim() || 'A school', coach: str(q.coach, 200), sub: str(q.sub, 400) }; }).filter(Boolean);
    r.queue = arr(o.queue).filter((q) => q && typeof q === 'object' && typeof q.school === 'string' && q.school && typeof q.coach === 'string' && typeof q.t === 'string' && fin(q.at)).map((q) => ({ id: str(q.id, 80) || 'q' + Math.random().toString(36).slice(2), school: q.school, coach: q.coach, sub: str(q.sub, 400), t: q.t, at: num(q.at, 0, Date.now() + 90 * 864e5, Date.now()), ...(fin(q.on) ? { on: q.on } : {}) }));
    if (o.aiOk === 1 || o.aiOk === 0) r.aiOk = o.aiOk;
    r.chat = arr(o.chat).filter((q) => q && typeof q === 'object' && typeof q.t === 'string' && q.t).slice(-40).map((q) => ({ t: q.t.slice(0, 6000), ...(q.me ? { me: 1 } : {}), ...(q.say ? { say: 1 } : {}), ...(typeof q.h === 'string' ? { h: q.h.slice(0, 200) } : {}), ...(q.k === 'msg' ? { k: 'msg', coach: str(q.coach, 200), school: str(q.school, 200), id: str(q.id, 80), ...(q.ex ? { ex: 1 } : {}) } : {}) }));
    const g = obj(o.goal); r.goal = g.n > 0 && g.n < 1000 && g.at > 0 ? { n: Math.floor(g.n), at: num(g.at, 1, Date.now(), Date.now()) } : null;
    r.pro = o.pro && typeof o.pro === 'object' && !Array.isArray(o.pro) ? like({ height: '', weight: '', foot: '', major: '', home: '', bio: '', sat: '', act: '', showTests: false, num: '', full: '', level: '' }, o.pro) : null;
    const day = (v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v + 'T12:00:00')) ? v : ''), gid = new Set(); r.noGames = o.noGames === true; if (o.step > 0 && o.step < 9) r.step = Math.floor(o.step); if (r.pro && r.pro.weight.trim() && !window.Check.weight(r.pro.weight)) r.pro.weight = '';
    r.games = Array.isArray(o.games) ? o.games.filter((q) => q && typeof q === 'object' && day(q.d) && str(q.n, 60).trim()).slice(0, 100).map((q, i) => { let id = str(q.id, 40) || 'g' + i; while (gid.has(id)) id += 'x'; gid.add(id); return { id, k: q.k === 'event' ? 'event' : 'game', d: q.d, e: day(q.e) >= q.d ? q.e : q.d, t: /^([01]\d|2[0-3]):[0-5]\d$/.test(q.t) ? q.t : '', n: str(q.n, 60).trim(), w: str(q.w, 90) }; }) : null; return r;
  }
  function acct(v) { const a = obj(v), at = num(a.at, 1, 9e15, Date.now()), email = str(a.email, 200), parent = str(a.parent, 200); return email && (parent || a.adult) ? { ...a, name: str(a.name, 60), email, parent, adult: a.adult ? 1 : 0, pin: num(a.pin, 0, 9e15, 0), pname: str(a.pname, 60), at, in: a.in ? 1 : 0, tour: a.tour ? 1 : 0, view: a.view === 'parent' && parent ? 'parent' : '', nudge: str(a.nudge, 200), from: str(a.from, 20), code: /^[a-z0-9]{8}$/.test(a.code) ? a.code : '' } : null; }
  return function (v) {
    const p = obj(v), n = obj(p.notify), g = obj(p.bg), h = obj(p.hire), base = blank.hire(), m = obj(p.mail);
    const hire = { ...like(base, h), files: arr(h.files).filter((q) => q && typeof q === 'object' && typeof q.id === 'string' && !q.photo).map((q) => ({ ...q, name: str(q.name, 200), size: num(q.size, 0, 1e13, 0) })), stats: stats(h.stats, base.stats), pic: str(h.pic, BIG) };
    return {
      mine: reel(p.mine), sample: p.sample && Array.isArray(p.sample.clips) && p.sample.clips.map(clip).some(Boolean) ? reel(p.sample) : null, hire, mail: { mine: box(m.mine), sample: box(m.sample) }, acct: acct(p.acct),
      vids: arr(p.vids).filter((q) => q && typeof q.k === 'string' && q.at > 0).map((q) => ({ k: q.k, at: num(q.at, 1, 9e15, Date.now()), size: num(q.size, 0, 1e13, 0), name: str(q.name, 200) || 'Highlight reel' })), made: arr(p.made).filter((t) => fin(t) && t > 0),
      extra: count(p.extra), won: count(p.won), joined: count(p.joined), bought: p.bought ? 1 : 0, shirts: arr(p.shirts).filter((q) => q && typeof q === 'object'), seen: num(p.seen, 0, 9e15, 0), notify: n.h >= 0 && n.h < 24 ? { h: n.h, told: str(n.told, 40) } : null, bg: ['photo', 'name', 'color', 'plain', 'pic'].includes(g.k) ? { k: g.k, ...(pic(g.pic) ? { pic: g.pic } : {}) } : null
    };
  };
};
