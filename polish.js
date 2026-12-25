/* Make it sound better. Fixes spelling, texting shortcuts and punctuation, and swaps weak phrases for stronger ones.
   It only works with what the player wrote. It never adds a fact.
   Later, with a server, set window.AI = { polish: async (text, facts) => [{ name, text }] } and the same button uses real AI. */
(function () {
  const SLANG = { u: 'you', ur: 'your', r: 'are', im: 'I’m', ive: 'I’ve', id: 'I’d', dont: 'don’t', cant: 'can’t', wont: 'won’t', didnt: 'didn’t', doesnt: 'doesn’t', isnt: 'isn’t', wasnt: 'wasn’t', thats: 'that’s', gonna: 'going to', wanna: 'want to', gotta: 'have to', kinda: 'somewhat', cuz: 'because', bc: 'because', tho: 'though', thru: 'through', pls: 'please', plz: 'please', thx: 'thank you', alot: 'a lot', definately: 'definitely', recieve: 'receive', teamate: 'teammate', teamates: 'teammates', defence: 'defense', realy: 'really', beleive: 'believe', agressive: 'aggressive', comunicate: 'communicate', vocal: 'vocal', def: 'definitely', rlly: 'really', prolly: 'probably', w: 'with', b4: 'before', '&': 'and' };
  const WEAK = [
     [/\b(basically|honestly|literally),?\s+/gi, ''], [/\bI (?:guess|feel like|would say|think that|think) (?=I\b)/gi, ''],
    [/\bI(?:’|')?m (?:really |very |pretty |super )?good at\b/gi, 'My strengths include'], [/\bI am (?:really |very |pretty |super )?good at\b/gi, 'My strengths include'],
    [/\bI(?:’m| am) a (?:really |very |super )?hard worker\b/gi, 'I bring a strong work ethic'], [/\bI (?:always )?work (?:really |very |super )?hard\b/gi, 'I bring full effort every day'],
    [/\bI(?:’m| am) a (?:really |very )?(?:good|great) teammate\b/gi, 'I’m a teammate people can count on'], [/\bI(?:’m| am) a (?:really |very )?(?:good|great) leader\b/gi, 'I lead by example'],
    [/\bI (?:really )?(?:like|love) to win\b/gi, 'I compete to win'], [/\bI (?:never|don’t) give up\b/gi, 'I compete until the final whistle'], [/\bI talk a lot\b/gi, 'I’m vocal and keep my team organized'],
    [/\bget better\b/gi, 'improve'], [/\bgetting better\b/gi, 'improving'], [/\ba lot of\b/gi, 'plenty of'], [/\b(?:really|very|super|pretty) (?=(?:fast|strong|quick|calm|smart|vocal|aggressive|composed|competitive|coachable|physical|technical|passionate|excited|interested)\b)/gi, '']
  ];
  const cap = (s) => s.replace(/^(\s*["“]?)([a-z])/, (m, a, b) => a + b.toUpperCase());
  function line(s, strong) {
    if (!s.trim()) return s; const keep = []; let t = s.replace(/https?:\/\/\S+|\S+@\S+|\[[^\]]*\]/g, (m) => (keep.push(m), `\u0001${keep.length - 1}\u0002`)).replace(/\s+/g, ' ').trim();
    t = t.replace(/(\w)'(\w)/g, '$1’$2').replace(/[A-Za-z0-9&’]+/g, (w) => { const q = w.toLowerCase(); return Object.prototype.hasOwnProperty.call(SLANG, q) && (w === q || q.length > 2) ? SLANG[q] : w; }).replace(/\bi\b(?=[\s’,.!?]|$)/g, 'I');
    t = t.replace(/[,\s]*\b(?:lol|lmao|haha+|tbh|ngl|fr|bro|um+|uh+)\b[,\s]*(?=(I\b|[.!?]|$)?)/gi, (m, n, at, all) => (n === 'I' && at ? '. ' : /[.!?]/.test(n || '') || at + m.length >= all.length ? '' : ' '));
    if (strong) {
      for (const [a, b] of WEAK) t = t.replace(a, b);
      // long run-ons become short, sure sentences
      t = t.split(/(?<=[.!?]) +/).map((q) => (/^\W*(when|if|while|after|as|because|since|before|although|though|even|once|until|in|on|at|for|from|with)\b/i.test(q) ? q : q.replace(/, (?:and |but |so )?(?=I(?:’m| [a-z]+))/g, '. ').replace(/(\w+) and (?=I(?:’m| (?:bring|lead|compete|work|play|love|like|want)\b))/g, (m, w) => (/^(coach|dad|mom|brother|sister|friend|friends|team|teammates|parents)$/i.test(w) ? m : `${w}. `)))).join(' ');
    }
    t = t.replace(/\s+([,.!?])/g, '$1').replace(/([,!?])(?=[A-Za-z])/g, '$1 ').replace(/([!?.])\1+/g, '$1').replace(/!/g, strong ? '.' : '!').replace(/^[,\s]+/, '').replace(/ {2,}/g, ' ');
    t = t.split(/(?<=[.!?]) +/).map(cap).join(' ');
    if (/[A-Za-z0-9’)]$/.test(t) && t.split(' ').length > 3) t += '.';
    return t.replace(/\u0001(\d+)\u0002/g, (m, i) => keep[+i]);
  }
  const fix = (s, strong) => s.split('\n').map((q) => line(q, strong)).join('\n').trim();
  function versions(s, facts) {
    const plain = fix(s, false), strong = fix(s, true), out = [], add = (name, text) => { if (text && text !== s.trim() && !out.some((q) => q.text === text)) out.push({ name, text }); };
    add('Stronger', strong); if (facts && facts.lead) add('Stronger, with an intro', `${facts.lead} ${strong}`); add('Just fix the mistakes', plain); return out;
  }
  window.Polish = { versions, make: async (s, f) => { if (window.AI && AI.polish) try { return await AI.polish(s, f); } catch (e) { /* no signal: the built in version still works */ } return versions(s, f); } };
})();