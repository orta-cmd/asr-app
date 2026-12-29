/* Accounts, the parent view, the simple Home, and the guided tour.
   TEST BUILD. Accounts live on this device only and no emails go out. The real version emails a sign in code, so there are no passwords to store. */
window.Team = function (A) {
  'use strict';
  const { $, $$, esc, ic, sheet, toast, go, save, screens, coach, state, mine, use, tracked } = A;
  const acct = () => state().acct, first = () => { const a = acct(); return ((mine().info.first || (a && a.name) || '').trim().split(/\s+/)[0]); };
  const mail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const TEST = '<div class="test"><b>Test mode.</b> ', Cloud = window.Cloud, local = (t) => (Cloud.on ? '' : TEST + t + '</div>');

  /* ---------- where the player is up to ---------- */
  const sent = () => coach.mail().sent.filter((q) => !q.practice && !q.added), last = (q) => q.msgs[q.msgs.length - 1], waiting = () => coach.mail().sent.filter((q) => !last(q).me && Date.now() - last(q).at < 14 * 864e5).length;   // replies the player added and hasn't answered. We never read their inbox
  function path() {
    const r = mine(), n = r.clips.length, k = r.clips.filter(tracked).length, m = coach.mail(), l = coach.left().length, v = Math.max(state().vids.length, Cloud.reels());
    return [
      { t: 'Make your reel', s: v ? `${plural(v, 'video')} finished` : r.done ? 'Finished' : m.link.trim() ? 'Linked' : n ? `${plural(n, 'clip')}, ${k} tracked` : 'Add clips and track yourself', ok: !!(r.done || v || m.link.trim()), go: () => go('studio'), btn: n ? 'Continue your reel' : 'Make your reel' },
      { t: 'Finish your profile', s: l ? `${plural(l, 'thing')} left` : 'Ready for coaches', ok: !l, go: () => go('profile'), btn: 'Finish your profile' },
      { t: 'Email coaches', s: [sent().length && `${sent().length} sent`, coach.queue().length && `${coach.queue().length} scheduled`].filter(Boolean).join(', ') || 'Start with 3 schools you like', ok: sent().length + coach.queue().length > 0, lk: coach.plan() ? '' : 'Starter', go: () => go('coaches'), btn: 'Find coaches' },
      { t: 'Set a daily goal', s: m.goal ? `${m.goal.n} a day` : 'A few a day adds up fast', ok: !!m.goal, lk: coach.plan() && coach.plan().key === 'all' ? '' : 'Pro', go: () => coach.goal(() => go('home')), btn: 'Set your daily goal' }
    ];
  }
  // Setting up the account. The bar on Home fills as these get done, says so once, then never comes back. Every one of them is free to do.
  function setup() {
    const r = mine().clips.length, p = path(), m = coach.mail();
    return [
      { t: 'Create your account', s: 'Done', ok: true, go: () => go('account') }, p[1],
      { t: 'Link your email', s: m.from ? (m.from === 'outlook' ? 'Outlook linked' : 'Gmail linked') : 'Gmail or Outlook not linked', ok: !!m.from, go: () => coach.account('home'), btn: 'Link your email' },
      { t: 'Start your reel', s: p[0].ok || r ? p[0].s : 'Add your first clip', ok: p[0].ok || r > 0, go: p[0].go, btn: 'Start your reel' }
    ];
  }
  const setCard = (l, btn) => { const n = l.filter((s) => s.ok).length, all = n === l.length; return `<div class="setup ${all ? 'all' : ''}" id="su8"><div class="group sbar"><span><b>${all ? 'Your account is set up' : 'Set up your account'}</b><small>${n} of ${l.length}</small></span><i role="img" aria-label="${n} of ${l.length} done"><u style="width:${(n / l.length) * 100}%"></u></i></div>${all ? '' : (btn || '') + rows(l)}</div>`; };
  // The one line at the top of Home. Always from what really happened.
  function says(steps) {
    const next = steps.findIndex((s) => !s.ok), m = coach.mail(), w = waiting();
    if (acct().nudge) return `From your parent: “${acct().nudge}”`;
    if (w && steps[2].ok) return w === 1 ? 'You have a coach to answer. Today if you can.' : `You have ${w} coaches to answer. Today if you can.`;
    if (m.goal) { const p = coach.pace(); return !p.need ? 'Today’s emails are done. Nice work.' : p.today ? `Good start. ${p.need} more to go today.` : `${p.need} coaches to email today.`; }
    return ['Start with your reel.', 'Next is your profile, so coaches know who you are.', 'Time to reach out. Pick a few schools you like.', sent().length ? 'Your first emails are out. Keep it going.' : 'Your first emails are scheduled. Nice work.'][next < 0 ? 3 : next];
  }
  const rows = (steps, look) => { const now = steps.findIndex((s) => !s.ok); return `<div class="group path">${steps.map((s, i) => `<${look ? 'div' : 'button'} class="prow ${s.ok ? 'ok' : ''} ${i === now ? 'now' : ''}" data-i="${i}"><i>${s.ok ? ic('check') : i + 1}</i><span><b>${s.t}${s.lk && !look ? `<em class="lk">${s.lk}</em>` : ''}</b><small>${esc(s.s)}</small></span>${look ? '' : ic('next')}</${look ? 'div' : 'button'}>`).join('')}</div>`; };

  /* ---------- XP. 10,000 earns a free ASR recruitment shirt. Worked out from what really happened, so nothing is stored but the prizes taken ----------
     The same school counts once every 14 days and 20 emails a day at most, so nobody wins by spamming coaches. A server has to do this count before prizes are real. */
  const XP = { goal: 10000, mail: 10, reply: 20, day: 20, profile: 100, video: 100, friend: 1000, wait: 14 * 864e5, most: 20 };
  function xp() {
    const m = coach.mail(), last = {}, days = {}; let t = 0;
    sent().slice().sort((a, b) => a.at - b.at).forEach((q) => { const d = new Date(q.at).toDateString(); days[d] = days[d] || { all: 0, n: 0 }; days[d].all++; if (days[d].n >= XP.most || (last[q.school] && q.at - last[q.school] < XP.wait)) return; last[q.school] = q.at; days[d].n++; t += XP.mail; });
    m.sent.forEach((q) => { if (!q.practice) q.msgs.forEach((x, i) => { if (x.me && i && !q.msgs[i - 1].me) t += XP.reply; }); });
    if (m.goal) t += XP.day * Object.keys(days).filter((d) => new Date(d) >= new Date(new Date(m.goal.at).toDateString()) && days[d].all >= m.goal.n).length;
    t += XP.friend * state().joined;
    if (!coach.left().length) t += XP.profile; if (state().vids.length || state().extra || state().made.length) t += XP.video;
    return Math.max(0, t - (state().won || 0) * XP.goal);
  }
  /* ---------- invites. A friend signing up with your link is worth XP. A tap on Share is not, because phones can't tell us it was sent ----------
     The link carries a random code, never a name or an email. Only a server can see a friend sign up on their own phone, so in this build nothing counts by itself.
     On the server: count a friend once, after they confirm their email, and never the player's own email or parent's email. */
  const LINK = 'https://app.allstarreelz.com/', FROM = 'asr-from';
  try { const c = new URLSearchParams(location.search).get('i'); if (/^[a-z0-9]{8}$/.test(c || '')) localStorage.setItem(FROM, c); } catch (e) { /* storage blocked */ }
  const invited = () => { try { return localStorage.getItem(FROM) || ''; } catch (e) { return ''; } };
  const mineLink = () => { const a = acct(); if (!a.code) { a.code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join(''); save(); } return LINK + '?i=' + a.code; };
  screens.invite = (root) => {
    use('mine'); const url = mineLink(), n = state().joined, text = 'I’m making my soccer highlight reel on All Star Reelz. Make yours too.';
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Invite friends</h1><p class="sub">You get ${num(XP.friend)} XP when a friend signs up with your link. ${XP.goal / XP.friend} friends is a free ASR recruitment shirt.</p></div><div class="panel" style="gap:16px"><div class="group"><div class="lk1"><span>Your link</span><b id="lk">${esc(url.replace('https://', ''))}</b></div><div class="kv"><span>Friends who joined</span><b>${n}</b></div></div><button class="btn gold wide" id="cp">Copy link</button>${navigator.share ? '<button class="btn soft wide" id="sh">Share it</button>' : ''}${TEST}Friends don’t count by themselves yet. That starts when accounts are live. <button class="text" id="pj" style="padding:0;min-height:30px">Try it with a pretend friend</button></div></div></div>`;
    $('#lk', root).onclick = () => getSelection().selectAllChildren($('#lk', root));
    $('#cp', root).onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch (e) { $('#lk', root).click(); toast('Press and hold the link to copy it'); } };
    if ($('#sh', root)) $('#sh', root).onclick = () => navigator.share({ title: 'All Star Reelz', text, url }).catch((e) => { if (e.name !== 'AbortError') toast('Sharing didn’t open. Copy the link instead.'); });
    $('#pj', root).onclick = () => { state().joined++; save(); toast(`A friend joined. ${num(XP.friend)} XP added.`); go('invite'); };
  };

  /* ---------- privacy and terms. The words live in legal.js ---------- */
  ['privacy', 'terms'].forEach((k) => (screens[k] = (root) => { root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>${window.LEGAL[k].title}</h1></div>${window.legalHtml(k)}</div>`; }));

  /* ---------- notifications. Worked out from what really happened, newest first ---------- */
  const DAY = 864e5;
  function notes() {
    const s = state().mail.mine, l = [], name = (q) => (q.practice ? q.school + ' (practice)' : q.school);
    s.sent.forEach((q) => {
      const z = q.msgs[q.msgs.length - 1], got = q.msgs.some((x) => !x.me), open = () => coach.open(q.id);
      if (!z.me) { if (Date.now() - z.at < 14 * DAY) l.push({ i: 'chat', t: `Answer ${name(q)}`, s: Date.now() - z.at > 2 * DAY ? 'It’s been a few days. Answer today.' : 'Open it and we’ll help you write back.', at: z.at, go: open }); }
      else if (!got && !q.practice && Date.now() - q.at > 7 * DAY) l.push({ i: 'mail', t: `Follow up with ${coach.the(q.school)}`, s: 'It’s been a week. If they haven’t written back, send a short note.', at: q.at + 7 * DAY, go: open });
    });
    if (s.goal) { const p = coach.pace(s); if (p.need) l.push({ i: 'target', t: `${p.need} more email${p.need === 1 ? '' : 's'} today`, s: p.run ? `Keep your ${p.run} day streak going.` : 'Hit your daily goal.', at: Math.max(new Date().setHours(0, 0, 0, 0), s.goal.at), go: () => go('coaches') }); }
    if (xp() >= XP.goal) l.push({ i: 'spark', t: 'You earned a free ASR recruitment shirt', s: 'Pick your size on Home.', at: acct().at, go: () => go('home') });
    return l.sort((a, b) => b.at - a.at).slice(0, 30);
  }
  const unread = () => (acct() ? notes().filter((n) => n.at > state().seen).length : 0);
  const ago = (t) => { const d = Math.max(0, Date.now() - t) / 6e4; return d < 60 ? 'Now' : d < 1440 ? Math.round(d / 60) + 'h' : Math.round(d / 1440) + 'd'; };
  const TIMES = [[16, '4 PM'], [18, '6 PM'], [20, '8 PM']];
  screens.notes = (root) => {
    use('mine'); const l = notes(), was = state().seen, n = state().notify; state().seen = Date.now(); save();
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Notifications</h1></div><div class="panel nots" style="gap:18px">${l.length ? `<div class="group">${l.map((q, i) => `<button class="prow ${q.at > was ? 'new' : ''}" data-i="${i}"><div class="av">${ic(q.i)}</div><span><b>${esc(q.t)}</b><small>${esc(q.s)}</small></span><em>${ago(q.at)}</em></button>`).join('')}</div>` : '<p class="sub">You’re all caught up.</p>'}
      <div><div class="group"><label class="f sw1"><span>Daily reminder</span><input type="checkbox" role="switch" id="nr" ${n ? 'checked' : ''}></label><div class="pls spp" id="nt" ${n ? '' : 'hidden'} role="group" aria-label="Reminder time">${TIMES.map((t) => `<button class="pl" data-h="${t[0]}" aria-pressed="${!!n && n.h === t[0]}">${t[1]}</button>`).join('')}</div></div><p class="note">Only if you haven’t hit your goal that day. Turn it off here anytime.</p></div>
      ${n ? `${TEST}Reminders only work while the app is open for now. They reach your locked phone once it’s in the App Store.</div>` : ''}</div></div>`;
    $$('[data-i]', root).forEach((b) => (b.onclick = l[+b.dataset.i].go));
    $$('[data-h]', root).forEach((b) => (b.onclick = () => { state().notify.h = +b.dataset.h; save(); $$('[data-h]', root).forEach((q) => q.setAttribute('aria-pressed', q === b)); }));
    // Asks the phone only when they turn it on, never by itself.
    $('#nr', root).onchange = async (e) => { state().notify = e.target.checked ? { h: 18, told: '' } : null; save(); if (e.target.checked && window.Notification && Notification.permission === 'default') await Promise.resolve(Notification.requestPermission()).catch(() => {}); if (root.isConnected && location.hash === '#notes') screens.notes(root); };
  };
  setInterval(() => {
    const n = state().notify, a = acct(), d = new Date(), g = state().mail.mine.goal; if (!n || !a || !a.in || a.view === 'parent' || !g || d.getHours() < n.h || n.told === d.toDateString()) return;
    const p = coach.pace(state().mail.mine); if (!p.need) return; n.told = d.toDateString(); save(); const t = `${p.need} more coach${p.need === 1 ? '' : 'es'} to email today`;
    if (document.hidden && window.Notification && Notification.permission === 'granted') { try { new Notification('All Star Reelz', { body: t, icon: 'mark.png' }); return; } catch (e) { /* phones need the store app for this */ } } toast(t);
  }, 60000);

  /* ---------- help. The words live in help.js ---------- */
  screens.help = (root) => {
    const h = window.HELP; root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Help</h1></div><div class="panel" style="gap:24px"><button class="btn soft wide" id="hn9">Need help now?</button>${h.topics.map((t) => `<div><div class="lab">${esc(t.name)}</div><div class="group faq">${t.questions.map((q) => `<details><summary><b>${esc(q[0])}</b>${ic('down')}</summary><p>${esc(q[1])}</p></details>`).join('')}</div></div>`).join('')}${h.contact ? `<a class="btn soft wide" href="mailto:${esc(h.contact)}">Email us</a>` : ''}</div></div>`; $('#hn9', root).onclick = () => window.helpNow(sheet);
  };

  /* ---------- the background after sign in: their own photo, name or team color, blurred. Made on this device ---------- */
  const BG = [['photo', 'My photo'], ['name', 'My name'], ['color', 'My color'], ['plain', 'Plain']]; let bgKey = '';
  function bg(on) {
    const b = document.body, f = mine().info, o = state().bg || {}, pic = o.k === 'pic' && o.pic ? { photo: o.pic } : f, k = !on ? 'plain' : o.k === 'pic' ? 'photo' : o.k || (f.photo ? 'photo' : 'color');
    if (k === 'plain' || (k === 'photo' && !pic.photo) || (k === 'name' && !(f.last || first())) || k === 'color') { b.classList.remove('own', 'sharp'); if (k === 'color' && /^#[0-9a-f]{6}$/i.test(f.color)) b.style.setProperty('--tint', f.color); else b.style.removeProperty('--tint'); return; }
    const key = [k, pic.photo ? pic.photo.length + pic.photo.slice(-40) : '', f.color, f.last, first()].join('|'), put = () => { b.classList.add('own'); b.classList.toggle('sharp', k === 'name'); }; if (key === bgKey) return put();
    const make = (im) => {
      const c = document.createElement('canvas'), x = c.getContext('2d'), W = (c.width = 300), H = (c.height = 520), col = f.color || '#d6ac4e'; x.fillStyle = '#0a0a0b'; x.fillRect(0, 0, W, H);
      if (k !== 'photo' || f.cut) { const g = x.createRadialGradient(W * 0.75, H * 0.2, 10, W * 0.75, H * 0.2, H * 0.8); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = k === 'color' ? 0.8 : 0.4; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
      if (im) { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight); x.drawImage(im, (W - im.naturalWidth * s) / 2, (H - im.naturalHeight * s) * 0.25, im.naturalWidth * s, im.naturalHeight * s); }
      if (k === 'name') { const t = (f.last || first()).toUpperCase(); x.font = '100px Anton'; const s = Math.min(1.6, (W * 0.86) / x.measureText(t).width), z = 100 * s; x.font = `${z}px Anton`; x.textAlign = 'center'; for (let y = z * 1.1, i = 0; y < H + z; y += z * 1.22, i++) { x.fillStyle = i % 3 === 1 ? col : 'rgba(255,255,255,.42)'; x.fillText(t, W / 2, y); } }
      b.style.setProperty('--own', `url(${c.toDataURL('image/jpeg', 0.8)})`); bgKey = key; put();
    };
    if (k !== 'photo') { document.fonts.load('40px Anton').then(() => make(), () => make()); return; }
    const im = new Image(); im.onload = () => make(im); im.src = pic.photo;
  }
  function bgSheet(then) {
    const f = mine().info, o = state().bg || {}, now = o.k || (f.photo ? 'photo' : 'color'), s = sheet(`<h2>Your background</h2><div class="pls">${BG.filter((q) => q[0] !== 'photo' || f.photo).map((q) => `<button class="pl" data-b="${q[0]}" aria-pressed="${now === q[0]}">${q[1]}</button>`).join('')}</div><div class="btn soft wide file"><span>Choose a different picture</span><input type="file" accept="image/*" aria-label="Choose a background picture"></div><button class="btn gold wide" id="ok9">Done</button>`);
    const set = (v) => { state().bg = v; save(); bg(true); $$('[data-b]', s.el).forEach((n) => n.setAttribute('aria-pressed', n.dataset.b === v.k)); };
    $$('[data-b]', s.el).forEach((n) => (n.onclick = () => set({ k: n.dataset.b }))); $('#ok9', s.el).onclick = () => { s.close(); then(); };
    $('input', s.el).onchange = (e) => { const file = e.target.files[0]; if (!file) return; const u = URL.createObjectURL(file), i = new Image(); i.onerror = () => { URL.revokeObjectURL(u); toast('That photo couldn’t be read. Try a JPG or PNG.'); }; i.onload = () => { const c = document.createElement('canvas'), z = Math.min(1, 700 / Math.max(i.naturalWidth, i.naturalHeight)); c.width = Math.max(1, i.naturalWidth * z); c.height = Math.max(1, i.naturalHeight * z); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); set({ k: 'pic', pic: c.toDataURL('image/jpeg', 0.75) }); toast('Background changed'); }; i.src = u; };
  }
  const num = (n) => n.toLocaleString('en-US');
  const xpRow = () => { const n = xp(), full = n >= XP.goal; return `<button class="group xp" id="xp"><span><b>${num(n)} XP</b><small>${full ? 'You earned a free ASR recruitment shirt' : `${num(XP.goal - n)} to a free ASR recruitment shirt`}</small></span><i role="img" aria-label="${Math.min(100, Math.floor((n / XP.goal) * 100))} percent of the way"><u style="width:${Math.min(100, (n / XP.goal) * 100)}%"></u></i></button>`; };
  function xpSheet(then) {
    const full = xp() >= XP.goal, row = (t, n) => `<div class="kv"><span>${t}</span><b>${num(n)} XP</b></div>`;
    const s = sheet(`<h2>${full ? 'You earned a free ASR recruitment shirt' : `${num(XP.goal)} XP gets you a free ASR recruitment shirt`}</h2><p class="sub">${full ? 'Nice work. Pick your size.' : `You have ${num(xp())}. Here’s how to get more.`}</p>${full ? `<div class="pls" role="group" aria-label="Shirt size">${['S', 'M', 'L', 'XL', 'XXL'].map((z) => `<button class="pl" data-z="${z}" aria-pressed="false">${z}</button>`).join('')}</div>${TEST}No shirt is sent yet. Later we ask ${acct().parent ? 'your parent ' : ''}where to ship it.</div>` : `<div class="group links">${row('A friend signs up', XP.friend)}${row('Email a new school', XP.mail)}${row('Answer a coach', XP.reply)}${row('Hit your daily goal', XP.day)}${row('Finish your profile', XP.profile)}${row('Make your first video', XP.video)}</div><p class="note" style="padding:0">Up to ${XP.most} emails a day count, and each school counts once every two weeks.</p>`}<button class="btn gold wide" id="xk">${full ? 'Get my free shirt' : 'Invite a friend'}</button>${full ? '' : '<button class="btn soft wide" id="xc">Done</button>'}`);
    if ($('#xc', s.el)) $('#xc', s.el).onclick = s.close;
    let size = ''; $$('[data-z]', s.el).forEach((b) => (b.onclick = () => { size = b.dataset.z; $$('[data-z]', s.el).forEach((q) => q.setAttribute('aria-pressed', q === b)); }));
    $('#xk', s.el).onclick = () => { if (!full) { s.close(); return go('invite'); } if (!size) return toast('Pick your size'); s.close(); state().won = (state().won || 0) + 1; state().shirts.push({ size, at: Date.now() }); save(); toast(`Size ${size} saved. Test only, nothing ships yet.`); then(); };
  }

  /* ---------- Home: one next step ---------- */
  function home(root) {
    use('mine'); const steps = path(), next = steps.find((s) => !s.ok), g = coach.mail().goal, w = waiting(), wrote = w && steps[2].ok ? coach.mail().sent.filter((q) => !last(q).me).sort((a, b) => last(b).at - last(a).at)[0] : null, su = acct().set ? null : setup(), done = !!su && su.every((s) => s.ok), now = su && !done ? su : null, todo = now ? now.find((s) => !s.ok) : next, line = now && !g && !w && !acct().nudge ? 'A few quick things and you’re ready.' : says(steps);
    root.innerHTML = `<div class="screen slim enter dash"><div class="head" id="hi"><h1>Hey ${esc(first())}</h1><p class="sub">${esc(line)}</p></div><div class="panel" style="gap:16px"><div class="c1">${wrote ? `<div class="group wrote"><div>${coach.crest(wrote.school)}<span><b>${esc(wrote.school)} wrote back</b><small>${esc(last(wrote).t.slice(0, 160))}</small></span></div><button class="btn gold wide" id="rp">Answer now</button>${w > 1 ? `<button class="text" id="rp2">See all ${w} waiting</button>` : ''}</div>` : ''}${done ? setCard(su) : ''}<div id="gb"></div>${todo ? ((btn) => (now ? setCard(now, btn) : btn + rows(steps)))(wrote ? '' : `<button class="btn ${g ? 'soft' : 'gold'} wide" id="nx">${todo.btn}</button>`) : ''}</div><div class="c2">${!now && (steps[2].ok || xp()) ? xpRow() : ''}<div class="group">${todo ? '' : `<button class="prow" id="rl"><div class="av">${ic('film')}</div><span><b>Your highlight video</b><small>${esc(steps[0].s)}</small></span>${ic('next')}</button>`}<button class="prow" id="sm"><div class="av">${ic('play')}</div><span><b>See a finished sample</b><small>This is how yours can look</small></span>${ic('next')}</button></div></div></div></div>`;
    if ($('#xp', root)) $('#xp', root).onclick = () => xpSheet(() => home(root));
    if (acct().nudge) { acct().nudge = ''; save(); }
    if (g) coach.goalInto($('#gb', root), () => home(root)); if (wrote && $('#gp', root)) $('#gp', root).classList.replace('gold', 'soft');   // one white button: the coach comes first
    if (done) { acct().set = 1; save(); setTimeout(() => { const n = $('#su8', root); if (n) { n.classList.add('gone'); setTimeout(() => n.remove(), 460); } }, 2200); }
    if ($('#nx', root)) $('#nx', root).onclick = todo.go; if ($('#rp', root)) $('#rp', root).onclick = () => coach.open(wrote.id); if ($('#rp2', root)) $('#rp2', root).onclick = () => go('inbox'); if ($('#rl', root)) $('#rl', root).onclick = steps[0].go;
    $$('.path [data-i]', root).forEach((b) => (b.onclick = (now || steps)[+b.dataset.i].go)); $('#sm', root).onclick = A.watchSample;
    if (acct().tour) { acct().tour = 0; save();
      // Tapped something already? Then they know where they're going, so the tour stays out of the way. It's still under Account.
      const no = () => { clearTimeout(wait); ['pointerdown', 'keydown', 'hashchange'].forEach((k) => removeEventListener(k, no, true)); }, wait = setTimeout(() => { no(); if (location.hash === '#home' || !location.hash) tour(); }, 700); ['pointerdown', 'keydown', 'hashchange'].forEach((k) => addEventListener(k, no, true)); }
  }

  /* ---------- sign up and log in ---------- */
  const field = (id, name, ph, more) => `<label class="f"><span>${name}</span><input id="${id}" placeholder="${ph}" ${more || ''}></label>`;
  // Full years since the birthday, or null if it isn't a real one. The birthday itself is never saved.
  const age = (v) => { const b = v ? new Date(v + 'T00:00') : null, d = new Date(); if (!b || isNaN(b) || b.getDate() !== +v.slice(8, 10) || b > d || b.getFullYear() < d.getFullYear() - 100) return null; return d.getFullYear() - b.getFullYear() - (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate()) ? 1 : 0); };
  /* The email a parent gets when a player under 18 signs up. The server sends it with a private link, and only that link can make the parent's login. */
  const parentMail = () => { const n = first() || 'Your player'; return { sub: `${n} added you on All Star Reelz`, body: `Hi,\n\n${n} is using All Star Reelz to make a soccer highlight video and email college coaches. They’re under 18, so they added you as their parent.\n\nMake your free login to see how they’re doing: the coaches they’ve emailed, what they’re saying to each other and if they’re hitting their goal.` , foot: `Don’t know ${n}? You can ignore this email.` }; };
  function mailSheet() {
    const e = parentMail(), s = sheet(`<h2>The email your parent gets</h2><p class="sub">To ${esc(acct().parent)}</p><div class="group mailp"><div class="kv"><span>Subject</span><b>${esc(e.sub)}</b></div><div class="mbody">${esc(e.body)}</div><div class="pmail"><button class="btn gold wide" id="pm1">${Cloud.on ? 'Send it again' : 'Make my login'}</button><p class="note" style="padding:0">${esc(e.foot)}</p></div></div>${local('It isn’t sent yet. Tap the button to see what your parent sees.')}<button class="btn soft wide" id="pm2">Close</button>`);
    $('#pm2', s.el).onclick = s.close; $('#pm1', s.el).onclick = () => { if (Cloud.on) return Cloud.resend().then(() => { s.close(); toast('Sent to ' + acct().parent); }, (e) => toast(Cloud.why(e))); s.close(); go('pjoin'); };
  }
  // The phone number is the login once the server is on. It formats itself as you type.
  const telField = () => (Cloud.on ? field('tl', 'Phone number', '(555) 555-0123', 'type="tel" inputmode="tel" autocomplete="tel-national" maxlength="18"') : '');
  if (Cloud.on) document.addEventListener('input', (e) => { const i = e.target; if (i.id === 'tl') { if (i.selectionStart === i.value.length) { const d = Cloud.ten(i.value).slice(0, 10); i.value = d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : d; } } });
  const telOk = (root) => { const i = $('#tl', root), d = Cloud.ten(i.value); if (/^[2-9]\d\d[2-9]\d{6}$/.test(d)) return d; toast(d.length < 10 ? 'Add your 10 digit phone number' : 'Check your phone number'); i.focus(); return ''; };
  const TEXTS = '<p class="note" style="padding:0">We’ll text you a login code, so there’s no password. Message and data rates may apply.</p>';
  // Optional, always off to start. The wording has to match OFFERS in the server's api.js, which saves it with each yes.
  const offers = (id, on) => `<div class="group"><label class="f sw1"><span>Text me tips and offers</span><input type="checkbox" role="switch" id="${id}" aria-describedby="${id}n" ${on ? 'checked' : ''}></label></div><p class="note" id="${id}n" style="padding:0">Optional. By switching this on you agree to get automated marketing texts from All Star Reelz at this number. You don’t need it to buy anything. Message and data rates may apply. Reply STOP to end.</p>`;
  screens.pjoin = async (root) => {
    let inv = null; if (Cloud.on) { if (!Cloud.invite) return go('login'); root.innerHTML = '<div class="screen slim"></div>'; try { inv = await Cloud.peek(); } catch (e) { toast(e.e === 'old' ? 'This link ran out. Ask your player to send a new one.' : Cloud.why(e)); return go('login'); } if (location.hash !== '#pjoin') return; }
    const a = inv ? { parent: inv.email } : acct(); if (!a || !a.parent) return go('login'); if (a.pin) return go(a.in ? 'parent' : 'login'); const n = esc(inv ? inv.kid : first() || 'your player');
    root.innerHTML = `<div class="screen slim enter"><form class="panel" style="gap:18px" novalidate><div class="head" style="margin:0"><h1>See how ${n} is doing</h1><p class="sub">Make your free parent login. You’ll see their progress and their messages with coaches.</p></div><div class="group">${field('pn', 'Your first name', 'First', 'autocomplete="given-name" maxlength="30"')}<div class="kv"><span>Your email</span><b>${esc(a.parent)}</b></div>${telField()}</div>${Cloud.on ? TEXTS : ''}${local('Your login stays on this device for now.')}<button class="btn gold wide">Make my login</button><p class="note mid" style="padding:0">By making a login you agree to our <button type="button" class="lnk" data-l="terms">Terms</button> and <button type="button" class="lnk" data-l="privacy">Privacy</button>.</p></form></div>`;
    $$('[data-l]', root).forEach((b) => (b.onclick = () => window.Legal(sheet, b.dataset.l)));
    $('form', root).onsubmit = (e) => { e.preventDefault(); const i = $('#pn', root); if (!i.value.trim()) { toast('Add your first name'); return i.focus(); } if (inv) { const t = telOk(root); if (t) Cloud.claim(i.value.trim(), t, () => go('parent')); return; } a.pname = i.value.trim(); a.pin = Date.now(); a.in = 1; a.view = 'parent'; save(); go('parent'); };
  };
  screens.join = (root) => {
    const a = acct(); if (a && a.in) return go('home');
    root.innerHTML = `<div class="screen slim enter"><form class="panel" style="gap:18px" novalidate><div class="head" style="margin:0"><h1>Create your account</h1><p class="sub">${window.TeamCode.on() ? 'Your team price is ready. ' : invited() ? 'A friend invited you. ' : ''}Your reel, your coaches and your progress in one place.</p></div>
      <div class="group">${field('jn', 'First name', 'First', 'autocomplete="given-name" maxlength="30"')}${field('je', 'Your email', 'you@email.com', 'type="email" inputmode="email" autocomplete="email" autocapitalize="none" maxlength="120"')}${telField()}<div class="f bday"><span id="jbl">Birthday</span><div class="b3" role="group" aria-labelledby="jbl"><input id="jbm" inputmode="numeric" maxlength="2" placeholder="MM" aria-label="Month" autocomplete="bday-month"><i>/</i><input id="jbd" inputmode="numeric" maxlength="2" placeholder="DD" aria-label="Day" autocomplete="bday-day"><i>/</i><input id="jby" inputmode="numeric" maxlength="4" placeholder="YYYY" aria-label="Year" autocomplete="bday-year"></div><input type="hidden" id="jb"></div></div>
      <div id="pb" hidden><div class="group">${field('jp', 'Parent’s email', 'parent@email.com', 'type="email" inputmode="email" autocomplete="off" autocapitalize="none" maxlength="120"')}</div>
      <p class="note">You’re under 18, so we email your parent a link to make their own login. They can see your progress and read your messages with coaches.</p></div>${Cloud.on ? '<p class="note" style="padding:0">We’ll send one code to your email and one to your phone, so there’s no password. Message and data rates may apply.</p>' + offers('jo') : ''}${local('Your account stays on this device for now, and no emails go out.')}
      <button class="btn gold wide">Create account</button><p class="note mid" style="padding:0">By creating an account you agree to our <button type="button" class="lnk" data-l="terms">Terms</button> and <button type="button" class="lnk" data-l="privacy">Privacy</button>.</p><button type="button" class="btn soft wide" id="li">I already have an account</button><button type="button" class="text" id="lk">Look around first</button></form></div>`;
    $$('[data-l]', root).forEach((b) => (b.onclick = () => window.Legal(sheet, b.dataset.l)));
    $('#jn', root).value = a ? '' : mine().info.first || '';
    $('#li', root).onclick = () => go('login'); $('#lk', root).onclick = () => go('home');
    // Under 18 needs a parent. 18 or older never sees that part.
    const teen = () => { const y = age($('#jb', root).value); return y != null && y >= 13 && y < 18; }; $('#jb', root).oninput = $('#jb', root).onchange = () => { $('#pb', root).hidden = !teen(); };
    // Birthday is three boxes you type into: month, day, year. Each one moves you on when it's full.
    const b3 = ['jbm', 'jbd', 'jby'].map((k) => $('#' + k, root)), two = (v) => ('0' + v).slice(-2);
    b3.forEach((n, i) => { n.oninput = () => { n.value = n.value.replace(/\D/g, ''); if (n.value.length >= n.maxLength && b3[i + 1]) b3[i + 1].focus(); const [mo, d, y] = b3.map((x) => x.value); $('#jb', root).value = y.length === 4 && +mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 ? `${y}-${two(mo)}-${two(d)}` : ''; $('#jb', root).oninput(); }; n.onkeydown = (e) => { if (e.key === 'Backspace' && !n.value && b3[i - 1]) b3[i - 1].focus(); }; });
    $('form', root).onsubmit = (e) => {
      e.preventDefault(); const n = $('#jn', root), m = $('#je', root), p = $('#jp', root), low = (i) => i.value.trim().toLowerCase(), bad = (i, t) => { toast(t); i.focus(); };
      if (!n.value.trim()) return bad(n, 'Add your first name'); if (!mail(low(m))) return bad(m, 'Check your email address'); const ph = Cloud.on ? telOk(root) : ''; if (Cloud.on && !ph) return;
      const b = $('#jb', root), y = age(b.value), kid = teen(); if (y == null) return bad($('#jbm', root), 'Check your birthday'); /* Once the age screen says no, it keeps saying no on this device, so a child can't just pick another year. Only a yes or no flag is kept, never the birthday. */ if (y < 13 || localStorage.getItem('asr-age-no')) {
        const no = () => { try { localStorage.setItem('asr-age-no', '1'); } catch (x) {} const s = sheet('<h2>You need to be 13 or older</h2><p class="sub">You can’t make an account yet. We didn’t save your birthday. This device only remembers that the answer was under 13.</p><p class="sub">Is that wrong? Ask a parent to send us a message.</p><button class="btn gold wide" id="ok5">OK</button><button class="btn soft wide" id="pm5">Get help from a parent</button>'); $('#ok5', s.el).onclick = s.close; $('#pm5', s.el).onclick = () => { s.close(); setTimeout(() => A.person('I’m a parent. My player is 13 or older, but the app says they’re too young to sign up.'), 480); }; };
        if (localStorage.getItem('asr-age-no')) return no();
        // One wrong digit is easy to type, so check before saying no for good.
        const s = sheet(`<h2>Is this right?</h2><p class="sub">You typed ${esc(new Date(b.value + 'T00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }))}. That makes you ${y}.</p><button class="btn gold wide" id="fx5">Fix my birthday</button><button class="btn soft wide" id="ys5">Yes, that’s right</button>`);
        $('#fx5', s.el).onclick = () => { s.close(); const i = $('#jby', root); i.focus(); i.select(); }; $('#ys5', s.el).onclick = () => { s.close(); setTimeout(no, 480); }; return;
      }
      $('#pb', root).hidden = !kid; if (kid && !mail(low(p))) return bad(p, 'Add your parent’s email address'); if (kid && low(m) === low(p)) return bad(p, 'Use a different email for your parent');
      if (Cloud.on) return Cloud.login(ph, { name: n.value.trim(), email: low(m), offers: $('#jo', root).checked, birth: b.value, parent: kid ? low(p) : '', from: invited() }, (r) => { if (r.role === 'parent') return go('parent'); use('mine'); if (!r.fresh) return go('home'); acct().tour = 1; acct().from = invited(); if (!mine().info.first) mine().info.first = n.value.trim(); save(); go('setup'); });
      const make = () => { coach.mail().step = 0; state().acct = { name: n.value.trim(), email: low(m), parent: kid ? low(p) : '', adult: kid ? 0 : 1, pin: 0, pname: '', at: Date.now(), in: 1, tour: 1, from: invited() }; mine().info.first = n.value.trim(); use('mine'); save(); go('setup'); };
      // Someone already has an account here. A new player never gets the last one's profile, clips or messages.
      if (a) {
        const was = first() || 'Someone', same = a.email === low(m), s = sheet(`<h2>${same ? 'You already have an account' : `${esc(was)} already has an account here`}</h2><p class="sub">${same ? `${esc(a.email)} is set up here for ${esc(was)}. Log in to pick up where you left off.` : 'Only one player can use this device at a time.'}</p><p class="sub">Starting fresh erases ${esc(was)}’s reel, profile and messages from this device. It can’t be undone.</p><button class="btn gold wide" id="n9">${same ? `Log in as ${esc(was)}` : `Keep ${esc(was)}’s account`}</button><button class="btn danger wide" id="y9">Start fresh as ${esc(n.value.trim())}</button>`);
        $('#n9', s.el).onclick = () => { s.close(); if (same) { a.in = 1; a.view = ''; use('mine'); save(); go('home'); } else go('login'); }; $('#y9', s.el).onclick = async (x) => { x.target.disabled = true; await A.fresh(); s.close(); make(); }; return;
      }
      make();
    };
  };
  screens.login = (root) => {
    root.innerHTML = `<div class="screen slim enter"><form class="panel" style="gap:18px" novalidate><div class="head" style="margin:0"><h1>Log in</h1><p class="sub">Players and parents both log in here.</p></div><div class="group">${Cloud.on ? telField() : field('le', 'Email', 'you@email.com', 'type="email" inputmode="email" autocomplete="email" autocapitalize="none"')}</div>${Cloud.on ? TEXTS : local('Later we email you a code, so there’s no password to forget. For now your email is enough on this device.')}<button class="btn gold wide">Log in</button><button type="button" class="btn soft wide" id="nw">Create an account</button>${A.clients.on ? '<button type="button" class="text" id="adv">I’m an advisor</button>' : ''}<button type="button" class="text" id="lhp">Help</button></form></div>`;
    if ($('#adv', root)) $('#adv', root).onclick = () => go('alogin'); $('#nw', root).onclick = () => go('join'); $('#lhp', root).onclick = () => go('help');
    $('form', root).onsubmit = (e) => { e.preventDefault(); if (Cloud.on) { const t = telOk(root); if (t) Cloud.login(t, null, (r) => { use('mine'); go(r.role === 'parent' ? 'parent' : 'home'); }); return; } const v = $('#le', root).value.trim().toLowerCase(), a = acct(); if (!mail(v)) return toast('Check your email address'); if (!a || (v !== a.email && v !== a.parent)) return toast('No account with that email on this device'); if (v === a.parent && !a.pin) return go('pjoin'); a.in = 1; a.view = v === a.parent ? 'parent' : ''; save(); go(a.view ? 'parent' : 'home'); };
  };
  const out = async () => { if (Cloud.on) await Cloud.out(); const a = acct(); a.in = 0; a.view = ''; use('mine'); save(); go('home'); };

  /* ---------- account ---------- */
  screens.account = (root) => {
    use('mine'); const a = acct(), line = (id, icon, t, s) => `<button class="prow" id="${id}"><div class="av">${ic(icon)}</div><span><b>${t}</b><small>${esc(s)}</small></span>${ic('next')}</button>`;
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Account</h1><p class="sub">${esc(a.email)}</p></div><div class="panel" style="gap:22px"><div class="c1"><div class="group">${line('pl', 'check', coach.plan() ? `${coach.plan().name} plan` : 'Pricing', A.exportsLeft() ? A.exportsLeft() : `$${A.price()} for ${state().bought || coach.plan() ? 'another' : 'your'} video`)}${line('vd', 'film', 'My videos', state().vids.length ? `${state().vids.length} saved` : 'None yet')}${line('fl', 'person', 'Showcase flyer', 'Print one for coaches')}${line('iv', 'up', 'Invite friends', `${num(XP.friend)} XP for each one`)}</div><div class="group">${line('em', 'mail', coach.box(), 'Your emails go out from here')}${a.parent ? line('pr', 'check', 'Your parent', a.pin ? `${a.pname || a.parent} is watching your progress` : 'Hasn’t made a login yet') : ''}${A.clients.on ? line('ad', 'target', 'Your advisor', A.clients.says()) : ''}${line('bg', 'spark', 'Your background', 'Your photo, name or color')}</div></div><div class="c2"><div class="group">${line('lhp', 'chat', 'Help', 'Quick answers')}${line('tr', 'target', 'Show me around', 'Take the tour again')}</div>${Cloud.on ? `<div style="display:grid;gap:10px">${offers('ao', a.offers)}</div>` : ''}${window.followHtml()}<button class="btn soft wide" id="lo">Log out</button><div class="fine quiet"><button data-g="privacy">Privacy</button><button data-g="terms">Terms</button><button id="dl">Delete my account</button></div></div></div></div>`;
    $$('[data-g]', root).forEach((b) => (b.onclick = () => go(b.dataset.g)));
    $('#dl', root).onclick = () => { const s = sheet(`<h2>Delete your account?</h2><p class="sub">This erases your account, profile, clips, finished videos and messages ${Cloud.on ? 'everywhere, on every device' : 'from this device'} right away. It can’t be undone.</p>${state().vids.length ? '<p class="sub">Save any videos you want to keep first.</p>' : ''}${coach.plan() ? '<p class="sub">Cancel your monthly plan first. Deleting your account doesn’t stop the billing. You can cancel under Account, then your plan.</p>' : ''}<button class="btn danger wide" id="dy">Delete everything</button><button class="btn soft wide" id="dn">Keep my account</button>`); $('#dn', s.el).onclick = s.close; $('#dy', s.el).onclick = (e) => { e.target.disabled = true; e.target.textContent = 'Deleting'; if (!Cloud.on) return A.wipe(); Cloud.erase().then(A.wipe, (x) => { toast(Cloud.why(x)); e.target.disabled = false; e.target.textContent = 'Delete everything'; }); }; };
    if ($('#ao', root)) $('#ao', root).onchange = async (e) => { const i = e.target, on = i.checked; i.disabled = true; try { await Cloud.offers(on); a.offers = on ? 1 : 0; save(); toast(on ? 'You’ll get tips and offers' : 'No more offer texts'); } catch (x) { i.checked = !on; toast(Cloud.why(x)); } i.disabled = false; };
    if ($('#ad', root)) $('#ad', root).onclick = () => go('myadvisor'); $('#iv', root).onclick = () => go('invite'); $('#lhp', root).onclick = () => go('help'); $('#bg', root).onclick = () => bgSheet(() => go('account'));
    if ($('#pr', root)) $('#pr', root).onclick = () => go('parent'); $('#vd', root).onclick = () => go('videos'); $('#fl', root).onclick = () => go('flyer'); $('#em', root).onclick = () => coach.account('account'); $('#pl', root).onclick = () => coach.plans(() => go('account')); $('#tr', root).onclick = () => { a.tour = 1; go('home'); }; $('#lo', root).onclick = out;
  };

  /* ---------- the parent view: progress, plus every conversation with a coach to read ---------- */
  const NUDGE = ['Proud of you. Keep going!', 'Let’s get today’s emails out.', 'Need help with anything?'];
  screens.parent = (root) => {
    if (!acct().parent) return go('account'); use('mine'); const a = acct(), own = a.view === 'parent', steps = path(), all = sent(), n = first() || 'Your player', m = coach.mail(), p = m.goal && coach.pace();
    const next = steps.find((s) => !s.ok);
    const line = p ? (p.need ? `${n} has ${p.need} left today.` : `${n} hit today’s goal.`) : next ? `Next for ${n}: ${next.t.toLowerCase().replace(/\byour\b/g, 'their')}.` : `${n} has everything set up.`;
    root.innerHTML = `<div class="screen slim enter"><div class="panel" style="gap:16px"><div class="head" style="margin:0"><h1>How ${esc(n)} is doing</h1><p class="sub">${own ? esc(line) : 'This is what your parent sees when they log in.'}</p></div>${own || a.pin ? '' : '<button class="btn soft wide" id="pe">See the email they get</button>'}
      <div class="c1"><div class="tiles two2"><div><b>${all.length}</b><span>Emails sent</span></div><div><b>${coach.queue().length || all.filter((q) => Date.now() - q.at < 7 * DAY).length}</b><span>${coach.queue().length ? 'Scheduled' : 'Sent this week'}</span></div></div>
      <div class="look" id="gb"></div>
      <div id="pl9"></div></div><div class="c2">${rows(steps, true)}
      ${A.clients.with() ? `<div class="group"><button class="prow" id="gt9"><div class="av">${ic('chat')}</div><span><b>Messages with ${esc(window.ADVISOR.first)}</b><small>Read what they say to each other</small></span>${ic('next')}</button></div>` : ''}${own ? `<div><div class="lab">Send a quick note</div><div class="pls">${NUDGE.map((t, i) => `<button class="pl" data-n="${i}">${t}</button>`).join('')}</div></div><button class="btn soft wide" id="lo">Log out</button>` : ''}</div></div></div>`;
    if (m.goal) $('#gb', root).innerHTML = coach.goalCard().replace('A few emails a day adds up fast.', 'Nothing sent yet today.').replace('. Keep it going.', ' so far.').replace('Keep your streak going.', 'On a streak.').replace(' See you tomorrow.', '');
    coach.parentList($('#pl9', root)); if ($('#gt9', root)) $('#gt9', root).onclick = () => go('gtalk'); if ($('#pe', root)) $('#pe', root).onclick = mailSheet; if (own) { $('#lo', root).onclick = out; $$('[data-n]', root).forEach((b) => (b.onclick = () => { if (Cloud.on) Cloud.nudge(NUDGE[+b.dataset.n]).catch((e) => toast(Cloud.why(e))); else a.nudge = NUDGE[+b.dataset.n]; save(); $$('[data-n]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); toast(`${n} will see it next time they open Home`); })); }
  };

  /* ---------- the tour: goes to each place, lights it up, and waits for Next ---------- */
  const STOPS = [
    ['home', '#hi', 'This is Home', 'It always tells you what to do next.'],
    ['home', '.path', 'Your steps', 'Four steps, one at a time. Tap any of them to jump in.'],
    ['studio', '#st0', 'Make your video', 'Add clips, edit and export here. Your finished videos stay here too.'],
    ['coaches', '.filt, .srow', 'Find coaches', 'Pick a state or a conference, then choose the schools you like.'],
    ['inbox', '#ar', 'Help with coaches', 'When a coach writes back, add a screenshot or ask a question. We’ll help you answer.'],
    ['profile', '.pcard .ptop', 'Your profile', 'Coaches see this with every email. Add your reel and your details.'],
    ['home', '#ac, #rail [data-r=account]', 'Your account', 'Your plan, your email and your settings are in here.']
  ];
  let quit = null;
  function tour() {
    if (quit) quit(); if (!acct() || !acct().in || acct().view === 'parent') return; use('mine');
    const t = document.createElement('div'), stops = STOPS.filter((s) => s[1] !== '.path' || $('.path')); let i = -1, on = null, raf = 0; t.id = 'tour'; t.innerHTML = '<div class="spot"></div><div class="tip" role="dialog" aria-modal="true" aria-label="Tour" tabindex="-1"></div>'; document.body.append(t);
    const place = () => { if (!on || !on.isConnected) return; const r = on.getBoundingClientRect(), g = 8, sp = $('.spot', t), tip = $('.tip', t), h = innerHeight; sp.style.cssText = `left:${r.left - g}px;top:${r.top - g}px;width:${r.width + g * 2}px;height:${r.height + g * 2}px;border-radius:${Math.min(34, (r.height + g * 2) / 2)}px`; const th = tip.offsetHeight, below = r.bottom + g + 14; tip.style.top = Math.max(12, below + th < h - 12 ? below : r.top - g - 14 - th > 12 ? r.top - g - 14 - th : h - th - 16) + 'px'; };
    const follow = () => { place(); raf = requestAnimationFrame(follow); };
    let over = false, moving = false, mine1 = ''; const away = (e) => { if (e.type === 'hashchange' ? location.hash !== '#' + mine1 : !t.contains(e.target)) end(); };   // they went somewhere on their own, so leave them there
    const end = () => { if (over) return; over = true; removeEventListener('pointerdown', away, true); removeEventListener('hashchange', away, true); if (quit === end) quit = null; cancelAnimationFrame(raf); document.removeEventListener('keydown', key, true); t.classList.remove('on'); setTimeout(() => t.remove(), 260); };
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); end(); } else if (e.key === 'Tab') { const b = $$('button', t), k = b.indexOf(document.activeElement); e.preventDefault(); if (b.length) b[(k + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); } };
    // One move at a time, so fast taps can't run past either end.
    const step = async (d) => { if (moving || over) return; moving = true; try { await move(d); } finally { moving = false; } };
    const move = async (d) => {
      i += d; if (i < 0) { i = -1; d = 1; return move(1); } if (i >= stops.length) { end(); return go('home'); } const s = stops[i]; t.classList.remove('on');
      mine1 = s[0]; if (location.hash.slice(1) !== s[0]) go(s[0]); await new Promise((r) => setTimeout(r, 480)); if (over) return;
      on = $$(s[1]).find((n) => n.offsetWidth); if (!on) return move(d); on.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 60)); if (over) return;
      $('.tip', t).innerHTML = `<div><b>${s[2]}</b><p>${s[3]}</p></div><div class="tnav"><button class="text" id="tx9">${i ? 'Back' : 'Skip'}</button><span>${i + 1} of ${stops.length}</span><button class="btn gold" id="tn9">${i === stops.length - 1 ? 'Let’s go' : 'Next'}</button></div>`;
      place(); t.classList.add('on'); const b = $('#tn9', t); b.onclick = () => step(1); $('#tx9', t).onclick = () => (i ? step(-1) : end()); b.focus({ preventScroll: true });
    };
    quit = end; mine1 = 'home'; document.addEventListener('keydown', key, true); addEventListener('pointerdown', away, true); addEventListener('hashchange', away, true); follow(); step(1);
  }
  return { home, tour, bg, unread, first };
};
