/* REAL AI FOR THE ADVICE TAB. It stays off until the server's address is between the quotes. While it's off, the answers in coachtalk.js are used.
   What goes to the AI is picked by hand in coach.js. No last name, no contact details, no photo, no videos. */
window.ADVICE_URL = '';
(function () {
  if (!window.ADVICE_URL) return;
  const id = () => { let v = ''; try { v = localStorage.getItem('asr-ai-id') || ''; if (!v) { v = crypto.randomUUID(); localStorage.setItem('asr-ai-id', v); } } catch (e) { v = v || crypto.randomUUID(); } return v; };
  const once = async (body) => { const r = await fetch(window.ADVICE_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout ? AbortSignal.timeout(80000) : undefined }); if (!r.ok) { const e = new Error('advice ' + r.status); e.stop = r.status < 500; throw e; } const j = await r.json(); if (!j || !j.a) throw new Error('empty'); return String(j.a); };
  window.AI = Object.assign(window.AI || {}, { coach: async (q, msg, me, chat) => { const body = JSON.stringify({ id: id(), q, msg, me, chat }); try { return await once(body); } catch (e) { if (e.stop || e.name === 'TimeoutError') throw e; await new Promise((ok) => setTimeout(ok, 1200)); return once(body); } } });
})();