/* TESTIMONIALS. Empty means nothing shows anywhere. Only add a quote the player really wrote and said yes to using.
   Copy this between the brackets and fill it in:
     { text: 'Their words, exactly', name: 'First Last', about: 'What they want said about them', photo: 'player.jpg', note: '' },
   text   their own words. Shorten if you like, but get their yes on the short version.
   about  one line under the name, like their school. Say only what is true and what they agreed to.
   photo  optional. Put the picture in this folder. Only one they said you can use.
   note   needed if they got anything for it (money, a free video) or are a friend or partner, like 'Got a free video from us.' The rules say people must see that.
   If the video they had was made by you and not with the app, the quote has to be about All Star Reelz, not about using the app. */
window.QUOTES = [];
window.quoteHtml = function (esc) {
  const q = window.QUOTES[0]; if (!q || !q.text || !q.name) return '';
  return `<figure class="quote">${q.photo ? `<img src="${esc(q.photo)}" alt="">` : ''}<blockquote>“${esc(q.text)}”</blockquote><figcaption><b>${esc(q.name)}</b>${q.about ? `<span>${esc(q.about)}</span>` : ''}${q.note ? `<small>${esc(q.note)}</small>` : ''}</figcaption></figure>`;
};