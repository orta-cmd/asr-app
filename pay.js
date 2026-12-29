/* Checkout. Whop's card form sits inside our own sheet, so the player never leaves the app.
   To switch it on: make each one in Whop (the video as a one time price, the plans as monthly) and paste its id (starts with plan_) below.
   With no id the sheet is a clearly labelled test and nothing is charged.
   Before charging for real, a server has to confirm each payment, and each renewal, from Whop's webhook. onComplete alone can be faked. */
window.PAY = {
  /* TWO WAYS TO PAY. price = paying online. app = paying inside the App Store app, higher so the store's cut (15% on Apple's small business program) comes out about even.
     both shows the choice. It stays off on the website, so people only see the online price. The phone app turns it on by setting window.ASR_APP = 1 before this file loads. Do that only for customers in the United States, where Apple allows a link to pay online.
     Apple also wants everything sold online to be sold in the app too, so keep both prices on every item. */
  both: !!window.ASR_APP,
  sandbox: true,   // true = Whop's practice mode, false = real cards
  // The main offer. One payment, nothing renews. The price here is also the price on the export screen.
  reel: { key: 'reel', id: '', once: true, exports: 3, name: 'Highlight video', price: 49.99, app: 59.99, gets: ['Up to 3 exports, so you can fix it and export again', 'Clean 1080p video with no watermark', 'Your marker, title slide and outro', 'Finished videos stay in My videos'] },
  // Another video: the lower price for anyone who already paid for one or is on a monthly plan.
  again: { key: 'again', id: '', once: true, exports: 3, name: 'Another highlight video', price: 29.99, app: 34.99, gets: ['Up to 3 exports, so you can fix it and export again', 'Clean 1080p video with no watermark', 'Your marker, title slide and outro', 'Finished videos stay in My videos'] },
  /* TEAM PRICE. Make a promo code in Whop for each team ($19.99 off the highlight video makes it $30) and give it to the club. Players type it at checkout, or open the app with ?t=CODE and it fills itself in.
     Whop checks the real codes and shows the lower price on its card form. The codes in test only work while the video above has no id, so nothing in this file can unlock a real discount.
     Paying in the app needs its own App Store item at the app price, given out only after a server says the code is good. */
  team: { price: 30, app: 34.99, test: ['TEAM30'] },
  // Monthly, kept low key: a quiet link under the video, and shown first only when someone wants something that needs a plan.
  /* FOUNDERS PRICE. later = what new players pay once founders pricing ends. It is crossed out next to the founders price, and the line under the plans says it starts after launch, because nobody has paid it yet. Keep that line.
     To end it: make a new plan in Whop at the later price, paste its id, move later into price and delete later. Leave the old Whop plan running so founders keep their price. */
  plans: [
    { key: 'start', exports: 1, id: '', name: 'Starter', price: 29.99, app: 34.99, gets: ['1 video export a month', 'Email coaches from your own Gmail or Outlook', 'Emails already written, ready to make yours', 'Your player profile and reel in every email', 'Smart Sender, which emails coaches when they’re likely at their desks'] },
    { key: 'all', exports: 5, id: '', name: 'Pro', price: 69.99, app: 79.99, later: 99, laterApp: 114.99, gets: ['5 video exports a month', 'Everything in Starter, with Smart Sender', 'Help answering every coach', 'Camp email check, so you know who really wants you', 'A daily goal that keeps you on track'] }
  ]
};
// The team code this player has, kept on the device until they remove it.
window.TeamCode = (() => {
  const K = 'asr-team', ok = (c) => /^[A-Z0-9-]{3,20}$/.test(c), tidy = (c) => String(c || '').trim().toUpperCase(), live = () => !!window.PAY.reel.id;
  const get = () => { try { const c = tidy(localStorage.getItem(K)); return ok(c) ? c : ''; } catch (e) { return ''; } }, good = (c) => ok(tidy(c)) && (live() || window.PAY.team.test.includes(tidy(c)));
  const set = (c) => { try { if (c) localStorage.setItem(K, tidy(c)); else localStorage.removeItem(K); } catch (e) { /* storage blocked */ } };
  try { const c = new URLSearchParams(location.search).get('t'); if (c && good(c)) set(c); } catch (e) { /* no link */ }
  return { get, set, good, live, on: () => good(get()) };
})();
window.Checkout = function (A) {
  'use strict';
  const { $, $$, esc, ic, sheet, toast } = A, all = window.PAY.plans, usd = (n) => '$' + (n % 1 ? n.toFixed(2) : n);
  let lib;
  const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.whop.com/elements/amber/elements.js'; s.setAttribute('data-whop-elements', ''); s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(Error('offline')); }; document.head.append(s); }));
  // paid = what to do after a plan, want = where to start ('reel' or a plan), why = one line on what they were trying to do, video = what to do after the one payment
  return function (paid, want, why, video) {
    const solo = A.again && A.again() ? window.PAY.again : window.PAY.reel;
    let p = all.find((q) => q.key === want) || solo, way = 'web', ask = false; const T = window.TeamCode, team = () => p.key === 'reel' && T.on(), off = () => team() && !T.live(), at = (k) => (off() ? window.PAY.team[k] : p[k]), have = () => A.plan() || {}, mine = () => !p.once && have().key === p.key, both = () => window.PAY.both && p.app && !(team() && T.live()), cost = () => (both() && way === 'app' ? at('app') : at('price'));
    const s = sheet('<div class="buy"></div>'), box = $('.buy', s.el);
    const done = (test) => { s.close(); const got = { key: p.key, at: Date.now(), way, test }; if (!p.once) return paid(got); A.credit(); (video || A.reel)(got); };
    // Quiet until they need it: a line to tap, then a box, then the price their team gets.
    const code = () => (p.key !== 'reel' ? '' : team() ? `<div class="tcode on"><span><b>Team price</b><small>Code ${esc(T.get())}${off() ? `, was ${usd(p.price)}` : '. The lower price shows on the card form.'}</small></span><button class="text" id="tx">Remove</button></div>` : ask ? '<form class="tcode" novalidate><input id="tc" placeholder="Team code" aria-label="Team code" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="20"><button class="btn soft">Use it</button></form>' : '<button class="text" id="ta">Have a team code?</button>');
    const wire = () => {
      const on = $('#ta', box), no = $('#tx', box), f = $('form.tcode', box), again = () => { const y = s.el.scrollTop; draw(); s.el.scrollTop = y; };
      if (on) on.onclick = () => { ask = true; again(); $('#tc', box).focus(); }; if (no) no.onclick = () => { T.set(''); ask = false; again(); toast('Code removed'); };
      if (f) f.onsubmit = (e) => { e.preventDefault(); const v = $('#tc', box).value; if (!T.good(v)) { toast(v.trim() ? 'That code didn’t work. Check it with your coach.' : 'Type your team code'); return $('#tc', box).focus(); } T.set(v); again(); toast('Team price added'); };
    };
    const draw = () => {
      const swap = `<button class="${p.once ? 'text' : 'solo'}" id="sw">${p.once ? 'See monthly plans' : `<span><b>${solo.key === 'again' ? 'Just need another video?' : 'Only need a highlight video?'}</b><small>One payment, up to 3 exports</small></span><em>${usd(solo.key === 'reel' && T.on() && !T.live() ? window.PAY.team.price : solo.price)}</em>`}</button>`;
      box.innerHTML = `<h2>${p.key === 'again' ? 'Get another video' : p.once ? 'Get your highlight video' : 'Monthly plans'}</h2>${why && !p.once ? `<p class="sub">${esc(why)}</p>` : ''}<button class="text sos" id="hn9">Need help now?</button>${p.once ? `<div class="once"><b>${usd(cost())}</b><span>one time</span></div>` : `<div class="tiers" role="group" aria-label="Plans">${all.map((q) => `<button class="tier" data-k="${q.key}" aria-pressed="${q === p}"><span>${esc(q.name)}</span>${q.later ? `<s aria-label="${usd(both() && way === 'app' ? q.laterApp : q.later)} after launch">${usd(both() && way === 'app' ? q.laterApp : q.later)}</s>` : ''}<b>${usd(both() && way === 'app' ? q.app : q.price)}</b><small>a month</small>${have().key === q.key ? '<small class="fnd">Your plan</small>' : q.later ? `<small class="fnd">Founders price</small>` : ''}</button>`).join('')}</div>${p.later ? `<div class="tcode on"><span><b>${usd(Math.round(p[way === 'app' && both() ? 'laterApp' : 'later'] - cost()))} off as a founder</b><small>Going up to ${usd(p[way === 'app' && both() ? 'laterApp' : 'later'])} a month for new players after launch. You keep ${usd(cost())} for as long as you stay on the plan.</small></span></div>` : ''}`}<ul class="gets">${p.gets.map((g) => `<li>${ic('check')}${esc(g)}</li>`).join('')}</ul>${window.quoteHtml(esc)}${both() && !mine() ? `<div class="ways" role="group" aria-label="How to pay">${[['web', 'Pay online', at('price')], ['app', 'Pay in the app', at('app')]].map((q) => `<button class="way" data-w="${q[0]}" aria-pressed="${way === q[0]}"><span>${q[1]}</span><b>${usd(q[2])}</b></button>`).join('')}</div>` : ''}${code()}<div id="whop"></div>
        <p class="note" style="padding:0">${p.once ? '' : `${esc(p.name)} is ${usd(cost())} a month. It renews every month until you cancel, and you can cancel anytime. `}${both() ? 'You get the same thing either way. The in app price is higher to cover store fees.' : ''}</p>${mine() ? `<div class="tcode on"><span><b>You’re on ${esc(p.name)}</b><small>${esc((all.find((q) => q !== p) || {}).name)} is there too if you want to switch.</small></span></div>` : `<div class="test">${p.id ? (p.once ? `<b>${usd(p.price)} one time.</b> Nothing renews.` : `<b>${usd(p.price)} every month</b> until you cancel. You can cancel anytime.`) : '<b>Test checkout.</b> The card form from Whop goes right here. No card is asked for and nothing is charged.'}</div><button class="btn gold wide" id="py">${p.id ? `Get ${p.once ? 'my video' : esc(p.name)}` : `Try ${p.once ? 'it' : esc(p.name)} as a test`}</button>`}<button class="btn soft wide" id="nt9">${mine() ? 'Close' : 'Not now'}</button>${swap}<div class="fine"><button data-l="terms">Terms</button><button data-l="privacy">Privacy</button><button id="rs9">Restore purchase</button>${!p.once && A.plan() ? '<button id="cn9">Cancel my plan</button>' : ''}</div>`;
      wire(); $('#hn9', box).onclick = () => window.helpNow(sheet); $$('[data-l]', box).forEach((b) => (b.onclick = () => window.Legal(sheet, b.dataset.l))); $('#rs9', box).onclick = () => toast(A.has() ? 'What you bought is already here' : 'Nothing to restore on this device');
      const cn = $('#cn9', box); if (cn) cn.onclick = () => { if (!cn.dataset.sure) { cn.dataset.sure = 1; cn.textContent = 'Tap again to cancel'; return; } A.cancel(); s.close(); toast('Your plan is off'); };
      $$('[data-w]', box).forEach((b) => (b.onclick = () => { way = b.dataset.w; const y = s.el.scrollTop; draw(); s.el.scrollTop = y; $(`[data-w="${way}"]`, box).focus({ preventScroll: true }); }));
      $('#nt9', box).onclick = s.close; if ($('#py', box)) $('#py', box).onclick = () => (p.id ? card() : done(true)); $('#sw', box).onclick = () => { p = p.once ? all[0] : solo; draw(); s.el.scrollTop = 0; };
      $$('.tier[data-k]', box).forEach((b) => (b.onclick = () => { p = all.find((q) => q.key === b.dataset.k); draw(); $(`.tier[data-k="${p.key}"]`, box).focus(); }));
    };
    const card = () => {
      if (both() && way === 'app') return window.AppStore ? window.AppStore.buy(p.key).then(() => done(false), () => toast('Nothing was charged.')) : toast('Paying in the app works once it’s in the App Store.');
      const now = p; $('#py', box).remove(); $('#whop', box).innerHTML = '<p class="sub">Loading the secure card form</p>';
      load().then(() => {
        if (!s.el.isConnected || p !== now) return; $('#whop', box).innerHTML = '';
        const w = window.WhopElements(window.PAY.sandbox ? { environment: 'sandbox' } : {});
        w.checkout.create({ plan: p.id, ...(team() ? { promoCode: T.get() } : {}), returnUrl: location.origin + location.pathname, onComplete: (r) => { if (p === now && (r.result === 'payment' || r.result === 'setup')) done(false); } }).create('checkout').mount('#whop');
      }).catch(() => { if (p !== now) return; draw(); toast('The card form didn’t load. Check your connection and try again.'); });
    };
    draw();
  };
};