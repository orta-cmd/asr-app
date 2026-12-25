/* PRIVACY AND TERMS, in plain words. Apple needs both inside the app and on the store page.
   These describe what this version really does. Have a lawyer read them before the app goes live, and update them when the server, real email or AI is added.
   Your support email comes from help.js. */
window.LEGAL = {
  updated: 'December 25, 2026',
  privacy: { title: 'Privacy', parts: [
    ['What we keep', 'Your name, your email, your player details, your photo, your clips and the messages you add. If you’re under 18, your parent’s first name and email too. ' + (window.Cloud.on ? 'Your account, profile, messages, photo, clips, finished videos and reel are saved on our server, so they follow you to any device. Only you can open your clips and videos in the app. We keep your phone number too, and use it to text your login code. We only text you tips and offers if you switch that on, and you can switch it off in your account.' : 'Right now all of it stays on this device.')],
    ['What we never do', 'We don’t sell your information. We don’t show ads or track you across other apps. We never read your inbox or see your email password.'],
    ['What coaches see', 'Only what you send them: your email, your player profile and your reel. Your GPA and test scores stay hidden unless you turn them on.'],
    ['What your parent sees', 'If you’re under 18, your parent can see your progress, your goal and your messages with coaches. They can’t write or send anything as you.'],
    ['Your photos and screenshots', 'You choose each one. Screenshots of coach emails are read on your phone and are not uploaded.'],
    ['Other companies', 'Payments go through a payment company, so we never see your card. Fonts and the picture reading tools load from the internet. YouTube or Vimeo loads when you play a reel from there. Those companies can see your internet address, like any website can.'],
    ...(window.ADVICE_URL ? [['AI answers', 'If you turn on AI in Advice, your question, the recent chat, the coach’s message and your player details (first name, position, year, team, state, grades, stats, size and games) go through our server to Anthropic, the company that makes Claude, to write your answer. Your last name, photo and videos are never sent, and we take out emails, phone numbers and links. Our server doesn’t save your questions. Anthropic may keep them for a while under its own rules. You can turn AI off in Advice at any time. If you’re under 18, ask a parent before you turn it on.']] : []),
    ['Your age', 'You need to be 13 or older. We check your birthday when you sign up and don’t keep it.'],
    ['Deleting it', 'Open your account and tap Delete my account. ' + (window.Cloud.on ? 'Everything on this device and in your account online is erased right away. Safety backups of the database clear within 30 days.' : 'Everything on this device is erased right away.') + ' Emails you already sent to coaches stay in their inbox.']
  ] },
  terms: { title: 'Terms', parts: [
    ['Your videos', 'Your clips and your finished reel are yours. Only add clips, photos and music you’re allowed to use.'],
    ['Emailing coaches', 'Tell the truth about your stats and grades. Don’t spam. We can’t promise a coach will answer or make you an offer.'],
    ['Recruiting advice', 'The camp check and the replies we write for you are a best guess. Read them before you send anything.'],
    ['What you pay for', 'The highlight video is one payment for up to 3 exports. Monthly plans renew every month until you cancel. You can cancel anytime and keep the plan until the month ends.'],
    ['If you’re under 18', 'Ask a parent before you buy anything.'],
    ['XP and the free ASR recruitment shirt', 'All Star Reelz gives the shirt. It’s one shirt for each 10,000 XP, for real activity only. XP has no cash value. Nothing to buy. Apple is not a sponsor and is not involved in any way.'],
    ['Music', 'The tracks in the app are free to use in your video. YouTube or Instagram may still flag a song by mistake.']
  ] }
};
window.legalHtml = (k) => { const q = window.LEGAL[k], mail = (window.HELP || {}).contact; return `<div class="legal"><p class="note" style="padding:0">Updated ${window.LEGAL.updated}</p>${q.parts.map((p) => `<h2>${p[0]}</h2><p>${p[1]}</p>`).join('')}${mail ? `<h2>Questions</h2><p>Email ${mail.replace(/[<&"]/g, '')}.</p>` : ''}</div>`; };
window.Legal = (sheet, k) => { const s = sheet(`<h1 style="font-size:28px">${window.LEGAL[k].title}</h1>${window.legalHtml(k)}<button class="btn gold wide">Done</button>`); s.el.querySelector('.btn').onclick = s.close; };