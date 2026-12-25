/* Music for the reel. Every track is CC0, so it is free to use in a paid video and inside an app. Sources are in music/CREDITS.txt.
   To add one: put the mp3 in the music folder and add a line here. Only use music you have the rights to put inside an app. */
window.MUSIC = [
  { k: 'city', name: 'City Loop', feel: 'Upbeat electronic' },
  { k: 'rush', name: 'The Rush', feel: 'Builds up' },
  { k: 'final', name: 'Final Hour', feel: 'Drum and bass' },
  { k: 'action', name: 'Action Beat', feel: 'Rock and funk' },
  { k: 'trailer', name: 'Trailer', feel: 'Big and dramatic' },
  { k: 'diamond', name: 'Black Diamond', feel: 'Fast, 143 BPM' }
];
window.Sound = (function () {
  'use strict';
  let ctx; const got = {};
  // Phones only allow sound that starts from a tap, so call this right inside the tap.
  const context = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx; };
  // Loads once, skips silence at the front, and brings every track to about the same loudness.
  const get = (k) => got[k] || (got[k] = fetch(`music/${k}.mp3`).then((r) => { if (!r.ok) throw Error('missing'); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => context().decodeAudioData(b, ok, no))).then((buf) => {
    const d = buf.getChannelData(0); let lead = 0, sum = 0, n = 0, top = 0; while (lead < d.length && Math.abs(d[lead]) < 0.01) lead++;
    for (let i = lead; i < d.length; i += 7) { sum += d[i] * d[i]; n++; const a = Math.abs(d[i]); if (a > top) top = a; }
    return { buf, lead: lead / buf.sampleRate, gain: Math.min(0.16 / Math.max(0.01, Math.sqrt(sum / Math.max(1, n))), 0.95 / Math.max(0.05, top)) };
  }).catch((e) => { delete got[k]; throw e; }));
  // One track that keeps its own place, so it carries on smoothly while the next clip loads.
  function track(k, out) {
    const c = context(), g = c.createGain(); g.connect(out || c.destination); let m = null, src = null, pos = 0, t0 = 0, want = false, dead = false;
    const on = () => { want = true; if (!m || src || dead) return; src = c.createBufferSource(); src.buffer = m.buf; src.loop = true; src.loopStart = m.lead; src.loopEnd = m.buf.duration; src.connect(g); src.start(0, m.lead + (pos % (m.buf.duration - m.lead))); t0 = c.currentTime; };
    const off = () => { want = false; if (!src) return; pos += c.currentTime - t0; src.stop(); src.disconnect(); src = null; };
    const ready = get(k).then((q) => { m = q; g.gain.value = q.gain; if (want) on(); });
    return { ready, on, off, at: (t) => { const w = want; off(); pos = t; if (w) on(); }, level: (v) => { if (m) g.gain.setTargetAtTime(m.gain * Math.max(0, Math.min(1, v)), c.currentTime, 0.04); }, kill: () => { off(); dead = true; g.disconnect(); } };
  }
  return { context, track, get };
})();