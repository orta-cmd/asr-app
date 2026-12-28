/* Email coaches: pick schools, write, send with Smart Sender, then answer replies.
   There is no open or view tracking on purpose: nobody can tell for sure if an email was read.
   TEST BUILD. Nothing leaves this device: connecting and sending are pretend and labelled that way.
   We never show a reply we didn't get from the player. Examples in the chat are labelled Example. */
window.CoachMail = function (A) {
  'use strict';
  const { $, $$, esc, ic, sheet, toast, segHtml, segOn, go, save, screens, info } = A, MAX = 200, SETS = { m: window.COACHES || [], w: window.COACHES_W || [] };
  const M = () => A.mail(), NAMED = {}; for (const k in SETS) { NAMED[k] = {}; SETS[k].forEach((q) => (NAMED[k][q.s] = q)); }
  // Men’s or women’s teams, whichever this player picked. x marks a school with no coach email we trust yet: it shows in the list but can’t be picked.
  const side = () => (M().side === 'w' && SETS.w.length ? 'w' : 'm'), all = () => SETS[side()], by = () => NAMED[side()];
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const TEST = '<div class="test"><b>Test mode.</b> Nothing is sent to anyone. ';

  /* ---------- who gets it and what it says ---------- */
  const surname = (n) => { const w = n.replace(/["“”(][^"“”)]*["“”)]/g, '').replace(/,?\s+(Jr|Sr|II|III|IV)\.?$/i, '').trim().split(/\s+/); let i = w.length - 1; while (i > 1 && /^(de|del|della|la|las|los|van|von|der|den|di|da|dos|st\.?)$/i.test(w[i - 1])) i--; return w.slice(i).join(' '); };
  const staff = (q) => { if (q.x) return []; const h = q.co.filter((c) => c[1] === 'Head'); return M().all ? q.co : (h.length ? h : q.co).slice(0, 1); };
  // Said next to the name whenever the email isn't going to the head coach, so nobody thinks it is.
  const notHead = (r) => (!r || r === 'Head' ? '' : r === 'Associate head' ? 'associate head coach' : 'assistant coach');
  const picked = () => M().pick.filter((s) => by()[s] && !by()[s].x).map((s) => by()[s]);
  const list = () => picked().flatMap((q) => staff(q).map((c) => ({ q, name: c[0], role: c[1] })));
  const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
  const pos = (f) => (f.position || 'player').toLowerCase();
  // also = up to two more positions after the main one. A college year means they're a transfer: year stays the high school class.
  const also = (f) => (Array.isArray(f.also) ? f.also : []).filter((v) => v && v !== f.position).slice(0, 2), xfer = (f) => /^(19|20)\d\d$/.test(String(f.college || '').trim()), roles = (f) => [f.position].concat(also(f)).filter(Boolean).join(', ');
  /* The first line about a school, when the player hasn't written their own. It only says things we know are true: the school offers their major, or it's in their home state. */
  const plain = (q) => {
    const k = majorKey(pro().major), row = k && k !== 'any' && MJ.s[q.s], major = row && row[2] && row[2][k] ? majorName(k).toLowerCase() : '', near = !!q.st && homeState().toLowerCase() === q.st.toLowerCase();
    return `I recently looked into your program at ${q.s}${major && near ? `. It’s in my home state, and you offer ${major}, which I want to study.` : major ? `, and you offer ${major}, which I want to study.` : near ? '. It’s in my home state, and I’d love to learn more.' : ' and I’d love to learn more.'}`;
  };
  const why = (q) => (M().why[q.s] != null ? M().why[q.s] : q.n || plain(q));

  /* ---------- games and showcases: added once, and the next ones go in every coach email ----------
     k is game or event, d the first day, e the last day, t the time, n who or what, w where. Days are plain YYYY-MM-DD, so they sort and never shift with the time zone. */
  const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, noon = (d) => new Date(d + 'T12:00:00');
  const games = () => { const m = M(); if (!m.games) m.games = A.isSample() ? [['game', 9, 9, '14:00', 'Lakeside FC', 'Riverside Sports Park, California'], ['event', 23, 25, '', 'Winter College Showcase', 'Phoenix, Arizona'], ['game', 37, 37, '11:30', 'Valley United', 'Hillcrest Field 3, California']].map((q, i) => ({ id: 'g' + i, k: q[0], d: ymd(Date.now() + q[1] * 864e5), e: ymd(Date.now() + q[2] * 864e5), t: q[3], n: q[4], w: q[5] })) : []; return m.games; };
  const byDay = (a, b) => (a.d + (a.t || '99')).localeCompare(b.d + (b.t || '99')), nextUp = (t) => games().filter((g) => (g.e || g.d) >= ymd(t || Date.now())).sort(byDay);
  const mdy = (d, o) => noon(d).toLocaleDateString('en-US', o), hour = (t) => { const [h, m] = t.split(':'); return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`; };
  const dayOf = (g) => (g.e && g.e > g.d ? `${mdy(g.d, { month: 'short', day: 'numeric' })} to ${mdy(g.e, g.e.slice(0, 7) === g.d.slice(0, 7) ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}` : mdy(g.d, { weekday: 'short', month: 'short', day: 'numeric' })) + (g.t ? `, ${hour(g.t)}` : '');
  const nameOf = (g) => (g.k === 'game' ? 'vs. ' : '') + g.n, lineOf = (g) => `${dayOf(g)}: ${nameOf(g)}${g.w ? `, ${g.w}` : ''}`;
  // Only games still ahead on the day the email goes out. Six at most, so the email stays short.
  const gameText = (t) => { const l = M().noGames ? [] : nextUp(t).slice(0, 6), n = pro().num.trim(); return l.length ? `Where you can see me play next:\n${l.map(lineOf).join('\n')}${n ? `\nI wear number ${n}.` : ''}\n\n` : ''; };
  const gamesRow = () => { const l = nextUp(); return `<button class="prow" data-games><div class="av">${ic('cal')}</div><span><b>${l.length ? 'Your games' : 'Add your games'}</b><small>${l.length ? `${l.length} coming up. Next is ${esc(dayOf(l[0]))}` : 'Coaches want to see you play in person'}</small></span>${ic('next')}</button>`; };
  const toGames = (root, from) => { const b = $('[data-games]', root); if (b) b.onclick = () => { A.up('games', from); go('games'); }; };
  screens.games = (root) => {
    const m = M(), p = pro(), now = ymd(Date.now());
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Your games</h1><p class="sub">Add them once. Your next ones go in every coach email.</p></div><div class="panel" style="gap:26px"><div id="gl1"></div><div class="group"><label class="f"><span>Jersey number</span><input id="jn" value="${esc(p.num)}" placeholder="So they can spot you" inputmode="numeric" maxlength="3"></label><label class="f sw1"><span>Put my games in my emails</span><input type="checkbox" id="gx" ${m.noGames ? '' : 'checked'}></label></div><div id="gl2"></div><p class="note">Only coaches you email see where you play. Check it with a parent first.</p></div></div><div class="dock"><button class="btn gold" id="ga">${ic('plus')}Add a game or showcase</button></div>`;
    const row = (g) => `<button class="prow" data-g="${esc(g.id)}"><div class="day"><small>${mdy(g.d, { month: 'short' })}</small><b>${+g.d.slice(8)}</b></div><span><b>${esc(nameOf(g))}</b><small>${esc(dayOf(g))}</small>${g.w ? `<small>${esc(g.w)}</small>` : ''}</span>${ic('next')}</button>`;
    const draw = () => {
      const l = nextUp(), old = games().filter((g) => (g.e || g.d) < now).sort(byDay).reverse().slice(0, 10), t = gameText().trim();
      $('#gl1', root).innerHTML = l.length ? `<div class="lab">Coming up<span>${l.length}</span></div><div class="group gms">${l.map(row).join('')}</div>` : `<div class="group gnone">${ic('cal')}<b>No games yet</b><span class="sub">Add league games, showcases, tournaments and ID camps.</span></div>`;
      $('#gl2', root).innerHTML = (t ? `<div class="lab">In your email</div><div class="group mailp"><div class="mbody">${esc(t)}</div></div>` : '') + (old.length ? `<div class="lab" style="margin-top:26px">Already played</div><div class="group gms past">${old.map(row).join('')}</div><p class="note">These don’t go in your emails.</p>` : '');
      $$('[data-g]', root).forEach((b) => (b.onclick = () => gameSheet(games().find((g) => g.id === b.dataset.g), draw)));
    };
    $('#jn', root).oninput = (e) => { p.num = e.target.value = e.target.value.replace(/\D/g, ''); draw(); save(); }; $('#gx', root).onchange = (e) => { m.noGames = !e.target.checked; draw(); save(); }; $('#ga', root).onclick = () => gameSheet(null, draw); draw();
  };
  function gameSheet(g, then) {
    let kind = g ? g.k : 'game'; const v = g || { d: '', e: '', t: '', n: '', w: '' }, far = ymd(Date.now() + 730 * 864e5);
    const s = sheet(`<h2>${g ? 'Change it' : 'Add to your schedule'}</h2>${segHtml([['game', 'Game'], ['event', 'Showcase']], kind, 'What is it')}<div class="group"><label class="f"><span id="l1"></span><input id="gn" value="${esc(v.n)}" maxlength="60"></label><label class="f"><span id="l2"></span><input id="gd" type="date" value="${esc(v.d)}" max="${far}"></label><label class="f" id="le"><span>Last day</span><input id="ge" type="date" value="${esc(v.e > v.d ? v.e : '')}" max="${far}"></label><label class="f"><span>Time</span><input id="gt" type="time" value="${esc(v.t)}"></label><label class="f"><span>Where</span><input id="gw" value="${esc(v.w)}" placeholder="Field, city and state" maxlength="90"></label></div><button class="btn gold wide" id="gs">Save</button>${g ? '<button class="btn soft wide" id="gz">Delete it</button>' : '<button class="btn soft wide" id="gm">Save and add another</button>'}`);
    const at = (id) => $('#' + id, s.el), sync = () => { const ev = kind === 'event'; at('l1').textContent = ev ? 'Name' : 'Against'; at('gn').placeholder = ev ? 'Showcase, tournament or camp' : 'The other team'; at('l2').textContent = ev ? 'First day' : 'Date'; at('le').hidden = !ev; }; sync();
    segOn($('.seg', s.el), (k) => { kind = k; sync(); });
    const keep = () => {
      const n = at('gn').value.trim().replace(kind === 'game' ? /^(vs?\.?|versus|against)\s+/i : /^$/, ''), d = at('gd').value, e = kind === 'event' && at('ge').value ? at('ge').value : d, miss = (id, w) => { toast(w); at(id).focus(); return false; };
      if (!n) return miss('gn', kind === 'game' ? 'Add who you’re playing' : 'Add the name'); if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > far) return miss('gd', 'Pick the date'); if (e < d) return miss('ge', 'The last day is before the first day'); if (e < ymd(Date.now()) && !(g && g.d === d)) return miss('gd', 'That day already passed'); if (!g && games().length >= 100) { toast('That’s the most we can hold. Delete some old ones.'); return false; }
      const q = { id: g ? g.id : 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), k: kind, d, e, t: at('gt').value, n, w: at('gw').value.trim() }; if (g) Object.assign(g, q); else games().push(q); save(); then(); return true;
    };
    at('gs').onclick = () => { if (keep()) { s.close(); toast('Saved'); } };
    if (g) at('gz').onclick = () => { M().games = games().filter((q) => q !== g); save(); then(); s.close(); toast('Deleted'); };
    else at('gm').onclick = () => { if (keep()) { ['gn', 'gd', 'ge', 'gt'].forEach((k) => (at(k).value = '')); toast('Saved. Add the next one.'); at('gn').focus(); } };
  }

  /* ---------- the player profile: needed before any email, and sent with every one ---------- */
  const pro = () => { const m = M(); if (!m.pro) m.pro = A.isSample() ? { height: '6\'0"', weight: '165 lb', foot: 'Right', major: 'Business', home: 'Riverside, California', bio: 'I like to win the ball early and keep it simple. I talk a lot on the field.' } : { height: '', weight: '', foot: '', major: '', home: '', bio: '' }; if (A.isSample() && !m.link) m.link = 'https://www.youtube.com/watch?v=h4qbHBbaWnA'; if (m.pro.sat == null) Object.assign(m.pro, { sat: '', act: '', showTests: false }); if (m.pro.num == null) Object.assign(m.pro, { num: A.isSample() ? '5' : '', full: '' }); if (m.pro.level == null) m.pro.level = ''; return m.pro; };
  // Shows a few better versions of what they wrote. They pick one, or keep their own.
  const betterBtn = (id) => `<button type="button" class="text better" data-better="${id}">${ic('spark')}Make it sound better</button>`;
  async function better(box, done, lead) {
    const was = box.value; if (was.trim().split(/\s+/).length < 3) { box.focus(); return toast('Write a few words first. We’ll make them sound better.'); }
    const l = (await Polish.make(was, { lead })).filter((q) => q.text.length <= (box.maxLength > 0 ? box.maxLength : 9999)); if (!l.length) return toast('This already reads well.');
    const s = sheet(`<h2>Pick the one you like</h2><p class="sub">Your words, just stronger. We never make anything up.</p><div class="vers">${l.map((q, i) => `<button data-n="${i}"><b>${esc(q.name)}</b><span>${esc(q.text)}</span></button>`).join('')}</div><button class="btn soft wide" id="kp">Keep mine</button>`);
    $('#kp', s.el).onclick = s.close; $$('[data-n]', s.el).forEach((b) => (b.onclick = () => { box.value = l[+b.dataset.n].text; box.dispatchEvent(new Event('input', { bubbles: true })); s.close(); if (done) done(); toast('Updated. You can still edit it.'); }));
  }
  // Real scores only: SAT 400 to 1600, ACT 1 to 36. Hidden from coaches until the player turns them on.
  const okTest = (k, v) => (v = String(v || '').trim(), /^\d+$/.test(v) && (k === 'sat' ? v >= 400 && v <= 1600 : v >= 1 && v <= 36)), test = (k) => (pro().showTests && okTest(k, pro()[k]) ? pro()[k].trim() : '');
  // A year, height or GPA that can’t be real counts as missing, so a typo never reaches a coach. The rules are in mend.js.
  const wrong = (k, v) => !!String(v || '').trim() && !!window.Check[k] && !window.Check[k](v), saysBad = { year: 'Type your grad year, like 2027', height: 'Type your height like 5\'10"', gpa: 'Type your GPA like 3.5' };
  const NEED = [['first', 'first name'], ['last', 'last name'], ['position', 'position'], ['year', 'grad year'], ['team', 'team'], ['height', 'height'], ['foot', 'strong foot']];
  const left = () => { const f = info(), p = pro(), v = (k) => (k in p ? p[k] : f[k]); return NEED.filter(([k]) => !String(v(k) || '').trim() || wrong(k, v(k))).map((q) => q[1]); };
  const site = (v) => { const l = (v == null ? M().link : v).trim(); return /^https?:\/\/\S+\.\S+/i.test(l) ? l : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(l) ? 'https://' + l : ''; };
  /* Every coach email needs the reel, as a YouTube link. ytId pulls the video out of any kind of YouTube link. gone = links YouTube says have no video.
     noReel is what the player still has to do, or nothing when the reel is ready to send. */
  const ytId = (v) => { const q = site(v).match(/^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/|v\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i); return q ? q[1] : ''; }, ytLink = () => (ytId() ? `https://youtu.be/${ytId()}` : ''), gone = {};
  const noReel = () => (!M().link.trim() ? 'Add your YouTube link' : !ytId() ? 'That’s not a YouTube video link' : gone[ytId()] ? 'YouTube can’t find that video' : '');
  // YouTube answers with a tiny gray picture when there’s no such video. Being offline proves nothing, so that never blocks anyone.
  const seeTube = (then) => { const id = ytId(); if (!id || id in gone) return then(); const i = new Image(); i.onload = () => { gone[id] = i.naturalWidth <= 120; then(); }; i.onerror = then; i.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; };
  const howTube = () => { const s = sheet(`<h2>Get your YouTube link</h2><ol class="steps9"><li>Save your reel to your phone or computer.</li><li>Open YouTube, tap the plus and upload it.</li><li>Set who can see it to <b>Unlisted</b>. Coaches with your link can watch, and it won’t show up in search. If you pick Private, coaches can’t open it.</li><li>When it’s done, tap Share, then Copy link.</li><li>Paste it in your player profile here.</li></ol><button class="btn gold wide">Got it</button>`); $('.btn', s.el).onclick = s.close; };
  // YouTube and Vimeo play inside the profile. Anything else opens in its own page.
  const film = () => { const l = site(); let q = l.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i); if (q) return { src: `https://www.youtube-nocookie.com/embed/${q[1]}?autoplay=1&playsinline=1&rel=0`, pic: `https://i.ytimg.com/vi/${q[1]}/hqdefault.jpg` }; q = l.match(/vimeo\.com\/(?:video\/)?(\d{6,})/i); return q ? { src: `https://player.vimeo.com/video/${q[1]}?autoplay=1`, pic: '' } : null; };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-film]'); if (!b) return; const i = document.createElement('iframe'); i.src = b.dataset.film; i.title = 'Highlight reel'; i.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; i.allowFullscreen = true; i.referrerPolicy = 'strict-origin-when-cross-origin'; const d = document.createElement('div'); d.className = 'vid'; d.append(i); b.replaceWith(d); });
  const ST = 'AL Alabama,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').reduce((o, q) => ((o[q.slice(0, 2).toLowerCase()] = q.slice(3)), o), {});
  const homeState = () => { const w = pro().home.split(',').pop().trim(); return ST[w.toLowerCase()] || w; };
  function proCard() {
    const f = info(), p = pro(), st = (f.stats || []).filter((s) => s.n && s.l).slice(0, 4), facts = [['High school class', xfer(f) ? f.year : ''], ['College grad', xfer(f) ? f.college : ''], ['Height', wrong('height', p.height) ? '' : p.height], ['Weight', p.weight], ['Strong foot', p.foot], ['GPA', f.showGpa ? f.gpa : ''], ['SAT', test('sat')], ['ACT', test('act')], ['Major', p.major], ['From', p.home]].filter((q) => String(q[1] || '').trim()), name = `${f.first} ${f.last}`.trim();
    const v = film(); return `<div class="group pcard"><div class="ptop"><div class="av ${f.cut ? 'cut' : ''}">${f.photo ? `<img src="${esc(f.photo)}" alt="">` : ic('person')}</div><div><b>${esc(name || 'Your name')}</b><span class="sub">${esc([xfer(f) ? 'Transfer' : f.year, roles(f)].filter(Boolean).join(' ') || 'Grad year and position')}</span><span class="sub">${esc(f.team || 'Your team')}</span></div></div>
      ${st.length ? `<div class="pst">${st.map((s) => `<div><b>${esc(s.n)}</b><span>${esc(s.l)}</span></div>`).join('')}</div>` : ''}${facts.length ? `<div class="pfx">${facts.map((q) => `<div><span>${q[0]}</span><b>${esc(q[1])}</b></div>`).join('')}</div>` : ''}${p.bio.trim() ? `<p class="pbio">${esc(p.bio.trim())}</p>` : ''}
      <div class="pgo">${v ? `<button class="vid" data-film="${esc(v.src)}" aria-label="Play my highlight reel">${v.pic ? `<img src="${esc(v.pic)}" alt="">` : ''}<span>${ic('play')}</span></button>` : site() ? `<a class="btn gold wide" href="${esc(site())}" target="_blank" rel="noopener noreferrer">${ic('play')}Watch my reel</a>` : `<span class="btn soft wide">${ic('play')}Reel link not added</span>`}${site(p.full) ? `<a class="btn soft wide" href="${esc(site(p.full))}" target="_blank" rel="noopener noreferrer">${ic('film')}Watch a full game</a>` : ''}</div></div>`;
  }
  let toWrite = false;
  screens.profile = (root) => {
    const f = info(), p = pro(), m = M(), want = toWrite; toWrite = false;
    const row = (k, name, ph, more) => `<label class="f"><span>${name}</span><input data-k="${k}" value="${esc(k in p ? p[k] : f[k])}" placeholder="${ph}" ${more || ''}></label>`, menu = (k, name, list) => { const v = k in p ? p[k] : f[k]; return `<label class="f"><span>${name}</span><select data-k="${k}"><option value="">Choose</option>${(v && !list.includes(v) ? [v] : []).concat(list).map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`; };
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Player profile</h1><p class="sub">This goes to the coach with every email you send.</p></div><div class="panel" style="gap:26px"><div class="c1">
      <div><div class="lab">What coaches see</div><div id="pc1"></div><label class="btn soft wide file2" style="margin-top:12px">${ic('person')}<span id="pft">${f.photo ? 'Change your photo' : 'Add your photo'}</span><input type="file" id="pf" accept="image/*" aria-label="Choose your profile photo"></label></div></div><div class="c2">
      <div><div class="lab">Needed to email coaches</div><div class="group">${row('first', 'First name', 'First', 'autocomplete="given-name"')}${row('last', 'Last name', 'Last', 'autocomplete="family-name"')}${menu('position', 'Position', A.POS)}<button type="button" class="f fpick" id="al2"><span>Also plays</span><b id="al2v"></b></button>${row('year', 'HS grad year', '2027', 'inputmode="numeric" maxlength="4"')}<label class="f"><span>College grad</span><input id="cg" value="${esc(f.college || '')}" placeholder="Transfers only" inputmode="numeric" maxlength="4"></label>${row('team', 'Team', 'Club or high school')}${row('height', 'Height', '5\'10&quot;', 'maxlength="12"')}${menu('foot', 'Strong foot', ['Right', 'Left', 'Both'])}</div></div>
      <div><div class="lab">Your highlight reel<span>Needed to email coaches</span></div><div class="group"><label class="f"><span>YouTube</span><input data-link type="url" inputmode="url" value="${esc(m.link)}" placeholder="Paste your link" aria-label="YouTube link to your reel" autocapitalize="none"></label><label class="f"><span>Full game</span><input data-k="full" type="url" inputmode="url" value="${esc(p.full)}" placeholder="Optional link"></label></div><p class="note"><span id="yn"></span> <button type="button" class="text" id="yh">How to get your link</button></p></div>
      <div><div class="lab">Your schedule</div><div class="group">${gamesRow()}</div></div>
      <div><div class="lab">Helps coaches decide</div><div class="group">${row('gpa', 'GPA', '3.5', 'inputmode="decimal" maxlength="4"')}<label class="f sw1"><span>Show my GPA</span><input type="checkbox" data-gpa ${f.showGpa ? 'checked' : ''}></label>${row('sat', 'SAT', 'Optional', 'inputmode="numeric" maxlength="4"')}${row('act', 'ACT', 'Optional', 'inputmode="numeric" maxlength="2"')}<label class="f sw1"><span>Show my test scores</span><input type="checkbox" data-tests ${p.showTests ? 'checked' : ''}></label>${menu('major', 'Major', MAJORS1)}${row('home', 'From', 'City and state')}${row('weight', 'Weight', '150 lb', 'maxlength="12"')}</div></div>
      <div id="mjr"><div class="lab">Schools for you</div><div class="group">${majorRow()}</div></div>
      <div><div class="lab"><label for="bio">In your own words</label>${betterBtn('bio')}</div><textarea id="bio" rows="3" maxlength="300" placeholder="What kind of player and teammate are you?">${esc(p.bio)}</textarea><p class="note">Coaches see this on your profile.</p></div>
      <div class="group links"><button id="ph">Stats and title slide${ic('next')}</button></div></div></div></div><div class="dock"><button class="btn gold" id="ok"></button></div>`;
    const keyOf = (w) => NEED.find((q) => q[1] === w)[0], isBad = (k) => wrong(k, k in p ? p[k] : f[k]);
    const draw = () => { const n = left(); $('#pc1', root).innerHTML = proCard(); const y = noReel(), all = n.length + (want && y ? 1 : 0); $('#ok', root).textContent = all > 1 ? `${all} things left` : n.length ? `${isBad(keyOf(n[0])) ? 'Check' : 'Add'} your ${n[0]}` : all ? (m.link.trim() ? 'Check your YouTube link' : 'Add your YouTube link') : want && list().length ? `Write ${plural(list().length, 'email')}` : 'Done'; $('#yn', root).textContent = !m.link.trim() ? 'Coaches get it as a picture they tap to watch.' : y ? `${y}. Copy it again from Share.` : 'Coaches get it as a picture they tap to watch. Tap play above to check it’s the right one.'; $('.dock', root).hidden = !all && !(want && list().length); save(); };
    $$('[data-k]', root).forEach((n) => n.addEventListener(n.tagName === 'SELECT' ? 'change' : 'input', () => { const k = n.dataset.k; if (k === 'gpa') { const g = window.Check.num(n.value); if (g !== n.value) n.value = g; } if (k === 'year') { const y = n.value.replace(/\D/g, ''); if (y !== n.value) n.value = y; } (k in p ? p : f)[k] = n.value; if (k === 'major') { $('#mjr .group', root).innerHTML = majorRow(); toMajor(root, 'profile'); } draw(); })); toMajor(root, 'profile');
    const alsoLine = () => { $('#al2v', root).textContent = also(f).join(', ') || 'Add up to 2'; $('#al2v', root).classList.toggle('dim', !also(f).length); }; alsoLine();
    $('#al2', root).onclick = () => { const s = sheet(`<h2>Where else do you play?</h2><p class="sub">Pick up to two more. Your main position stays first.</p><div class="pls">${A.POS.filter((v) => v !== f.position).map((v) => `<button class="pl" data-v="${esc(v)}" aria-pressed="${also(f).includes(v)}">${esc(v)}</button>`).join('')}</div><button class="btn gold wide" id="ok8">Done</button>`); $('.pls', s.el).onclick = (e) => { const b = e.target.closest('.pl'); if (!b) return; const v = b.dataset.v, l = also(f); if (l.includes(v)) f.also = l.filter((x) => x !== v); else { if (l.length >= 2) return toast('Two extra positions is the most'); f.also = l.concat(v); } b.setAttribute('aria-pressed', f.also.includes(v)); alsoLine(); draw(); }; $('#ok8', s.el).onclick = s.close; };
    $('#cg', root).oninput = (e) => { e.target.value = e.target.value.replace(/\D/g, ''); f.college = e.target.value; draw(); };
    ['year', 'height', 'gpa'].forEach((k) => $(`[data-k="${k}"]`, root).addEventListener('change', (e) => { if (!wrong(k, e.target.value)) return; toast(saysBad[k]); if (k === 'gpa') { e.target.value = f.gpa = ''; draw(); } }));
    $('#yh', root).onclick = howTube; const look = () => seeTube(() => root.isConnected && $('#yn', root) && draw());
    $('[data-link]', root).oninput = (e) => { m.link = e.target.value; draw(); look(); }; $('[data-tests]', root).onchange = (e) => { p.showTests = e.target.checked; draw(); }; ['sat', 'act'].forEach((k) => $(`[data-k="${k}"]`, root).addEventListener('change', (e) => { if (e.target.value.trim() && !okTest(k, e.target.value)) toast(k === 'sat' ? 'SAT scores go from 400 to 1600' : 'ACT scores go from 1 to 36'); })); $('[data-gpa]', root).onchange = (e) => { f.showGpa = e.target.checked; draw(); }; $('#bio', root).oninput = (e) => { p.bio = e.target.value; draw(); }; $('[data-better]', root).onclick = () => better($('#bio', root), null, f.position ? `I’m ${an((f.year ? f.year + ' ' : '') + f.position.toLowerCase())}${f.team ? ` for ${f.team}` : ''}.` : '');
    $('#pf', root).onchange = async (e) => {
      const file = e.target.files[0]; e.target.value = ''; if (!file) return; const u = URL.createObjectURL(file), i = new Image(); i.src = u;
      try { await i.decode(); const k = Math.min(1, 1200 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); f.photo = f.orig = c.toDataURL('image/jpeg', 0.84); f.cut = false; f.pz = 100; f.px = f.py = 0; draw(); $('#pft', root).textContent = 'Change your photo'; A.face(); toast('Photo added'); }
      catch (x) { toast('That photo couldn’t be read. Try a JPG or PNG.'); } finally { URL.revokeObjectURL(u); }
    };
    $('#pc1', root).onclick = (e) => { if (e.target.closest('.av')) $('#pf', root).click(); };
    $('#ph', root).onclick = () => go('details'); toGames(root, 'profile'); if ($('[data-games]', root)) $('[data-games]', root).addEventListener('click', () => (toWrite = want)); 
    $('#ok', root).onclick = () => { const n = left(); if (n.length) { const k = keyOf(n[0]), i = $(`[data-k="${k}"]`, root); toast(isBad(k) ? saysBad[k] : `Add your ${n[0]}`); i.scrollIntoView({ block: 'center' }); return i.focus({ preventScroll: true }); } if (want && noReel()) { const i = $('[data-link]', root); toast(noReel()); i.scrollIntoView({ block: 'center' }); return i.focus({ preventScroll: true }); } go(want && list().length ? 'letter' : 'coaches'); };
    draw(); look();
  };
  function about() {
    if (M().body != null) return M().body;
    const f = info(), p = pro(), st = (f.stats || []).filter((s) => s.n && s.l).map((s) => `${s.n} ${s.l.toLowerCase()}`), many = st.length > 1 ? st.slice(0, -1).join(', ') + ' and ' + st[st.length - 1] : st[0];
    const more = also(f).map((v) => v.toLowerCase()), tr = xfer(f), ht = !wrong('height', p.height) && p.height.trim(), ft = { Right: 'right footed', Left: 'left footed', Both: 'comfortable with both feet' }[p.foot] || '', bio = p.bio.trim();
    return [`My name is ${f.first} ${f.last}. I’m ${an(tr ? `transfer ${pos(f)}` : f.year ? `${f.year} ${pos(f)}` : pos(f))}${f.team ? ` for ${f.team}` : ''}${more.length ? `, and I also play ${more.join(' and ')}` : ''}.`,
      tr ? `${f.year ? `I graduated high school in ${f.year} and ` : 'I '}expect to finish college in ${f.college}.` : '', ht || ft ? `I’m ${[ht, ft].filter(Boolean).join(' and ')}.` : '', many ? `This season I have ${many}.` : '', f.showGpa && f.gpa ? `My GPA is ${f.gpa}.` : '', bio ? bio + (/[.!?]$/.test(bio) ? '' : '.') : ''].filter(Boolean).join(' ')
      + `\n\nAre you still looking for ${an(tr ? `transfer ${pos(f)}` : pos(f))}${!tr && f.year ? ` in the ${f.year} class` : ''}? My film is below, and I’d love to know what you think.`;
  }
  const subject = () => { const f = info(); return [[xfer(f) ? 'Transfer' : f.year, f.position].filter(Boolean).join(' '), `${f.first} ${f.last}`.trim(), f.team].filter(Boolean).join(', '); };
  /* THE EMAIL. Hi Coach, who I am, why your program, one real question, film, games. Kept near 50 to 125 words with one question, because that range got the most replies in Boomerang's study of 40 million emails.
     closing: Division I soccer coaches can't write back until June 15 after sophomore year, so younger players say they know that. Everyone else asks for a short call. Check the date against the NCAA calendar each summer. */
  const early = (t) => { const f = info(); return t.q.d === 'D1' && !xfer(f) && window.Check.year(f.year) && Date.now() < new Date(+f.year - 2, 5, 15).getTime(); };
  const closing = (t, body) => (early(t) ? 'I know the rules may not let you write back yet, so I’ll keep you posted on how I’m doing.' : /\bcall\b/i.test(body) ? '' : 'If you think I could be a fit, I’d love to set up a quick call.');
  function letter(t, on) {
    const f = info(), body = about().trim(), [me, ...rest] = body.split(/\n\s*\n/), was = M().sent.find((q) => !q.added && !q.practice && q.school === t.q.s && q.coach === t.name && q.at < Date.now() - DAY);
    return [`Hi Coach ${surname(t.name)},`, (was ? `I emailed you on ${new Date(was.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} and wanted to follow up. ` : '') + me, why(t.q).trim(), [rest.join('\n\n'), closing(t, body)].filter(Boolean).join(' '),
      [ytLink() ? `Film: ${ytLink()}` : '', site(pro().full) ? `Full game: ${site(pro().full)}` : ''].filter(Boolean).join('\n'), gameText(on).trim(), `Thank you for your time,\n${f.first} ${f.last}${f.coach ? `\nClub coach: ${f.coach}${f.contact ? `, ${f.contact}` : ''}` : ''}`].filter(Boolean).join('\n\n');
  }
  // The email as it looks in a coach's inbox: plain words, then the reel as a picture they tap, then only the details the words don't already say.
  function paper(t) {
    const f = info(), p = pro(), v = film(), nm = `${f.first} ${f.last}`.trim(), facts = [['Major', p.major === OPEN ? '' : p.major], ['From', p.home], ['Weight', p.weight], ['SAT', test('sat')], ['ACT', test('act')]].filter((q) => String(q[1] || '').trim());
    return `<h2>${esc(subject())}</h2><div class="pwho"><i aria-hidden="true">${esc((f.first || 'Y')[0].toUpperCase())}</i><div><b>${esc(nm)}</b><small>to Coach ${esc(surname(t.name))}${notHead(t.role) ? ', ' + notHead(t.role) : ''}</small></div></div><div class="ptxt" id="bd"></div>
      ${v ? `<button class="vid" data-film="${esc(v.src)}" aria-label="Play my highlight reel">${v.pic ? `<img src="${esc(v.pic)}" alt="">` : ''}<span>${ic('play')}</span></button>` : ''}
      <div class="pme">${f.photo ? `<img class="${f.cut ? 'cut' : ''}" src="${esc(f.photo)}" alt="">` : ''}<div><b>${esc(nm)}</b><small>${esc([[xfer(f) ? 'Transfer' : f.year, roles(f)].filter(Boolean).join(' '), f.team].filter(Boolean).join(', '))}</small></div></div>${facts.length ? `<dl>${facts.map((q) => `<div><dt>${q[0]}</dt><dd>${esc(q[1])}</dd></div>`).join('')}</dl>` : ''}`;
  }

  /* ---------- plans, and the daily goal that keeps a player on track ---------- */
  const PLAN = () => { const p = M().plan; return p ? window.PAY.plans.find((q) => q.key === p.key) || window.PAY.plans[1] : null; };
  const full = () => { const p = PLAN(); return !!p && p.key === 'all'; };
  const needFull = (line, then) => (full() ? then() : A.checkout((p) => { M().plan = p; save(); if (full()) setTimeout(then, 320); else toast('That comes with Pro'); }, 'all', line));
  const DAY = 864e5, day0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; }, dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }, back = (n) => { const d = day0(Date.now()); d.setDate(d.getDate() - n); return d; };
  // Counts every email the player sent themself. Practice coaches never count.
  function pace(box) {
    const m = box || M(), g = m.goal, by1 = {}; m.sent.filter((q) => !q.practice).forEach((q) => q.msgs.forEach((x) => { if (x.me) { const k = dayKey(x.on || x.at); by1[k] = (by1[k] || 0) + 1; } })); Q(m).forEach((q) => { const k = dayKey(q.on || q.at); by1[k] = (by1[k] || 0) + 1; });   // counted on the day they wrote it
    const on = (n) => by1[dayKey(back(n))] || 0, today = on(0); let run = today >= g.n ? 1 : 0; for (let i = 1; i < 400 && on(i) >= g.n; i++) run++;
    const days = Math.min(30, Math.round((day0(Date.now()) - day0(g.at)) / DAY)); let had = 0; for (let i = 1; i <= days; i++) had += on(i);   // only full days since the goal was set, up to a month back
    const month = new Date(); let sum = 0; for (let i = 0; i < month.getDate(); i++) sum += on(i);
    return { today, need: Math.max(0, g.n - today), run, sum, behind: Math.max(0, days * g.n - had - Math.max(0, today - g.n)), on };
  }
  const fresh1 = () => { const did = new Set(M().sent.concat(Q(M())).map((q) => q.school)); return all().filter((q) => !q.x && !did.has(q.s)); };
  function goalCard() {
    if (!full()) return `<button class="group prow" id="gl"><div class="av">${ic('target')}</div><span><b>Stay on track</b><small>A daily goal, so you keep emailing coaches</small></span>${ic('next')}</button>`;
    const g = M().goal; if (!g) return `<button class="group prow" id="gl"><div class="av">${ic('target')}</div><span><b>Set your daily goal</b><small>A few emails a day adds up fast</small></span>${ic('next')}</button>`;
    const p = pace(), k = Math.min(1, p.today / g.n), left1 = fresh1().length;
    const line = p.need ? (p.today ? `${p.today} sent. Keep it going.` : p.run ? 'Keep your streak going.' : 'A few emails a day adds up fast.') : 'Nice work. See you tomorrow.';   // today only. Never how far behind they are
    return `<div class="group goal"><div class="gtop"><div class="gring" role="img" aria-label="${p.today} of ${g.n} sent today"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="35"/><circle cx="40" cy="40" r="35" pathLength="100" stroke-dasharray="${k * 100} 100" ${k ? '' : 'style="opacity:0"'}/></svg><b>${p.need ? `${p.today}<small>/${g.n}</small>` : ic('check')}</b></div><div><h2>${p.need ? `${p.need} more today` : 'Done for today'}</h2><span class="sub">${line}</span></div></div>
      <div class="week">${[6, 5, 4, 3, 2, 1, 0].map((n) => { const v = p.on(n), d = back(n); return `<div class="${v >= g.n ? 'hit' : v ? 'some' : ''} ${n ? '' : 'now'}"><i>${v >= g.n ? ic('check') : v || ''}</i><span aria-label="${d.toLocaleDateString('en-US', { weekday: 'long' })}, ${v} sent">${d.toLocaleDateString('en-US', { weekday: 'narrow' })}</span></div>`; }).join('')}</div>
      <div class="gfoot"><span>${p.run ? `${plural(p.run, 'day')} in a row, ` : ''}${p.sum} this month</span><button class="text" id="gc">Change goal</button></div>${p.need && left1 ? `<div class="gact"><button class="btn gold wide" id="gp">Pick ${p.need} for me</button></div>` : ''}</div>`;
  }
  const askGoal = (then) => needFull('The daily goal comes with Pro.', () => setGoal(then));
  function goalInto(el, again) {
    el.innerHTML = goalCard(); const a = $('#gl', el), c = $('#gc', el), p = $('#gp', el); if (a) a.onclick = () => askGoal(again); if (c) c.onclick = () => setGoal(again);
    // Fills today's goal from schools they haven't emailed. Their own state goes first.
    if (p) p.onclick = () => { const m = M(), need = pace().need, home = homeState().toLowerCase(), pool = fresh1().filter((q) => !m.pick.includes(q.s)).sort((x, y) => (y.st.toLowerCase() === home) - (x.st.toLowerCase() === home)); for (const q of pool) { if (list().length >= need) break; m.pick.push(q.s); if (list().length > MAX) { m.pick.pop(); break; } } save(); at = 0; go('letter'); };
  }
  function setGoal(then) {
    const m = M(), now = m.goal ? m.goal.n : 5, left1 = fresh1().length, s = sheet(`<h2>Your daily goal</h2><p class="sub">How many coaches will you email a day?</p><div class="pls">${[3, 5, 10, 15].map((n) => `<button class="pl big" data-n="${n}" aria-pressed="${n === now}">${n}</button>`).join('')}</div><p class="sub" id="gw"></p><button class="btn gold wide" id="gs">Set my goal</button>${m.goal ? '<button class="btn soft wide" id="go9">Turn it off</button>' : ''}`); let n = now;
    const say = () => { const d = new Date(Date.now() + Math.max(0, Math.ceil(left1 / n) - 1) * DAY); $('#gw', s.el).textContent = left1 ? `That’s ${n * 30} a month. You’d reach all ${left1} schools on our list by ${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.` : `That’s ${n * 30} a month.`; }; say();
    $('.pls', s.el).onclick = (e) => { const b = e.target.closest('.pl'); if (!b) return; n = +b.dataset.n; $$('.pl', s.el).forEach((x) => x.setAttribute('aria-pressed', x === b)); say(); };
    $('#gs', s.el).onclick = () => { m.goal = { n, at: m.goal ? m.goal.at : Date.now() }; save(); s.close(); then(); }; if (m.goal) $('#go9', s.el).onclick = () => { m.goal = null; save(); s.close(); then(); };
  }

  /* ---------- 1. pick schools ---------- */
  let find = '', state = '', conf = '', noted = false, div = '', deep = 60, fopen = false;
  const DIVS = () => [['', 'All'], ['D1', 'D1'], ['D2', 'D2'], ['D3', 'D3'], ['NAIA', 'NAIA'], ['JUCO', 'JUCO']].filter((q) => !q[0] || all().some((s) => s.d === q[0]));
  // Say what costs money before they do the work, not at the last tap. It goes away once they're on a plan.
  const planLine = () => (M().plan ? '' : `<button class="planline" data-plans><span><b>Sending needs a plan, from $${window.PAY.plans[0].price} a month</b><small>Picking coaches and writing your emails is free.</small></span><em>See plans</em></button>`);
  const toPlans = (root) => { const b = $('[data-plans]', root); if (b) b.onclick = () => A.checkout((p) => { M().plan = p; save(); b.remove(); toast('You’re on a plan'); }, 'start', 'Emailing coaches comes with a plan.'); };
  screens.coaches = (root) => {
    const m = M(), f = info();
    const spot = (k, name, all) => { const v = k === 'st' ? state : conf; return `<button class="fl ${v ? 'on' : ''}" data-k="${k}" aria-haspopup="dialog"><small>${name}</small><b>${esc(v || all)}</b>${ic('down')}</button>`; };
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Email coaches</h1><p class="sub">Pick up to ${MAX} coaches. Each one gets their own email about their team.</p></div>
      <div class="panel" style="gap:14px"><div class="c1">${planLine()}<div class="group" ${!left().length && !noReel() && m.from && nextUp().length ? 'hidden' : ''}><button class="prow" id="pf"><div class="av ${f.cut ? 'cut' : ''}">${f.photo ? `<img src="${esc(f.photo)}" alt="">` : ic('person')}</div><span><b>${f.first ? esc(`${f.first} ${f.last}`) : 'Your player profile'}</b><small>${left().length ? (left().length === NEED.length ? 'Make it before you email coaches' : `${plural(left().length, 'thing')} left before you can email`) : noReel() ? 'Add your YouTube link before you email' : 'Goes with every email'}</small></span>${ic('next')}</button><button class="prow" id="em"><div class="av">${ic('mail')}</div><span><b>${boxed()}</b><small>${m.from ? 'Test mode, not a real sign in yet' : 'So emails come from you'}</small></span>${ic('next')}</button>${gamesRow()}</div>${MJ.list.length ? `<div class="group">${majorRow()}</div>` : ''}</div><div class="c2"><div class="srow"><div class="seek">${ic('search')}<input class="find" type="search" placeholder="Search schools" aria-label="Search schools, cities or coaches" value="${esc(find)}"></div><button class="fbtn" id="fb" aria-expanded="${fopen}" aria-controls="fx"></button></div>
      ${SETS.w.length && !m.sideOk ? `<div id="sd">${segHtml([['m', 'Men’s teams'], ['w', 'Women’s teams']], side(), 'Which teams')}</div>` : ''}<div class="fx" id="fx" ${fopen ? '' : 'hidden'}>${DIVS().length > 2 ? `<div id="dv">${segHtml(DIVS(), div, 'Division')}</div>` : ''}<div class="group filt"><div class="fl2" id="fl"></div><label class="f sw1" id="tp"><span>Top 25 only</span><input type="checkbox" id="nt" ${noted ? 'checked' : ''}></label></div><div id="wh">${segHtml([['head', 'Head coach'], ['all', 'Whole staff']], m.all ? 'all' : 'head', 'Who to email')}</div>${SETS.w.length && m.sideOk ? `<p class="note swap">Showing ${side() === 'w' ? 'women’s' : 'men’s'} teams. <button class="lnk" id="sw9">Switch to ${side() === 'w' ? 'men’s' : 'women’s'}</button></p>` : ''}</div>
      <div class="tally"><span id="ct"></span><button class="text" id="al"></button></div><div class="group schools" id="ls"></div></div></div></div><div class="dock"><button class="btn gold" id="nx"></button></div>`;
    if (document.body.classList.contains('rail') && matchMedia('(min-width: 1000px)').matches) { $('#fx', root).hidden = false; $('.c1', root).append($('#fx', root)); $('#fb', root).hidden = true; $('.srow', root).classList.add('one'); }   // room for the filters on a computer, so they stay open
    const shown = () => window.Nick.find(all().filter((q) => (!div || q.d === div) && (!state || q.st === state) && (!conf || q.cf === conf) && (!noted || q.n)), find, (q) => q.s, (q) => q.c + ' ' + q.co.map((c) => c[0]).join(' '));
    // Nothing here, but the school does have the other team: say so instead of a blank list.
    const none = () => { const o = side() === 'w' ? 'm' : 'w', hit = find.trim().length > 1 && window.Nick.find(SETS[o], find, (q) => q.s, (q) => q.c)[0]; return hit && !by()[hit.s] ? `${esc(hit.s)} only has a ${o === 'w' ? 'women’s' : 'men’s'} team on our list.` : 'No schools match. Try another division, state or conference.'; };
    const foot = () => { const n = list().length, every = shown(), v = every.filter((q) => !q.x), on = v.length && v.every((q) => m.pick.includes(q.s)); $('#ct', root).textContent = plural(every.length, 'school'); $('#al', root).textContent = on ? 'Clear these' : 'Select these'; $('#al', root).hidden = !v.length; $('#nx', root).textContent = n ? `Write ${plural(n, 'email')}` : 'Pick a school'; $('.dock', root).hidden = !n; };
    const draw = () => { if (typeof fb === 'function') fb(); const v = shown(); $('#ls', root).innerHTML = v.slice(0, deep).map((q) => `<button class="sch" data-s="${esc(q.s)}" ${q.x ? 'data-x' : `aria-pressed="${m.pick.includes(q.s)}"`}><i>${ic(q.x ? 'next' : 'check')}</i>${crest(q.s)}<span><b>${esc(q.s)}</b><small>${esc([[q.c, q.st].filter(Boolean).join(', '), q.l || q.d].filter(Boolean).join(' · '))}</small><small>${q.x ? 'No coach email yet' : staff(q).map((c) => 'Coach ' + esc(surname(c[0])) + (!M().all && notHead(c[1]) ? `, ${notHead(c[1])}` : '')).join(', ')}${q.n ? '<em>Top 25</em>' : ''}</small></span></button>`).join('') || `<p class="note" style="padding:18px">${none()}</p>`; if (v.length > deep) $('#ls', root).insertAdjacentHTML('beforeend', '<button class="text more1">Show more schools</button>'); foot(); };
    const room = (names) => { const was = m.pick.slice(); let full = false; for (const s of names) { if (m.pick.includes(s)) continue; m.pick.push(s); if (list().length > MAX) { m.pick.pop(); full = true; break; } } if (full) toast(`That’s the limit of ${MAX} coaches`); return m.pick.length !== was.length; };
    $('#ls', root).onclick = (e) => { if (e.target.closest('.more1')) { deep += 100; return draw(); } const b = e.target.closest('.sch'); if (!b) return; const s = b.dataset.s; if ('x' in b.dataset) return noMail(by()[s]); if (m.pick.includes(s)) m.pick = m.pick.filter((q) => q !== s); else room([s]); b.setAttribute('aria-pressed', m.pick.includes(s)); foot(); save(); };
    $('#al', root).onclick = () => { const v = shown().filter((q) => !q.x).map((q) => q.s); if (v.every((s) => m.pick.includes(s))) m.pick = m.pick.filter((s) => !v.includes(s)); else room(v); draw(); save(); };
    $('.find', root).oninput = (e) => { find = e.target.value; deep = 60; draw(); }; const bar = () => { $('#fl', root).innerHTML = spot('st', 'State', 'All') + spot('cf', 'Conference', 'All'); $$('.fl', root).forEach((b) => (b.onclick = () => choose(b.dataset.k))); };
    // Pills with a count each. Conferences follow the state.
    const choose = (k) => {
      const st = k === 'st', now = st ? state : conf, from = all().filter((q) => (!div || q.d === div) && (st || !state || q.st === state)), n = {}; from.forEach((q) => { if (q[k]) n[q[k]] = (n[q[k]] || 0) + 1; });
      const pill = (v, name, c) => `<button class="pl" data-v="${esc(v)}" aria-pressed="${v === now}">${esc(name)}<i>${c}</i></button>`;
      const s = sheet(`<h2>${st ? 'Pick a state' : 'Pick a conference'}</h2>${!st && state ? `<p class="sub">Conferences with schools in ${esc(state)}.</p>` : ''}<div class="pls">${pill('', st ? 'All states' : 'All conferences', from.length)}${Object.keys(n).sort().map((v) => pill(v, v, n[v])).join('')}</div>`);
      $('.pls', s.el).onclick = (e) => { const b = e.target.closest('.pl'); if (!b) return; if (st) { state = b.dataset.v; if (conf && state && !all().some((q) => q.st === state && q.cf === conf)) conf = ''; } else conf = b.dataset.v; deep = 60; $$('.pl', s.el).forEach((p) => p.setAttribute('aria-pressed', p === b)); bar(); draw(); setTimeout(s.close, 140); };
    }; bar();
    // The Top 25 notes only cover NAIA, so the switch hides for the others.
    const top = () => { const on = all().some((q) => q.n && (!div || q.d === div)); $('#tp', root).hidden = !on; if (!on) noted = $('#nt', root).checked = false; }; top();
    if ($('#dv', root)) segOn($('#dv .seg', root), (v) => { div = v; deep = 60; if (state && !all().some((q) => q.st === state && (!div || q.d === div))) state = ''; if (conf && !all().some((q) => q.cf === conf && (!div || q.d === div) && (!state || q.st === state))) conf = ''; top(); bar(); draw(); });
    const swap = (v) => { if (v === side()) return; m.kept = { ...m.kept, [side()]: m.pick }; m.pick = m.kept[v] || []; m.side = v; div = state = conf = ''; noted = false; deep = 60; save(); screens.coaches(root); };
    if ($('#sd', root)) segOn($('#sd .seg', root), swap); if ($('#sw9', root)) $('#sw9', root).onclick = () => swap(side() === 'w' ? 'm' : 'w');
    // The filters stay folded away until they ask, so schools show on the first screen. The button says how many are on.
    const fb = () => { const n = [div, state, conf, noted, m.all].filter(Boolean).length; $('#fb', root).innerHTML = `${ic('filter')}<span>${n ? `Filters<i>${n}</i>` : 'Filters'}</span>`; $('#fb', root).classList.toggle('on', n > 0); }; fb();
    $('#fb', root).onclick = () => { fopen = !fopen; $('#fx', root).hidden = !fopen; $('#fb', root).setAttribute('aria-expanded', fopen); };
    $('#nt', root).onchange = (e) => { noted = e.target.checked; draw(); };
    segOn($('#wh .seg', root), (v) => { m.all = v === 'all'; let cut = false; while (list().length > MAX) { m.pick.pop(); cut = true; } if (cut) toast(`Trimmed to ${MAX} coaches`); draw(); save(); });
    toGames(root, 'coaches'); toMajor(root, 'coaches'); toPlans(root); $('#em', root).onclick = () => account('coaches'); $('#pf', root).onclick = () => { toWrite = list().length > 0; go('profile'); }; $('#nx', root).onclick = () => { at = 0; if (left().length || noReel()) { toWrite = true; return go('profile'); } go('letter'); }; draw();
  };

  /* ---------- schools for your major ----------
     Our own order, from College Scorecard (U.S. Department of Education): 60% what graduates of that major typically earn five years on, 40% how many students finish.
     It is a guide, not an official ranking, and it says so. Schools with no reported pay come last with no number. Two year colleges are not in the data. */
  const MJ = window.MAJORS || { list: [], s: {} }, OPEN = 'Undeclared', majorKey = (v) => { const w = String(v || '').trim().toLowerCase(); if (!w) return ''; if (/^(undeclared|undecided|not sure|unsure)/.test(w)) return 'any'; const hit = MJ.list.find((q) => q[1].toLowerCase() === w) || [[/account/, 'acct'], [/financ/, 'fin'], [/market|advertis/, 'mkt'], [/econ/, 'econ'], [/comput|software|cyber|data sci/, 'cs'], [/engineer/, 'eng'], [/nurs/, 'nurse'], [/kines|sport|exercise|athletic/, 'kin'], [/environ/, 'env'], [/chem/, 'chem'], [/bio|pre.?med/, 'bio'], [/psych/, 'psych'], [/educat|teach/, 'edu'], [/communic|journal|media/, 'comm'], [/crimin/, 'cj'], [/politic|pre.?law|government/, 'poli'], [/architect/, 'arch'], [/film/, 'film'], [/music/, 'music'], [/\bart|design/, 'art'], [/math/, 'math'], [/history/, 'hist'], [/english|writing/, 'eng2'], [/social work/, 'soc'], [/health|physical therapy/, 'health'], [/business|management|entrepre/, 'biz'], [/scien|physics/, 'sci']].filter((q) => q[0].test(w)).map((q) => [q[1]])[0]; return hit ? hit[0] : ''; };
  const majorName = (k) => (MJ.list.find((q) => q[0] === k) || ['', ''])[1], MAJORS1 = [OPEN].concat(MJ.list.map((q) => q[1]).sort());
  /* ---------- how good a school's team is against how the player plays. A rough guess, and the app says so ----------
     School: 5 biggest D1 conferences, 4.3 other D1, 3.2 D2, 3.1 NAIA Top 25, 2.7 other NAIA, 2.5 D3. Player: the level they play at, plus up to half a step for their stats. */
  const LEVELS = [['top', 'MLS NEXT, ECNL or Girls Academy', 4.2], ['mid', 'ECNL RL, NPL, USL Academy or similar', 3.2], ['club', 'State or local club league', 2.4], ['hs', 'High school team only', 2], ['col', 'A college team now', 3.4]];
  const levelOf = () => LEVELS.find((q) => q[0] === pro().level) || null;
  const boost = () => { let n = 0; const sum = { ga: 0 }; (info().stats || []).forEach((s) => { const v = parseFloat(s.n) || 0, l = (s.l || '').toLowerCase(); if (/goals? against|conceded/.test(l)) return; if (/start/.test(l) && v >= 15) n += 0.2; if (/clean|shut ?out/.test(l) && v >= 8) n += 0.3; if (/all.?(state|region|conference|american|league|district)|captain|mvp|player of/.test(l)) n += 0.3; if (/goal|assist/.test(l)) sum.ga += v; }); if (sum.ga >= 15) n += 0.3; return Math.min(0.5, n); };
  const strength = (q) => q.d === 'D1' ? (/^(Atlantic Coast|Big Ten|Big East|Big 12|Southeastern)/.test(q.cf || '') ? 5 : 4.3) : q.d === 'D2' ? 3.2 : q.d === 'NAIA' ? (/Top 25|national (semi|quarter|champ)/i.test(q.n || '') ? 3.1 : 2.7) : q.d === 'D3' ? 2.5 : 2;
  const fitOf = (q) => { const l = levelOf(); if (!l) return ''; const gap = strength(q) - l[2] - boost(); return gap > 0.75 ? 'reach' : gap < -1.15 ? 'safe' : 'good'; }, FIT = { good: 'Good fit', reach: 'Reach', safe: 'Safer pick' };
  const askLevel = (then) => { const s = sheet(`<h2>What level do you play at?</h2><p class="sub">Pick the highest one you play in now. It helps us sort schools. Coaches don’t see it.</p><div class="pls lv">${LEVELS.map((v) => `<button class="pl big2" data-v="${v[0]}" aria-pressed="${pro().level === v[0]}">${esc(v[1])}</button>`).join('')}</div>`); $('.pls', s.el).onclick = (e) => { const b = e.target.closest('.pl'); if (!b) return; pro().level = b.dataset.v; save(); s.close(); then(); }; };
  let mdiv = '', mnear = false, mfit = false, mdeep = 40;
  function ranked(k) {
    const l = all().filter((q) => MJ.s[q.s] || q.d !== 'JUCO').map((q) => { if (!MJ.s[q.s]) return { q, grad: 0, inn: 0, pay: 0, has: true, na: 1 }; const [grad, inn, m] = MJ.s[q.s], x = k === 'any' ? null : m[k]; return { q, grad, inn, pay: x ? x[1] : 0, has: k === 'any' || !!x }; }).filter((r) => r.has);
    const part = (g) => { const v = l.map((r) => r[g]).filter(Boolean).sort((a, b) => a - b); return (n) => v.findIndex((x) => x >= n) / Math.max(1, v.length - 1); }, a = part('pay'), b = part('grad');
    l.forEach((r) => (r.sc = k === 'any' ? (r.grad ? b(r.grad) : -1) : r.pay && r.grad ? 0.6 * a(r.pay) + 0.4 * b(r.grad) : -1)); l.sort((x, y) => y.sc - x.sc || (x.na || 0) - (y.na || 0) || y.grad - x.grad || x.q.s.localeCompare(y.q.s)); l.forEach((r, i) => (r.no = r.sc < 0 ? 0 : i + 1)); return l;
  }
  const majorRow = () => { if (!MJ.list.length) return ''; const k = majorKey(pro().major), n = k && k !== 'any' ? majorName(k) : ''; return `<button class="prow" data-major><div class="av">${ic('target')}</div><span><b>${n ? `Best schools for ${esc(n.toLowerCase())}` : k ? 'See every school' : 'Schools for your major'}</b><small>${n ? 'Ranked, with a soccer team' : k ? 'You’re undeclared, so nothing is ruled out' : 'Pick what you want to study'}</small></span>${ic('next')}</button>`; };
  const toMajor = (root, from) => { const b = $('[data-major]', root); if (b) b.onclick = () => { A.up('majors', from); go('majors'); }; };
  const askMajor = (then) => { const now = majorKey(pro().major), s = sheet(`<h2>What do you want to study?</h2><p class="sub">It also goes on your player profile.</p><div class="pls">${MAJORS1.map((v) => `<button class="pl" data-v="${esc(v)}" aria-pressed="${majorKey(v) === now}">${esc(v === OPEN ? 'Undeclared' : v)}</button>`).join('')}</div>`); $('.pls', s.el).onclick = (e) => { const b = e.target.closest('.pl'); if (!b) return; pro().major = b.dataset.v; mdeep = 40; save(); $$('.pl', s.el).forEach((p) => p.setAttribute('aria-pressed', p === b)); setTimeout(() => { s.close(); then(); }, 140); }; };
  screens.majors = (root) => {
    const m = M(), k = majorKey(pro().major), divs = [['', 'All'], ['D1', 'D1'], ['D2', 'D2'], ['D3', 'D3'], ['NAIA', 'NAIA']], again = () => { const y = scrollY; screens.majors(root); scrollTo(0, y); }, home = homeState().toLowerCase();
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>${k && k !== 'any' ? `Best schools for ${esc(majorName(k).toLowerCase())}` : k ? 'Every school' : 'Schools for you'}</h1><p class="sub">${k === 'any' ? 'All with a soccer team, best graduation rate first.' : 'All with a soccer team. Tap the ones you like.'}</p></div><div class="panel" style="gap:14px"><div class="group"><button class="prow" id="mj"><div class="av">${ic('target')}</div><span><b>${k ? esc(k === 'any' ? OPEN : majorName(k)) : 'Pick your major'}</b><small>${k ? 'Tap to change your major' : 'Or choose Undeclared to see them all'}</small></span>${ic('next')}</button>${k ? `<button class="prow" id="lv1"><div class="av">${ic('person')}</div><span><b>${levelOf() ? esc(levelOf()[1]) : 'Add your playing level'}</b><small>${levelOf() ? 'Your level and stats set your fit' : 'See which schools fit how you play'}</small></span>${ic('next')}</button>` : ''}</div>
      ${k ? `${SETS.w.length && !m.sideOk ? `<div id="msd">${segHtml([['m', 'Men’s teams'], ['w', 'Women’s teams']], side(), 'Which teams')}</div>` : ''}<div id="mdv">${segHtml(divs, mdiv, 'Division')}</div>${ST[home] || Object.values(ST).some((v) => v.toLowerCase() === home) ? `<div class="group"><label class="f sw1"><span>Only ${esc(homeState())}</span><input type="checkbox" id="mhm" ${mnear ? 'checked' : ''}></label></div>` : ''}${levelOf() ? `<div class="group"><label class="f sw1"><span>Only good fits for my level</span><input type="checkbox" id="mft" ${mfit ? 'checked' : ''}></label></div>` : ''}<div class="tally"><span id="mct"></span><button class="text" id="mhow">How we rank</button></div><div class="group schools" id="mls"></div>` : ''}</div></div><div class="dock"><button class="btn gold" id="mnx"></button></div>`;
    $('#mj', root).onclick = () => askMajor(again); if ($('#lv1', root)) $('#lv1', root).onclick = () => askLevel(() => { mfit = true; mdeep = 40; again(); }); if ($('#mft', root)) $('#mft', root).onchange = (e) => { mfit = e.target.checked; mdeep = 40; draw(); };
    const foot = () => { const n = list().length; $('#mnx', root).textContent = `Write ${plural(n, 'email')}`; $('.dock', root).hidden = !n; }; $('#mnx', root).onclick = () => { at = 0; if (left().length || noReel()) { toWrite = true; return go('profile'); } go('letter'); }; foot(); if (!k) return;
    const every = ranked(k), draw = () => {
      const v = every.filter((r) => (!mdiv || r.q.d === mdiv) && (!mnear || r.q.st.toLowerCase() === home) && (!mfit || !levelOf() || fitOf(r.q) === 'good')); $('#mct', root).textContent = plural(v.length, 'school');
      $('#mls', root).innerHTML = v.slice(0, mdeep).map((r) => { const q = r.q; return `<button class="sch rk" data-s="${esc(q.s)}" ${q.x ? 'data-x' : `aria-pressed="${m.pick.includes(q.s)}"`}><i>${ic(q.x ? 'next' : 'check')}</i>${crest(q.s)}<span><b>${esc(q.s)}</b><small>${esc([q.c, q.st].filter(Boolean).join(', '))}</small><small>${esc(q.d)}${fitOf(q) ? ` <em class="fit ${fitOf(q)}">${FIT[fitOf(q)]}</em>` : ''}</small><small>${r.na ? 'Check their site for this major' : [r.pay ? `Earn $${r.pay},000` : k === 'any' ? '' : 'Pay not reported', r.grad ? `${r.grad}% graduate` : ''].filter(Boolean).join(' · ')}</small></span><u>${r.no ? '#' + r.no : ''}</u></button>`; }).join('') || '<p class="note" style="padding:18px">No schools match. Try another division.</p>';
      if (v.length > mdeep) $('#mls', root).insertAdjacentHTML('beforeend', '<button class="text more1">Show more schools</button>');
    }; draw();
    $('#mls', root).onclick = (e) => { if (e.target.closest('.more1')) { mdeep += 60; return draw(); } const b = e.target.closest('.sch'); if (!b) return; const s = b.dataset.s; if ('x' in b.dataset) return noMail(by()[s]); if (m.pick.includes(s)) m.pick = m.pick.filter((x) => x !== s); else { m.pick.push(s); if (list().length > MAX) { m.pick.pop(); return toast(`That’s the limit of ${MAX} coaches`); } } b.setAttribute('aria-pressed', m.pick.includes(s)); foot(); save(); };
    segOn($('#mdv .seg', root), (v) => { mdiv = v; mdeep = 40; draw(); }); if ($('#mhm', root)) $('#mhm', root).onchange = (e) => { mnear = e.target.checked; mdeep = 40; draw(); }; else mnear = false;
    if ($('#msd', root)) segOn($('#msd .seg', root), (v) => { if (v === side()) return; m.kept = { ...m.kept, [side()]: m.pick }; m.pick = m.kept[v] || []; m.side = v; div = state = conf = ''; noted = false; save(); again(); });
    $('#mhow', root).onclick = () => { const s = sheet(`<h2>How we rank</h2><p class="sub">${k === 'any' ? 'These are in order of how many students graduate.' : 'Most of it is what graduates in this major typically earn five years after they finish. The rest is how many students graduate.'}</p><p class="sub">The numbers come from College Scorecard, run by the U.S. Department of Education. It’s a starting point, not an official ranking. Cost, coaching and how the place feels matter too.</p><p class="sub"><b>Good fit, Reach and Safer pick</b> compare the level you play at and your stats with the school’s division and conference. It’s a rough guess, and a coach decides, so email a mix of all three.</p><p class="sub">Junior colleges aren’t ranked here. Find them under Coaches.</p><button class="btn gold wide" id="ok9">Got it</button>`); $('#ok9', s.el).onclick = s.close; };
  };
  /* ---------- setting up: a few quick questions right after sign up, one at a time, each one can be skipped ---------- */
  let ask1 = 0;
  screens.setup = (root) => {
    const f = info(), p = pro(), m = M(), now = new Date(), y0 = now.getFullYear() + (now.getMonth() > 6 ? 1 : 0), pills = (l, on) => `<div class="pls">${l.map(([v, n]) => `<button class="pl big2" data-v="${esc(v)}" aria-pressed="${v === on}">${esc(n)}</button>`).join('')}</div>`;
    const Q = [
      ['Which teams are you looking at?', '', () => pills([['m', 'Men’s'], ['w', 'Women’s']], m.sideOk ? side() : ''), (v) => { if (v !== side()) { m.kept = { ...m.kept, [side()]: m.pick }; m.pick = m.kept[v] || []; m.side = v; } m.sideOk = 1; }],
      ['What positions do you play?', 'Tap your main one first. Add up to two more if you play them.', () => { const on = [f.position].concat(also(f)).filter(Boolean); return `<div class="pls multi">${A.POS.map((v) => `<button class="pl big2" data-v="${esc(v)}" aria-pressed="${on.includes(v)}">${esc(v)}${on[0] === v ? '<em>Main</em>' : ''}</button>`).join('')}</div><button class="btn gold wide" id="pk">Next</button>`; }],
      ['When do you graduate?', 'Type your high school year. Transferring from a college? Add that year too.', () => `<div class="group"><label class="f"><span>High school</span><input id="gy" value="${esc(f.year || '')}" placeholder="${y0}" inputmode="numeric" maxlength="4" autocomplete="off"></label><label class="f"><span>College</span><input id="gc" value="${esc(f.college || '')}" placeholder="Transfers only" inputmode="numeric" maxlength="4" autocomplete="off"></label></div><button class="btn gold wide" id="gk">Next</button>`],
      ['Where are you from?', 'So we can show you schools close to home.', () => { const c = p.home.split(','), st = homeState(); return `<div class="group"><label class="f"><span>City</span><input id="hc" value="${esc(c.length > 1 ? c.slice(0, -1).join(',').trim() : '')}" placeholder="Your city" autocomplete="address-level2" maxlength="60"></label><label class="f"><span>State</span><select id="hs"><option value="">Choose</option>${Object.values(ST).map((v) => `<option ${v === st ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div><button class="btn gold wide" id="hk">Next</button>`; }],
      ['What do you want to study?', 'You’ll only see schools that offer it. Not sure? Pick Undeclared.', () => pills(MAJORS1.map((v) => [v, v]), p.major), (v) => (p.major = v)]
    ];
    const draw = () => {
      const end = ask1 >= Q.length; if (end) return done(); const q = Q[ask1];
      root.innerHTML = `<div class="screen slim enter qset"><div class="qbar" role="progressbar" aria-label="Setting up" aria-valuemin="0" aria-valuemax="${Q.length}" aria-valuenow="${ask1 + 1}"><i style="width:${((ask1 + 1) / Q.length) * 100}%"></i></div><div class="head"><h1>${q[0]}</h1>${q[1] ? `<p class="sub">${q[1]}</p>` : ''}</div><div class="panel" style="gap:18px">${q[2]()}<div class="snav">${ask1 ? '<button class="text" id="s0">Back</button>' : '<span></span>'}<button class="text" id="s1">Skip</button></div></div></div>`;
      const next = (d) => { ask1 += d; save(); scrollTo(0, 0); draw(); }; $('#s1', root).onclick = () => next(1); if ($('#s0', root)) $('#s0', root).onclick = () => next(-1);
      // Positions: the first one tapped is the main one, then up to two more. Tapping one again takes it off.
      if ($('.pls.multi', root)) { $('.pls.multi', root).onclick = (e) => { const b = e.target.closest('.pl'); if (!b) return; const v = b.dataset.v; let on = [f.position].concat(also(f)).filter(Boolean); if (on.includes(v)) on = on.filter((x) => x !== v); else { if (on.length >= 3) return toast('Three positions is the most'); on.push(v); } f.position = on[0] || ''; f.also = on.slice(1); save(); const y = scrollY; draw(); scrollTo(0, y); }; $('#pk', root).onclick = () => { if (!f.position) return toast('Tap your main position, or tap Skip'); next(1); }; }
      if ($('#gk', root)) { const yr = (i) => i.value.replace(/\D/g, ''); ['gy', 'gc'].forEach((k) => ($('#' + k, root).oninput = (e) => { e.target.value = yr(e.target); })); $('#gk', root).onclick = () => { const a = yr($('#gy', root)), c = yr($('#gc', root)), ok = (v) => +v >= 1990 && +v <= y0 + 8; if (!ok(a)) { toast('Type the year you finish high school, like ' + y0); return $('#gy', root).focus(); } if (c && (!ok(c) || +c <= +a)) { toast('Your college year should come after high school'); return $('#gc', root).focus(); } f.year = a; f.college = c; next(1); }; }
      let busy = false; if ($('.pls:not(.multi)', root)) $('.pls:not(.multi)', root).onclick = (e) => { const b = e.target.closest('.pl'); if (!b || busy) return; busy = true; q[3](b.dataset.v); $$('.pl', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); setTimeout(() => next(1), 180); };
      if ($('#hk', root)) $('#hk', root).onclick = () => { const s = $('#hs', root).value, c = $('#hc', root).value.trim(); if (!s) { toast('Pick your state, or tap Skip'); return $('#hs', root).focus(); } p.home = c ? `${c}, ${s}` : s; next(1); };
    };
    const done = () => {
      ask1 = 0; const k = majorKey(p.major), l = k ? ranked(k) : [], st = homeState().toLowerCase(), near = l.filter((r) => r.q.st.toLowerCase() === st).length, n = k && k !== 'any' ? majorName(k).toLowerCase() : '';
      root.innerHTML = `<div class="screen slim enter qset"><div class="head"><h1>You’re set up${f.first ? `, ${esc(f.first)}` : ''}</h1><p class="sub">${l.length ? `${l.length} schools have a ${side() === 'w' ? 'women’s' : 'men’s'} team${n ? ` and offer ${esc(n)}` : ''}.${near ? ` ${near} ${near === 1 ? 'is' : 'are'} in ${esc(homeState())}.` : ''}` : 'You can add the rest anytime in your profile.'}</p></div><div class="panel" style="gap:14px">${l.length ? `<div class="lab">${n ? `Top schools for ${esc(n)}` : 'Highest graduation rates'}</div><div class="group schools">${l.slice(0, 3).map((r) => `<div class="sch rk"><u>#${r.no || ''}</u>${crest(r.q.s)}<span><b>${esc(r.q.s)}</b><small>${esc([r.q.c, r.q.st].filter(Boolean).join(', '))}, ${esc(r.q.d)}</small></span></div>`).join('')}</div><button class="btn gold wide" id="z1">See my schools</button><button class="btn soft wide" id="z2">Go to Home</button>` : '<button class="btn gold wide" id="z2">Go to Home</button>'}</div></div>`;
      save(); if ($('#z1', root)) $('#z1', root).onclick = () => { A.up('majors', 'home'); go('majors'); }; $('#z2', root).onclick = () => go('home');
    };
    draw();
  };
  // A school we list without a coach email. We say so and point at their own site, never a guess.
  function noMail(q) {
    const u = q.w ? 'https://' + q.w : 'https://www.google.com/search?q=' + encodeURIComponent(`${q.s} ${side() === 'w' ? 'women' : 'men'}'s soccer coaches`), c = q.co[0];
    const s = sheet(`<h2>${esc(q.s)}</h2><p class="sub">${c ? `The coach is ${esc(c[0])}. ` : ''}We don’t have an email we trust yet, so you can’t email them from here. Their own site is the best place to look.</p><a class="btn gold wide" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${q.w ? 'Open their website' : 'Search for them'}</a><button class="btn soft wide" id="nm9">Close</button>`); $('#nm9', s.el).onclick = s.close;
  }

  /* ---------- 2. write ---------- */
  let at = 0;
  screens.letter = (root) => {
    const m = M(), to = list(); if (!to.length) return go('coaches'); if (left().length || noReel()) { toWrite = true; return go('profile'); } at = Math.min(at, to.length - 1);
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Your emails</h1><p class="sub">Say why you like each school in your own words. Coaches can tell.</p></div><div class="panel" style="gap:26px"><div class="c1">
      <div class="pager"><button class="round" id="pv" aria-label="Previous coach">${ic('back')}</button><div class="mid"><b id="pn"></b><span class="sub" id="pc"></span></div><button class="round" id="fw" aria-label="Next coach">${ic('next')}</button></div>
      ${planLine()}
      <div><div class="lab"><label for="wy">Why this school</label><span id="wt"></span></div><textarea id="wy" rows="3" maxlength="400"></textarea></div>
      <div><div class="lab"><label for="ab">About you, goes to everyone</label><button class="text" id="rs" style="min-height:0;padding:0">Reset</button></div><textarea id="ab" rows="8" maxlength="1500"></textarea>${betterBtn('ab')}</div>
      <div><div class="lab">Where they can see you</div><div class="group">${gamesRow()}</div></div></div><div class="c2">
      <div><div class="lab">What the coach sees</div><div class="paper"></div><button class="text" id="ep" style="padding:0">Edit your profile</button></div></div></div></div><div class="dock"><button class="btn gold" id="sn">Send ${plural(to.length, 'email')}</button></div>`;
    const body = () => { $('#bd', root).innerHTML = esc(letter(to[at])).replace(/https?:\/\/[^\s<]+/g, '<u>$&</u>'); };
    const tag = () => { const q = to[at].q, own = m.why[q.s] != null && m.why[q.s] !== q.n; $('#wt', root).textContent = own ? 'Your words' : q.n ? 'From their season' : 'Add your reason'; };
    const show = () => { const t = to[at]; $('#pn', root).textContent = `Coach ${surname(t.name)}`; $('#pc', root).textContent = `${notHead(t.role) ? `${notHead(t.role).replace(/^a/, 'A')}, ` : ''}${t.q.s}, ${at + 1} of ${to.length}`; $('#wy', root).value = why(t.q); $('#pv', root).disabled = !at; $('#fw', root).disabled = at === to.length - 1; tag(); $('.paper', root).innerHTML = paper(t); body(); };
    $('#ab', root).value = about(); show(); toGames(root, 'letter'); toPlans(root);
    $('#pv', root).onclick = () => { at--; show(); }; $('#fw', root).onclick = () => { at++; show(); };
    $('#wy', root).oninput = (e) => { m.why[to[at].q.s] = e.target.value; tag(); body(); save(); }; $('#ab', root).oninput = (e) => { m.body = e.target.value; body(); save(); };
    $('[data-better=ab]', root).onclick = () => better($('#ab', root)); $('#ep', root).onclick = () => { toWrite = true; go('profile'); }; $('#rs', root).onclick = () => { m.body = null; $('#ab', root).value = about(); body(); save(); };
    seeTube(() => { if (noReel() && root.isConnected && $('#sn', root)) { toast(noReel()); toWrite = true; go('profile'); } });
    $('#sn', root).onclick = () => { if (noReel()) { toWrite = true; return go('profile'); } const buy = () => (m.plan ? confirm(to) : A.checkout((p) => { m.plan = p; save(); setTimeout(() => confirm(to), 320); }, 'start', 'Emailing coaches comes with a plan.')); m.from ? buy() : connect(() => setTimeout(buy, 320)); };
  };

  /* ---------- 3. connect and send, pretend for now ---------- */
  const BOX = { gmail: 'Gmail', outlook: 'Outlook' };
  const boxed = () => (M().from ? `${BOX[M().from]} linked` : 'Gmail or Outlook not linked');
  function account(back) {
    const m = M(); if (!m.from) return connect(() => { toast(`${BOX[m.from]} linked, test only`); go(back); });
    const s = sheet(`<h2>${BOX[m.from]} linked</h2><p class="sub">Your emails go out from here.</p>${TEST}This isn’t a real sign in yet.</div><button class="btn gold wide" id="ch">Use a different email</button><button class="btn soft wide" id="un">Unlink</button>`);
    $('#ch', s.el).onclick = () => { s.close(); connect(() => go(back)); }; $('#un', s.el).onclick = () => { m.from = ''; save(); s.close(); go(back); };
  }
  function connect(then) {
    const s = sheet(`<h2>Send from your own email</h2><p class="sub">Coaches see your name and address, and their replies land in your normal inbox. We only ask to send. We never read your email or see your password.</p>${TEST}These buttons don’t open a real sign in yet.</div><button class="btn gold wide" data-b="gmail">Connect Gmail</button><button class="btn soft wide" data-b="outlook">Connect Outlook</button>`);
    $$('[data-b]', s.el).forEach((b) => (b.onclick = () => { M().from = b.dataset.b; save(); s.close(); then(); }));
  }
  function confirm(to) {
    const lazy = new Set(to.filter((t) => !t.q.n && !(M().why[t.q.s] || '').trim()).map((t) => t.q.s)).size, m = M(), old = to.filter((t) => m.sent.some((q) => q.school === t.q.s && q.coach === t.name)).length;
    const s = sheet(`<h2>Send ${plural(to.length, 'email')}?</h2><div class="lines"><div><span>From</span><b>Your ${BOX[m.from]}</b></div><div><span>Each email</span><b>One coach only</b></div><div><span>Goes with it</span><b>Your reel and player profile</b></div><div><span>Your games</span><b>${m.noGames ? 'Left out' : nextUp().length ? `Next ${Math.min(6, nextUp().length)} included` : 'None added yet'}</b></div><div><span>All sent by</span><b>${when(slots(to.length, m).pop()).replace(/^t/, 'T')}</b></div></div><p class="sub smart">${ic('spark')}<span><b>Smart Sender</b> picks the moment. Your emails go out on weekdays, when coaches are likely at their desks, and wait out the big holidays. You can stop them anytime.</span></p>${old ? `<p class="sub">${plural(old, 'coach').replace('coachs', 'coaches')} already got an email from you.</p>` : ''}${lazy ? `<p class="sub">${plural(lazy, 'school')} still ${lazy === 1 ? 'has' : 'have'} the basic first line. A real reason gets more replies.</p>` : ''}${TEST}You’ll see how sending will look.</div><button class="btn gold wide" id="yes">Send as a test</button><button class="btn soft wide" id="no">Keep editing</button><button class="text" id="sw" style="justify-self:center">Use a different email</button>`);
    $('#no', s.el).onclick = s.close; $('#sw', s.el).onclick = () => { s.close(); connect(() => confirm(to)); }; $('#yes', s.el).onclick = () => { s.close(); send(to); };
  }
  /* SMART SENDER. Every email is its own message to one coach, and they go out one at a time during coaches' work hours, a random 30 seconds to 3 minutes apart, inside the mail provider's normal limits.
     Players only see the day, never the pace. At launch this moves to the server: it has to keep sending while the phone is locked, and anything in this file can be read by anyone. */
  const PACE = { min: 30, max: 180, day: 200, at: [[9, 12], [13, 17]] }, QMAX = 400, gap = () => (PACE.min + Math.floor(Math.random() * (PACE.max - PACE.min + 1))) * 1e3;
  /* Weekdays only, 9 to noon and 1 to 5 on the player’s clock, which is inside or close to office hours from coast to coast. Our best guess at when coaches are at a desk: check it against real reply times after launch.
     Off days: Christmas Eve to New Year’s Day, July 4, Memorial Day, Labor Day, and Thanksgiving with the days either side. */
  const workday = (d) => { const m = d.getMonth() + 1, n = d.getDate(), w = d.getDay(); if (!w || w === 6) return false; if ((m === 12 && n >= 24) || (m === 1 && n === 1) || (m === 7 && n === 4)) return false; if ((m === 5 && w === 1 && n >= 25) || (m === 9 && w === 1 && n <= 7)) return false; const th = m === 11 ? 1 + ((11 - new Date(d.getFullYear(), 10, 1).getDay()) % 7) + 21 : 0; return !(th && Math.abs(n - th) <= 1); };
  const Q = (m) => m.queue || (m.queue = []);
  const slots = (n, m) => {
    const used = {}, out = [], mark1 = (t) => (used[dayKey(t)] = (used[dayKey(t)] || 0) + 1); m.sent.forEach((q) => { if (!q.practice && !q.added) mark1(q.at); }); Q(m).forEach((q) => mark1(q.at));
    const open = (t) => { let d = new Date(t); for (let i = 0; i < 400; i++) { if (workday(d) && (used[dayKey(d)] || 0) < PACE.day) { const h = d.getHours(), w = PACE.at.find((x) => h < x[1]); if (w) { if (h < w[0]) d.setHours(w[0], 0, 0, 0); return d.getTime(); } } d.setDate(d.getDate() + 1); d.setHours(PACE.at[0][0], 0, 0, 0); } return d.getTime(); };
    let t = Q(m).reduce((a, q) => Math.max(a, q.at + gap()), Date.now()); for (let i = 0; i < n; i++) { const o = open(t); t = o === t ? t : o + gap(); out.push(t); mark1(t); t += gap(); } return out;
  };
  const when = (t) => { const gap = Math.round((day0(t) - day0(Date.now())) / DAY); return gap <= 0 ? 'today' : gap === 1 ? 'tomorrow' : gap < 7 ? new Date(t).toLocaleDateString('en-US', { weekday: 'long' }) : new Date(t).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); };
  function send(to) {
    const m = M(), now = Date.now(), sub = subject(), had = new Set(Q(m).map((q) => q.school + '|' + q.coach)), l = to.filter((t) => !had.has(t.q.s + '|' + t.name)).slice(0, Math.max(0, QMAX - Q(m).length)), at1 = slots(l.length, m);
    if (!l.length) return toast(Q(m).length >= QMAX ? 'You have a lot on the way already. Let some go out first.' : 'Those are already on the way');
    l.forEach((t, i) => m.queue.push({ id: 'm' + now + i, school: t.q.s, coach: t.name, sub, t: letter(t, at1[i]), at: at1[i], on: now })); m.pick = []; save(); flush(); go('inbox');
  }
  // Moves everything whose time has come. Runs while the app is open and catches up when it opens again.
  function flush() {
    let moved = 0; A.boxes().forEach((m) => { const due = Q(m).filter((q) => q.at <= Date.now()); if (!due.length) return; moved += due.length; m.queue = Q(m).filter((q) => q.at > Date.now()); due.sort((a, b) => a.at - b.at).forEach((q) => m.sent.unshift({ id: q.id, school: q.school, coach: q.coach, sub: q.sub, at: q.at, msgs: [{ me: 1, t: q.t, at: q.at, on: q.on }] })); });
    if (moved) save(); return moved;
  }
  setInterval(() => { if (flush() && location.hash === '#inbox' && !$('.veil')) { const y = scrollY; screens.inbox($('#view')); scrollTo(0, y); } }, 15000);
  const wayRow = (m) => { const q = Q(m); if (!q.length) return ''; return `<button class="group prow" id="qw"><div class="av">${ic('up')}</div><span><b>${plural(q.length, 'email')} on the way</b><small>Smart Sender finishes ${when(Math.max(...q.map((x) => x.at)))}</small></span>${ic('next')}</button>`; };
  function waySheet() {
    const m = M(), s = sheet('<div class="buy" id="qb"></div>'), box = $('#qb', s.el), done = () => { s.close(); go('inbox'); };
    const draw = () => {
      const q = Q(m).slice().sort((a, b) => a.at - b.at); if (!q.length) return done();
      box.innerHTML = `<h2>${plural(q.length, 'email')} on the way</h2><p class="sub">Smart Sender is taking care of these. The last one goes out ${when(q[q.length - 1].at)}.</p><div class="group qs">${q.slice(0, 40).map((x) => `<div><span><b>${esc(x.school)}</b><small>Coach ${esc(surname(x.coach))}, ${when(x.at)}</small></span><button class="round" data-x="${esc(x.id)}" aria-label="Don’t send to ${esc(x.school)}">${ic('close')}</button></div>`).join('')}</div>${q.length > 40 ? `<p class="note">And ${q.length - 40} more.</p>` : ''}<button class="btn gold wide" id="qk">Keep sending</button><button class="btn soft wide" id="qs">Stop all of them</button>`;
      $('#qk', box).onclick = done; $('#qs', box).onclick = (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to stop them'; return; } m.queue = []; save(); done(); toast('Stopped. The rest won’t go out.'); };
      $$('[data-x]', box).forEach((b) => (b.onclick = () => { m.queue = Q(m).filter((x) => x.id !== b.dataset.x); save(); draw(); }));
    }; draw();
  }

  /* ---------- was this written to you, or to everyone? A best guess from the words, with the reasons shown ---------- */
  // The rules live in coachread.js.
  const read = (text, f) => window.CoachRead.read(text, f);
  // What the coach asked for, and the line that answers it from the player's own profile. Anything we don't know is left in brackets for them to fill in.
  function asked(text) {
    const f = info(), p = pro(), x = window.CoachRead.facts(text, f), t = x.t.toLowerCase(), l = [], add = (re, name, line) => { if (re.test(t)) l.push([name, line]); };
    if (x.stop || x.mixup || x.spanish) return [];
    if (x.phone) l.push(['Your phone number', 'My number is [your number].']);
    if (x.field) { const g = nextUp()[0], n = p.num.trim(); l.push(['Where to find you', `I’m on [field] at [time].${n ? ` I wear number ${n}.` : ' I wear number [your number].'}${g ? ` My next one is ${dayOf(g)}, ${nameOf(g)}${g.w ? `, ${g.w}` : ''}.` : ''}`]); }
    add(/\b(gpa|grades)\b/, 'Your GPA', `My GPA is ${f.gpa || '[your GPA]'}.`);
    add(/\b(transcripts?)\b/, 'Your transcript', 'I’ve attached my transcript. [attach it]');
    add(/\b(sat|act|test scores?)\b(?! (like|as|on|now|fast))/, 'Test scores', okTest('sat', p.sat) || okTest('act', p.act) ? `My ${[okTest('sat', p.sat) && `SAT score is ${p.sat.trim()}`, okTest('act', p.act) && `ACT score is ${p.act.trim()}`].filter(Boolean).join(' and my ')}.` : 'My test score is [your score, or say you haven’t tested yet].');
    add(/\bschedules?\b|\b(next|upcoming) (game|match|tournament)|when (do you|are you) play/, 'Your schedule', nextUp().length ? `Here’s where I play next: ${nextUp().slice(0, 4).map((g) => `${dayOf(g)}, ${nameOf(g)}${g.w ? `, ${g.w}` : ''}`).join('; ')}.` : 'My next games are [dates and places].');
    add(/\b(full (game|match)|game film|more (film|video)|send (me |us )?(your |some |a )?(film|video|reel|highlights?|link))\b/, 'More film', site(p.full) && /full (game|match)|game film|more (film|video)/.test(t) ? `Here is a full game: ${site(p.full)}` : site() ? `Here is my reel: ${site()}` : 'Here is my film: [paste your link]');
    add(/\bmajor\b|what (do you want|are you (planning|looking)) to study/, 'Your major', `I want to study ${p.major || '[your major]'}.`);
    if (x.foot) l.push(['Your strong foot', p.foot === 'Both' ? 'I’m comfortable with both feet.' : `My strong foot is my ${p.foot ? p.foot.toLowerCase() : '[left or right]'}.`]);
    if (x.citizen) l.push(['Your citizenship', 'I’m a citizen of [country].']);
    add(/\b(height|weight|how tall)\b/, 'Your size', `I’m ${(!wrong('height', p.height) && p.height) || '[your height]'}${p.weight ? ` and ${p.weight}` : ''}.`);
    add(/\b(club|high school|your) coach('s|’s)?\b.{0,40}\b(contact|info|number|email|name|phone|speak|talk|reach)|\b(contact|number|email|speak|talk|reach).{0,30}\b(your|club|high school) coach/, 'Your coach’s contact', `My coach is ${f.coach || '[coach’s name]'}${f.contact ? `, ${f.contact}` : ', [email or phone]'}.`);
    if (x.missed) l.push(['Another try at the call', 'I’m sorry I missed your call. I’m free [days and times].']); else if (x.calling) l.push(['A time to talk', 'I’d love to talk. I’m free [days and times].' + (x.phone ? '' : ' My number is [your number].')]);
    add(x.form ? /./ : /$^/, 'Their recruiting form', 'I’ll fill out your form today.');
    add(/\b(jersey|kit|shirt) (number|color)|what number\b/, 'Your jersey number', `I wear number ${p.num.trim() || '[your number]'} in [jersey color].`);
    // A call comes first. It’s the one thing in the email they can’t leave out.
    return l.sort((a, b) => /call|to talk/.test(b[0]) - /call|to talk/.test(a[0])).slice(0, 9);
  }
  const mark = (q) => { const l = [...q.msgs].reverse().find((x) => !x.me), v = l && read(l.t, info()); return v && v.kind !== 'unsure' ? v : null; };

  /* ---------- 4. messages: who they emailed and when, and the coach chat ----------
     We can't see a coach's reply, so nothing here says who did or didn't answer. The player adds it themself. */
  const replied = (q) => q.msgs.some((x) => !x.me), ago = (t) => { const d = (Date.now() - t) / 6e4; return d < 1 ? 'Now' : d < 60 ? Math.round(d) + 'm' : d < 1440 ? Math.round(d / 60) + 'h' : Math.round(d / 1440) + 'd'; };
  // The school's own mark from its website, on top of its first letter. If there isn't a good one, the letter stays.
  const crest = (n) => { const w = (window.LOGOS || {})[n], l = esc(n.replace(/^(The |University of |College of )+/, '')[0] || ''); return `<span class="crest" aria-hidden="true">${l}${w ? `<img src="https://www.google.com/s2/favicons?sz=128&domain=${encodeURIComponent(w)}" alt="" loading="lazy" referrerpolicy="no-referrer" onload="this.naturalWidth<24?this.remove():this.classList.add('ok')" onerror="this.remove()">` : ''}</span>`; };
  let openId = '';
  const HELPS = 'Help answering coaches comes with Pro.', later = (l) => l.slice().sort((a, b) => b.msgs[b.msgs.length - 1].at - a.msgs[a.msgs.length - 1].at);
  const chatRow = (q) => { const z = q.msgs[q.msgs.length - 1], k = mark(q); return `<button data-i="${esc(q.id)}">${crest(q.school)}<span><b>${esc(q.school)}</b><small>${esc(who(q))}</small>${replied(q) ? `<small class="ln">${esc((z.me ? 'You: ' : '') + z.t.slice(0, 200).replace(/\s+/g, ' '))}</small>` : ''}${k ? `<small class="flag ${k.kind}">${k.tag}</small>` : ''}</span><em>${ago(z.at)}</em></button>`; };
  const askCard = () => `<div class="group askc" id="ar"><span><b>Not sure what to say?</b><small>Show us your chat with a coach or ask a question. We’ll help you answer.</small></span><button class="btn gold" id="as1">${ic('shot')}Add a screenshot</button><button class="btn soft" id="aq1">Ask a question</button></div>`;
  const askOn = (root) => { $('#as1', root).onclick = () => needFull(HELPS, () => addReply()); $('#aq1', root).onclick = () => go('chat'); };
  screens.inbox = (root) => {
    flush(); const m = M();
    if (!m.sent.length && !Q(m).length) { root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Advice</h1><p class="sub">Help with recruiting. Coaches you email show up here too.</p></div><div class="panel">${askCard()}</div></div><div class="dock"><button class="btn gold">Pick coaches</button></div>`; $('.dock .btn', root).onclick = () => go('coaches'); askOn(root); return; }
    root.innerHTML = `<div class="screen slim enter"><div class="head"><h1>Advice</h1></div><div class="panel" style="gap:18px"><div class="c1">${askCard()}${wayRow(m)}</div><div class="c2">${m.sent.length ? `<div><div class="lab">Your coaches<span>${m.sent.length}</span></div><div class="group chats" id="ls"></div></div>` : ''}
      <div class="group links"><button id="mo">Email more coaches${ic('next')}</button><button id="cl">Clear the test messages${ic('next')}</button></div>${TEST}</div></div></div></div>`;
    let most = 60; const l = later(m.sent), draw = () => { if ($('#ls', root)) $('#ls', root).innerHTML = l.slice(0, most).map(chatRow).join('') + (l.length > most ? '<button data-more9 class="more9">Show more</button>' : ''); }; draw();
    if ($('#qw', root)) $('#qw', root).onclick = waySheet;
    if ($('#ls', root)) $('#ls', root).onclick = (e) => { if (e.target.closest('[data-more9]')) { most += 100; return draw(); } const b = e.target.closest('[data-i]'); if (b) { openId = b.dataset.i; go('thread'); } };
    askOn(root); $('#mo', root).onclick = () => go('coaches'); $('#cl', root).onclick = () => { m.sent = []; m.queue = []; m.chat = []; save(); go('inbox'); };
  };

  /* ---------- the coach chat: a screenshot or a question in, plain advice and a reply they can use out ----------
     Answers come from coachtalk.js and from the words in the coach's message. With ai.js switched on, a real AI answers instead, and these are the backup. The safety answers never go to the AI. */
  const cname = (q) => { const l = (q.msgs || []).filter((x) => !x.me).pop(); return (l && l.c) || q.coach || ''; }, who = (q) => (surname(cname(q)) ? 'Coach ' + surname(cname(q)) : 'Coach'), C = () => M().chat || (M().chat = []), put = (x) => { M().chat = C().concat(x).slice(-40); save(); };
  const EXAMPLES = [
    ['Practice College', 'Thanks for reaching out. I watched your reel and liked what I saw. Can you send me your GPA and your spring game schedule?'],
    ['Practice Tech', 'Dear prospective student athlete,\n\nRegister now for our Spring ID Camp! Spots are limited. The cost is $175 and includes a camp shirt. Sign up at the link below. We hope to see you there!'],
    ['Practice University', 'Thanks for your interest. We are full at your position for this class, but feel free to keep me updated.']
  ];
  const START = ['What do I ask on a call?', 'They haven’t written back. What now?', 'How do I know if a camp is worth it?'], MORE = ['Is this real?', 'How fast should I answer?', 'What do I say back?'];
  // Answers built from the player's own profile. extra() adds a line to a general answer, mine() answers questions about them.
  const youAre = (f) => [xfer(f) ? 'transfer' : f.year, f.position && f.position.toLowerCase()].filter(Boolean).join(' ');
  const statLine = (f) => (f.stats || []).filter((s) => s.n && s.l).slice(0, 3).map((s) => `${s.n} ${s.l.toLowerCase()}`).join(', ');
  const nextGame = () => { const g = nextUp()[0]; return g ? `${dayOf(g)}, ${nameOf(g)}${g.w ? `, ${g.w}` : ''}` : ''; };
  function extra(q) {
    const f = info(), p = pro(), ps = f.position ? f.position.toLowerCase() : '', yr = xfer(f) ? '' : f.year;
    if (/^When can coaches/.test(q)) { if (xfer(f)) return 'You’re a transfer, so other rules apply. Ask your school’s athletics office before you talk to other coaches.'; const g = /^20\d\d$/.test(String(f.year).trim()) ? +f.year : 0, on = g && new Date(g - 2, 5, 15); return g ? `You’re a ${g}, so D1 coaches ${Date.now() >= on ? 'could start' : 'can start'} on June 15, ${g - 2}.` : ''; }
    if (/camp/.test(q)) return ps ? `For you, ask this: “Are you recruiting ${xfer(f) ? 'transfer ' : ''}${ps}s${yr ? ` for ${yr}` : ''}, and have you watched my reel?”` : '';
    if (/on a call/.test(q)) return ps ? `Since you play ${ps}, start with “What do you want from ${an(ps)}?”${statLine(f) ? ` Have your numbers ready too: ${statLine(f)}.` : ''}${xfer(f) ? ' As a transfer, also ask how your credits would move over.' : ''}` : '';
    if (/grades/.test(q)) return f.gpa ? `Your profile says ${f.gpa}. ${f.showGpa ? 'Coaches can see it.' : 'It’s hidden from coaches right now. You can show it from your Profile.'}` : 'Your GPA isn’t in your profile yet. Add it there and I can put it in your replies.';
    if (/written back/.test(q)) return nextGame() ? `You have something new to send: you play ${nextGame()}.` : 'Add your games to your profile and you’ll always have something new to send.';
    if (/send them/.test(q)) return [nextGame() ? `Your next game is ${nextGame()}.` : 'You haven’t added any games yet.', noReel() ? 'Your YouTube link isn’t in your profile yet, so add that first.' : '', p.num.trim() ? `You wear number ${p.num.trim()}.` : ''].filter(Boolean).join(' ');
    if (/start\?/.test(q)) return f.first && ps ? `Yours could open like this: “My name is ${`${f.first} ${f.last}`.trim()}. I’m ${an(youAre(f))}${f.team ? ` with ${f.team}` : ''}.”` : '';
    if (/scholarship/.test(q)) return +f.gpa >= 3.5 ? `Your ${f.gpa} GPA could help here, so ask about money for grades.` : '';
    if (/full/.test(q)) return also(f).length ? `You also play ${also(f).map((v) => v.toLowerCase()).join(' and ')}, so ask if they need that.` : '';
    return '';
  }
  function mine(t) {
    const f = info(), p = pro(), miss = left(), say = (h, l) => ({ h, t: l.filter(Boolean).join('\n\n') }), st = homeState();
    if (/(my|the) profile\b|what.{0,12}(am i )?missing|know about me|who am i|about myself/i.test(t)) {
      const more = [!site() && 'your reel link', !nextUp().length && 'your next games', !f.photo && !window.Cloud.pic() && 'a photo', !f.gpa && 'your GPA', !p.major && 'your major', !p.home.trim() && 'where you’re from'].filter(Boolean), you = [youAre(f) && `You’re ${an(youAre(f))}${f.team ? ` with ${f.team}` : ''}.`, also(f).length && `You also play ${also(f).map((v) => v.toLowerCase()).join(' and ')}.`, p.height && `You’re ${p.height}.`, f.gpa && `Your GPA is ${f.gpa}.`, statLine(f) && `Your stats: ${statLine(f)}.`, p.major && `You want to study ${p.major}.`].filter(Boolean).join(' ');
      return say('Your profile', [you || 'Your profile is empty right now.', miss.length ? `Before you email coaches, add your ${miss.join(', ')}.` : 'You have everything you need to email coaches.', more.length ? `It would be even better with ${more.slice(0, 4).join(', ')}.` : 'It’s all filled in. Nice work.']);
    }
    if (/(which|what|any|find|good|best) (\w+ )?(schools?|colleges?|programs?|teams?)|where (should|can|could) i (go|play|apply)|right school/i.test(t)) {
      const k = majorKey(p.major), top = ranked(k || 'any').filter((r) => levelOf() ? fitOf(r.q) === 'good' : 1), near = top.filter((r) => r.q.st === st), names = (l) => l.slice(0, 5).map((r) => `${r.q.s} (${r.q.d})`).join(', ');
      return say('Schools for you', [top.length ? `${levelOf() ? `Good fits for your level${k && k !== 'any' ? ` that have ${majorName(k).toLowerCase()}` : ''}` : k && k !== 'any' ? `Best for ${majorName(k).toLowerCase()}` : 'Best graduation rates'}: ${names(top)}.` : '', near.length ? `Close to home: ${names(near)}.` : st ? '' : 'Add where you’re from in your profile and I can point out schools close to home.', levelOf() ? '' : 'Add your playing level under Schools for you, in Coaches, and I can match you by how you play too.', 'This is a rough guess. Email a mix of reaches, good fits and safer picks.']);
    }
    if (/good enough|(do|have) i (have )?a (chance|shot)|what (level|division)|can i play (d|college)|\b(play|level|good|make|made|fit|ready)\b.{0,30}\bd ?[123]\b|\bd ?[123]\b.{0,20}\b(level|good|player|material)\b/i.test(t)) { const l = levelOf(), g = l && [['D1 in the biggest conferences', 5], ['most of D1', 4.3], ['D2', 3.2], ['ranked NAIA', 3.1], ['NAIA', 2.7], ['D3', 2.5]].filter((v) => { const gap = v[1] - l[2] - boost(); return gap <= 0.75 && gap >= -1.15; }).map((v) => v[0]); return say('What level fits you?', [l ? `Going by your level and stats, start with ${g.length > 1 ? g.slice(0, -1).join(', ') + ' and ' + g[g.length - 1] : g[0]}. That’s a rough guess, not a promise.` : 'Add your playing level under Schools for you, in Coaches, and I can give you a rough idea.', 'Ask your club coach too. They’ve seen you play.', 'Then let coaches tell you. Email schools at two or three levels and see who writes back.']); }
    // What the app costs, straight from pay.js so it can never go out of date.
    if (/\b(starter|founders?|subscription|monthly plans?|this app|the app|all star reelz?|asr|pro( plan)?(?! (soccer|player|team|contract|career|athlete|club|league|coach|scout)))\b.{0,40}\b(cost|price|prices|much|a month)\b|\b(cost|price|prices|much|pay for)\b.{0,40}\b(starter|founders?|subscription|monthly plans?|this app|the app|all star reelz?|asr|pro( plan)?(?! (soccer|player|team|contract|career|athlete|club|league|coach|scout|make|earn)))\b|how much.{0,20}\b(another|a|the|my|one) (highlight )?(video|reel|export)\b/i.test(t)) { const w = window.PAY; return say('What the app costs', [`${w.plans.map((q) => `${q.name} is $${q.price} a month`).join('. ')}. You can cancel anytime.`, `One ${w.reel.name.toLowerCase()} is $${w.reel.price}, with up to ${w.reel.exports} exports. Building it is free.`, 'Those are the prices when you pay online. Paying inside the phone app costs a little more. Ask a parent before you buy.']); }
    if (/transfer/i.test(t)) return say('Transferring', ['Ask three things early: how many of your credits count, how many seasons you can still play, and if they have money for transfers.', xfer(f) ? `Your profile says you finish college in ${f.college}, so tell them that up front.` : 'Add your college year in your profile and your emails will say you’re a transfer.', 'Talk to your current school about the transfer rules before you contact other coaches.']);
    return null;
  }
  // REAL AI. These are the only details that go to it: no last name, no contact details, no photo, no videos. The server cleans them again.
  const aiOn = () => !!(window.AI && window.AI.coach);
  function forAI() {
    const f = info(), p = pro(), l = levelOf(), k = majorKey(p.major), top = ranked(k || 'any'), pickN = (g, n) => top.filter((r) => fitOf(r.q) === g).slice(0, n).map((r) => `${r.q.s} (${r.q.d}, ${r.q.st})`), names = (a) => a.join('; ');
    const list = l ? [['good fits', pickN('good', 12)], ['reaches', pickN('reach', 4)], ['safer picks', pickN('safe', 4)]].filter((v) => v[1].length).map((v) => `${v[0]}: ${names(v[1])}`).join('. ') : names(top.slice(0, 12).map((r) => `${r.q.s} (${r.q.d}, ${r.q.st})`)), sent = (M().sent || []).filter((q) => !q.practice);
    return { name: f.first, position: f.position, also: also(f).join(', '), gradYear: f.year, collegeYear: xfer(f) ? f.college : '', team: f.team, gpa: f.gpa, gpaShown: f.showGpa ? 'yes' : 'no', stats: (f.stats || []).filter((s) => s.n && s.l).map((s) => `${s.n} ${s.l}`).join(', '), height: p.height, weight: p.weight, foot: p.foot, major: p.major, from: homeState(), level: l ? l[1] : '', tests: [p.sat && `SAT ${p.sat}`, p.act && `ACT ${p.act}`].filter(Boolean).join(', '), reel: site() ? 'yes' : 'no', games: nextUp().slice(0, 5).map(lineOf).join('; '), emailed: String(sent.length), missing: left().join(', '), side: side() === 'w' ? 'women' : 'men', schools: list, today: ymd(Date.now()) };
  }
  // Asked once, before anything goes to the AI. Saying no keeps the built in answers.
  function askAI(then) {
    if (!aiOn() || M().aiOk != null) return then();
    const s = sheet(`<h2>Get answers from AI?</h2><p class="sub">Your question, your player details and the coach’s message go to Claude, an AI made by Anthropic, so the answer fits you. Your last name, contact details, photo and videos don’t.</p><p class="sub">AI can be wrong. If you’re under 18, ask a parent first.</p><button class="btn gold wide" id="ay">Use AI answers</button><button class="btn wide" id="an" style="margin-top:10px">Use the built in answers</button>`);
    const pick = (n) => { M().aiOk = n; save(); s.close(); then(); }; $('#ay', s.el).onclick = () => pick(1); $('#an', s.el).onclick = () => pick(0);
  }
  let fresh = 0;   // a coach's message that hasn't been answered on screen yet
  screens.chat = (root) => {
    let busy = ''; const wait = () => new Promise((ok) => setTimeout(ok, 1500 + Math.random() * 900));
    const hd = $('#ttl8'); if (hd) hd.textContent = 'Recruiting advice';
    root.innerHTML = `<div class="screen slim talk"><div id="cs" role="log" aria-live="polite"></div></div><form class="say"><div class="row1"><button type="button" class="round" id="sh1" aria-label="Add a screenshot">${ic('shot')}</button><textarea id="tx" rows="1" maxlength="6000" placeholder="Ask a question" aria-label="Your question"></textarea><button class="round go1" id="sd" aria-label="Ask">${ic('up')}</button></div></form>`;
    const box = $('#cs', root), tx = $('#tx', root), grow = () => { tx.style.height = 'auto'; tx.style.height = Math.min(tx.scrollHeight, 200) + 'px'; $('#sd', root).disabled = !tx.value.trim(); };
    const lastMsg = () => { const l = C(); for (let i = l.length - 1; i >= 0; i--) if (l[i].k === 'msg') return l[i]; return null; };
    const draw = () => {
      const f = info(), l = C(), end = l[l.length - 1], msg = lastMsg(), back = msg && M().sent.find((q) => q.id === msg.id), done = back && back.msgs[back.msgs.length - 1].me, open = !busy && !done && end && msg && (end === msg || end.say), h = open ? ideas({ coach: msg.coach, msgs: [{ t: msg.t }] }) : null, chips = !l.length ? START : open ? MORE.filter((q) => !(end.say && q !== 'How fast should I answer?')) : end && !end.me && !msg ? START.filter((q) => !l.some((x) => x.t === q)).slice(0, 2) : [];
      box.innerHTML = `<div class="bub"><p>Add a screenshot of your chat with a coach, or ask me anything about recruiting.</p></div><button type="button" class="using" id="up1">${ic('person')}<span>${youAre(f) ? `Using your profile: ${esc([youAre(f), f.team].filter(Boolean).join(', '))}` : 'Add your profile so answers fit you'}</span>${ic('next')}</button>${l.map((x) => (x.k === 'msg' ? chainAt(x, { busy: busy && x === end }) : `<div class="bub ${x.me ? 'me' : ''}">${x.h ? `<b>${esc(x.h)}</b>` : ''}<p>${esc(x.t)}</p></div>`)).join('')}${h ? `<div class="ideas"><div class="lab"><span>${esc(h.read)}</span></div>${h.say.map((s, i) => `<button type="button" data-n="${i}"><b>${esc(s[0])}</b><small>${esc(s[1])}</small></button>`).join('')}</div>` : ''}${busy ? `<div class="bub think" role="status"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><small>${busy}</small></div>` : ''}<div class="akq">${(busy ? [] : chips).map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}${l.length ? '' : '<button type="button" id="ex1">Try an example</button>'}</div><p class="fine1">${aiOn() && M().aiOk === 1 ? 'Answers come from AI and can be wrong.' : 'These are best guesses.'} Talk to a parent before you pay or say yes to anything.${aiOn() && M().aiOk != null ? ` <button type="button" class="text" id="ai1" style="padding:0;min-height:0;font-size:14px">${M().aiOk ? 'Turn AI off' : 'Use AI answers'}</button>` : ''}${l.length ? ' <button type="button" class="text" id="so1" style="padding:0;min-height:0;font-size:14px">Start over</button>' : ''}</p>`;
      flip(box); $$('[data-q]', box).forEach((b) => (b.onclick = () => ask(b.dataset.q))); if (h) $$('[data-n]', box).forEach((b) => (b.onclick = () => useIt(h.say[+b.dataset.n][1], msg)));
      $('#up1', box).onclick = () => go('profile'); if ($('#ai1', box)) $('#ai1', box).onclick = () => { if (M().aiOk) { M().aiOk = 0; save(); draw(); toast('AI is off'); } else { delete M().aiOk; askAI(draw); } };
      if ($('#ex1', box)) $('#ex1', box).onclick = () => { const e = EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)]; put({ k: 'msg', t: e[1], coach: 'Example', school: e[0], id: '', ex: 1 }); think(); }; if ($('#so1', box)) $('#so1', box).onclick = () => { M().chat = []; save(); draw(); scrollTo(0, 0); };
    };
    const think = async () => { busy = 'Reading what they wrote'; draw(); down(); await wait(); busy = ''; if (root.isConnected && $('#cs', root) === box) { draw(); down(); } };
    // Brings the newest message to the top of the screen, so long answers are read from the start.
    const down = () => { const n = $$('.bub.me, .mail', box).pop(); $('.talk', root).style.paddingBottom = $('.say', root).offsetHeight + 24 + 'px'; if (n) scrollTo(0, Math.max(0, n.getBoundingClientRect().top + scrollY - 96)); };
    const ask = (t) => {
      t = t.trim(); if (!t) return;
      // Safety comes first: free, right away, and it never goes to the AI. A long pasted email only counts when the player may be in danger.
      const safe = window.safeTalk(t); if (safe && (safe.safe > 1 || t.length < 221)) { tx.value = ''; grow(); put({ me: 1, t }); put({ h: safe.q === t ? '' : safe.q, t: safe.a }); draw(); return down(); }
      needFull(HELPS, () => askAI(() => { if (root.isConnected && $('#cs', root) === box) reply(t); }));
    };
    const reply = async (t) => {
      if (busy) return;
      // A whole message pasted in is a coach's email, not a question.
      const asks = /\?\s*$/.test(t) && /\b(i|i.m|my|me)\b/i.test(t) && !/^(hi|hello|hey|dear|good (morning|afternoon|evening))\b/i.test(t);   // a long question is still a question
      if (!window.COACHTALK.some((q) => q.safe > 1 && q.re.test(t))) if ((t.length > 220 && !asks) || (/^(hi|hello|hey|dear|good (morning|afternoon|evening))\b/i.test(t) && t.split(/\s+/).length > 14 && !/\?\s*$/.test(t)) || (/\n/.test(t) && t.split(/\s+/).length > 20 && !asks)) { tx.value = ''; grow(); return check(t); }
      tx.value = ''; grow(); put({ me: 1, t }); busy = 'Checking your profile'; draw(); down(); const msg = lastMsg(), hit = window.COACHTALK.find((q) => q.q === t) || window.COACHTALK.find((q) => q.re.test(t)), help = /what (should|do|can|could|would) (i|we) (say|reply|write|respond|answer|tell)|help me (say|answer|reply|respond|write)|how (do|should|can) i (answer|reply|respond)/i.test(t), real = /\b(is|are|was) (this|it|that|they)\b.{0,20}\b(real|legit|fake|spam|personal|serious|interested|scam)\b|really (want|interested)|what (does|do|did) (this|that|it|they|he|she) mean/i.test(t);
      const f = info(), pause = wait(); let ai = ''; const safe = hit && !!hit.safe; if (!safe && aiOn() && M().aiOk === 1) { const slow = setTimeout(() => { if (busy) { busy = 'Writing your answer'; draw(); } }, 2500); try { ai = String((await window.AI.coach(t, msg ? msg.t : '', forAI(), C().slice(0, -1).filter((x) => !x.k).slice(-10).map((x) => ({ me: x.me ? 1 : 0, t: x.t })))) || '').slice(0, 3000); } catch (e) { /* use our own answers */ } clearTimeout(slow); }
      const v = msg && read(msg.t, info()), own = !safe && !(hit && hit.q === t) && mine(t), plus = hit && !safe ? extra(hit.q) : ''; await pause; busy = '';
      if (safe || (hit && hit.first && !ai)) put({ h: hit.q === t ? '' : hit.q, t: hit.a + (plus ? '\n\n' + plus : '') }); else if (ai) put({ t: ai, ...(help && msg ? { say: 1 } : {}) }); else if (real && msg) put({ h: v.tag, t: `${v.why.join('. ')}.\n\n${v.tip}`, say: 1 }); else if (help && msg) put({ t: 'Here’s how I’d answer. Tap one to change it.', say: 1 }); else if (own) put(own); else if (hit) put({ h: hit.q === t ? '' : hit.q, t: hit.a + (plus ? '\n\n' + plus : '') }); else if (help || real) put({ t: 'Show me what they wrote. Tap the picture button to add a screenshot, or paste it here.' });
      else put({ t: 'I don’t have a full answer for that one yet. Your club coach or school counselor is a good person to ask. If it’s about a school, email the coach and ask them straight out: “Hi Coach, I had a quick question about your program.” If a coach wrote to you, add a screenshot and I’ll help you answer it.' });
      if (root.isConnected && $('#cs', root) === box) { draw(); down(); } else if (location.hash === '#chat' && $('#cs')) screens.chat($('#view'));
    };
    if (fresh) { fresh = 0; think(); } else draw(); grow(); setTimeout(() => { if (root.isConnected && $('#cs', root) === box && C().length) down(); }, 30); tx.oninput = grow;
    $('#sh1', root).onclick = () => needFull(HELPS, () => addReply()); $('.say', root).onsubmit = (e) => { e.preventDefault(); ask(tx.value); }; tx.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) { e.preventDefault(); ask(tx.value); } };
  };
  // Change the reply, then copy it out. If we know which coach it is, it's kept with that conversation.
  function useIt(text, msg) {
    const s = sheet(`<h2>Make it yours</h2><textarea id="ut" rows="9" maxlength="2000" aria-label="Your reply">${esc(text)}</textarea>${betterBtn('ut')}<button class="btn gold wide" id="uc">Use this reply</button>`), tx = $('#ut', s.el); $('[data-better]', s.el).onclick = () => better(tx);
    $('#uc', s.el).onclick = () => { const t = tx.value.trim(); if (!t) return toast('Write something first'); const gap = t.match(/\[[^\]]+\]/); if (gap) { const i = tx.value.indexOf(gap[0]); tx.focus(); tx.setSelectionRange(i, i + gap[0].length); return toast('Fill in the part in brackets first'); } s.close(); setTimeout(() => sendBack(t, () => { const q = M().sent.find((x) => x.id === msg.id); if (q) { q.msgs.push({ me: 1, t, at: Date.now() }); save(); } if (location.hash === '#chat' && $('#cs')) screens.chat($('#view')); }), 320); };
  }

  /* ---------- add a chat with a coach from a screenshot, or paste it ---------- */
  const guess = (t) => { const low = ' ' + t.toLowerCase() + ' ', bare = (w) => w.toLowerCase().replace(/\s*\(.*?\)/g, ''); const hit = M().sent.map((q) => [q, (low.includes(bare(q.school)) ? 2 : 0) + (surname(q.coach).length > 2 && low.includes(surname(q.coach).toLowerCase()) ? 3 : 0)]).sort((a, b) => b[1] - a[1])[0]; return hit && hit[1] ? hit[0].id : ''; };
  function addReply(id) {
    const s = sheet(`<h2>Show us the chat</h2><p class="sub">Add a screenshot of your emails or texts with a coach. We’ll tell you what they want and help you answer.</p><label class="btn gold wide file2">${ic('shot')}<span>Choose a picture</span><input type="file" accept="image/*" multiple aria-label="Choose a screenshot or photo"></label><button class="btn soft wide" id="ps">Paste the words instead</button><p class="note">Long chat? Pick up to 4 pictures. Your phone reads them and nothing is uploaded.</p>`);
    $('#ps', s.el).onclick = () => { s.close(); check('', id); };
    $('input', s.el).onchange = async (e) => {
      const files = [...e.target.files].slice(0, 4); if (!files.length) return;
      s.close(); let gone = false; const w = sheet('<h2 class="mid">Reading it</h2><div class="prog"><i></i></div><p class="sub mid">The first time takes a little longer.</p><button class="btn soft wide">Cancel</button>', { onClose: () => (gone = true) }); $('.btn', w.el).onclick = w.close;
      try { const t = await window.ReadShot(files, (p) => { const b = $('.prog i', w.el); if (b) b.style.transform = `scaleX(${p})`; }); if (gone) return; w.close(); if (t.replace(/\W/g, '').length < 12) toast('We couldn’t find words in that picture. Paste them instead.'); check(t, id); }
      catch (err) { if (gone) return; w.close(); toast('We couldn’t read that picture. Paste the words instead.'); check('', id); }
    };
  }
  // The longest school name from our list that shows up in the picture.
  const schoolIn = (t) => (window.COACHES || []).concat(window.COACHES_W || []).map((q) => q.s).filter((s) => t.includes(s.toLowerCase())).sort((x, y) => y.length - x.length)[0] || '';
  // Every coach we list at a school, from the side they're recruiting on first.
  const staffAt = (n) => { const q = by()[n] || NAMED.m[n] || NAMED.w[n]; return (q && q.co) || []; }, sameCoach = (a, b) => !!a && !!b && surname(a).toLowerCase() === surname(b).toLowerCase();
  /* The words first, then who wrote them: tap the school, tap the coach. Anyone we don't have can be typed in. */
  function check(raw, id) {
    const m = M(), mineSaid = () => m.sent.flatMap((q) => q.msgs.filter((x) => x.me).map((x) => x.t)), got = window.CoachRead.clean(raw, mineSaid()), at = raw ? schoolIn(' ' + raw.toLowerCase() + ' ') : '';
    let words = raw ? window.CoachRead.join(got.text) : '', from = null, school = '', toEnd = false; const read1 = !!words;
    const known = m.sent.find((q) => q.id === (id || guess(raw))), named = (n) => { const c = raw && got.name && staffAt(n).find((v) => sameCoach(v[0], got.name)); return c ? c[0] : ''; };
    if (known) from = { school: known.school, coach: named(known.school) || cname(known), id: known.id }; else if (at) { const c = named(at) || (raw && got.name) || ''; if (c) from = { school: at, coach: c }; else school = at; }
    const s = sheet('<div class="vw"></div>'), v = $('.vw', s.el), show = (html) => { v.innerHTML = html; s.el.scrollTop = 0; const h = $('h2', v); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); };
    const back = '<button type="button" class="text bk9" data-back>' + ic('back') + 'Back</button>', row = (attr, n, b, small, end) => `<button type="button" ${attr}>${n ? crest(n) : `<span class="crest" aria-hidden="true">${ic('person')}</span>`}<span><b>${esc(b)}</b>${small ? `<small>${esc(small)}</small>` : ''}</span><em>${end || ''}</em></button>`;
    const schools = () => { const l = new Map(); later(m.sent).forEach((q) => { if (!l.has(q.school)) l.set(q.school, []); l.get(q.school).push(q); }); return [...l]; };
    const chose = (coach) => { const q = m.sent.find((x) => x.school === school && sameCoach(x.coach, coach)); from = { school, coach, id: q ? q.id : '' }; if (toEnd) finish(); else text(); };
    function text() {
      show(`<h2>${read1 ? 'What did the coach say?' : 'Paste their message'}</h2>${read1 ? '<p class="sub">We kept the coach’s words and took out the rest. Fix anything that looks off.</p>' : ''}<textarea id="ot" rows="8" maxlength="6000" aria-label="The coach’s message" placeholder="Paste the coach’s message here">${esc(words)}</textarea>${from ? `<div class="group chats">${row('id="fr"', from.school, who(from), from.school, 'Change')}</div>` : ''}<button class="btn gold wide" id="ad">${from ? 'Help me answer' : 'Next'}</button>`);
      const box = $('#ot', v); box.oninput = () => (words = box.value); if ($('#fr', v)) $('#fr', v).onclick = () => { toEnd = false; pickSchool(); };
      $('#ad', v).onclick = () => { const t = words.trim() && window.CoachRead.clean(words.trim(), mineSaid()).text; if (!t) { toast('Add the coach’s message first'); return box.focus(); } if (from) return finish(); toEnd = true; if (school) pickCoach(text); else pickSchool(); };
    }
    // 1. The schools they emailed, newest first.
    function pickSchool() {
      const l = schools(); if (!l.length) return other(text);
      show(`${back}<h2>Which school wrote back?</h2>${l.length > 7 ? `<div class="seek">${ic('search')}<input class="find" id="sq" type="search" placeholder="Search your schools" aria-label="Search your schools" autocomplete="off"></div>` : ''}<div class="group chats" id="sl"></div><button class="btn soft wide" id="so">Another school</button>`);
      const draw = (f) => { const r = window.Nick.find(l, f, (x) => x[0]); $('#sl', v).innerHTML = r.map((x) => row(`data-s="${esc(x[0])}"`, x[0], x[0], [...new Set(x[1].map((q) => who({ coach: q.coach })))].slice(0, 3).join(', '))).join('') || '<p class="note" style="padding:18px">You haven’t emailed that school. Tap Another school.</p>'; }; draw('');
      if ($('#sq', v)) $('#sq', v).oninput = (e) => draw(e.target.value.trim().toLowerCase());
      $('#sl', v).onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { school = b.dataset.s; pickCoach(pickSchool); } }; $('#so', v).onclick = () => other(pickSchool); $('[data-back]', v).onclick = text;
    }
    // 2. A school they didn't email. Any school we list, or type it in.
    function other(prev) {
      show(`${back}<h2>What school are they from?</h2><div class="seek">${ic('search')}<input class="find" id="sq" type="search" placeholder="Type the school" aria-label="Type the school" maxlength="60" autocomplete="off"></div><div class="group chats" id="sl" hidden></div>`);
      const box = $('#sq', v), l = $('#sl', v), names = [...new Set(all().concat(SETS.m, SETS.w).map((q) => q.s))];
      box.oninput = () => { const f = box.value.trim(), low = f.toLowerCase(), r = f.length < 2 ? [] : window.Nick.find(names, f, (n) => n).slice(0, 6); l.hidden = f.length < 2; l.innerHTML = r.map((n) => row(`data-s="${esc(n)}"`, n, n, '')).join('') + (r.some((n) => n.toLowerCase() === low) ? '' : row(`data-s="${esc(f)}"`, '', `Use “${f}”`, 'Not on our list')); };
      l.onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { school = b.dataset.s; pickCoach(() => other(prev)); } }; $('[data-back]', v).onclick = prev; box.focus({ preventScroll: true });
    }
    // 3. Who at that school: the coaches they emailed, then the rest of the staff.
    function pickCoach(prev) {
      const wrote = [...new Set(m.sent.filter((q) => q.school === school).flatMap((q) => [q.coach, ...q.msgs.map((x) => x.c)]).filter(Boolean))], rest = staffAt(school).filter((c) => !wrote.some((n) => sameCoach(n, c[0]))), role = (n) => { const c = staffAt(school).find((x) => sameCoach(x[0], n)); return c && c[1] ? `${c[1]} coach` : ''; };
      if (!wrote.length && !rest.length) return typed(prev);
      show(`${back}<h2>Which coach wrote it?</h2><p class="sub">${esc(school)}</p><div class="group chats" id="cl9">${wrote.map((n) => row(`data-c="${esc(n)}"`, '', n, [role(n), m.sent.some((q) => q.school === school && q.coach === n && !q.added) && 'You emailed them'].filter(Boolean).join('. '))).join('')}${rest.map((c) => row(`data-c="${esc(c[0])}"`, '', c[0], c[1] ? `${c[1]} coach` : '')).join('')}</div><button class="btn soft wide" id="so">Another coach</button>`);
      $('#cl9', v).onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) chose(b.dataset.c); }; $('#so', v).onclick = () => typed(() => pickCoach(prev)); $('[data-back]', v).onclick = prev;
    }
    // 4. Not on the list.
    function typed(prev) {
      show(`${back}<h2>What’s the coach’s name?</h2><p class="sub">${esc(school)}</p><input class="find" id="nn" placeholder="First and last name" aria-label="The coach’s name" maxlength="60" autocomplete="off"><button class="btn gold wide" id="nd">${toEnd ? 'Help me answer' : 'Done'}</button>`);
      const box = $('#nn', v), done = () => { const n = box.value.trim().replace(/^coach\s+/i, ''); if (!n) { toast('Add the coach’s name first'); return box.focus(); } chose(n); }; $('#nd', v).onclick = done; box.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); } }; $('[data-back]', v).onclick = prev; box.focus({ preventScroll: true });
    }
    function finish() {
      const t = window.CoachRead.clean(words.trim(), mineSaid()).text; let q = m.sent.find((x) => x.id === from.id) || later(m.sent.filter((x) => x.school === from.school))[0];
      if (!q) { q = { id: 'a' + Date.now(), added: 1, school: from.school, coach: from.coach, sub: '', at: Date.now(), msgs: [] }; m.sent.unshift(q); } else if (!q.coach) q.coach = from.coach;
      // Another coach on the same staff answered: it stays in that chain, under their own name.
      if (!q.msgs.some((x) => !x.me && x.t === t)) q.msgs.push({ t, at: Date.now(), ...(q.coach !== from.coach ? { c: from.coach } : {}) }); put({ k: 'msg', t, coach: from.coach, school: q.school, id: q.id }); fresh = 1; s.close(); go('chat');
    }
    text();
  }
  // Their real reply goes back through their own inbox, in the same email chain the coach wrote in.
  function sendBack(t, then) {
    const box = BOX[M().from] || 'Gmail', s = sheet(`<h2>Send it from ${box}</h2><p class="sub">We’ll copy your reply. Open the coach’s email, tap Reply and paste it in.</p><button class="btn gold wide" id="cp">Copy and open ${box}</button><button class="btn soft wide" id="co">Just copy it</button>`);
    const copy = async (open) => { let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; s.el.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); } if (!ok) return byHand(); s.close(); then(); toast('Copied. Paste it in your reply.'); if (open) window.open(box === 'Outlook' ? 'https://outlook.live.com/mail/' : 'https://mail.google.com/mail/', '_blank', 'noopener'); };
    // Copying was blocked, so show the words and let them copy it themself.
    const byHand = () => { $('.sub', s.el).textContent = 'Your browser blocked copying. Press and hold the words below to copy them, then paste them in your reply.'; if (!$('#hc9', s.el)) $('.sub', s.el).insertAdjacentHTML('afterend', '<textarea id="hc9" rows="7" readonly aria-label="Your reply to copy"></textarea>'); const a = $('#hc9', s.el), b = $('#cp', s.el); a.value = t; a.focus(); a.select(); b.textContent = 'I copied it'; b.onclick = () => { s.close(); then(); }; $('#co', s.el).remove(); };
    $('#cp', s.el).onclick = () => copy(true); $('#co', s.el).onclick = () => copy(false);
  }

  /* ---------- 5. one conversation, like an email chain ---------- */
  const card = (x) => { const v = read(x.t, info()); return v ? `<div class="sense ${v.kind}"><b>${v.tag}</b><b class="wants">What they said</b><ul>${v.said.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>${v.why.length ? `<b class="wants">Why we think so</b><ul>${v.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}${asked(x.t).length && v.kind !== 'camp' && v.kind !== 'mass' ? `<b class="wants">Send them</b><ul>${asked(x.t).map((a) => `<li>${a[0]}</li>`).join('')}</ul>` : ''}<p>${esc(v.tip)} This is a best guess.</p></div>` : ''; };
  // An email chain, oldest first like an inbox. The newest one is open, and so is the coach's last one. Tap a name to open or close the rest.
  const dayAt = (t) => (t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');
  const chain = (q, o = {}) => {
    const l = q.msgs, lastC = l.map((x) => !x.me).lastIndexOf(true), nm = q.ex ? 'Example coach' : who(q), f = info();
    return `<section class="group chain" aria-label="Emails with ${esc(nm)}"><h2>${esc(q.sub || `Emails with ${nm}`)}</h2>${l.map((x, i) => { const on = i === l.length - 1 || i === lastC; return `<article class="mail ${on ? 'open' : ''}"><button type="button" class="mh" aria-expanded="${on}">${x.me ? `<span class="crest you" aria-hidden="true">${esc((f.first || 'Y')[0])}</span>` : crest(q.school || 'School')}<span><b>${x.me ? esc(`${f.first} ${f.last}`.trim() || 'You') : esc(q.ex ? nm : who({ coach: x.c || q.coach }))}</b><small class="to">${x.me ? `To ${esc(q.ex ? nm : who({ coach: q.coach, msgs: l.slice(0, i) }))}` : esc(q.school || 'To you')}</small><small class="pv">${esc(x.t.slice(0, 160).replace(/\s+/g, ' '))}</small></span><em>${x.at ? (x.me ? '' : 'Added ') + dayAt(x.at) : ''}</em></button><div class="mb"><p>${esc(x.t)}</p>${x.me && i === 0 && !q.added && !q.ex ? `<span class="att">${ic('person')}Player profile</span>` : ''}${!x.me && !o.busy ? card(x) : ''}</div></article>`; }).join('')}</section>`;
  };
  const flip = (box) => { box.onclick = (e) => { const b = e.target.closest('.mh'); if (b) b.setAttribute('aria-expanded', b.parentNode.classList.toggle('open')); }; };
  const bubbles = (box, q) => { box.innerHTML = chain(q); flip(box); };
  // The same chain inside the advice chat: everything up to this message, plus what they answered before the coach wrote again.
  const chainAt = (x, o) => { const q = !x.ex && M().sent.find((v) => v.id === x.id), i = q ? q.msgs.findIndex((v) => !v.me && v.t === x.t) : -1; if (i < 0) return chain({ ...x, msgs: [{ t: x.t }] }, o); const n = q.msgs.findIndex((v, j) => j > i && !v.me); return chain({ ...q, msgs: q.msgs.slice(0, n < 0 ? undefined : n) }, o); };
  const title = (q) => { const hd = $('#ttl8'); if (hd) hd.innerHTML = `${esc(q.school)}<small>${esc(who(q))}</small>`; };
  // What a parent opens. Read only: nothing here can write, send or mark a message as seen.
  screens.pthread = (root) => {
    const q = M().sent.find((x) => x.id === openId); if (!q) return go('parent');
    root.innerHTML = '<div class="screen slim talk" style="padding-bottom:60px"><div id="ms"></div><p class="note mid">Parents can read this but can’t reply.</p></div>'; title(q); bubbles($('#ms', root), q);
  };
  // The list of conversations on the parent's page, newest first.
  const parentList = (box) => {
    const l = later(M().sent); let all = 6;
    const draw = () => { box.innerHTML = l.length ? `<div class="lab">Messages with coaches</div><div class="group chats">${l.slice(0, all).map(chatRow).join('')}</div>${l.length > all ? '<button class="btn soft wide" data-all style="margin-top:12px">Show more</button>' : ''}` : ''; };
    draw(); box.onclick = (e) => { if (e.target.closest('[data-all]')) { all += 60; return draw(); } const b = e.target.closest('[data-i]'); if (b) { openId = b.dataset.i; go('pthread'); } };
  };
  screens.thread = (root) => {
    const q = M().sent.find((x) => x.id === openId); if (!q) return go('inbox');
    root.innerHTML = `<div class="screen slim talk"><div id="ms"></div>${q.practice ? '' : `<button class="btn soft addr" id="ar">${ic('shot')}They wrote back</button>`}</div><form class="say"><div class="ideas" id="id" hidden></div><div class="row1"><button type="button" class="round" id="hp" aria-label="Help me reply">${ic('spark')}</button><textarea id="tx" rows="1" maxlength="2000" placeholder="${replied(q) ? 'Reply' : 'Follow up'}" aria-label="Your message"></textarea><button class="round go1" id="sd" aria-label="Send">${ic('up')}</button></div></form>`;
    title(q);
    const tx = $('#tx', root), grow = () => { tx.style.height = 'auto'; tx.style.height = Math.min(tx.scrollHeight, 200) + 'px'; $('#sd', root).disabled = !tx.value.trim(); };
    const room = () => { $('.talk', root).style.paddingBottom = $('.say', root).offsetHeight + 24 + 'px'; scrollTo(0, document.body.scrollHeight); };
    const draw = () => bubbles($('#ms', root), q);
    draw(); grow(); setTimeout(() => { const n = $$('.mail', root).pop(); scrollTo(0, n && q.msgs.length > 1 ? Math.max(0, n.getBoundingClientRect().top + scrollY - 90) : 0); }, 0);
    tx.oninput = grow; if ($('#ar', root)) $('#ar', root).onclick = () => needFull('Help answering coaches comes with Pro.', () => addReply(q.id));
    $('#hp', root).onclick = () => { if (!full()) return needFull('Help answering coaches comes with Pro.', () => $('#hp', root) && $('#hp', root).click()); const box = $('#id', root); if (!box.hidden) { box.hidden = true; return room(); } const h = ideas(q); box.innerHTML = `${tx.value.trim() ? betterBtn('tx') : ''}<div class="lab"><span>${esc(h.read)}</span></div>${h.say.map((s, i) => `<button type="button" data-n="${i}"><b>${esc(s[0])}</b><small>${esc(s[1])}</small></button>`).join('')}<p class="note" style="padding:0">Written from your profile and what they asked. Read it before you send it.</p>`; box.hidden = false; room(); if ($('[data-better]', box)) $('[data-better]', box).onclick = () => { box.hidden = true; better(tx, () => { grow(); room(); }); }; $$('[data-n]', box).forEach((b) => (b.onclick = () => { tx.value = h.say[+b.dataset.n][1]; box.hidden = true; grow(); room(); tx.focus(); })); };
    $('.say', root).onsubmit = (e) => { e.preventDefault(); const t = tx.value.trim(); if (!t) return; const gap = t.match(/\[[^\]]+\]/); if (gap) { const i = tx.value.indexOf(gap[0]); tx.focus(); tx.setSelectionRange(i, i + gap[0].length); return toast('Fill in the part in brackets first'); } const put = () => { q.msgs.push({ me: 1, t, at: Date.now() }); tx.value = ''; grow(); draw(); save(); scrollTo(0, document.body.scrollHeight); }; if (q.practice) { put(); toast('Test only. Nothing was sent.'); } else sendBack(t, put); };
  };

  /* ---------- reply help: picks starters from what the coach asked ---------- */
  function ideas(q) {
    const f = info(), last = [...q.msgs].reverse().find((x) => !x.me), t = last ? last.t.toLowerCase() : '', hi = `Hi ${who(q)},`, bye = `Thank you,\n${f.first}`, wrap = (s) => `${hi}\n\n${s}\n\n${bye}`;
    if (!last) return { read: 'A short follow up works best.', say: [...(nextUp().length ? [['Invite them to a game', wrap(`I’m playing soon and I’d love for you to see me: ${dayOf(nextUp()[0])}, ${nameOf(nextUp()[0])}${nextUp()[0].w ? `, ${nextUp()[0].w}` : ''}.${pro().num.trim() ? ` I wear number ${pro().num.trim()}.` : ''} Will you or anyone on your staff be there?`)]] : []), ['Quick follow up', wrap('I wanted to follow up on my email. I’m still very interested in your program and would love to hear what you look for in my position.')], ['Share something new', wrap(`I have a quick update since I last wrote: [your news].${site() ? ' My reel is in my first email if you get a chance to watch it.' : ''}`)]] };
    const rl = !!site(), v = last && read(last.t, f), want = asked(last.t), saw = /\b(watched|saw|seen|liked|loved|enjoyed|looked at)\b.{0,30}\b(reel|film|video|highlights?|tape)\b/.test(t);
    if (v.x.stop) return { read: 'They asked you to stop, so this is the last one. You don’t have to answer.', say: [['One last line', wrap('I understand, and I won’t email you again. Good luck this season.')]] };
    if (v.x.mixup) return { read: 'Own the mistake and keep it short.', say: [['Say sorry', wrap('I’m sorry about the mix up. That was careless of me. I’m still interested in your program because [one real reason]. Would it be okay if I sent you an email that’s really about your team?')]] };
    // The full answer goes first: a thank you, a line for each thing they asked, and one question back.
    const whole = want.length ? [[want.length > 1 ? 'Answer everything they asked' : 'Answer what they asked', wrap(`Thank you for ${saw ? 'watching my reel and ' : ''}getting back to me. ${want.map((a) => a[1]).join(' ')}\n\n${v.x.camp || v.x.visit ? 'I’d love to come see you too. What dates work best?' : v.x.see ? 'I hope you get to see me play. Is there anything you’d like to watch for?' : v.x.calling || v.x.missed ? 'Is there anything you’d like me to have ready?' : 'Is there a game you could come watch, or a good time to talk?'}`)]] : [];
    if (v && v.kind === 'camp') return { read: 'Find out if they really want you before you pay.', say: [['Ask if they’re recruiting you', wrap(`Thank you for the camp information. Before I sign up, have you had a chance to ${rl ? 'watch my reel' : 'see me play'}? I’d like to know if you’re recruiting ${an(pos(f))}${f.year ? ` for ${f.year}` : ''} and if I’m someone you want to see there.`)], ['Ask who will be there', wrap('Thank you for the invite. Will the head coach be there and giving players feedback? How many players usually get recruited from the camp?')], ['Politely pass', wrap('Thank you for letting me know. I can’t make this camp, but I’m still interested in your program. Is there a game or another way you could see me play?')]] };
    if (v && v.kind === 'mass') return { read: 'Ask one direct question to see if they’re interested.', say: [['Ask where you stand', wrap(`Thank you for your email. Are you recruiting ${an(pos(f))}${f.year ? ` for ${f.year}` : ''}? If so, I’d love to ${rl ? 'hear what you thought of my reel' : 'know what you look for'}.`)]] };
    if (v && v.x.full) return { read: 'They’re full right now, but the door is open.', say: [['Stay in touch', wrap('Thank you for being honest with me. I’d like to keep you updated in case anything changes. Good luck with the season.')], ['Ask for advice', wrap(`Thank you for letting me know. If you have a minute, is there anything${rl ? ' in my reel' : ''} you think I should work on?`)]] };
    if (v && (v.x.visit || v.x.camp) && !v.x.calling && !v.x.missed) return { read: 'They want to see you in person. That’s a good sign.', say: [...whole, ['Say yes', wrap('Thank you for the invite. I’d love to come. Could you send me the date, the cost and how to sign up?')], ['Check first', wrap('Thank you for the invite. I’m very interested. Let me check with my parents and my club coach, and I’ll get back to you by [day].')], ['Can’t make it', wrap('Thank you for the invite. I can’t make that one, but I’d still like to get in front of you. Is there another date that works?')]] };
    if (whole.length) return { read: `They asked for ${want.length === 1 ? 'one thing' : want.length + ' things'}. Here’s a reply that covers it.`, say: [...whole, ['Buy a little time', wrap('Thank you for getting back to me. I’ll get you everything you asked for by [day]. I’m really interested in your program.')]] };
    return { read: 'Thank them, answer what they asked and end with a question.', say: [['Thank and ask', wrap('Thank you for getting back to me. What would be the best next step for me?')], ['Ask for a call', wrap('Thank you for getting back to me. Would you have time for a quick call this week? I’m free [days and times].')]] };
  }
  window.CoachMail.read = read;
  return { open: (id) => { openId = id; go('thread'); }, parentList, crest, who, mail: M, pro, site, nextUp, howTube, left, pace, goalCard, goalInto, goal: askGoal, account, box: boxed, plan: PLAN, plans: (then) => A.checkout((q) => { M().plan = q; save(); toast(`${PLAN().name} is on, test only`); then(); }, PLAN() ? PLAN().key : 'reel') };
};
