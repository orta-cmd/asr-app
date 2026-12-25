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
  // Drop icon noise, and join lines that only broke because the phone screen is narrow.
  function tidy(t) {
    const rows = t.split('\n').map((r) => r.replace(/(^|\s)\|(?=\s+[a-z]|['’](m|d|ll|ve)\b)/g, '$1I').replace(/[|©®™•°_~^<>{}\\]+/g, ' ').replace(/\s+/g, ' ').trim()).filter((r) => !r || (r.match(/[a-z0-9]/gi) || []).length > r.length * 0.5);
    return rows.join('\n').split(/\n{2,}/).map((b) => b.split('\n').reduce((a, r) => (!a ? r : /[,:]$/.test(a) && a.length < 32 ? a + '\n' + r : a.split('\n').pop().length > 24 ? a + ' ' + r : a + '\n' + r), '')).filter(Boolean).join('\n\n').trim();
  }
  return async function (files, progress) {
    const w = await ready(), out = [];
    for (let i = 0; i < files.length; i++) { tell = (p) => progress((i + p) / files.length); out.push(tidy((await w.recognize(await prep(files[i]))).data.text)); }
    return out.filter(Boolean).join('\n\n');
  };
})();
