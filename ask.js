/* THE SMALL HELP BUTTON. A quiet question mark in the corner that opens a chat.
   It answers from the words in help.js. If it can't, the player leaves a name, a subject and a message for a real person.
   TEST BUILD: the message form does not send yet. At launch it goes to our server, which emails the support inbox. The inbox address stays on the server, never in this file.
   window.AI.help(question) is the slot for a real AI later. Until it exists, answers come from the help page only, so nothing is ever made up. */
window.Ask = function (A) {
  'use strict';
  const { $, $$, esc, ic, sheet, toast, state } = A, HIDE = ['review', 'ctalk', 'feedback', 'mtalk', 'gtalk', 'alogin', 'clients', 'client', 'thread', 'chat', 'pthread', 'letter', 'help', 'join', 'login', 'pjoin', 'hire', 'terms', 'privacy'];
  const SKIP = new Set('a an and are as at be but by can cant could do does doing for from get got had has have help how i if im in is it its me my need no not of on or our please so that the their them then there they this to too up us much use want was we what when where which who why will with would you your'.split(' '));
  const SAME = { stopp: 'stop', second: 'another', extra: 'another', grade: 'gpa', sat: 'test', act: 'test', price: 'pay', cost: 'pay', money: 'pay', buy: 'pay', charge: 'pay', expensive: 'pay', subscription: 'plan', membership: 'plan', monthly: 'plan', song: 'music', audio: 'music', sound: 'music', marker: 'arrow', circle: 'arrow', spotlight: 'arrow', track: 'arrow', follow: 'arrow', mom: 'parent', dad: 'parent', mum: 'parent', guardian: 'parent', erase: 'delete', remove: 'delete', upload: 'add', import: 'add', download: 'export', finish: 'export', finished: 'export', save: 'export', stuck: 'stop', frozen: 'stop', freeze: 'stop', froze: 'stop', lag: 'stop', loading: 'stop', crash: 'stop', broke: 'stop', broken: 'stop', wont: 'stop', message: 'email', mail: 'email', gmail: 'email', outlook: 'email', reply: 'answer', replied: 'answer', respond: 'answer', wrote: 'answer', film: 'reel', video: 'reel', highlight: 'reel', shirt: 'shirt', xp: 'shirt', point: 'shirt', position: 'position', formation: 'position', spam: 'smart', junk: 'smart' };
  const words = (t) => [...new Set(String(t).toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter((w) => w && !SKIP.has(w)).map((w) => { if (SAME[w]) return SAME[w]; const s = w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w; return SAME[s] || s; }))];
  const ALL = window.HELP.topics.flatMap((t) => t.questions).map((q) => ({ q: q[0], a: q[1], w: words(q[0]), x: words(q[1]) })), seen = {}; ALL.forEach((r) => new Set(r.w.concat(r.x)).forEach((w) => (seen[w] = (seen[w] || 0) + 1)));
  const rare = (w) => Math.log(1 + ALL.length / (seen[w] || ALL.length));
  function find(t) {
    const w = words(t); if (!w.length) return []; const top = w.reduce((s, k) => s + (seen[k] ? rare(k) : 1.2), 0);
    return ALL.map((r) => ({ r, n: w.reduce((s, k) => s + (r.w.includes(k) ? rare(k) : r.x.includes(k) ? rare(k) * 0.45 : 0), 0) / top - r.w.length * 0.01 })).filter((q) => q.n > 0.3).sort((a, b) => b.n - a.n).slice(0, 3).map((q) => q.r);
  }
  const START = { studio: ['How do I get the arrow on me?', 'My export stopped. What do I do?'], coaches: ['What do coaches get?', 'What is Smart Sender?'], inbox: ['A coach wrote back. What now?', 'What is Smart Sender?'], parent: ['What can my parent see?', 'How do I cancel a plan?'] };
  const PERSON = /\b(human|person|agent|representative|rep|someone|somebody|refund|charged twice|talk to|speak to|call me|support)\b/i;
  let talk = [];   // this visit only

  function open(now, msg) {
    const s = sheet('<div id="ak"></div>', { onClose: () => place(now) }), box = $('#ak', s.el); b.hidden = true;
    const chat = () => {
      const ideas = talk.length ? [] : (START[now] || ['How long should my reel be?', 'How much does a video cost?']);
      box.innerHTML = `<h2>Need a hand?</h2><div class="akl" role="log" aria-live="polite"><div class="bub"><p>Ask me anything about the app.</p></div>${talk.map((m) => `<div class="bub ${m.me ? 'me' : ''}">${m.h ? `<b>${esc(m.h)}</b>` : ''}<p>${esc(m.t)}</p>${m.sos ? '<button type="button" class="text sos" data-sos>Who can I call?</button>' : ''}</div>${m.more ? `<div class="akq">${m.more.map((q) => `<button data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}`).join('')}</div>${ideas.length ? `<div class="akq">${ideas.map((q) => `<button data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}<form class="row1 akf"><textarea rows="1" maxlength="300" placeholder="Type your question" aria-label="Your question"></textarea><button class="round go1" aria-label="Ask">${ic('up')}</button></form><div class="akb"><button class="text" id="pp">Talk to a person</button><button class="text" data-sos>Need help now?</button></div>`;
      const l = $('.akl', box); l.scrollTop = l.scrollHeight; const tx = $('textarea', box); tx.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); say(tx.value); } };
      $('form', box).onsubmit = (e) => { e.preventDefault(); say(tx.value); }; $$('[data-q]', box).forEach((n) => (n.onclick = () => say(n.dataset.q))); $('#pp', box).onclick = () => form(''); $$('[data-sos]', box).forEach((n) => (n.onclick = () => window.helpNow(sheet)));
    };
    const say = async (t) => {
      t = t.trim(); if (!t) return; talk.forEach((m) => delete m.more); talk.push({ me: 1, t }); talk = talk.slice(-30);
      const exact = ALL.find((r) => r.q === t), hit = exact ? [exact] : find(t), safe = !exact && window.safeAny(t, 1);
      if (safe) { talk.push({ t: safe.a, sos: 1 }); return chat(); }   // safety first, the same answers as the advice chat
      if (PERSON.test(t) && !exact) { talk.push({ t: 'Sure. Leave a message and a real person will get back to you by email.' }); chat(); return form(t); }
      let ai = ''; if (!exact && window.AI && window.AI.help) try { ai = await window.AI.help(t); } catch (e) { /* use the help page */ }
      if (ai) talk.push({ t: String(ai).slice(0, 1200) });
      else if (hit.length) talk.push({ h: hit[0].q === t ? '' : hit[0].q, t: hit[0].a, more: hit.slice(1).map((r) => r.q) });
      else talk.push({ t: 'I’m not sure about that one. Try asking it another way, or tap Talk to a person.' });
      if (box.isConnected) { chat(); if (matchMedia('(hover: hover)').matches) $('textarea', box).focus({ preventScroll: true }); }
    };
    const form = (first) => {
      const a = state().acct || {}, par = a.view === 'parent', mail = par ? a.parent : a.email;
      box.innerHTML = `<h2>Talk to a person</h2><p class="sub">Tell us what’s wrong and we’ll email you back.</p><div class="group"><label class="f"><span>Name</span><input id="an" maxlength="60" autocomplete="name" value="${esc((par ? a.pname : a.name) || '')}" placeholder="Your name"></label><label class="f"><span>Email</span><input id="ae" type="email" maxlength="200" autocomplete="email" value="${esc(mail || '')}" placeholder="So we can reply"></label><label class="f"><span>Subject</span><input id="as" maxlength="80" placeholder="What’s wrong?"></label></div><textarea id="am" rows="5" maxlength="2000" aria-label="Your message" placeholder="What happened?">${esc(first)}</textarea><button class="btn gold wide" id="ag">Send message</button><button class="text" id="ab">Back to chat</button>`;
      $('#ab', box).onclick = chat; $('#ag', box).onclick = () => {
        const need = [['#an', 'your name', (v) => v], ['#ae', 'a real email', (v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)], ['#as', 'a subject', (v) => v], ['#am', 'a message', (v) => v]].find(([k, , ok]) => !ok($(k, box).value.trim())); if (need) { toast(`Add ${need[1]}`); return $(need[0], box).focus(); }
        box.innerHTML = `<h2>This is where it sends</h2><div class="test"><b>Test mode.</b> Your message didn’t go anywhere yet. Once the app is live, a real person gets it and emails you back.</div><button class="btn gold wide" id="ok7">Done</button>`; $('#ok7', box).onclick = s.close;
      };
    };
    if (msg == null) chat(); else form(msg);
  }

  const b = document.createElement('button'); b.id = 'ask'; b.setAttribute('aria-label', 'Help'); b.textContent = '?'; b.hidden = true; document.body.append(b);
  let at = ''; b.onclick = () => open(at);
  // It sits beside the page title, so it never covers anything. On a computer it's in the side menu instead.
  function place(name) { at = name; const h = $('#view .head'); b.hidden = HIDE.includes(name) || !h || document.body.classList.contains('bench') || (name === 'home' && !(state().acct && state().acct.in)); if (!b.hidden) h.append(b); else document.body.append(b); }
  new MutationObserver(() => { if (!b.isConnected && at) place(at); }).observe($('#view'), { childList: true });
  return { place, find, open: () => open(at), person: (t) => open(at, t || '') };
};
