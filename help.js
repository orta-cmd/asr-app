/* THE HELP PAGE. Everything on it comes from this file, and nothing else needs to change.
   To edit: change the words between the quotes. To add a question: copy a line, paste it under, and change both parts.
   Each line is ["the question", "the answer"], and each line ends with a comma.
   contact: put a support email between the quotes and an Email us button shows up. Leave it empty and there is no button. */
/* FOLLOW LINKS. Paste the full link between the quotes. An empty one stays hidden.
   Never give XP or prizes for following: YouTube doesn't allow paying for subscribers, and it can cost you the channel. */
window.SOCIALS = [
  ["YouTube", "https://www.youtube.com/@AllStarReelz"],
  ["Instagram", "https://www.instagram.com/allstarreelz/"]
];
window.followHtml = function () { var l = window.SOCIALS.filter(function (q) { return /^https:\/\//.test(q[1]); }); return l.length ? '<div class="follow"><span>Follow All Star Reelz</span><div>' + l.map(function (q) { return '<a href="' + encodeURI(q[1]) + '" target="_blank" rel="noopener noreferrer">' + q[0] + '</a>'; }).join('') + '</div></div>' : ''; };

window.HELP = {
  contact: "",
  topics: [
    { name: "Making your reel", questions: [
      ["How do I get the arrow on me?", "Open a clip and tap Track. It plays in slow motion while you hold your thumb on yourself. The arrow follows you from there."],
      ["How long should my reel be?", "2 to 4 minutes is best. Reels stop at 5 minutes, because coaches move on. Put your best clip first."],
      ["Can I bring clips in from Hudl or Veo?", "Yes. Download the clip there first, then add it here. The clips page has steps for both."],
      ["Can I change my reel after I export it?", "Yes. Edit it and export again. Each finished video uses one export."],
      ["Can I add music?", "Yes. On the Export page tap Music and pick a song. They’re all free to use."],
      ["How do I show my positions?", "On the Details page turn on Show where I play. Pick your formation, then tap your spots. It plays right after your title slide."],
      ["Where do my finished videos go?", "Tap Edit at the bottom. They’re under Finished videos. Save a copy to your phone too."]
    ] },
    { name: "Emailing coaches", questions: [
      ["Do coaches see my email address?", "Yes. Emails go out from your own Gmail or Outlook, so coaches reply right to your inbox."],
      ["What is Smart Sender?", "It sends your emails when coaches are likely at their desks. That means weekdays during work hours, never on a big holiday like Christmas. They go out one at a time, spaced out the way a person would send them. Each coach gets a real, personal email from your own address, and you never look like a mailing list. Go to Advice to see what’s on the way or stop it."],
      ["What do coaches get?", "Your email, your player profile and your reel, made out to that coach."],
      ["Why do I need a YouTube link?", "Coaches want to see you play, and email can’t play a video. Your reel shows up as a picture they tap to watch on YouTube, so every email needs the link."],
      ["How do I get my YouTube link?", "Save your reel, then upload it to YouTube and set it to Unlisted. Don’t pick Private, or coaches can’t open it. Tap Share, copy the link and paste it in your player profile."],
      ["How do I add my game schedule?", "Open your Profile and tap Your games. Add each game or showcase with the date and place. The next ones go in every coach email, and old ones drop off by themselves."],
      ["Can coaches see my GPA or test scores?", "Only if you turn them on in your profile. They’re hidden until you do."],
      ["A coach wrote back. What now?", "Go to Advice and add a screenshot of the chat, or ask a question. We tell you if it looks real, what they want, and write a reply you can change."],
      ["Can the app see if a coach answered?", "No. We never read your inbox, so check your email. When a coach writes back, add a screenshot in Advice."],
      ["Can I post my reel on Snapchat or Instagram?", "Yes, but most coaches won’t find it there. Put it on YouTube and email coaches that link. If a coach wants to talk on Snapchat, tell a parent first."],
      ["Is this camp email really about me?", "Add the email in Advice. We check if it looks like it went to a lot of players."]
    ] },
    { name: "Fixing a problem", questions: [
      ["My clip won’t add. What do I do?", "Save the clip to your phone first, then add it from there. If it still won’t open, the file may be damaged, so download it again."],
      ["My export stopped. What do I do?", "Keep the app open and your screen on until it finishes, then try again. A video that stopped doesn’t use up an export."],
      ["The arrow is on the wrong player. How do I fix it?", "Open that clip and track it again. Go slow and keep your thumb right on yourself."]
    ] },
    { name: "Paying", questions: [
      ["How much does a video cost?", "$49.99 for your first one, with up to 3 exports. It’s one payment and nothing renews. Building your reel is free."],
      ["How much is another video?", "$29.99 if you’ve already bought one or you’re on a monthly plan. It comes with up to 3 exports too."],
      ["Why are there two prices?", "Paying in the app costs more because the app store takes a cut. Paying online gets you the same thing for less."],
      ["I have a team code. Where does it go?", "On the Edit tab, tap Buy your video, then Have a team code? Type it in and your price changes. If your club sent you a link, it’s already filled in."],
      ["How do I cancel a plan?", "Open your account, tap your plan, then Cancel my plan."],
      ["What are the monthly plans?", "Starter includes 1 video export a month and emailing coaches. Pro gives you 5 exports a month, plus help answering coaches and a daily goal."],
      ["How do I get a free ASR recruitment shirt?", "Collect 10,000 XP. You get XP for emailing new schools, answering coaches, and 1,000 for each friend who signs up with your link."]
    ] },
    { name: "Parents", questions: [
      ["Do I need a parent to sign up?", "Only if you’re under 18. We email them a link to make their own login."],
      ["What can my parent see?", "Your progress, your daily goal and your messages with coaches. They can read them but can’t write or send anything."],
      ["How do I delete my account?", "Open your account and tap Delete my account at the bottom. It’s all erased right away."],
      ["How does my parent log in?", "They open the link in their email the first time. After that they log in with the parent email you signed up with."]
    ] }
  ]
};
/* The website only shows the online price, so this question is only for the phone app. */
if (!(window.PAY || {}).both) window.HELP.topics.forEach(function (t) { t.questions = t.questions.filter(function (q) { return q[0] !== "Why are there two prices?"; }); });
