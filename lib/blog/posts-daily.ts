import type { Post } from "./types";

// Daily posts. Future dates stay hidden until the day (see isLive in posts.ts), so a week
// can ship in one deploy. All original writing.
export const dailyPosts: Post[] = [
  {
    slug: "how-to-ask-someone-to-dance",
    title: "How to Ask Someone to Dance (and How to Say No Kindly)",
    excerpt: "A simple, respectful way to ask for a dance at a salsa, bachata or kizomba social, what to do after a yes, and how to decline without drama.",
    date: "2026-12-10", tags: ["dance etiquette", "social dancing", "beginner", "salsa", "bachata"],
    cover: "/blog/ask-to-dance.png", coverAlt: "Two warm spotlights facing each other on a dark floor",
    readingMinutes: 5, status: "published",
    body: [
      { type: "p", text: "Asking a stranger to dance feels big the first time. It is also the most normal thing at a social. Everyone in the room has done it, and most people are glad to be asked." },
      { type: "h2", text: "How to ask" },
      { type: "ul", items: [
        "Make eye contact, smile, and say something short: \"Would you like to dance?\" is enough.",
        "Ask between songs, not in the middle of one.",
        "Offer a hand or a small nod toward the floor. No pressure, no speech.",
        "If you do not know the style well, say so: \"I am still learning, is that okay?\""
      ] },
      { type: "h2", text: "After a yes" },
      { type: "ul", items: [
        "Walk to the floor together and keep the first dance simple.",
        "Check the space around you before you start, so you do not bump other couples.",
        "Smile and keep a light, comfortable hold. Do not force moves or lessons.",
        "Say thank you at the end. That is the whole ritual."
      ] },
      { type: "h2", text: "How to say no kindly" },
      { type: "p", text: "You are allowed to say no, for any reason. A short, warm answer works best: \"Thank you, not this one,\" or \"I am taking a break, thank you for asking.\" You do not owe an explanation." },
      { type: "tip", text: "A common courtesy is to not accept another dance right after saying no to someone, unless the situation has clearly changed. It keeps things friendly and clear for everyone." },
      { type: "h2", text: "If you get a no" },
      { type: "p", text: "Smile, say \"No problem, enjoy your evening,\" and move on. A no is almost never about you. Tiredness, sore feet, a favourite song coming up or simply wanting to watch are all common reasons." },
      { type: "h2", text: "Everyone can ask" },
      { type: "p", text: "In most social dance scenes anyone can ask anyone, whatever the role they usually dance. Ask different people over the night, including beginners and people sitting out. Those are often the dances people remember. To find a social near you, check what is on this week in your city on OnlyDanse." }
    ]
  },
  {
    slug: "social-dance-etiquette-unwritten-rules",
    title: "Social Dance Etiquette: 9 Unwritten Rules Worth Knowing",
    excerpt: "Hygiene, personal space, floor flow, saying thank you and more. The small habits that make a salsa, bachata or kizomba social comfortable for everyone.",
    date: "2026-12-11", tags: ["dance etiquette", "social dancing", "beginner", "salsa", "kizomba"],
    cover: "/blog/etiquette.png", coverAlt: "Soft red and gold lights across a crowded dance floor",
    readingMinutes: 6, status: "published",
    body: [
      { type: "p", text: "Social dancing runs on small, shared habits. Nobody hands you a rulebook, so here are nine that most scenes agree on." },
      { type: "h2", text: "The nine" },
      { type: "ul", items: [
        "Arrive fresh. Wear a clean top, use deodorant, and bring a spare shirt for long nights.",
        "Respect personal space. Hold and pace should match what your partner is comfortable with.",
        "Keep to the flow of the floor. Do not stop in the middle of the traffic to chat or practise.",
        "Dance to the room. Big moves and spins need space. On a packed floor, make them small.",
        "No teaching on the floor unless someone asks. Save feedback for class.",
        "Say thank you after each dance, then walk your partner off the floor or let them go with a smile.",
        "Do not hold on to someone for song after song if they are looking elsewhere. Ask, and let them choose.",
        "Mind your drinks and bags. Keep them off the dance floor.",
        "If anything feels wrong, step away and tell the organizer. Good events want to know."
      ] },
      { type: "tip", text: "Good organizers are happy to hear about problems. If something makes you uncomfortable, say so to the host, not just to friends. It helps keep the room safe for the next person." },
      { type: "h2", text: "Etiquette is about kindness" },
      { type: "p", text: "None of this is about being perfect. It is about making the other person feel comfortable and safe. If you do that, small mistakes are forgiven quickly. Find a social close to you in the events list and try it out." }
    ]
  },
  {
    slug: "salsa-on1-vs-on2",
    title: "Salsa On1 vs On2: What the Difference Actually Is",
    excerpt: "On1 and On2 describe which beat of the music you break on. A plain-language explanation, what changes when you dance, and how to choose as a beginner.",
    date: "2026-12-12", tags: ["salsa", "on1", "on2", "beginner", "salsa timing"],
    cover: "/blog/on1-on2.png", coverAlt: "Two rows of coloured dots set to a steady rhythm",
    readingMinutes: 6, status: "published",
    body: [
      { type: "p", text: "If you have seen \"Salsa On1\" or \"On2\" on a class listing, you may have wondered what it means. It is about timing, not about a different dance." },
      { type: "h2", text: "The basic idea" },
      { type: "p", text: "Salsa music is counted in eights: 1 2 3, 5 6 7, with the 4 and the 8 as pauses. A step called the \"break\" is where you change direction. The difference is simply which count you break on." },
      { type: "ul", items: [
        "On1: you break forward on count 1. This is the most common way of teaching in many clubs and schools.",
        "On2: you break forward on count 2. Dancers say it sits closer to the conga and tumbao patterns in the music, and many dancers like how it feels."
      ] },
      { type: "h2", text: "Does it matter for a beginner?" },
      { type: "p", text: "Not in the first weeks. Pick the timing your local teacher uses so you can practise in class and at socials. The most important thing early on is a steady, relaxed rhythm and a clear connection with your partner." },
      { type: "h2", text: "What changes when you switch" },
      { type: "ul", items: [
        "Your footwork pattern starts on a different count.",
        "Partner work feels slightly different because the lead and follow timing move together.",
        "Some patterns and styles are taught more in one timing than the other. Teachers can tell you which fit their class."
      ] },
      { type: "tip", text: "Many dancers learn one timing first and add the other later. Neither is wrong. Ask what a class teaches before you book so you know what to expect." },
      { type: "h2", text: "Where to go next" },
      { type: "p", text: "Look at a few salsa classes near you and read what they say about timing. If the listing does not say, ask the school. Browse salsa classes and events on OnlyDanse." }
    ]
  },
  {
    slug: "congress-vs-festival-vs-bootcamp",
    title: "Congress, Festival, Bootcamp: What Is the Difference?",
    excerpt: "Dance events use several names. A short guide to what a congress, a festival, a bootcamp and a weekender usually mean, and how to choose your first one.",
    date: "2026-12-13", tags: ["dance festival", "salsa congress", "bootcamp", "weekender", "travel"],
    cover: "/blog/congress.png", coverAlt: "Bright stage lights above a large hall",
    readingMinutes: 5, status: "published",
    body: [
      { type: "p", text: "Event names are not strictly regulated, so organizers use them in slightly different ways. Here is what each word usually means." },
      { type: "h2", text: "The usual meanings" },
      { type: "ul", items: [
        "Festival: a multi-day event with workshops, performances and evening parties, often in one style or several.",
        "Congress: very similar to a festival, often bigger and international, with many artists and several rooms.",
        "Bootcamp: a more intensive, workshop-heavy event for improving technique, often with fewer parties.",
        "Weekender: a shorter event over a weekend, often smaller and local.",
        "Marathon: mostly social dancing, often many hours with little teaching."
      ] },
      { type: "h2", text: "How to pick your first one" },
      { type: "ul", items: [
        "Look at the schedule. How many workshops, how many parties, what levels?",
        "Check the size. Smaller events can feel friendlier for a first time.",
        "Read what the pass includes. Parties are sometimes sold separately.",
        "Think about travel and sleep. Late nights add up."
      ] },
      { type: "tip", text: "Check the organizer's page before you buy. Dates and prices change, and a listing can be out of date. If you have any doubts, ask them directly." },
      { type: "h2", text: "Find the next one" },
      { type: "p", text: "Browse upcoming festivals by month on the OnlyDanse festivals page and filter by city or style." }
    ]
  },
  {
    slug: "practice-dancing-at-home",
    title: "How to Practice Dancing at Home Without a Partner",
    excerpt: "Short, useful ways to improve your salsa, bachata or kizomba between classes: timing, footwork, posture, listening and a simple 15-minute routine.",
    date: "2026-12-14", tags: ["practice", "beginner", "salsa", "bachata", "kizomba"],
    cover: "/blog/practice-home.png", coverAlt: "A single warm lamp on an empty wooden floor",
    readingMinutes: 5, status: "published",
    body: [
      { type: "p", text: "You do not need a partner to get better. Most of what makes social dancing feel easy, like timing, balance and footwork, can be trained alone." },
      { type: "h2", text: "A simple 15-minute routine" },
      { type: "ul", items: [
        "3 minutes: warm up. Roll your shoulders and ankles, gently swing your hips and arms.",
        "5 minutes: basic step. Repeat it to a song, slowly at first, until it feels automatic.",
        "4 minutes: one new move from class. Do it slowly, then at the song's speed.",
        "3 minutes: free dance. Put on a song you like and move without thinking."
      ] },
      { type: "h2", text: "What to focus on" },
      { type: "ul", items: [
        "Timing: count out loud, then tap the beat with your foot. Music first, steps second.",
        "Balance: finish each step on a stable foot. Avoid leaning forward.",
        "Posture: tall spine, relaxed shoulders, soft knees.",
        "Footwork: small, clean steps. Big steps are harder to control and use more space."
      ] },
      { type: "tip", text: "Record yourself on your phone for 30 seconds and watch it back. You will notice things a mirror does not show." },
      { type: "h2", text: "Listen more than you dance" },
      { type: "p", text: "Put on salsa, bachata or kizomba while cooking or travelling. The more you recognise the structure of the music, the easier timing feels on the floor." },
      { type: "p", text: "Then take it to a class or a social. Look for a beginner-friendly one near you on OnlyDanse." }
    ]
  },
  {
    slug: "bachata-styles-explained",
    title: "Bachata Styles Explained: Dominican, Sensual, Moderna and More",
    excerpt: "Bachata has several styles with different music, footwork and feel. A clear overview of the main ones so you know what a class or party is offering.",
    date: "2026-12-15", tags: ["bachata", "bachata sensual", "dominican bachata", "bachata moderna", "styles"],
    cover: "/blog/bachata-styles.png", coverAlt: "Soft purple light on a dancing couple in silhouette",
    readingMinutes: 6, status: "published",
    body: [
      { type: "p", text: "\"Bachata\" can mean quite different things depending on where you are. Here are the main styles you will see on listings." },
      { type: "h2", text: "The main styles" },
      { type: "ul", items: [
        "Dominican: close to the original Dominican style. Quick, playful footwork and a lot of hip movement, often in a more open hold.",
        "Moderna: a modern style that adds turns and patterns from other partner dances. A good fit if you like structured, flowing movement.",
        "Sensual: a close-hold style with slow, smooth body movement and strong connection. It became popular worldwide through classes and festivals.",
        "Urban or fusion: blends bachata with other styles and music. Many events label this differently, so read the description."
      ] },
      { type: "h2", text: "How to choose" },
      { type: "ul", items: [
        "Try a class in each style if you can. Your body will tell you what feels natural.",
        "Look at the music. Traditional guitar-led bachata and modern pop bachata call for different dancing.",
        "Ask your teacher how they define their style. Names are not standard across the world."
      ] },
      { type: "tip", text: "Do not worry about picking the \"right\" style. Many dancers mix them. Learn the basic step and timing first, and your style will develop." },
      { type: "h2", text: "Find a class" },
      { type: "p", text: "Browse bachata classes, socials and festivals near you on OnlyDanse. The listing description usually says which style is taught." }
    ]
  },
  {
    slug: "kizomba-semba-urban-kiz-tarraxinha",
    title: "Kizomba, Semba, Urban Kiz and Tarraxinha: What Is the Difference?",
    excerpt: "Kizomba is a family of related styles. A plain guide to what each name means, how they feel, and which to try first as a beginner.",
    date: "2026-12-16", tags: ["kizomba", "semba", "urban kiz", "tarraxinha", "styles"],
    cover: "/blog/kizomba-family.png", coverAlt: "Slow amber lights over a quiet dance floor",
    readingMinutes: 6, status: "published",
    body: [
      { type: "p", text: "Kizomba has its roots in Angola and became popular in Europe and beyond. Today the word covers several related styles, and event listings use the names in slightly different ways." },
      { type: "h2", text: "The main names" },
      { type: "ul", items: [
        "Kizomba: a smooth, close partner dance with a grounded walk and gentle body movement, usually to slower, romantic music.",
        "Semba: an older Angolan dance that is a part of kizomba's roots. It is lively, with a bouncing step and clear rhythm. Many kizomba classes teach some semba.",
        "Urban kiz: a more modern style that mixes kizomba with other dances and often uses different music. It can be more playful and open.",
        "Tarraxinha: a slow, controlled style of movement, often within a social, with small body waves and holds."
      ] },
      { type: "h2", text: "Try first" },
      { type: "p", text: "Start with a kizomba basics class. You will learn the walk, connection and timing that the other styles build on. Many schools offer a beginner group or an introduction." },
      { type: "tip", text: "Kizomba is about connection and listening. Go slowly, stay relaxed, and ask the teacher what a good level for you is." },
      { type: "h2", text: "Where to go" },
      { type: "p", text: "Search kizomba classes and socials near you on OnlyDanse. If a listing is unclear, check the organizer's page or ask them which style it is." }
    ]
  },
];
