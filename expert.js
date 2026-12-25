// Everything on the Hire an expert page. Change the words here, not in app.js.
// Anything left empty is hidden on the page.
// The background comes from Christian's own YouTube descriptions and training page.
window.EXPERT = {
  price: 249.99,
  maxClips: 30,       // included in the price
  extraClip: 5,    // each clip after that
  topClips: 50,       // the most one order can hold
  name: 'Christian Orta',
  first: 'Christian',
  role: 'Runs All Star Reelz',
  photo: 'work/christian.jpg',
  quote: 'I went to a high school with a graduating class of 42 and played for a small local club. No MLS Next. No ECNL. No big name program opening doors for me.',
  resume: [
    ['Coaching', 'U13 boys coach'],
    ['College', 'Siena Heights University'],
    ['Offers from', 'Ranked NAIA programs'],
    ['College interest', '40+ programs'],
    ['High school', '2020 state champion'],
    ['Honors', 'All State 3rd team'],
    ['Reels finished', '']
  ],
  turnaround: '',   // for example '3 days'

  includes: [
    'One finished reel with up to 30 clips. Extra clips are $5 each.',
    'A marker that stays on you in every clip',
    'Framing that follows the play',
    'Shaky footage smoothed out',
    'Clips put in the right order for your position',
    'Animated title slide and outro with your photo, details and sound'
  ],

  // Reels made by hand. 'video' plays on the page with no sound, because the songs are licensed on YouTube only. 'link' is the YouTube version.
  work: [
    { title: 'Christian Orta', sub: 'College transfer video, 4:38', img: 'work/orta.jpg', video: 'work/orta.mp4', link: 'https://www.youtube.com/watch?v=h4qbHBbaWnA' },
    { title: 'Andrew Shaffer', sub: 'Bowling Green State University, 2:11', img: 'work/shaffer.jpg', video: 'work/shaffer.mp4', link: 'https://www.youtube.com/watch?v=3S1cVakshEc' }
  ],

  order: {
    Defender: ['Your biggest defensive play, like a slide tackle', 'More tackles, duels, headers and reads', 'Staying calm on the ball under pressure', 'Long balls and switches', 'Simple passes last'],
    Midfielder: ['Your best play that led to a goal', 'Through balls and passes that break lines', 'Turning and playing out of pressure', 'Winning the ball back', 'Simple passes last'],
    Forward: ['Your best goal', 'More goals, each a different kind', 'Assists and chances you made', 'Beating defenders and runs in behind', 'Pressing and winning the ball'],
    Keeper: ['Your best save', 'More saves, each a different kind', 'Crosses and coming off your line', 'One on ones', 'Throws, kicks and passing']
  },
  tips: [
    ['Put your best 4 or 5 plays first', 'Some coaches stop watching after 30 seconds.'],
    ['Aim for 20 to 25 clips', 'That makes a 3 to 5 minute video.'],
    ['Start early, end late', 'Leave a few seconds before and after the play so coaches see it develop.'],
    ['Name every file', 'Opponent, then the play. Like “Dayton slide tackle”.'],
    ['Say who you are', 'Send your jersey color and number for every game.'],
    ['Keep the original files', 'Videos sent through text messages lose quality. Share them from Google Drive instead.']
  ]
};
