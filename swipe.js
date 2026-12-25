/* Tap or swipe. Drag along any tab bar or switch and the highlight follows your finger.
   Swipe the page left or right to go to the next tab, step or coach. */
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), buzz = () => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(8); } catch (e) { /* not on this phone */ } };
  let d = null, hush = 0;
  /* ---- drag along a bar ---- */
  document.addEventListener('pointerdown', (e) => {
    const bar = e.target.closest && e.target.closest('#tabs, .steps, .seg'); if (!bar || e.button || (bar.id === 'tabs' && bar.offsetHeight > 120)) return; const b = [...bar.querySelectorAll('button')], i = bar.querySelector('i'); if (b.length < 2 || !i) return;
    const on = b.findIndex((n) => n.hasAttribute('aria-current') || n.getAttribute('aria-pressed') === 'true'); d = { bar, b, i, on, at: on, x: e.clientX, y: e.clientY, id: e.pointerId, was: i.style.transform, go: false };
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x;
    if (!d.go) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return; d.go = true; d.bar.classList.add('drag'); try { d.bar.setPointerCapture(d.id); } catch (x) { /* already gone */ } }
    const r = d.bar.getBoundingClientRect(), w = d.i.offsetWidth, x = Math.max(0, Math.min((d.b.length - 1) * w, e.clientX - r.left - 4 - w / 2)); d.i.style.transform = `translateX(${x}px)`;
    let k = Math.round(x / w); while (k > 0 && d.b[k].disabled) k--; if (k !== d.at) { d.at = k; buzz(); d.b.forEach((n, j) => n.classList.toggle('over', j === k)); }
  }, true);
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return; const q = d; d = null; if (!q.go) return; q.bar.classList.remove('drag'); q.b.forEach((n) => n.classList.remove('over'));
    q.i.style.transform = q.was; if (e.type === 'pointerup' && q.at !== q.on && q.at >= 0) q.b[q.at].click(); hush = e.timeStamp + 350;
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  document.addEventListener('click', (e) => { if (e.isTrusted && e.timeStamp < hush && e.target.closest('#tabs, .steps, .seg')) { e.stopPropagation(); e.preventDefault(); } }, true);
  /* ---- slide an on/off switch: the knob follows your finger, and it flips when you pass the middle ---- */
  let t = null, still1 = 0;
  document.addEventListener('pointerdown', (e) => {
    const n = e.target.closest && e.target.closest('.sw1'), i = n && n.querySelector('input[type=checkbox]'); if (!i || i.disabled || e.button || e.clientX < i.getBoundingClientRect().left - 28) return;
    t = { i, x: e.clientX, y: e.clientY, id: e.pointerId, from: i.checked ? 20 : 0, lit: i.checked, go: false };
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!t || e.pointerId !== t.id) return; const dx = e.clientX - t.x;
    if (!t.go) { if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(e.clientY - t.y)) return; t.go = true; t.i.classList.add('slide'); try { t.i.setPointerCapture(t.id); } catch (x) { /* already gone */ } }
    const k = Math.max(0, Math.min(20, t.from + dx)), lit = k > 10; t.i.style.setProperty('--k', k + 'px'); t.i.classList.toggle('lit', lit); if (lit !== t.lit) { t.lit = lit; buzz(); }
  }, true);
  const drop1 = (e) => { if (!t || e.pointerId !== t.id) return; const q = t; t = null; if (!q.go) return; q.i.classList.remove('slide', 'lit'); still1 = e.timeStamp + 350; if (e.type === 'pointerup' && q.lit !== q.i.checked && q.i.isConnected) q.i.click(); };
  document.addEventListener('pointerup', drop1, true); document.addEventListener('pointercancel', drop1, true);
  document.addEventListener('click', (e) => { if (e.isTrusted && e.timeStamp < still1 && e.target.closest('.sw1')) { e.stopPropagation(); e.preventDefault(); } }, true);
  /* ---- swipe the page ---- */
  const NO = '.sw1, input, textarea, select, canvas, video, .tv, .ctl, .tl, .lane, .scrub, .forms, .pit, .veil, .grabph, .say, .seg, .steps, #tabs, #over';
  const slides = (n) => { for (; n && n.id !== 'view' && n !== document.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true; return false; };
  // Where a swipe leads: coach to coach while writing, else step to step, else tab to tab.
  function near(way) {
    const pv = document.getElementById('pv'), fw = document.getElementById('fw'); if (pv && fw) { const b = way > 0 ? fw : pv; return b.disabled ? null : b; }
    const bar = document.querySelector('#bar .steps') || document.querySelector('.tabbed #tabs:not([hidden])'); if (!bar) return null; const b = [...bar.querySelectorAll('button')], n = b[b.findIndex((q) => q.hasAttribute('aria-current')) + way]; return b.some((q) => q.hasAttribute('aria-current')) && n && !n.disabled ? n : null;
  }
  let s = null; const page = () => document.querySelector('#view > .screen');
  addEventListener('touchstart', (e) => { s = null; const t = e.touches[0]; if (e.touches.length > 1 || t.clientX < 24 || t.clientX > innerWidth - 24 || document.querySelector('.veil') || e.target.closest(NO) || slides(e.target)) return; s = { x: t.clientX, y: t.clientY, t: e.timeStamp, go: 0, el: page() }; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!s) return; if (e.touches.length > 1) return drop(); const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (!s.go) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { s = null; return; } if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.4) return; s.go = 1; }
    s.dx = dx; if (s.el && !still.matches) { const k = near(dx < 0 ? 1 : -1) ? 0.55 : 0.16; s.el.style.transition = 'none'; s.el.style.transform = `translateX(${dx * k}px)`; s.el.style.opacity = 1 - Math.min(0.5, Math.abs(dx * k) / 420); }
  }, { passive: true });
  function drop() { const q = s; s = null; if (q && q.go && q.el) { q.el.style.transition = 'transform .28s cubic-bezier(.22,1,.36,1), opacity .2s'; q.el.style.transform = ''; q.el.style.opacity = ''; setTimeout(() => (q.el.style.transition = ''), 300); } }
  addEventListener('touchend', (e) => {
    if (!s || !s.go) { s = null; return; } const q = s, way = q.dx < 0 ? 1 : -1, fast = Math.abs(q.dx) / Math.max(1, e.timeStamp - q.t) > 0.45, b = Math.abs(q.dx) > 90 || (fast && Math.abs(q.dx) > 36) ? near(way) : null; drop(); if (!b) return;
    buzz(); const old = q.el; b.click(); let n = 0; (function slip() { const p = page(); if (p && (p !== old || b.id)) { p.style.transform = p.style.opacity = p.style.transition = ''; if (!still.matches) { p.classList.remove('enter', 'fromr', 'froml'); void p.offsetWidth; p.classList.add(way > 0 ? 'fromr' : 'froml'); setTimeout(() => p.classList.remove('fromr', 'froml'), 420); } } else if (n++ < 20) requestAnimationFrame(slip); })();
  }); addEventListener('touchcancel', drop);
})();