/* Turns a shaky hand path into keyframes.
   Positions are fractions of the picture (0 to 1), so they work at any size.
   Distances are measured in picture heights; `h` is the player's height in those units. */
(function () {
  const FPS = 30;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // Symmetric gaussian, so it adds no delay. Ends are mirrored through the end point.
  function smooth(a, sigma) {
    const n = a.length, r = Math.ceil(sigma * 3), out = new Float64Array(n);
    if (n < 3) return Float64Array.from(a);
    for (let i = 0; i < n; i++) {
      let t = 0, w = 0;
      for (let k = -r; k <= r; k++) {
        const j = i + k, c = Math.exp(-(k * k) / (2 * sigma * sigma));
        const v = j < 0 ? 2 * a[0] - a[Math.min(n - 1, -j)] : j >= n ? 2 * a[n - 1] - a[Math.max(0, 2 * n - 2 - j)] : a[j];
        t += v * c; w += c;
      }
      out[i] = t / w;
    }
    return out;
  }

  function simplify(x, y, a, b, eps, keep) {
    let max = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const f = (i - a) / (b - a);
      const d = Math.hypot(x[i] - x[a] - f * (x[b] - x[a]), y[i] - y[a] - f * (y[b] - y[a]));
      if (d > max) { max = d; at = i; }
    }
    if (max > eps) { simplify(x, y, a, at, eps, keep); simplify(x, y, at, b, eps, keep); }
    keep.add(a); keep.add(b);
  }

  const shake = (a) => { let s = 0; for (let i = 1; i < a.length - 1; i++) s += Math.abs(a[i - 1] - 2 * a[i] + a[i + 1]); return s / Math.max(1, a.length - 2); };

  /* samples: [{t, x, y}] in clip seconds. opt: {aspect, h, lag} */
  function process(samples, opt) {
    const aspect = opt.aspect || 16 / 9, h = opt.h || 0.06, lag = opt.lag || 0;
    const s = samples.slice().sort((p, q) => p.t - q.t).filter((p, i, l) => !i || p.t - l[i - 1].t > 1e-4);
    if (s.length < 4) return null;
    const f0 = Math.round(s[0].t * FPS), f1 = Math.max(f0 + 3, Math.round(s[s.length - 1].t * FPS)), n = f1 - f0 + 1;
    const rx = new Float64Array(n), ry = new Float64Array(n), gap = new Uint8Array(n);
    let j = 0;
    for (let i = 0; i < n; i++) {
      const t = (f0 + i) / FPS + lag;
      while (j < s.length - 2 && s[j + 1].t < t) j++;
      const a = s[j], b = s[j + 1], f = clamp((t - a.t) / (b.t - a.t), 0, 1);
      rx[i] = (a.x + (b.x - a.x) * f) * aspect; ry[i] = a.y + (b.y - a.y) * f;
      if (b.t - a.t > 0.2) gap[i] = 1;   // the phone stuttered here, so the hand was not recorded
    }
    // Calm stretches get heavy smoothing. Fast turns keep the hand's own timing.
    const sx = smooth(rx, 6), sy = smooth(ry, 6), qx = smooth(rx, 2), qy = smooth(ry, 2);
    let mix = new Float64Array(n);
    for (let i = 0; i < n; i++) mix[i] = step(0.12 * h, 0.4 * h, Math.hypot(qx[i] - sx[i], qy[i] - sy[i]));
    mix = smooth(mix, 3);
    const mx = new Float64Array(n), my = new Float64Array(n);
    for (let i = 0; i < n; i++) { const m = clamp(mix[i], 0, 1); mx[i] = sx[i] + (qx[i] - sx[i]) * m; my[i] = sy[i] + (qy[i] - sy[i]) * m; }
    const x = smooth(mx, 1.4), y = smooth(my, 1.4);

    const off = new Float64Array(n), weak = [];
    let drift = 0;
    for (let i = 0; i < n; i++) { off[i] = Math.hypot(rx[i] - x[i], ry[i] - y[i]) / h; drift = Math.max(drift, off[i]); }
    const calm = smooth(off, 2);
    // A slipped hand shows up as a jerk. Real play stays under 0.7 player heights on this measure, a slip of one body is 1.3 or more.
    const jerk = (i) => (i < 6 || i > n - 7 ? 0 : Math.hypot(qx[i + 6] - 2 * qx[i] + qx[i - 6], qy[i + 6] - 2 * qy[i] + qy[i - 6]) / h);
    for (let i = 0; i < n; i++) {
      if (calm[i] < 0.55 && jerk(i) < 1 && !gap[i]) continue;
      const last = weak[weak.length - 1];
      if (last && i - last[1] < 12) last[1] = i; else weak.push([i, i]);
    }
    const spots = weak.filter((w) => w[1] - w[0] >= 2).map((w) => [(f0 + Math.max(0, w[0] - 6)) / FPS, (f0 + Math.min(n - 1, w[1] + 6)) / FPS]);

    const keep = new Set();
    simplify(x, y, 0, n - 1, 0.03 * h, keep);
    for (let i = 0; i < n; i += 12) keep.add(i);
    const keys = [...keep].sort((a, b) => a - b).map((i) => [+((f0 + i) / FPS).toFixed(4), +(x[i] / aspect).toFixed(5), +y[i].toFixed(5)]);
    const before = shake(rx) + shake(ry), after = shake(x) + shake(y);
    return { keys, weak: spots, h, frames: n, drift, shakeCut: before > 0 ? 1 - after / before : 0 };
  }

  // Marker position at a time, from keyframes only. Fades in and out when the player enters late or leaves early.
  function at(track, t, dur, from) {
    const k = track && track.keys;
    if (!k || !k.length) return null;
    const first = k[0][0], last = k[k.length - 1][0];
    let a = 1;
    if (first - (from || 0) > 0.2) a = step(first, first + 0.25, t);
    if (dur && dur - last > 0.3) a = Math.min(a, 1 - step(last - 0.15, last + 0.1, t));
    if (a <= 0) return null;
    const q = spot(track, t);
    return { x: q.x, y: q.y, a, age: t - Math.max(first, from || 0) };
  }
  // Where the player is, with no fading. Holds still before the first key and after the last.
  function spot(track, t) {
    const k = track.keys, first = k[0][0], last = k[k.length - 1][0], c = clamp(t, first, last);
    let lo = 0, hi = k.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (k[m][0] <= c) lo = m; else hi = m; }
    const p1 = k[lo], p2 = k[hi], p0 = k[Math.max(0, lo - 1)], p3 = k[Math.min(k.length - 1, hi + 1)];
    const d = p2[0] - p1[0] || 1, u = (c - p1[0]) / d, u2 = u * u, u3 = u2 * u;
    const ev = (i) => {
      const m1 = p2[0] > p0[0] ? ((p2[i] - p0[i]) / (p2[0] - p0[0])) * d : 0, m2 = p3[0] > p1[0] ? ((p3[i] - p1[i]) / (p3[0] - p1[0])) * d : 0;
      return (2 * u3 - 3 * u2 + 1) * p1[i] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * p2[i] + (u3 - u2) * m2;
    };
    return { x: ev(1), y: ev(2) };
  }

  window.Engine = { FPS, process, at, spot, clamp, step };
})();
