/* Everything drawn into the video: the marker, the intro, the outro and the watermark.
   Intro and outro are laid out on a 1920 x 1080 page and scaled to fit any canvas. */
(function () {
  const { clamp, step } = Engine;
  const INTRO = 7.6, OUTRO = 6.5, SPOTS = 3;
  const out = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 4);
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const mark = new Image(); mark.src = 'mark.png';

  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const blend = (c, to, k) => '#' + rgb(c).map((v, i) => Math.round(v + (to[i] - v) * k).toString(16).padStart(2, '0')).join('');
  // The player's color, lightened only as far as it needs to read on black.
  function tint(c) { let k = 0, r = c; while (lum(r) < 0.3 && k < 0.9) { k += 0.06; r = blend(c, [255, 255, 255], k); } return r; }

  /* ---------- marker ---------- */
  // gap: 0 sits on the head, 1 floats well above it.
  function marker(ctx, W, H, pos, style, h, gap) {
    if (!pos) return;
    const x = pos.x * W, y = pos.y * H, ph = h * H, z = style.size / 100, pop = 1 + 0.35 * (1 - out(pos.age / 0.45));
    ctx.save();
    ctx.globalAlpha = pos.a;
    const feet = y + ph * 0.5, rx = Math.max(ph * 0.62, H * 0.022) * z, ry = rx * 0.36;
    if (style.kind === 'spotlight') {
      ctx.save();
      const dim = ctx.createRadialGradient(x, y, rx * 1.1, x, y, rx * 5);
      dim.addColorStop(0, 'rgba(0,0,0,0)'); dim.addColorStop(1, 'rgba(0,0,0,.42)');
      ctx.fillStyle = dim; ctx.fillRect(0, 0, W, H);
      const beam = ctx.createLinearGradient(0, feet - ph * 6, 0, feet);
      beam.addColorStop(0, style.color + '00'); beam.addColorStop(1, style.color + '8c');
      ctx.fillStyle = beam; ctx.beginPath();
      ctx.moveTo(x - rx * 0.4, feet - ph * 6); ctx.lineTo(x + rx * 0.4, feet - ph * 6); ctx.lineTo(x + rx, feet);
      ctx.ellipse(x, feet, rx, ry, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = style.color; ctx.lineWidth = Math.max(1.5, H * 0.0028); ctx.beginPath(); ctx.ellipse(x, feet, rx, ry, 0, 0, 7); ctx.stroke();
    } else if (style.kind === 'circle') {
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(x, feet, rx * pop, ry * pop, 0, 0, 7);
      ctx.fillStyle = style.color + '3a'; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = Math.max(3, H * 0.0085) * z; ctx.stroke();
      ctx.strokeStyle = style.color; ctx.lineWidth = Math.max(2, H * 0.0055) * z; ctx.stroke();
    } else {
      const s = (Math.max(ph * 0.74, H * 0.03) / 44) * z;
      const g0 = gap == null ? (style.gap == null ? 0.45 : style.gap) : gap; ctx.translate(x, y - ph * (0.34 + 0.5 * g0) - (pop - 1) * ph); ctx.scale(s, s);
      const shape = (p) => { ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); };
      ctx.lineJoin = 'round';
      shape([[-25, -46], [0, -36], [25, -46], [0, 0]]);
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = H * 0.008; ctx.shadowOffsetY = H * 0.003;
      ctx.fillStyle = lum(style.color) > 0.75 ? '#111' : '#fff'; ctx.fill(); ctx.shadowColor = 'transparent';
      shape([[-18.5, -40], [0, -32.5], [18.5, -40], [0, -8]]);
      const g = ctx.createLinearGradient(0, -42, 0, -6); g.addColorStop(0, blend(style.color, [255, 255, 255], 0.14)); g.addColorStop(1, blend(style.color, [0, 0, 0], 0.12));
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- shared pieces ---------- */
  const AN = (s) => `400 ${s}px Anton, Impact, sans-serif`, CO = (s, w) => `${w || 700} ${s}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  function text(c, s, x, y, font, fill, o) {
    o = o || {}; c.save(); c.fillStyle = fill; c.textAlign = o.align || 'left'; c.textBaseline = 'alphabetic';
    let size = font.size; c.font = font.f(size);
    if ('letterSpacing' in c) c.letterSpacing = (o.space || 0) + 'px';
    if (o.max) { let w = c.measureText(s).width; if (w > o.max) { size = (size * o.max) / w; c.font = font.f(size); } }
    c.globalAlpha *= o.a == null ? 1 : o.a;
    c.fillText(s, x, y); c.restore(); return size;
  }
  const A = (size) => ({ size, f: AN }), C = (size) => ({ size, f: CO });
  const page = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let grain, set = {};
  function noise() { if (grain) return grain; grain = page(256, 256); const x = grain.getContext('2d'), d = x.createImageData(256, 256); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; d.data[i] = d.data[i + 1] = d.data[i + 2] = s % 256; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return grain; }
  // The backdrop is a real pitch at night in black and white: mown grass, crisp chalk, no beams, no glow.
  // The player's own footage sits far behind it. It is painted once and kept, so playing and exporting stay smooth.
  function backdrop(color, film) {
    const key = color + (film ? film.src.length + film.src.slice(-60) : ''); if (set.key === key) return set.c;
    const c = page(1920, 1080), x = c.getContext('2d'), full = (f, a, m) => { x.globalCompositeOperation = m || 'source-over'; x.globalAlpha = a; x.fillStyle = f; x.fillRect(0, 0, 1920, 1080); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
    full('#0b0b0c', 1);
    // a low camera by the corner of the center circle, tilted a little, so the lines run off the frame
    const g = grass(), h = 30, back = 14, s = Math.sin(0.62), k = Math.cos(0.62), f = 1500, zAt = (y) => { const q = (330 - y) / f; return (h * (k + q * s)) / (s - q * k) - back; };
    x.save(); x.translate(960, 540); x.rotate(-0.12); x.scale(1.16, 1.16); x.translate(-960, -540); x.imageSmoothingQuality = 'high';
    for (let y = -40; y < 1130; y++) { const z0 = zAt(y), z1 = zAt(y + 1), p = f / ((z0 + back) * k + h * s), sy = (115 - z0 - 24) * 20, sh = Math.max(1, (z0 - z1) * 20); if (sy < 0 || sy + sh > g.height) continue; x.drawImage(g, 0, sy, g.width, sh, 1330 - 46 * p, y, 92 * p, 1.7); }
    x.restore();
    full('#808080', 1, 'saturation'); full('#8c8c90', 1, 'multiply');
    if (film) {
      let a = page(320, 180); a.getContext('2d').drawImage(film, 0, 0, 320, 180);
      for (const w of [480, 960]) { const b = page(w, Math.round(w * 0.5625)), y = b.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, b.width, b.height); y.globalAlpha = 0.25; for (const [p, q] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) y.drawImage(a, p, q, b.width, b.height); a = b; }
      const m = a.getContext('2d'); m.globalCompositeOperation = 'saturation'; m.globalAlpha = 1; m.fillStyle = '#808080'; m.fillRect(0, 0, a.width, a.height); x.globalAlpha = 0.16; x.drawImage(a, -40, -22, 2000, 1125); x.globalAlpha = 1;
    }
    full(blend(color, [255, 255, 255], 0.1), 0.1, 'color');
    // it falls away evenly to black behind the words
    let v = x.createLinearGradient(0, 0, 0, 1080); v.addColorStop(0, 'rgba(6,6,7,.84)'); v.addColorStop(0.5, 'rgba(6,6,7,.5)'); v.addColorStop(1, 'rgba(6,6,7,.42)'); full(v, 1);
    v = x.createLinearGradient(0, 0, 1920, 0); v.addColorStop(0, 'rgba(6,6,7,.6)'); v.addColorStop(0.55, 'rgba(6,6,7,.12)'); v.addColorStop(1, 'rgba(6,6,7,.4)'); full(v, 1);
    x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.07; x.fillStyle = x.createPattern(noise(), 'repeat'); x.fillRect(0, 0, 1920, 1080);
    set = { key, c }; return c;
  }
  function ground(c, t, col, info, film) {
    const z = 1.03 + t * 0.006, b = backdrop(info.color, film && film.naturalWidth ? film : null); c.imageSmoothingQuality = 'high'; c.drawImage(b, 960 - 960 * z - t * 3, 540 - 540 * z, 1920 * z, 1080 * z);
  }
  function poly(c, pts, fill) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = fill; c.fill(); }
  // Diagonal slab crossing the whole frame. k runs 0 to 1.
  function slash(c, k, col) {
    if (k <= 0 || k >= 1) return;
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, x = -3200 + e * 5520;
    const g = c.createLinearGradient(x, 0, x + 2800, 0); g.addColorStop(0, blend(col, [0, 0, 0], 0.55)); g.addColorStop(0.75, col); g.addColorStop(1, blend(col, [255, 255, 255], 0.18)); poly(c, [[x + 360, 0], [x + 2800, 0], [x + 2440, 1080], [x, 1080]], g);
    poly(c, [[x + 2830, 0], [x + 2848, 0], [x + 2488, 1080], [x + 2470, 1080]], '#f5f5f2');
  }
  function logo(c, t, col, tag) {
    const k = out(seg(t, 0, 0.9)), s = 1.16 - 0.16 * k, w = 640, h = (w * 202) / 643;
    c.save(); c.globalAlpha = seg(t, 0.05, 0.5); c.translate(960, 480); c.scale(s, s);
    if (mark.complete && mark.naturalWidth) c.drawImage(mark, -w / 2, -h / 2, w, h);
    c.restore();
    const r = seg(t, 0.5, 1.2), rw = 250 * out(r);
    c.fillStyle = col; c.globalAlpha = 0.8; c.fillRect(960 - 330 - rw, 664, rw, 2); c.fillRect(960 + 330, 664, rw, 2); c.globalAlpha = 1;
    text(c, tag, 960, 676, C(38), col, { align: 'center', space: 13, a: r });
  }
  // A pane of black glass: smoked body, light caught along the top, a hint of the player's color underneath.
  function box(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function glass(c, x, y, w, h, r, col) {
    c.save(); box(c, x, y, w, h, r); c.fillStyle = 'rgba(4,4,5,.72)'; c.fill(); c.save(); c.clip();
    let g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.15)'); g.addColorStop(0.46, 'rgba(255,255,255,.045)'); g.addColorStop(0.47, 'rgba(255,255,255,.015)'); g.addColorStop(1, 'rgba(255,255,255,.05)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    g = c.createRadialGradient(x + w / 2, y + h * 1.25, 0, x + w / 2, y + h * 1.25, w * 0.62); g.addColorStop(0, col + '1a'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore();
    g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.35, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,.16)'); box(c, x + 1, y + 1, w - 2, h - 2, r - 1); c.strokeStyle = g; c.lineWidth = 2; c.stroke(); c.restore();
  }
  // Raised off the floor, a cutout would show a hard cut along the bottom, so that edge melts away instead.
  let stage, mist = {}; function haze(p) { if (mist.p === p) return mist.c; const k = 48 / Math.max(p.naturalWidth, p.naturalHeight), a = page(Math.max(2, Math.round(p.naturalWidth * k)), Math.max(2, Math.round(p.naturalHeight * k))), b = page(a.width * 6, a.height * 6); a.getContext('2d').drawImage(p, 0, 0, a.width, a.height); const x = b.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, b.width, b.height); mist = { p, c: b }; return b; }
  let soft = {}; function feather(p) { if (soft.p === p) return soft.c; const c = page(p.naturalWidth, p.naturalHeight), x = c.getContext('2d'), h = c.height; x.drawImage(p, 0, 0); const row = x.getImageData(0, h - 2, c.width, 1).data; let n = 0; for (let i = 3; i < row.length; i += 4) if (row[i] > 60) n++; if (n < c.width * 0.3) { soft = { p, c }; return c; }   // standing on their own feet, nothing to hide
    x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, h * 0.78, 0, h); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, c.width, h); soft = { p, c }; return c; }
  function photoPanel(c, t, info, side, photo) {
    const k = out(seg(t, 0, 0.7)), dx = (1 - k) * (side === 'l' ? -1000 : 1000), L = side === 'l';
    const P = L ? [[0, 0], [700, 0], [440, 1080], [0, 1080]] : [[1480, 0], [1920, 0], [1920, 1080], [1220, 1080]];
    c.save(); c.translate(dx, 0);
    const hue = blend(info.color, [255, 255, 255], 0.12); poly(c, P, 'rgba(6,6,7,.6)');
    c.save(); c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.clip();
    const cx = L ? 285 : 1590, size = clamp((info.pz || 100) / 100, 0.6, 4), side1 = clamp(info.px || 0, -100, 100) / 100, lift = clamp(info.py || 0, -100, 100) / 100;
    // satin metal in the player's color: flat planes and one clean edge, no glow
    const satin = c.createLinearGradient(L ? 0 : 1920, 0, L ? 620 : 1300, 1080); satin.addColorStop(0, blend(hue, [14, 14, 15], 0.5)); satin.addColorStop(0.55, blend(hue, [12, 12, 13], 0.72)); satin.addColorStop(1, blend(hue, [9, 9, 10], 0.88)); c.fillStyle = satin; c.fillRect(L ? 0 : 1220, 0, 700, 1080);
    poly(c, L ? [[0, 0], [430, 0], [170, 1080], [0, 1080]] : [[1690, 0], [1920, 0], [1920, 1080], [1430, 1080]], 'rgba(0,0,0,.2)');
    const has = photo && photo.naturalWidth, z = 1.04 - 0.04 * out(seg(t, 0, 3)), x0 = L ? 0 : 1220;
    if (has && info.cut) {
      // the player is drawn after the divider, below, so nothing is cut off by it
    } else if (has) {
      // background kept: the whole photo, over a dim, soft copy of itself
      const pw = photo.naturalWidth, ph = photo.naturalHeight, b = haze(photo), bf = Math.max(740 / b.width, 1080 / b.height); c.imageSmoothingQuality = 'high'; c.drawImage(b, x0 + 350 - (b.width * bf) / 2, 540 - (b.height * bf) / 2, b.width * bf, b.height * bf); c.fillStyle = 'rgba(5,5,6,.55)'; c.fillRect(x0 - 40, 0, 780, 1080);
      const a = pw / ph, h = Math.min(960, 540 / (a + 0.1204)) * size * z, w = h * a, mx = (L ? 24 + (h / size / z) * a / 2 : 1896 - (h / size / z) * a / 2) + side1 * 320, my = 540 - lift * 400;
      c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 50; box(c, mx - w / 2, my - h / 2, w, h, 18); c.fillStyle = '#000'; c.fill(); c.restore();
      c.save(); box(c, mx - w / 2, my - h / 2, w, h, 18); c.clip(); c.drawImage(photo, mx - w / 2, my - h / 2, w, h); c.restore(); box(c, mx - w / 2, my - h / 2, w, h, 18); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.stroke();
    } else {
      text(c, ((info.first || ' ')[0] + (info.last || ' ')[0]).toUpperCase(), cx, 710, A(430), '#f5f5f2', { align: 'center', max: 470 });
    }
    c.restore();
    poly(c, L ? [[716, 0], [728, 0], [468, 1080], [456, 1080]] : [[1452, 0], [1464, 0], [1204, 1080], [1192, 1080]], '#f5f5f2');
    poly(c, L ? [[740, 0], [745, 0], [485, 1080], [480, 1080]] : [[1435, 0], [1440, 0], [1180, 1080], [1175, 1080]], tint(info.color));
    if (has && info.cut) {
      // The whole player, head to toe and hand to hand, standing in front of the divider.
      const pw = photo.naturalWidth, ph = photo.naturalHeight, f0 = Math.min(980 / ph, 740 / pw) * z, f = f0 * size, w = pw * f, h = ph * f, mx = (L ? Math.max(330, 24 + (pw * f0) / 2) : Math.min(1590, 1896 - (pw * f0) / 2)) + side1 * 320, x = mx - w / 2, top = 1080 - ph * f0 * Math.min(1, size) - lift * 400, img = top + h < 1078 ? feather(photo) : photo;
      const over = L ? x + w > 792 : x < 1128;
      const put = (k, dx) => { k.save(); k.shadowColor = 'rgba(0,0,0,.6)'; k.shadowBlur = 40; k.imageSmoothingQuality = 'high'; k.drawImage(img, x - dx, top, w, h); k.restore(); };
      if (!over) put(c, 0);
      else {   // made bigger than its side: it fades out before it reaches the words
        stage = stage || page(820, 1080); const k = stage.getContext('2d'), dx = L ? 0 : 1100; k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, 820, 1080); put(k, dx); k.globalCompositeOperation = 'destination-in';
        const g = k.createLinearGradient(L ? 690 : 130, 0, L ? 800 : 20, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(0, 0, 820, 1080); c.drawImage(stage, dx, 0);
      }
    }
    c.restore();
  }
  function stats(info) { const s = info.stats.filter((r) => r.n && r.l).slice(0, 4).map((r) => ({ n: r.n, l: r.l })); if (info.showGpa && info.gpa) { if (s.length > 3) s.length = 3; s.push({ n: info.gpa, l: 'GPA' }); } return s; }
  function count(s, k) { const m = /^(\d+)(.*)$/.exec(s); return m && k < 1 ? Math.round(+m[1] * k) + m[2] : s; }
  const up = (s) => String(s || '').toUpperCase();
  function rise(c, k, y, h, draw) { if (k <= 0) return; c.save(); c.beginPath(); c.rect(0, y - h, 1920, h * 1.12); c.clip(); c.translate(0, (1 - out(k)) * h); draw(); c.restore(); }

  // A college year means they're transferring, so the year they left high school isn't what coaches look for.
  const klass = (i) => (/^(19|20)\d\d$/.test(String(i.college || '').trim()) ? 'Transfer' : i.year ? 'Class of ' + i.year : '');

  /* ---------- intro ---------- */
  function intro(ctx, W, H, t, info, photo, film) {
    const c = ctx, col = tint(info.color); c.save(); c.scale(W / 1920, H / 1080);
    ground(c, t, col, info, film);
    if (t < 2) logo(c, t, col, 'ALL STAR REELZ');
    else if (t < 6.3) {
      const u = t - 2, x = 810, R = 1010;
      photoPanel(c, u, info, 'l', photo);
      text(c, up(info.position), x, 214, C(44), col, { space: 5, a: seg(u, 0.3, 0.6), max: 820 });
      rise(c, seg(u, 0.35, 0.95), 396, 190, () => text(c, up(info.first), x, 388, A(170), '#f5f5f2', { max: R }));
      rise(c, seg(u, 0.48, 1.08), 590, 190, () => text(c, up(info.last), x, 580, A(170), col, { max: R }));
      c.fillStyle = col; c.fillRect(x, 628, R * out(seg(u, 0.7, 1.3)), 5);
      const a = out(seg(u, 0.95, 1.4));
      text(c, info.team || '', x, 708 + 18 * (1 - a), C(56), '#f5f5f2', { a, max: 680 });
      text(c, klass(info), x + R, 708 + 18 * (1 - a), C(46), '#b9b6ad', { a, align: 'right' });
      const st = stats(info), n = st.length, gw = 20, tw = n ? (R - gw * (Math.max(n, 3) - 1)) / Math.max(n, 3) : 0;
      st.forEach((s, i) => {
        const k = out(seg(u, 1.2 + i * 0.09, 1.65 + i * 0.09)), sx = x + i * (tw + gw), sy = 772 + 26 * (1 - k);
        c.globalAlpha = k; glass(c, sx, sy, tw, 178, 26, col); c.globalAlpha = 1;
        text(c, count(up(s.n), out(seg(u, 1.3, 2.3))), sx + tw / 2, sy + 104, A(86), '#f5f5f2', { align: 'center', max: tw - 24, a: k });
        text(c, up(s.l), sx + tw / 2, sy + 152, C(32), '#b9b6ad', { align: 'center', max: tw - 24, space: 2, a: k });
      });
    } else {
      const u = t - 6.3, k = out(seg(u, 0.1, 0.7)), z = 1.07 - 0.07 * k;
      c.save(); c.translate(960, 540); c.scale(z, z); c.translate(-960, -540);
      text(c, 'ALL STAR REELZ PRESENTS', 960, 384, C(44), col, { align: 'center', space: 11, a: k });
      text(c, 'HIGHLIGHT REEL', 960, 632, A(236), '#f5f5f2', { align: 'center', a: k, max: 1500 });
      text(c, [info.first + ' ' + info.last, info.team, klass(info)].filter(Boolean).join('   |   '), 960, 734, C(46), '#b9b6ad', { align: 'center', a: k, max: 1400 });
      c.restore();
    }
    if (t >= 2) bug(c, 1920, 1080, seg(t, 2.5, 2.9));
    slash(c, seg(t, 1.5, 2.45), info.color); slash(c, seg(t, 5.8, 6.75), info.color);
    const f = seg(t, 7.35, 7.6); if (f) { c.globalAlpha = f; c.fillStyle = '#000'; c.fillRect(0, 0, 1920, 1080); }
    c.restore();
  }

  /* ---------- outro ---------- */
  function outro(ctx, W, H, t, info, photo, film) {
    const c = ctx, col = tint(info.color); c.save(); c.scale(W / 1920, H / 1080);
    ground(c, t, col, info, film);
    if (t < 4.2) {
      const x = 130, R = 960;
      photoPanel(c, t, info, 'r', photo);
      text(c, up(info.position), x, 214, C(42), col, { space: 5, a: seg(t, 0.2, 0.6), max: R });
      rise(c, seg(t, 0.25, 0.85), 376, 160, () => text(c, up(info.first + ' ' + info.last), x, 366, A(142), '#f5f5f2', { max: R }));
      c.fillStyle = col; c.fillRect(x, 418, R * out(seg(t, 0.5, 1.1)), 5);
      const a = out(seg(t, 0.7, 1.2));
      text(c, [info.team, klass(info)].filter(Boolean).join('   |   '), x, 496, C(50), '#f5f5f2', { a, max: R });
      if (info.coach || info.contact) {
        const b = out(seg(t, 0.95, 1.45));
        text(c, 'COACH CONTACT', x, 664, C(36), col, { space: 5, a: b });
        text(c, info.coach || '', x, 744, C(70), '#f5f5f2', { a: b, max: R });
        text(c, info.contact || '', x, 814, C(52, 600), '#d8d5cc', { a: b, max: R });
      }
      text(c, 'Film by All Star Reelz', x, 984, C(34, 600), '#9d9a91', { a: seg(t, 1.3, 1.8) });
    } else logo(c, t - 4.2, col, 'ALL STAR REELZ');
    if (t < 4.2) bug(c, 1920, 1080, 1);
    slash(c, seg(t, 3.75, 4.65), info.color);
    const f = Math.max(1 - seg(t, 0, 0.25), seg(t, 6.1, 6.5)); if (f) { c.globalAlpha = f; c.fillStyle = '#000'; c.fillRect(0, 0, 1920, 1080); }
    c.restore();
  }

  // The small logo in the top right corner, on the whole video.
  function bug(c, W, H, a) { if (!mark.naturalWidth || !a) return; const k = W / 1920; c.save(); c.globalAlpha = 0.92 * a; c.imageSmoothingQuality = 'high'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14 * k; c.drawImage(mark, 1690 * k, H - (1080 - 64) * k > 0 ? 64 * k : 0, 158 * k, 50 * k); c.restore(); }

  /* ---------- where I play: a floodlit pitch with the player's positions lit up ---------- */
  // Every spot: [what the badge says, the position's name, meters left or right of the middle, meters up from their own goal]
  const FORMS = (() => {
    const N = { GK: 'Goalkeeper', CB: 'Center back', LB: 'Left back', RB: 'Right back', LWB: 'Left wing back', RWB: 'Right wing back', CDM: 'Defensive midfielder', CM: 'Central midfielder', CAM: 'Attacking midfielder', LM: 'Left midfielder', RM: 'Right midfielder', LW: 'Left winger', RW: 'Right winger', ST: 'Striker' };
    const B4 = 'LB:LB:-25:28 LCB:CB:-9:21 RCB:CB:9:21 RB:RB:25:28', B3 = 'LCB:CB:-15:23 CB:CB:0:20 RCB:CB:15:23', W = 'LW:LW:-24:79 ST:ST:0:89 RW:RW:24:79', S2 = 'LST:ST:-8:86 RST:ST:8:86', M4 = 'LWB:LWB:-27:51 LCM:CM:-9:47 RCM:CM:9:47 RWB:RWB:27:51';
    const all = { '4-3-3': `${B4} CDM:CDM:0:41 LCM:CM:-13:54 RCM:CM:13:54 ${W}`, '4-4-2': `${B4} LM:LM:-25:56 LCM:CM:-9:50 RCM:CM:9:50 RM:RM:25:56 ${S2}`, '4-2-3-1': `${B4} LDM:CDM:-9:43 RDM:CDM:9:43 LW:LW:-24:70 CAM:CAM:0:67 RW:RW:24:70 ST:ST:0:89`, '4-5-1': `${B4} LM:LM:-27:60 LCM:CM:-13:53 CDM:CDM:0:43 RCM:CM:13:53 RM:RM:27:60 ST:ST:0:86`, '4-1-4-1': `${B4} CDM:CDM:0:39 LM:LM:-27:62 LCM:CM:-10:57 RCM:CM:10:57 RM:RM:27:62 ST:ST:0:87`, '3-5-2': `${B3} LWB:LWB:-28:52 LCM:CM:-13:55 CDM:CDM:0:43 RCM:CM:13:55 RWB:RWB:28:52 ${S2}`, '3-4-3': `${B3} ${M4} ${W}`, '3-4-2-1': `${B3} ${M4} LAM:CAM:-11:69 RAM:CAM:11:69 ST:ST:0:89`, '5-3-2': `LWB:LWB:-28:33 ${B3} RWB:RWB:28:33 LCM:CM:-14:56 CDM:CDM:0:47 RCM:CM:14:56 ${S2}` };
    const o = {}; for (const k in all) o[k] = ('GK:GK:0:6 ' + all[k]).split(' ').map((q) => { const [id, tag, x, z] = q.split(':'); return { id, tag, name: N[tag], x: +x, z: +z }; }); return o;
  })();  // A real camera: high behind the player's own goal, looking up the field. Meters in, pixels out.
  const CAM = { h: 62, z: 38, s: Math.sin(0.66), c: Math.cos(0.66), f: 1400, x: 1240, y: 500 };
  function at3(X, Z, Y) { const dy = (Y || 0) - CAM.h, dz = Z + CAM.z, d = dz * CAM.c - dy * CAM.s; return { x: CAM.x + (CAM.f * X) / d, y: CAM.y - (CAM.f * (dy * CAM.c + dz * CAM.s)) / d, k: CAM.f / d }; }
  let turf = null, field = null;
  function grass() {
    if (turf) return turf; const S = 20, W = 92 * S, H = 125 * S, X = (m) => (m + 46) * S, Y = (m) => (115 - m) * S; turf = page(W, H); const x = turf.getContext('2d');
    x.fillStyle = '#1f6132'; x.fillRect(0, 0, W, H);
    for (let i = -2; i < 22; i++) { x.fillStyle = i % 2 ? 'rgba(170,235,150,.13)' : 'rgba(0,25,10,.2)'; x.fillRect(0, Y((i + 1) * 5.25), W, 5.25 * S); }
    for (let i = -5; i < 5; i++) if (i % 2) { x.fillStyle = 'rgba(190,240,170,.05)'; x.fillRect(X(i * 8.5), 0, 8.5 * S, H); }
    // blades and wear, so it reads as grass and not as flat green
    x.globalCompositeOperation = 'overlay'; x.fillStyle = x.createPattern(noise(), 'repeat'); x.globalAlpha = 0.3; x.fillRect(0, 0, W, H); x.save(); x.scale(3.7, 9); x.globalAlpha = 0.16; x.fillRect(0, 0, W, H); x.restore(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    x.strokeStyle = 'rgba(248,252,246,.93)'; x.fillStyle = 'rgba(248,252,246,.93)'; x.lineWidth = 0.24 * S;
    const rect = (a, b, w, h) => x.strokeRect(X(a), Y(b + h), w * S, h * S), arc = (a, b, r, p, q) => { x.beginPath(); x.arc(X(a), Y(b), r * S, p, q); x.stroke(); }, dot = (a, b) => { x.beginPath(); x.arc(X(a), Y(b), 0.32 * S, 0, 7); x.fill(); };
    rect(-34, 0, 68, 105); x.beginPath(); x.moveTo(X(-34), Y(52.5)); x.lineTo(X(34), Y(52.5)); x.stroke(); arc(0, 52.5, 9.15, 0, 7); dot(0, 52.5);
    rect(-20.16, 0, 40.32, 16.5); rect(-9.16, 0, 18.32, 5.5); dot(0, 11); rect(-20.16, 88.5, 40.32, 16.5); rect(-9.16, 99.5, 18.32, 5.5); dot(0, 94);
    const D = Math.acos(5.5 / 9.15); arc(0, 11, 9.15, -Math.PI / 2 - D, -Math.PI / 2 + D); arc(0, 94, 9.15, Math.PI / 2 - D, Math.PI / 2 + D);
    arc(-34, 0, 1, -Math.PI / 2, 0); arc(34, 0, 1, Math.PI, Math.PI * 1.5); arc(-34, 105, 1, 0, Math.PI / 2); arc(34, 105, 1, Math.PI / 2, Math.PI);
    return turf;
  }
  function goal(x, Z, back) {
    const P = (a, y, b) => at3(a, Z + b * back, y), line = (a, b) => { x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); }; x.save(); x.lineCap = x.lineJoin = 'round';
    x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 1; x.beginPath();
    for (let i = 0; i <= 12; i++) { const a = -3.66 + i * 0.61; line(P(a, 2.44, 0), P(a, 2.2, 0.9)); line(P(a, 2.2, 0.9), P(a, 0, 2.2)); }
    for (let i = 0; i <= 5; i++) { const y = 2.2 * (1 - i / 5), b = 0.9 + 1.3 * (i / 5); line(P(-3.66, y, b), P(3.66, y, b)); line(P(-3.66, y, b), P(-3.66, y, 0)); line(P(3.66, y, b), P(3.66, y, 0)); } x.stroke();
    x.strokeStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 6; x.lineWidth = Math.max(2.5, P(0, 0, 0).k * 0.2); x.beginPath(); const a = P(-3.66, 0, 0), b = P(-3.66, 2.44, 0), c = P(3.66, 2.44, 0), d = P(3.66, 0, 0); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.lineTo(c.x, c.y); x.lineTo(d.x, d.y); x.stroke(); x.restore();
  }
  // Painted once and kept: the pitch in true perspective, the stand behind it, the light falling on it.
  function stadium(color) {
    if (field && field.color === color) return field.c; const c = page(1920, 1080), x = c.getContext('2d'), g = grass(), hue = blend(color, [255, 255, 255], 0.12); x.fillStyle = '#050607'; x.fillRect(0, 0, 1920, 1080);
    const zAt = (y) => { const s = (CAM.y - y) / CAM.f; return (CAM.h * (CAM.c + s * CAM.s)) / (CAM.s - s * CAM.c) - CAM.z; }, top = Math.ceil(at3(0, 113).y); x.imageSmoothingQuality = 'high';
    for (let y = top; y < 1080; y++) { const z0 = zAt(y), z1 = zAt(y + 1), p = at3(0, z0), sy = (115 - z0) * 20, sh = Math.max(1, (z0 - z1) * 20); if (sy + sh > g.height) break; x.drawImage(g, 4, sy, 40, sh, 0, y, 1920, 1.6); x.drawImage(g, 0, sy, g.width, sh, CAM.x - 46 * p.k, y, 92 * p.k, 1.6); }
    // boards and stand past the far goal
    let q = x.createLinearGradient(0, 0, 0, top); q.addColorStop(0, '#020203'); q.addColorStop(1, '#101216'); x.fillStyle = q; x.fillRect(0, 0, 1920, top + 1);
    for (let i = 0; i < 900; i++) { const r = (n) => { const v = Math.sin((i + 1) * n) * 43758.5453; return v - Math.floor(v); }; x.fillStyle = `rgba(255,255,255,${0.02 + 0.07 * r(3.1)})`; x.fillRect(r(12.9) * 1920, r(78.2) * (top - 26), 3, 3); }
    x.fillStyle = '#0a0b0d'; x.fillRect(0, top - 24, 1920, 24); q = x.createLinearGradient(500, 0, 1920, 0); q.addColorStop(0, hue + '00'); q.addColorStop(0.5, hue); q.addColorStop(1, hue + '30'); x.fillStyle = q; x.fillRect(0, top - 20, 1920, 5);
    goal(x, 105, 1); goal(x, 0, -1);
    x.globalCompositeOperation = 'multiply'; q = x.createRadialGradient(CAM.x, 520, 160, CAM.x, 560, 1050); q.addColorStop(0, '#ffffff'); q.addColorStop(0.5, '#a9b3ad'); q.addColorStop(1, '#141a18'); x.fillStyle = q; x.fillRect(0, 0, 1920, 1080);
    x.globalCompositeOperation = 'screen';
    for (const [px, k] of [[820, 0.3], [1660, 0.3]]) { q = x.createRadialGradient(px, 10, 0, px, 10, 620); q.addColorStop(0, `rgba(235,244,255,${k})`); q.addColorStop(0.2, `rgba(220,235,255,${k * 0.3})`); q.addColorStop(1, 'rgba(220,235,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 1920, 1080); for (let i = 0; i < 10; i++) { const lx = px - 56 + (i % 5) * 28, ly = 20 + (i > 4 ? 24 : 0), b = x.createRadialGradient(lx, ly, 0, lx, ly, 15); b.addColorStop(0, '#fff'); b.addColorStop(0.35, 'rgba(255,255,255,.8)'); b.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = b; x.fillRect(lx - 15, ly - 15, 30, 30); } }
    x.globalCompositeOperation = 'source-over'; field = { color, c }; return c;
  }
  const formOf = (info) => FORMS[info.form] || FORMS['4-3-3'];
  // The spots they picked, in the order they picked them. n = which of their positions it is, so both center backs count as one.
  function spotsOf(info) { if (!info.showSpots) return []; const names = [], l = (info.spots || []).map((id) => formOf(info).find((q) => q.id === id)).filter(Boolean); l.forEach((q) => { if (!names.includes(q.name)) names.push(q.name); }); return l.map((q) => ({ ...q, n: names.indexOf(q.name) })).filter((q) => q.n < 3); }
  function spots(ctx, W, H, t, info) {
    const c = ctx, col = tint(info.color), list = spotsOf(info), z = 1.05 - 0.05 * out(seg(t, 0, 2.6)); c.save(); c.scale(W / 1920, H / 1080); c.imageSmoothingQuality = 'high';
    c.save(); c.translate(CAM.x, 540); c.scale(z, z); c.translate(-CAM.x, -540); c.drawImage(stadium(info.color), 0, 0);
    // the rest of the team, small and quiet, so the formation reads
    formOf(info).forEach((s) => { if (list.some((q) => q.id === s.id)) return; const p = at3(s.x, s.z), r = Math.max(p.k, 12) * 1.3; c.globalAlpha = 0.72 * seg(t, 0.15, 0.55); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(p.x, p.y + r * 0.9, r * 0.95, r * 0.4, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(8,12,10,.82)'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); text(c, s.tag, p.x, p.y + r * 0.34, A(r * 0.9), '#fff', { align: 'center', a: 0.85 * seg(t, 0.15, 0.55), max: r * 1.5 }); }); c.globalAlpha = 1;
    list.slice().sort((a, b) => b.z - a.z).forEach((s) => {   // far ones first, so near ones sit in front
      const i = s.n, u = t - 0.45 - i * 0.32; if (u <= 0) return; const p = at3(s.x, s.z), k = out(seg(u, 0, 0.5)), m = Math.max(p.k, 13.5), r = m * (i ? 2.7 : 3.2), lift = m * 5.2, by = p.y - lift * k, br = m * (i ? 2.15 : 2.5);
      c.save(); c.globalCompositeOperation = 'screen'; let g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.6); g.addColorStop(0, col + 'c0'); g.addColorStop(1, col + '00'); c.globalAlpha = k; c.save(); c.translate(p.x, p.y); c.scale(1, 0.62); c.translate(-p.x, -p.y); c.fillStyle = g; c.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6); c.restore();
      g = c.createLinearGradient(0, p.y - 420, 0, p.y); g.addColorStop(0, col + '00'); g.addColorStop(1, col + '66'); c.fillStyle = g; c.beginPath(); c.moveTo(p.x - r * 0.7, p.y - 420); c.lineTo(p.x + r * 0.7, p.y - 420); c.lineTo(p.x + r, p.y); c.ellipse(p.x, p.y, r, r * 0.62, 0, 0, Math.PI); c.closePath(); c.fill(); c.restore();
      c.strokeStyle = col; c.lineWidth = 5; c.globalAlpha = k; c.beginPath(); c.ellipse(p.x, p.y, r * k, r * 0.62 * k, 0, 0, 7); c.stroke();
      const w = (u % 1.3) / 1.3; c.globalAlpha = 0.55 * (1 - w) * k; c.lineWidth = 3; c.beginPath(); c.ellipse(p.x, p.y, r * (1 + w * 0.9), r * 0.62 * (1 + w * 0.9), 0, 0, 7); c.stroke(); c.globalAlpha = k;
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, by + br); c.stroke();
      c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 24; c.shadowOffsetY = 8; c.fillStyle = i ? '#0b0b0d' : col; c.beginPath(); c.arc(p.x, by, br * k, 0, 7); c.fill(); c.restore(); c.strokeStyle = i ? col : '#f5f5f2'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, by, br * k, 0, 7); c.stroke();
      text(c, s.tag, p.x, by + br * 0.36, A(br * 0.98), i ? '#f5f5f2' : '#0b0b0d', { align: 'center', a: seg(u, 0.2, 0.45), max: br * 1.5 }); c.globalAlpha = 1;
    });
    c.restore();
    // the slab, in the player's color, same angle as the title slide
    const kx = (1 - out(seg(t, 0, 0.6))) * -1000, ink = lum(info.color) > 0.3 ? '#0b0b0d' : '#f5f5f2'; c.save(); c.translate(kx, 0);
    const g = c.createLinearGradient(0, 0, 640, 1080); g.addColorStop(0, blend(info.color, [255, 255, 255], 0.1)); g.addColorStop(1, blend(info.color, [0, 0, 0], 0.22)); c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 60; poly(c, [[-40, 0], [700, 0], [440, 1080], [-40, 1080]], g); c.restore();
    poly(c, [[300, 0], [430, 0], [170, 1080], [40, 1080]], 'rgba(255,255,255,.07)'); poly(c, [[716, 0], [728, 0], [468, 1080], [456, 1080]], '#f5f5f2'); poly(c, [[740, 0], [745, 0], [485, 1080], [480, 1080]], col);
    text(c, 'WHERE I PLAY', 90, 214, C(44), ink, { space: 5, a: 0.8 * seg(t, 0.3, 0.6), max: 480 });
    rise(c, seg(t, 0.35, 0.85), 350, 130, () => text(c, up(info.first), 90, 340, A(116), ink, { max: 500 })); rise(c, seg(t, 0.45, 0.95), 480, 130, () => text(c, up(info.last), 90, 470, A(116), ink, { max: 480 }));
    c.fillStyle = ink; c.fillRect(90, 516, 420 * out(seg(t, 0.6, 1.1)), 5);
    text(c, `${FORMS[info.form] ? info.form : '4-3-3'} FORMATION`, 90, 1004, C(36), ink, { space: 3, a: 0.72 * seg(t, 0.9, 1.3), max: 330 });
    [...new Set(list.map((q) => q.name))].forEach((s, i) => { const a = out(seg(t, 0.55 + i * 0.32, 0.95 + i * 0.32)), y = 606 + i * 92; text(c, up(s), 90 - 40 * (1 - a), y, C(i ? 50 : 60), ink, { a: a * (i ? 0.78 : 1), max: 400 - i * 22 }); });
    c.restore(); bug(c, 1920, 1080, 1);
    const f = Math.max(1 - seg(t, 0, 0.2), seg(t, SPOTS - 0.18, SPOTS)); if (f) { c.globalAlpha = f; c.fillStyle = '#000'; c.fillRect(0, 0, 1920, 1080); } c.restore();
  }

  function watermark(c, W, H) {
    c.save(); c.translate(W / 2, H / 2); c.rotate(-0.28); c.fillStyle = 'rgba(255,255,255,.2)'; c.font = AN(H * 0.1); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) c.fillText('ASR PREVIEW', q * H * 0.78 + (r % 2 ? H * 0.39 : 0), r * H * 0.31);
    c.restore();
  }
  // Fit any clip shape into the frame. Odd shapes get bars, never a stretch.
  function frame(c, W, H, v) {
    const vw = v.videoWidth, vh = v.videoHeight; if (!vw) return null;
    const f = Math.min(W / vw, H / vh), w = vw * f, h = vh * f, x = (W - w) / 2, y = (H - h) / 2;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.drawImage(v, x, y, w, h); return { x, y, w, h };
  }
  // How far into an effect we are, 0 to 1. An effect that runs to the cut stays on through it.
  function ramp(f, t, i, o, end) { const n = (f.b - f.a) / 2; i = Math.min(i, n); o = Math.min(o, n); return Math.min(step(f.a, f.a + i, t), f.b >= end - 0.05 ? 1 : 1 - step(f.b - o, f.b, t)); }
  function effects(clip, t) {
    const end = clip.out || clip.dur; let z = 1, near = 0;
    for (const f of clip.fx || []) {
      if (t < f.a || t > f.b) continue;
      if (f.k === 'near') near = Math.max(near, ramp(f, t, 0.3, 0.3, end));
      else z = Math.max(z, 1 + (f.z - 1) * (f.s === 'punch' ? ramp(f, t, 0.16, 0.3, end) : f.s === 'push' ? ramp(f, t, (f.b - f.a) * 2, 0.4, Infinity) && Math.min(step(f.a, f.b - 0.4, t), f.b >= end - 0.05 ? 1 : 1 - step(f.b - 0.4, f.b, t)) : ramp(f, t, 0.7, 0.7, end)));
    }
    return { z, near };
  }
  // The zoom follows a calmer copy of the track, so the picture glides instead of copying every step.
  function glide(track, t) { let x = 0, y = 0, w = 0; for (let i = -5; i <= 5; i++) { const q = Engine.spot(track, t + i * 0.12), k = Math.exp(-(i * i) / 9); x += q.x * k; y += q.y * k; w += k; } return { x: x / w, y: y / w }; }
  function clipFrame(c, W, H, v, clip, style, time) {
    const vw = v.videoWidth, vh = v.videoHeight; if (!vw) return;
    const t = time == null ? v.currentTime : time, e = effects(clip, t), z = clip.track ? e.z : 1, f = Math.min(W / vw, H / vh) * z, w = vw * f, h = vh * f, q = z > 1 ? glide(clip.track, t) : { x: 0.5, y: 0.5 };
    const ox = w <= W ? (W - w) / 2 : clamp(W / 2 - q.x * w, W - w, 0), oy = h <= H ? (H - h) / 2 : clamp(H / 2 - q.y * h, H - h, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; c.drawImage(v, ox, oy, w, h);
    const p = Engine.at(clip.track, t, clip.out || clip.dur, clip.in || 0); if (!p) return;
    const g = clip.gap == null ? (style.gap == null ? 0.45 : style.gap) : clip.gap;
    c.save(); c.beginPath(); c.rect(ox, oy, w, h); c.clip(); c.translate(ox, oy); marker(c, w, h, p, style, clip.track.h, g * (1 - e.near)); c.restore();
  }
  window.Graphics = { INTRO, OUTRO, SPOTS, FORMS, formOf, spots, spotsOf, bug, intro, outro, marker, watermark, frame, klass, clipFrame, tint, lum, mark };
})();
