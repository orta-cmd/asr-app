/* Showcase flyers. One US Letter page a player can print and hand to coaches, drawn on this device at 300 dots an inch.
   Everything comes from the player's own details. The QR code is made here too, so the reel link isn't sent to anyone. */
window.Flyer = function (A) {
  'use strict';
  const { $, $$, esc, ic, toast, go, save, screens, reel, photo, coach } = A, W = 2550, H = 3300, M = 150;
  const LOOKS = [['dark', 'Blackout'], ['clean', 'Clean'], ['games', 'Game day']];
  const F = { a: (n) => `${n}px Anton`, b: (n) => `700 ${n}px "Barlow Condensed"`, i: (n) => `600 ${n}px Inter` };
  const data = () => { const r = reel(); if (!r.flyer) r.flyer = { look: 'dark', event: '', num: '', games: [{ t: '', w: '', v: '' }] }; const f = r.flyer;
    // The games they already added to their schedule fill themselves in, and keep up until they change one here by hand.
    const same = JSON.stringify(f.games), blank = f.games.every((g) => !(g.t + g.w + g.v).trim()); if ((blank && !f.auto) || f.auto === same) { const up = coach.nextUp(), g = up.filter((q) => q.k === 'game').slice(0, 5).map((q) => { const [h, m] = (q.t || '').split(':'), day = new Date(q.d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); return { t: day + (q.t ? ` ${h % 12 || 12}:${m}` : ''), v: q.n.slice(0, 30), w: (q.w || '').split(',')[0].trim().slice(0, 30) }; }); if (g.length) { f.games = g; f.auto = JSON.stringify(g); } else if (!blank) { f.games = [{ t: '', w: '', v: '' }]; f.auto = ''; } const ev = up.find((q) => q.k === 'event'); if (!f.event && ev && f.ev !== ev.id) { f.event = ev.n.slice(0, 50); f.ev = ev.id; } }
    if (!f.num && coach.pro().num) f.num = coach.pro().num; return f; };
  let lib; const qrLib = () => window.qrcode ? Promise.resolve() : lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(Error('offline')); }; document.head.append(s); }));

  function draw(cv) {
    const f = reel().info, p = coach.pro(), d = data(), x = cv.getContext('2d'), col = f.color || '#d6ac4e', link = coach.site(), pic = photo(f), has = pic && pic.complete && pic.naturalWidth;
    if (cv.width !== W) { cv.width = W; cv.height = H; }
    const up = (s) => String(s || '').toUpperCase();
    const T = (s, px, py, size, font, fill, o) => { o = o || {}; s = String(s || ''); if (!s) return 0; x.font = font(size); let w = x.measureText(s).width; if (o.max && w > o.max) { size *= o.max / w; x.font = font(size); w = o.max; } x.fillStyle = fill; x.textAlign = o.al || 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, px, py); return w; };
    const box = (l, t, w, h, r, fill) => { x.beginPath(); x.roundRect ? x.roundRect(l, t, w, h, r) : x.rect(l, t, w, h); if (fill) { x.fillStyle = fill; x.fill(); } };
    const logo = (l, t, h, ink, right) => { const m = A.mark; if (!m.complete || !m.naturalWidth) return; const w = (h * m.naturalWidth) / m.naturalHeight, c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = h; const q = c.getContext('2d'); q.drawImage(m, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = ink; q.fillRect(0, 0, w, h); x.drawImage(c, right ? l - w : l, t); };
    // A cutout stands on the bottom edge. A normal photo fills the box, favoring the top so heads aren't cropped.
    const face = (l, t, w, h, r, bg, ink) => {
      x.save(); box(l, t, w, h, r); x.clip(); if (bg) { x.fillStyle = bg; x.fillRect(l, t, w, h); }
      if (has) { const k = f.cut ? Math.min(w / pic.naturalWidth, h / pic.naturalHeight) * 1.08 : Math.max(w / pic.naturalWidth, h / pic.naturalHeight), iw = pic.naturalWidth * k, ih = pic.naturalHeight * k; x.drawImage(pic, l + (w - iw) / 2, f.cut ? t + h - ih : t + (h - ih) * 0.2, iw, ih); }
      else T(up((f.first || '')[0] || '') + up((f.last || '')[0] || ''), l + w / 2, t + h * 0.62, h * 0.42, F.a, ink, { al: 'center', max: w * 0.7 });
      x.restore();
    };
    const facts = [['Height', p.height], ['Weight', p.weight], ['Foot', p.foot], ['Class', Graphics.klass(f).replace('Class of ', '')], f.showGpa ? ['GPA', f.gpa] : 0].filter((q) => q && String(q[1] || '').trim());
    const stats = f.stats.filter((q) => String(q.n).trim() && String(q.l).trim()).slice(0, 4), games = d.games.filter((g) => g.t.trim() || g.w.trim() || g.v.trim()).slice(0, 5);
    const cells = (list, l, t, w, big, ink, dim) => { const s = w / Math.max(list.length, 3); list.forEach((q, i) => { T(q[1], l + i * s, t, big, F.a, ink, { max: s - 50 }); T(up(q[0]), l + i * s, t + 26 + big * 0.5, 66, F.b, dim, { max: s - 50 }); }); };
    const qr = (l, t, s, ink) => {   // returns false when there is no link yet
      if (!link || !window.qrcode) return false; let q; try { q = window.qrcode(0, 'M'); q.addData(link); q.make(); } catch (e) { return false; }
      const n = q.getModuleCount(), u = Math.floor(s / (n + 8)), o = Math.round((s - u * n) / 2); box(l, t, s, s, 34, '#fff'); x.fillStyle = '#000'; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (q.isDark(a, b)) x.fillRect(l + o + b * u, t + o + a * u, u, u);
      T('WATCH MY REEL', l + s / 2, t + s + 80, 76, F.b, ink, { al: 'center', max: s }); return true;
    };
    const wrap = (s, l, t, w, size, ink, most) => { x.font = F.i(size); let line = '', y = t, n = 0; for (const word of String(s).split(/\s+/)) { const z = line ? line + ' ' + word : word; if (x.measureText(z).width > w && line) { if (++n >= most) { T(line, l, y, size, F.i, ink); return; } T(line, l, y, size, F.i, ink); y += size * 1.45; line = word; x.font = F.i(size); } else line = z; } T(line, l, y, size, F.i, ink, { max: w }); };
    const sched = (l, t, w, rh, ink, dim, rule) => {
      if (!games.length) { if (p.bio) { T('ABOUT ME', l, t + 60, 62, F.b, dim); wrap(p.bio, l, t + 150, w, 48, ink, Math.max(3, Math.floor(rh / 26))); } return; }
      T('COME WATCH ME PLAY', l, t + 60, 62, F.b, dim, { max: w }); games.forEach((g, i) => { const y = t + 100 + i * rh; x.fillStyle = rule; x.fillRect(l, y, w, 3); T(up(g.t), l, y + rh * 0.7, rh * 0.56, F.b, ink, { max: w * 0.33 }); T(g.v ? 'VS ' + up(g.v) : '', l + w * 0.36, y + rh * 0.7, rh * 0.56, F.b, ink, { max: w * 0.38 }); T(up(g.w), l + w, y + rh * 0.7, rh * 0.56, F.b, dim, { max: w * 0.23, al: 'right' }); });
    };
    const foot = (l, y, w, ink, dim) => { const c = [f.coach && `Coach ${f.coach}`, f.contact].filter(Boolean).join('   '); if (c) { T('CONTACT', l, y - 62, 44, F.b, dim); T(c, l, y, 52, F.i, ink, { max: w }); } };
    const role = [f.position, Graphics.klass(f)].filter(Boolean).join('   ');

    x.clearRect(0, 0, W, H);
    if (d.look === 'dark') {
      x.fillStyle = '#09090a'; x.fillRect(0, 0, W, H); face(850, 0, 1700, 2000, 0, '#17171a', '#2c2c31');
      let g = x.createLinearGradient(850, 0, 1700, 0); g.addColorStop(0, '#09090a'); g.addColorStop(1, 'rgba(9,9,10,0)'); x.fillStyle = g; x.fillRect(849, 0, 860, 2001); g = x.createLinearGradient(0, 1050, 0, 2000); g.addColorStop(0, 'rgba(9,9,10,0)'); g.addColorStop(1, '#09090a'); x.fillStyle = g; x.fillRect(0, 1050, W, 951);
      logo(M, M, 110, '#fff'); if (d.num) T('#' + d.num, M, 900, 420, F.a, col, { max: 800 }); if (d.event) { T(up(d.event), M, 390, 84, F.b, '#fff', { max: 1150 }); }
      T(up(f.first), M, 1490, 250, F.a, '#fff', { max: 2250 }); T(up(f.last), M, 1890, 370, F.a, col, { max: 2250 }); T(up(role), M, 2010, 100, F.b, '#fff', { max: 1300 }); T(up(f.team), W - M, 2010, 88, F.b, '#c4c4ca', { max: 880, al: 'right' });
      cells(facts, M, 2175, 2250, 130, '#fff', '#a5a5ab'); if (stats.length) cells(stats.map((q) => [q.l, q.n]), M, 2450, 2250, 130, col, '#a5a5ab');
      const q = qr(W - M - 470, 2610, 470, '#fff'); sched(M, 2600, q ? 1640 : 2250, games.length > 3 ? 92 : 112, '#fff', '#a5a5ab', 'rgba(255,255,255,.22)'); if (games.length < 4) foot(M, 3180, q ? 1700 : 2250, '#fff', '#a5a5ab');
    } else if (d.look === 'clean') {
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); logo(M, M, 100, '#111'); T(up(d.event), W - M, 228, 78, F.b, '#111', { max: 1500, al: 'right' }); x.fillStyle = '#111'; x.fillRect(M, 310, W - M * 2, 8);
      face(M, 400, 1000, 1250, 30, '#ececef', '#c9c9cf'); const l = 1250, w = W - M - l; T(up(f.first), l, 590, 190, F.a, '#111', { max: w }); T(up(f.last), l, 860, 250, F.a, '#111', { max: w }); T(up(f.position), l, 980, 88, F.b, '#55555c', { max: w }); T(up(f.team), l, 1070, 62, F.b, '#55555c', { max: w });
      let y = 1180; (d.num ? [['Number', '#' + d.num]] : []).concat(facts).slice(0, 6).forEach((q) => { x.fillStyle = '#d5d5da'; x.fillRect(l, y - 4, w, 3); T(up(q[0]), l, y + 62, 54, F.b, '#6c6c74'); T(q[1], l + w, y + 64, 60, F.b, '#111', { al: 'right', max: w * 0.6 }); y += 88; });
      if (stats.length) { box(M, 1760, W - M * 2, 420, 30, '#111'); cells(stats.map((q) => [q.l, q.n]), M + 90, 1990, W - M * 2 - 120, 190, '#fff', '#b5b5bc'); }
      const t = stats.length ? 2300 : 1800, q = qr(W - M - 600, t, 600, '#111'); sched(M, t, q ? 1540 : 2250, 104, '#111', '#6c6c74', '#d5d5da'); foot(M, 3150, q ? 1540 : 2250, '#111', '#6c6c74');
    } else {
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#111'; x.fillRect(0, 0, W, 1240); x.fillStyle = col; x.fillRect(0, 1240, W, 26);
      face(W - 1050, 0, 1050, 1240, 0, '#1d1d20', '#36363b'); logo(M, M, 90, '#fff'); T(up(d.event), M, 370, 84, F.b, col, { max: 1250 }); T(up(f.first), M, 650, 190, F.a, '#fff', { max: 1250 }); T(up(f.last), M, 930, 250, F.a, '#fff', { max: 1250 }); T(up([d.num && '#' + d.num, role].filter(Boolean).join('   ')), M, 1070, 80, F.b, '#fff', { max: 1250 }); T(up(f.team), M, 1155, 58, F.b, '#b5b5bc', { max: 1250 });
      sched(M, 1370, 2250, 140, '#111', '#6c6c74', '#d5d5da'); const q = qr(W - M - 660, 2390, 660, '#111'), w = q ? 1480 : 2250; x.fillStyle = '#111'; x.fillRect(M, 2300, W - M * 2, 6);
      cells(facts, M, 2500, w, 120, '#111', '#6c6c74'); if (stats.length) cells(stats.map((z) => [z.l, z.n]), M, 2770, w, 120, '#111', '#6c6c74'); foot(M, 3150, w, '#111', '#6c6c74');
    }
  }

  const show = (cv) => { draw(cv); if (!A.paid()) A.watermark(cv.getContext('2d'), W, H); };   // the preview is free, printing isn't

  // A PDF with one full page picture in it. Small enough to write by hand, so there's no library to load.
  async function pdf(cv) {
    const jpg = new Uint8Array(await (await new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(Error('blob'))), 'image/jpeg', 0.93))).arrayBuffer()), en = new TextEncoder(), parts = [], at = []; let n = 0;
    const put = (d) => { const b = typeof d === 'string' ? en.encode(d) : d; parts.push(b); n += b.length; }, obj = (i, s) => { at[i] = n; put(`${i} 0 obj\n${s}\nendobj\n`); }, draw = 'q 612 0 0 792 0 0 cm /I Do Q';
    put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');
    at[4] = n; put(`4 0 obj\n<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); put(jpg); put('\nendstream\nendobj\n'); obj(5, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
    const x = n; put(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((i) => String(at[i]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  async function keep(cv) {
    const f = reel().info, name = `${f.first} ${f.last} flyer.pdf`.replace(/[^\w .]/g, '').trim(), b = await pdf(cv), file = new File([b], name, { type: b.type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') throw e; } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Saved as a PDF. Check your downloads.');
  }
  function print(cv) {
    const i = document.createElement('iframe'); i.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'; i.setAttribute('aria-hidden', 'true');
    i.onload = () => { const im = i.contentDocument.querySelector('img'), run = () => { i.contentWindow.focus(); i.contentWindow.print(); setTimeout(() => i.remove(), 60000); }; im.complete ? run() : (im.onload = run); };
    i.srcdoc = `<style>@page{size:letter;margin:0}html,body{margin:0}img{display:block;width:100vw;height:auto;max-height:100vh}</style><img src="${cv.toDataURL('image/jpeg', 0.93)}">`; document.body.append(i);
  }

  screens.flyer = (root) => {
    const d = data(), f = reel().info, touch = matchMedia('(pointer: coarse)').matches, inp = (k, name, ph, more) => `<label class="f"><span>${name}</span><input data-f="${k}" value="${esc(d[k])}" placeholder="${ph}" ${more || ''}></label>`;
    if (!f.first || !f.last) { root.innerHTML = '<div class="screen slim enter"><div class="head"><h1>Showcase flyer</h1><p class="sub">Add your name first. Your flyer fills itself in from your profile.</p></div><div class="panel"><button class="btn gold wide">Go to your profile</button></div></div>'; $('.btn', root).onclick = () => go('profile'); return; }
    root.innerHTML = `<div class="screen enter flyer"><div class="head"><h1>Showcase flyer</h1><p class="sub">Print it and hand it to coaches at your next event.</p></div><div class="fly"><div><div class="pls" role="group" aria-label="Template">${LOOKS.map(([k, n]) => `<button class="pl" data-l="${k}" aria-pressed="${d.look === k}">${n}</button>`).join('')}</div><canvas role="img" aria-label="Preview of your flyer"></canvas></div>
      <div class="panel" style="gap:20px"><div class="group">${inp('event', 'Event', 'Showcase name', 'maxlength="50"')}${inp('num', 'Your number', 'Jersey number', 'inputmode="numeric" maxlength="3"')}</div><div><div class="lab">Your games<span>Up to 5</span></div><div id="gm" class="gms"></div></div>${coach.site() ? '' : `<button class="group prow" id="ql"><div class="av">${ic('film')}</div><span><b>Add your reel link</b><small>Puts a code on the flyer coaches can scan</small></span>${ic('next')}</button>`}<button class="btn gold wide" id="sv">${A.paid() ? (touch ? 'Print or save' : 'Print') : 'Unlock my flyer'}</button>${touch || !A.paid() ? '' : '<button class="btn soft wide" id="pf">Save as a PDF</button>'}<button class="text" id="ed">Edit your details</button></div></div></div>`;
    const cv = $('canvas', root); let tm = 0; const paint = () => { if (cv.isConnected) show(cv); }, soon = () => { save(); clearTimeout(tm); tm = setTimeout(paint, 140); };
    const games = () => {
      $('#gm', root).innerHTML = d.games.map((g, i) => `<div class="gm" data-i="${i}"><input data-g="t" value="${esc(g.t)}" placeholder="Sat 9:00" aria-label="Game ${i + 1} day and time" maxlength="24"><input data-g="v" value="${esc(g.v)}" placeholder="Opponent" aria-label="Game ${i + 1} opponent" maxlength="30"><input data-g="w" value="${esc(g.w)}" placeholder="Field 4" aria-label="Game ${i + 1} field" maxlength="30"></div>`).join('') + (d.games.length < 5 ? '<button class="text" id="ag" style="padding:0;justify-self:start">Add a game</button>' : '');
      $$('.gm input', root).forEach((n) => (n.oninput = () => { d.games[+n.parentNode.dataset.i][n.dataset.g] = n.value; soon(); })); if ($('#ag', root)) $('#ag', root).onclick = () => { d.games.push({ t: '', w: '', v: '' }); save(); games(); $('.gm:last-of-type input', root).focus(); };
    }; games();
    $$('[data-f]', root).forEach((n) => (n.oninput = () => { d[n.dataset.f] = n.value; soon(); })); $$('[data-l]', root).forEach((b) => (b.onclick = () => { d.look = b.dataset.l; $$('[data-l]', root).forEach((q) => q.setAttribute('aria-pressed', q === b)); save(); paint(); }));
    if ($('#ql', root)) $('#ql', root).onclick = () => go('profile'); $('#ed', root).onclick = () => go('profile');
    const act = (id, fn) => { const b = $(id, root); if (b) b.onclick = async () => { if (!A.paid()) return A.buy(() => { go('flyer'); toast('Your flyer is unlocked'); }); b.disabled = true; try { draw(cv); await fn(cv); } catch (e) { toast('That didn’t work. Try again.'); } b.disabled = false; }; }; act('#sv', touch ? keep : print); act('#pf', keep);
    paint(); Promise.all(['40px Anton', '700 40px "Barlow Condensed"', '600 40px Inter'].map((q) => document.fonts.load(q))).then(paint).catch(() => {}); const ph = photo(f); if (ph && !ph.complete) ph.addEventListener('load', paint, { once: true });
    if (coach.site()) qrLib().then(paint).catch(() => toast('The scan code didn’t load. Check your connection.'));
  };
  return { draw, pdf };
};
