/* Lifts the player out of their photo. Runs on the phone: the photo is never uploaded.
   MediaPipe (Apache 2.0) is only downloaded the first time someone adds a photo. */
(function () {
  const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', MODEL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite';
  let tool;
  function ready() {
    return tool || (tool = (async () => {
      const m = await import(LIB + '/vision_bundle.mjs'), files = await m.FilesetResolver.forVisionTasks(LIB + '/wasm');
      return m.ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
    })().catch((e) => { tool = null; throw e; }));
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  // How sure the model is that each point is a person, for one part of the picture.
  function person(seg, src, b) {
    const k = Math.min(1, 512 / Math.max(b.w, b.h)), c = canvas(b.w * k, b.h * k); c.getContext('2d').drawImage(src, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
    const r = seg.segment(c), m = r.confidenceMasks[0], a = m.getAsFloat32Array(), o = { w: m.width, h: m.height, a: new Float32Array(a.length) };
    for (let i = 0; i < a.length; i++) o.a[i] = 1 - a[i];
    r.confidenceMasks.forEach((q) => q.close()); return o;
  }
  // Keep the biggest person and drop anyone standing apart from them. Returns their box, 0 to 1.
  function biggest(m) {
    const { w, h, a } = m, id = new Int32Array(w * h), st = []; let n = 0, best = 0, top = 0, box = null;
    for (let s = 0; s < a.length; s++) {
      if (id[s] || a[s] < 0.4) continue; n++; id[s] = n; st.push(s); let c = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
      while (st.length) {
        const p = st.pop(), x = p % w, y = (p / w) | 0; c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && !id[p - 1] && a[p - 1] >= 0.4) { id[p - 1] = n; st.push(p - 1); } if (x < w - 1 && !id[p + 1] && a[p + 1] >= 0.4) { id[p + 1] = n; st.push(p + 1); }
        if (y > 0 && !id[p - w] && a[p - w] >= 0.4) { id[p - w] = n; st.push(p - w); } if (y < h - 1 && !id[p + w] && a[p + w] >= 0.4) { id[p + w] = n; st.push(p + w); }
      }
      if (c > top) { top = c; best = n; box = [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h]; }
    }
    for (let i = 0; i < a.length; i++) if (id[i] && id[i] !== best) a[i] = 0;
    return { box, part: top / a.length };
  }
  function blur(a, w, h, r) {
    const t = new Float32Array(a.length), o = new Float32Array(a.length);
    for (let y = 0; y < h; y++) { let s = 0, n = 0; const q = y * w; for (let x = 0; x < Math.min(r, w); x++) { s += a[q + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += a[q + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[q + x - r - 1]; n--; } t[q + x] = s / n; } }
    for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y < Math.min(r, h); y++) { s += t[y * w + x]; n++; } for (let y = 0; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } o[y * w + x] = s / n; } }
    return o;
  }
  // The model sees a small picture, so its outline is soft. This pulls the outline onto the real edges in the photo.
  function edges(px, w, h, m) {
    const n = w * h, g = new Float32Array(n), p = new Float32Array(n), r = Math.max(3, Math.round(Math.max(w, h) / 110));
    for (let i = 0; i < n; i++) g[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
    for (let y = 0; y < h; y++) { const v = Math.max(0, Math.min(m.h - 1, ((y + 0.5) * m.h) / h - 0.5)), y0 = v | 0, y1 = Math.min(m.h - 1, y0 + 1), fy = v - y0; for (let x = 0; x < w; x++) { const u = Math.max(0, Math.min(m.w - 1, ((x + 0.5) * m.w) / w - 0.5)), x0 = u | 0, x1 = Math.min(m.w - 1, x0 + 1), fx = u - x0; p[y * w + x] = (m.a[y0 * m.w + x0] * (1 - fx) + m.a[y0 * m.w + x1] * fx) * (1 - fy) + (m.a[y1 * m.w + x0] * (1 - fx) + m.a[y1 * m.w + x1] * fx) * fy; } }
    const gg = new Float32Array(n), gp = new Float32Array(n); for (let i = 0; i < n; i++) { gg[i] = g[i] * g[i]; gp[i] = g[i] * p[i]; }
    const mg = blur(g, w, h, r), mp = blur(p, w, h, r), vg = blur(gg, w, h, r), cv = blur(gp, w, h, r);
    for (let i = 0; i < n; i++) { const a = (cv[i] - mg[i] * mp[i]) / (vg[i] - mg[i] * mg[i] + 0.0006); vg[i] = a; cv[i] = mp[i] - a * mg[i]; }
    const A = blur(vg, w, h, r), B = blur(cv, w, h, r);
    for (let i = 0; i < n; i++) { const q = Math.max(0, Math.min(1, (A[i] * g[i] + B[i] - 0.35) / 0.5)); px[i * 4 + 3] = Math.round(px[i * 4 + 3] * q * q * (3 - 2 * q)); }
  }
  // Safari can't write webp, so a png that comes out too heavy is made smaller instead.
  function pack(c) { let u = c.toDataURL('image/webp', 0.9); for (let i = 0; i < 4 && u.length > 1.5e6; i++) { const s = canvas(c.width * 0.8, c.height * 0.8); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); c = s; u = c.toDataURL('image/webp', 0.9); } return u; }
  // Gives back the player as a see-through picture, or null when there is nobody clear in the photo.
  async function cut(img) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, seg = await ready();
    const one = biggest(person(seg, img, { x: 0, y: 0, w: W, h: H })); if (!one.box || one.part < 0.015) return null;
    // A second, closer look at just the player gives a much finer outline.
    const [x0, y0, x1, y1] = one.box, pw = (x1 - x0) * 0.08 + 0.01, ph = (y1 - y0) * 0.06 + 0.01, x = Math.max(0, x0 - pw) * W, y = Math.max(0, y0 - ph) * H, b = { x, y, w: Math.min(1, x1 + pw) * W - x, h: Math.min(1, y1 + ph) * H - y };
    const m = person(seg, img, b), two = biggest(m); if (!two.box) return null;
    const k = Math.min(1, 1100 / Math.max(b.w, b.h)), c = canvas(b.w * k, b.h * k), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height); edges(d.data, c.width, c.height, m); g.putImageData(d, 0, 0);
    let l = c.width, t = c.height, r = 0, q = 0; for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (d.data[(j * c.width + i) * 4 + 3] > 40) { if (i < l) l = i; if (i > r) r = i; if (j < t) t = j; if (j > q) q = j; }
    if (r <= l || q <= t) return null; const o = canvas(r - l + 1, q - t + 1); o.getContext('2d').drawImage(c, -l, -t); return pack(o);
  }
  // A picture that is already cut out is left alone.
  function clear(img) { const c = canvas(40, 40), g = c.getContext('2d'); g.drawImage(img, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 20) n++; return n > 80; }
  window.Cutout = { cut, clear };
})();
