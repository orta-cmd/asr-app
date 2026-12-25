/* Reads the words in a screenshot, on the device. The picture is never uploaded.
   The reader (Tesseract, free and open source) only loads the first time someone uses it. */
window.ReadShot = (function () {
  'use strict';
  let lib, worker, tell = () => {};
  const script = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(Error('offline')); }; document.head.append(s); }));
  const ready = () => worker || (worker = script().then(() => window.Tesseract.createWorker('eng', 1, { logger: (m) => { if (m.status === 'recognizing text') tell(m.progress); } })).catch((e) => { worker = null; throw e; }));
  // Grey, a good size, and always dark words on white, so dark mode screenshots read well too.
  async function prep(file) {
    const url = URL.createObjectURL(file);
    try {
      const i = new Image(); i.src = url; await i.decode();
      const k = Math.min(2.5, Math.max(0.2, 1500 / i.naturalWidth), 5200 / i.naturalHeight), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data; let sum = 0;
      for (let n = 0; n < p.length; n += 4) { p[n] = p[n + 1] = p[n + 2] = p[n] * 0.299 + p[n + 1] * 0.587 + p[n + 2] * 0.114; sum += p[n]; }
      if (sum / (p.length / 4) < 115) for (let n = 0; n < p.length; n += 4) p[n] = p[n + 1] = p[n + 2] = 255 - p[n];
      x.putImageData(d, 0, 0); return c;
    } finally { URL.revokeObjectURL(url); }
  }
  // Drop icon noise. Lines stay as they are here: coachread.js takes out the buttons and old emails first, then joins them.
  function tidy(t) {
    return t.split('\n').map((r) => r.replace(/(^|\s)\|(?=\s+[a-z]|['’](m|d|ll|ve)\b)/g, '$1I').replace(/[|©®™•°_~^{}\\]+/g, ' ').replace(/\s+/g, ' ').trim()).filter((r) => !r || (r.match(/[a-z0-9]/gi) || []).length > r.length * 0.5).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  // In a text chat the player's own bubbles sit on the right. If the page clearly has both sides, keep the left.
  function words(d, w) {
    const l = (d.paragraphs || []).filter((p) => p.text.trim()).map((p) => ({ t: p.text.trim(), a: p.bbox.x0 / w, b: p.bbox.x1 / w }));
    if (!l.length) return d.text; const mine = (p) => p.a > 0.17 && p.b > 0.86, left = l.filter((p) => p.a < 0.14 && p.b < 0.86 && /[a-z]{3}/i.test(p.t)).length, right = l.filter(mine).length;
    return right && left && !l.some((p) => p.a < 0.14 && p.b > 0.9 && p.t.length > 60) ? l.filter((p) => !mine(p)).map((p) => p.t).join('\n\n') : l.map((p) => p.t).join('\n\n');
  }
  return async function (files, progress) {
    const w = await ready(), out = [];
    for (let i = 0; i < files.length; i++) { tell = (p) => progress((i + p) / files.length); const c = await prep(files[i]); out.push(tidy(words((await w.recognize(c)).data, c.width))); }
    return out.filter(Boolean).join('\n\n');
  };
})();
