/* Reads a coach's message: keeps only the coach's words, says what they said in plain English, and guesses if it was written to one player or to everyone.
   Word rules only, all on the device. A best guess, and the screen says so. */
window.CoachRead = (function () {
  'use strict';
  const flat = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), cap = (s) => s[0].toUpperCase() + s.slice(1);
  const MON = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)', DAY = '(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?';

  /* ---------- 1. only the coach's words ---------- */
  // Where an older email starts. Everything under it was said before.
  const OLDER = [new RegExp('^\\W*on .{0,14}\\b(' + DAY + '|' + MON + ')\\b.{4,120}', 'i'), /^\W*-{2,} ?(original|forwarded) message/i, /^\W*from: ?\S/i, /^\W*external email\b/i];
  const older = (rows, i) => { const r = rows[i]; if (OLDER[0].test(r)) return /\bwrote ?:?/i.test(rows.slice(i, i + 3).join(' ')); if (OLDER[2].test(r)) return /^\W*(sent|date|to|subject|cc):/im.test(rows.slice(i + 1, i + 5).join('\n')); return OLDER[1].test(r) || OLDER[3].test(r); };
  // Buttons, clocks and labels a phone puts around the message.
  const CHROME = [/^\W*\d{1,2}[:.]\d{2}( ?[ap]m)?\b\W*(\W*(5g|lte|4g|wifi|\d{1,3} ?%?)\W*)*$/i, /^\W*((reply( all)?|forward|inbox|archive|delete|more|details|show (quoted text|more|details)|view (message|details)|hide|unread|read|delivered|imessage|text message|today|yesterday|starred|important|external|edit|done|back|mailboxes|all inboxes|send|message|search( mail)?|add label|summari[sz]e( this email)?|see more|translate( message)?)\W*)+(\d{1,2}:\d{2}( ?[ap]m)?)?\W*$/i,
    /^\W*to:? (me|you)\b.{0,12}$/i, /^\W*(to|cc|bcc|from|subject|date|sent|re):/i, /^\W*sent from my\b/i, /^\W*get outlook for\b/i, /^\W*\[?(image|cid|img_)\b.*$/i, /^.{0,40}\b\d+ (min(ute)?s?|hours?|hrs?|days?|weeks?) ago\W*$/i,
    new RegExp('^\\W*((' + DAY + '|today|yesterday)\\W+)?(' + MON + '\\W+\\d{1,2}(\\W+\\d{4})?)?\\W*(at )?\\d{1,2}:\\d{2}( ?[ap]m)?\\W*$', 'i')];
  const CLOSE = /^\W*(thanks|thank you|many thanks|best|all the best|best regards|kind regards|warm regards|regards|sincerely|respectfully|cheers|talk soon|see you (soon|there|this weekend)|go [a-z]+)\W*$/i;
  const CONTACT = /\S+@\S+|(\(\d{3}\)|\b\d{3})[ .-]*\d{3}[ .-]?\d{4}\b/, JOB = /\b(head|associate|assistant|goalkeeper|recruiting) (\w+ )?coach\b|\bdirector of\b|\brecruiting coordinator\b|\bhead coach\b/i;
  const NAME = /^[A-Z][\w.’'-]+( [A-Z][\w.’'-]*){1,3}$/;

  function clean(raw, mine) {
    const rows = String(raw || '').replace(/\r/g, '').replace(/[\u200b\ufeff]/g, '').replace(/\[([^\]]+)\]\(https?:[^)]*\)/g, '$1').replace(/<(https?:|mailto:)[^>]*>/g, '').split('\n').map((r) => r.trim());
    let cut = rows.length; for (let i = 1; i < rows.length; i++) if (older(rows, i) && rows.slice(0, i).join(' ').replace(/\W/g, '').length > 12) { cut = i; break; }
    const own = ' ' + flat((mine || []).join(' ')) + ' ', sig = { name: '' }; let out = [], end = -1;
    rows.slice(0, cut).forEach((r) => {
      if (/^>/.test(r)) return; if (!r) { if (out.length && out[out.length - 1]) out.push(''); return; }
      if (CHROME.some((re) => re.test(r))) return; const f = flat(r); if (f.length > 14 && own.includes(' ' + f + ' ')) return;
      if (CLOSE.test(r)) { end = out.length; out.push(r); return; }
      out.push(r);
    });
    // Under "Thanks," sit the name, job, phone and address. Keep the name, drop the rest.
    if (end < 0) { const j = out.findIndex((r, i) => i > 0 && r.length < 70 && JOB.test(r) && !/[.!?]$/.test(r)); if (j > 0) { let n = j - 1; while (n > 0 && !out[n]) n--; if (NAME.test(out[n]) || /^coach\b/i.test(out[n])) end = n - 1; } }
    if (end >= -1 && end !== -1 || end === 0) {
      const tail = out.slice(end + 1).filter(Boolean), short = tail.every((r) => r.length < 90 && !/[?!]$/.test(r)) && tail.length < 12;
      if (short) { const n = tail.find((r) => NAME.test(r) && !JOB.test(r) && !/universit|college|soccer|state|staff/i.test(r)) || tail.find((r) => /^coach [A-Z]/i.test(r)) || ''; sig.name = n.replace(/^coach /i, '').trim(); out = out.slice(0, end + 1).concat(n ? [n] : []); }
    }
    const off = rows.slice(0, cut).find((r) => /\bunsubscribe\b/i.test(r)); if (off && !out.includes(off)) out.push('', off.slice(0, 120));
    out = out.filter((r) => !(r.length < 80 && CONTACT.test(r) && r.replace(/\S+@\S+/g, '').replace(/[\d\W]/g, '').length < 14));
    let text = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    if (text.replace(/\W/g, '').length < 12) text = String(raw || '').trim();
    if (!sig.name) { const m = text.match(/\b(?:this is|i am|i’m|i'm|my name is) (?:coach |head coach |assistant coach )?([A-Z][\w’'-]+(?: [A-Z][\w’'-]+)?)/) || text.match(/\bCoach ([A-Z][a-z’'-]+)\b/); if (m && !/^(The|A|An|Very|So|Also|Just|Coach)$/.test(m[1])) sig.name = m[1]; }
    return { text, name: sig.name };
  }

  // Phones break lines because the screen is narrow. Join those, keep real paragraphs.
  const join = (t) => t.split(/\n{2,}/).map((b) => b.split('\n').reduce((a, r) => (!a ? r : /[,:]$/.test(a) && a.length < 32 ? a + '\n' + r : a.split('\n').pop().length > 24 ? a + ' ' + r : a + '\n' + r), '')).filter(Boolean).join('\n\n').trim();

  /* ---------- 2. what they said, in plain words ---------- */
  const list = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
  function dates(t) { const re = new RegExp('\\b' + MON + '\\.? ?\\d{1,2}(?:st|nd|rd|th)?(?: ?(?:-|–|—|&|and|to) ?(?:' + MON + '\\.? ?)?\\d{1,2}(?:st|nd|rd|th)?)?(?![\\d:])', 'gi'); return [...new Set((t.match(re) || []).map((d) => cap(d.replace(/\s+/g, ' '))))].slice(0, 4); }
  function facts(text, f) {
    const t = ' ' + text.replace(/[’‘]/g, "'").replace(/\s+/g, ' ') + ' ', has = (re) => re.test(t), safe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[’‘]/g, "'"), says = (w) => !!w && w.length > 2 && has(new RegExp('\\b' + safe(w) + '\\b', 'i'));
    const camp = has(/\b(camps?|clinics?|combine|showcase|id (day|session)s?)\b/i), S = "(?:reel|film|videos?|highlights?|clips?|tape|footage)";
    const x = {
      t, camp, dates: dates(t), named: says(f.first), role: says(f.position) || (f.also || []).some(says) || says(f.team),
      film: has(new RegExp('\\b(watched|saw|seen|like|liked|love|loved|enjoyed|looked at|went through|impressed (by|with)|reviewed|checked out)\\b.{0,24}\\b(your|the|this) (\\w+ )?' + S + '\\b', 'i')) || has(new RegExp('\\b(great|good|nice|solid|strong|awesome|impressive) (\\w+ )?' + S + '\\b', 'i')) || has(new RegExp('\\b(liked?|loved?|enjoyed) (what (i|we) saw|the way you|how you|your (game|play))\\b', 'i')),
      group: has(/\b(dear|hi|hello|hey|attention|calling)\s+(all\s+)?(prospective|future|student|athletes?|players?|prospects?|recruits?|all|everyone|families|parents)\b/i),
      blank: /^\W*(hi|hello|hey|good (morning|afternoon|evening|day)|greetings)\s*[,.!\n]/i.test(text.trim()),
      push: has(/\b(register|sign(ing)? up|signed up|registration|early bird|discount)\b|\b(spots?|space|spaces) (is|are|left|still|remaining|available|limited)\b|\blimited spots\b|\bspots? left\b|\bavailable spots\b/i), cost: (t.match(/\$ ?\d[\d,]*(\.\d\d)?/) || [''])[0].replace(/ /g, ''),
      off: has(/\bunsubscribe\b|\bview (this )?in (your )?browser\b|\byou (have )?received this email\b/i), form: has(/\b(questionnaire|recruit(ing|ment)? form|fill (it |this |the |our )?(\w+ )?(out|in)\b)/i),
      calling: has(/\b(phone call|call (you|me)|give (you|me) a call|(hop|jump|get|set up|schedule) (on )?a (quick |phone |zoom )?call|time (for a call|to (talk|chat))|zoom|available (for|to) (a )?(call|talk|chat)|my cell|text me)\b/i),
      missed: has(/\b(tried (to call|calling)|(missed|called) you|called (twice|earlier|today)|left (you )?a (message|voicemail))\b/i), phone: has(/\b(your|best) (cell |phone |cell phone )?number\b/i),
      full: has(/\b((we|we're|we are|roster is|class is|currently|already) (\w+ ){0,2}(full|set|finished|done recruiting))\b|\bfull at\b|\bnot (currently )?(recruiting|looking|in need)\b|\bno (longer|roster) (\w+ )?(spots?|looking|recruiting)\b|\bdon't have (any |a )?(room|spot|need|space)\b|\bgo(ing)? in a different direction\b|\bnot (be )?(a|the right) fit\b/i),
      early: has(/\b(just |only )?(beginning|starting|early in) (\w+ ){0,3}(search|process|recruiting)\b|\bpooling (together )?players\b|\bstart(ing)? to look at\b/i), update: has(/\bkeep (me|us) (updated|posted|in the loop)\b|\bstay in touch\b|\bany new (video|film|clips)\b/i),
      visit: has(/\b(come (visit|see)(?! you\b)|campus visit|official visit|unofficial visit|visit (campus|us|our)|tour (the|our) (campus|school|facilit))/i), offer: has(/\b(offer you|scholarship offer|roster spot for you|want you (on|to join|here)|commit(ment)? to (us|our))\b/i), apply: has(/\b(apply(ing)?|application|admissions?|transcripts?)\b/i),
      watch: has(/\b(come|coming|love to|like to|plan(ning)? to|will|able to) (\w+ ){0,2}(watch|see) you (play|compete)?/i), soon: has(/\b(touch base|be in touch|get back to you|reach (back )?out|follow up)\b/i), brag: (t.match(/\b(ranked|drafted|elite 8|final four|national championship|voted (the )?best|unbeaten|goals in the country)\b/gi) || []).length
    };
    // Free for a call, time to chat, love to talk: all of them mean the phone.
    x.calling = x.calling || has(/\b(free|available|open|time|love|like|want|able|up|down) (\w+ ){0,4}(for|to) (have |set up |hop on |get on |jump on )?(a |an )?(\w+ )?(call|chat|talk|facetime|speak)\b(?! (to|with) your\b)/i) || has(/\bfacetime\b|\bon the phone\b|\b(call|phone|video) (with you|this week|today|tomorrow|tonight)\b/i);
    x.stop = has(/\b(stop|quit) (e-?mailing|contacting|messaging|texting|writing|calling|sending)\b/i) && !has(/\b(if you|to) (\w+ ){0,3}stop (receiving|getting)\b/i) || has(/\b(do not|don't|no longer) (e-?mail|contact|write|message|text) (me|us)\b(?! (on|after|before|until|if|at|during|with|about|back))/i) || has(/\b(remove|take) (me|us) (from|off)\b/i);
    x.mixup = has(/\bwrong (school|coach|team|program|college|university|person|e-?mail|name)\b|\bthis is ([\w.&'-]+ ){1,5},? ?not [A-Z]/i) || has(/\bnot (my|our) (name|school|team)\b/i);
    x.spanish = (t.toLowerCase().match(/\b(hola|gracias|usted|partidos?|equipo|jugador(a)?|cu[aá]ndo|puedes?|saludos|universidad|entrenador(a)?|nosotros|para|pero|muy|est[aá]s?|tienes?|quiero|queremos|pr[oó]ximo|video|gustar[ií]a|nuestro)(?=[^\wáéíóúñ])/g) || []).filter((w) => w !== 'video').length > 2;
    x.field = has(/\b(what|which) (field|pitch) (number )?(are|is|will|do|does)\b|\bwhat time (do|are|is|does) (you|your)\b|\bwhere (are|will) you (be )?play/i);
    x.see = !x.missed && (x.field || (x.watch && !camp) || has(/\b(be (at|there)|coming to|going to|headed to)\b.{0,60}\b(watch|see|catch|find) (you|your)\b/i)); if (x.see && !x.push) x.camp = false;
    x.see = x.see || (!camp && has(/\b(be|come|coming|going|get|make it) (out )?(at|to) (one of )?your (next )?(game|match|tournament|showcase)/i));
    x.wait = has(/\b(can'?t|cannot|can not|not allowed to|unable to|not able to|do not|don't|not permitted to) (\w+ ){0,3}(contact|talk|speak|e-?mail|write|respond|reply|communicate|text|call)\b.{0,60}\b(until|before|till)\b/i);
    if (x.wait && !has(/\bfree\b/i)) x.calling = false;
    x.foot = has(/\b(dominant|strong|stronger|preferred|natural|better) foot\b|\bwhich foot\b|\b(left|right) ?-?foot(ed)? or\b/i); x.citizen = has(/\bcitizen(ship)?\b|\bvisa\b|\bpassport\b|\binternational student\b/i);
    x.wants = [[/\b(what|which) (field|pitch)\b/i, 'field'], [/\b(what|which) (number|jersey)\b|\bjersey number\b/i, 'shirt number'], [/\b(dominant|strong|stronger|preferred|natural|better) foot\b|\bwhich foot\b/i, 'strong foot'], [/\bcitizen(ship)?\b/i, 'citizenship'], [/\b(gpa|grades)\b/i, 'GPA'], [/\btranscripts?\b/i, 'transcript'], [/\btest scores?\b|\b(sat|act) scores?\b/i, 'test scores'], [/\byour (\w+ ){0,2}schedule\b|\bsend .{0,50}\bschedule\b|\b(next|upcoming) (games?|match(es)?|tournaments?)\b|\bwhen (do you|are you) play/i, 'schedule'], [/\bfull (game|match)|game film|more (film|video)|send (me |us )?(your |some |a )?(film|video|reel|highlights?)\b/i, 'game film'], [/\bmajor\b|want to study/i, 'major'], [/\bhow tall|your height\b/i, 'height'], [/\b(club|high school|your) coach.{0,40}\b(contact|info|number|email)\b/i, 'coach’s contact']].filter((w) => !x.camp && w[0].test(t)).map((w) => w[1]);
    x.asks = has(/\byour (gpa|grades|transcripts?|test scores?|(\w+ )?(game )?schedule|club coach|major|intended major|height|(cell |phone )?number)\b/i);
    return x;
  }
  function said(x) {
    const l = [], add = (v, s) => { if (v) l.push(s); }, when = (x.t.match(/\b(today|tonight|tomorrow|this (week|weekend|afternoon|evening))\b/i) || [''])[0].toLowerCase(), at = (x.t.match(/\b(\d{1,2}(:\d{2})? ?[ap]\.?m\b\.?)(?!.*\b\d{1,2}(:\d{2})? ?[ap]\.?m\b)/i) || ['', ''])[1];
    if (x.stop) return ['They asked you to stop emailing them.']; if (x.mixup) return ['They say your email was meant for a different school or coach.']; if (x.spanish) return ['It looks like it’s written in Spanish.'];
    add(x.offer, 'They’re talking about a spot on the team for you.'); add(x.see && !x.watch, 'They want to find you at your next event.'); add(x.wait, 'The rules say they can’t talk with you yet.');
    if (x.missed) l.push(`They tried to call you and missed you.${at ? ` They mention ${at}${when ? ' ' + when.replace('today', '') : ''}`.trimEnd() + '. Be ready to answer.' : ' Call or write back soon.'}`);
    else add(x.calling, `They want to talk on the phone${when ? ' ' + when : ''}.`);
    add(x.phone && !x.missed, 'They need your phone number.'); add(x.film, 'They say they liked or watched your video.'); add(x.full, 'They don’t have room for your position right now.'); add(x.early, 'They’re just starting to look for players.');
    add(x.wants.length, `They asked for your ${list(x.wants)}.`);
    add(x.camp, `They want you to come to their ${/clinic/i.test(x.t) ? 'ID clinic' : /showcase|combine/i.test(x.t) && !/\bcamp/i.test(x.t) ? 'showcase' : 'camp'}${x.dates.length ? `: ${list(x.dates)}` : ''}.`); add(x.camp && x.cost, `It costs ${x.cost}.`); add(x.camp && !x.cost && x.push, 'They don’t say what it costs. Check before you sign up.');
    add(x.form, 'They want you to fill out their recruiting form.'); add(x.visit && !x.camp, 'They’d like you to visit campus.'); add(x.watch && !x.camp, 'They want to see you play.'); add(x.apply && !x.camp && !x.wants.includes('transcript'), 'They’re talking about applying or sending transcripts.'); add(x.update, 'They want you to keep them updated.'); add(x.brag > 2, 'A lot of it is about how good their program is, not about you.');
    if (!l.length) l.push(x.soon ? 'They’ll get back to you later. No question for you yet.' : 'They wrote back, but they didn’t ask for anything clear.');
    return l.slice(0, 5);
  }

  /* ---------- 3. written to you, or to everyone? ---------- */
  function read(text, f) {
    const x = facts(clean(text).text, f), say = said(x), done = (kind, tag, why, tip) => ({ kind, tag, why: why.filter(Boolean).slice(0, 4), tip, said: say, x });
    const bad = window.coachSafe && window.coachSafe(text); if (bad) return { kind: 'danger', tag: bad.q, why: [], tip: bad.a, said: [], x };
    if (x.stop) return done('no', 'They want you to stop', [], 'Don’t write to this coach again. It’s not about how you play. Put your time into other schools.');
    if (x.mixup) return done('no', 'You wrote to the wrong school', [], 'It happens. Say sorry once, keep it short, and check the school’s name before you send the next one.');
    if (x.spanish) return done('unsure', 'We only read English for now', [], 'Translate it on your phone, then paste the English here and we’ll help you answer.');
    const yes = [x.film && 'They mention your video', x.see && 'They want to watch you play', x.role && 'They mention your position or team', x.asks && 'They ask about you', (x.calling || x.missed) && 'They want to talk to you', x.offer && 'They talk about a spot for you'], good = yes.filter(Boolean);
    const no = [x.group && 'It opens like a letter to a group', !x.group && x.blank && 'It says hello without your name', x.off && 'It came from a mailing list', x.push && 'It pushes you to sign up', x.camp && !x.film && !x.role && 'It never mentions your video or position', !x.named && !x.blank && !x.group && 'It never uses your name'];
    const talk = x.calling || x.missed || x.offer;
    if (x.camp && x.push && !talk) return good.length && !x.off && !x.group && !x.blank ? done('camp', 'A camp invite with a personal touch', [...yes, 'Most of it is about signing up for camp'], 'They may have really watched you, but this same invite goes to lots of players. Ask if they’re recruiting you before you pay.') : done('camp', 'Likely mass camp email', no, 'This probably went to a lot of players. Before you pay, ask if they’ve watched you and are recruiting your position.');
    if (!good.length && (x.group || x.off || (x.form && (x.blank || !x.named)))) return done(x.camp ? 'camp' : 'mass', x.camp ? 'Likely mass camp email' : 'Likely mass email', no, 'This probably went to a lot of players. Fill out their form if they ask, then send one short, direct question.');
    if (x.full) return done('no', x.named || good.length ? 'An honest no, for now' : 'A no, for now', [x.update && 'They asked you to keep in touch', x.named && 'They use your name'], 'Thank them and stay in touch. Rosters change.');
    if (x.wait && !talk) return done('unsure', 'They can’t talk with you yet', [...yes, x.named && 'They use your name'], 'This is normal, and it isn’t a no. Say thanks, then write again on the date they gave you.');
    if (talk || x.field || (x.see && x.wants.length) || good.length > 1 || (good.length && x.named)) return done('real', talk ? 'Looks personal, and they want to talk' : x.see ? 'Looks personal, and they want to see you play' : 'Looks personal', [...yes, x.named && 'They use your name'], x.field ? 'Answer now so they can find you. Give them the field, the time and your number.' : talk ? 'Reply right now if you can. A coach who wants to talk is a great sign.' : 'Reply soon, today if you can.');
    if (x.early || x.update || x.watch || (x.visit && !x.camp)) return done('unsure', 'Interested, but early', [x.early && 'They’re still building their list', x.update && 'They want updates from you', x.watch && 'They want to see you play', x.named && 'They use your name'], 'Tell them what you play and ask what happens next.');
    return done('unsure', 'Hard to tell', [...yes, ...no], 'Answer it and ask one clear question. What they say next will tell you.');
  }
  return { clean, join, read, facts: (t, f) => facts(clean(t).text, f) };
})();
