import type { Post } from "./types";

// Posts 4 to 10 of the launch plan. All original writing.
export const morePosts: Post[] = [
  {
    slug: "dance-festival-survival-guide",
    title: "Dance Festival Survival Guide: What to Pack and What to Expect",
    excerpt: "Your first salsa, bachata or kizomba festival? What a typical weekend looks like, what to pack, how to pace yourself, and how to enjoy every night.",
    date: "2026-11-29", tags: ["dance festival", "packing list", "salsa festival", "bachata festival"],
    cover: "/blog/dance-festival.png", coverAlt: "Three coloured spotlight beams falling onto a dark stage",
    readingMinutes: 6, status: "published",
    body: [
      { type: "p", text: "A dance festival is a few days of workshops by day and parties by night, often until sunrise. It is exciting, loud, social and tiring in the best way. If it is your first one, a little planning is the difference between a weekend you remember and a weekend you recover from." },
      { type: "h2", text: "What a typical weekend looks like" },
      { type: "ul", items: [
        "Daytime: workshops and masterclasses in several rooms, often at different levels.",
        "Evening: a main party with a live set or a long DJ line-up, sometimes a themed night.",
        "Late night: social rooms that run until early morning, often in a different style.",
        "Between: meals, rest, and meeting dancers from other cities."
      ] },
      { type: "h2", text: "Before you go" },
      { type: "ul", items: [
        "Read the schedule and mark two or three workshops you actually want. You do not need to take every slot.",
        "Book travel and a room close to the venue if you can. Walking home at 5 am is easier when it is short.",
        "Check whether the pass covers the parties, or whether those are sold separately.",
        "Tell a friend your plans and your accommodation address."
      ] },
      { type: "h2", text: "What to pack" },
      { type: "gear", name: "Shoes, two pairs if possible", why: "You will dance for many hours. Alternating pairs gives your feet a break and lets each pair dry out.", lookFor: ["Comfortable first pair for workshops", "Your best-feeling pair for the main party", "Blister plasters for both"] },
      { type: "gear", name: "More tops than you think", why: "Plan a fresh top for each session. A packed room is warm and changing feels like a reset.", lookFor: ["Breathable fabrics", "Quick-drying", "One light layer for cold halls"] },
      { type: "gear", name: "Small comfort kit", why: "A towel, deodorant, mints, hair ties and basic pain relief live in your day bag and make a long night better.", lookFor: ["Everything fits in one small pouch"] },
      { type: "h2", text: "Pace yourself" },
      { type: "p", text: "Festivals reward people who sleep. Choose the sessions you care about, eat real meals, drink water, and skip one late night if you want to enjoy the main party. Dancing tired is how people get hurt." },
      { type: "tip", text: "Ask people to dance, and thank them after. Say yes to a stranger sometimes. Some of the best dances happen with people you never met before." },
      { type: "h2", text: "After the festival" },
      { type: "p", text: "Rest, stretch, and write down what you learned while it is fresh. Follow the teachers whose style clicked, and look for local classes where you can practise it. OnlyDanse lists classes, socials and festivals by city so you can keep the momentum going." }
    ]
  },
  {
    slug: "salsa-vs-bachata-vs-kizomba",
    title: "Salsa vs Bachata vs Kizomba: Which One Should You Learn First?",
    excerpt: "Salsa, bachata or kizomba? How the three dances differ in music, feel and learning curve, and how to pick the one that fits you.",
    date: "2026-11-29", tags: ["salsa vs bachata", "which dance to learn", "kizomba", "beginner dance styles"],
    cover: "/blog/salsa-bachata-kizomba.png", coverAlt: "Three overlapping coloured rings in rose, blue and amber",
    readingMinutes: 6, status: "published",
    body: [
      { type: "p", text: "Three of the most popular partner dances for social dancers are salsa, bachata and kizomba. They share the idea of leading and following, but the music, the energy and the way you connect are quite different. Here is a plain-language comparison to help you choose where to start." },
      { type: "h2", text: "Salsa: energetic and playful" },
      { type: "p", text: "Salsa is fast, bright and full of turns. The music is often upbeat, with a clear counting pattern, and the dance moves around the floor. It rewards rhythm and quick feet, and there are many regional styles. If you like energy and variety, it is a good fit." },
      { type: "ul", items: ["Feel: lively, playful, a lot of turns", "Distance: open, with some close moments", "Good for: people who like fast music and lots of movement"] },
      { type: "h2", text: "Bachata: connected and flowing" },
      { type: "p", text: "Bachata moves to a steadier, often romantic rhythm. The basic step is simple, which makes it friendly for beginners. Styles range from traditional and close to modern and sensual, with more body movement." },
      { type: "ul", items: ["Feel: smooth, relaxed, connected", "Distance: from open to close", "Good for: people who want an easy first step and like romantic music"] },
      { type: "h2", text: "Kizomba: close and grounded" },
      { type: "p", text: "Kizomba has Angolan roots. It is slow, walked, and built on a close embrace and a shared centre. It can feel hard at first because the lead is subtle, but many dancers love how calm and connected it is." },
      { type: "ul", items: ["Feel: slow, grounded, close", "Distance: usually close embrace", "Good for: people who like smooth music and a quiet connection"] },
      { type: "h2", text: "How to choose" },
      { type: "ul", items: [
        "Listen to a few songs of each. Which one makes you want to move?",
        "Take a beginner class of two styles and compare how you feel afterwards.",
        "Check what is on in your city. The best style to start is the one with a friendly local scene.",
        "You do not have to pick forever. Many dancers learn all three over time."
      ] },
      { type: "tip", text: "Whichever you pick, commit to about eight weeks of classes before judging. Early weeks always feel awkward." },
      { type: "p", text: "Ready to try one? Search classes in your city on OnlyDanse, filter by style, and book a first lesson this week." }
    ]
  },
  {
    slug: "your-first-dance-social",
    title: "Your First Social Dance: What Actually Happens, Step by Step",
    excerpt: "What really happens at a dance social: arriving, asking someone to dance, etiquette, what to do when it goes wrong, and how to leave on a high.",
    date: "2026-11-29", tags: ["first salsa social", "dance social etiquette", "beginner dancer", "social dancing"],
    cover: "/blog/first-social.png", coverAlt: "A trail of coloured footprints crossing a dark dance floor",
    readingMinutes: 6, status: "published",
    body: [
      { type: "p", text: "A social is a night where dancers meet to dance with many different partners, usually after a short class. It can feel intimidating before you walk in. It is much friendlier than it looks, and most of the unwritten rules are common sense." },
      { type: "h2", text: "Before you go" },
      { type: "ul", items: ["Pick a social with a beginner class first. It warms the room and you meet people.", "Wear comfortable clothes and shoes you can turn in.", "Eat something earlier and bring water."] },
      { type: "h2", text: "Arriving" },
      { type: "p", text: "Come a little early, pay the entrance, leave your coat and say hello to the organiser. Tell them it is your first time. Many hosts will introduce you to someone." },
      { type: "h2", text: "The class" },
      { type: "p", text: "Join the beginner lesson. You will rotate partners, which is the easiest way to meet people. Do not worry about getting steps wrong. Nobody expects perfect." },
      { type: "h2", text: "Asking someone to dance" },
      { type: "ul", items: [
        "Smile, say hi, ask directly: \"Would you like to dance?\"",
        "A no is not personal. Say thank you and move on.",
        "Everyone can ask. Leaders and followers alike.",
        "Start with other beginners or friendly looking dancers."
      ] },
      { type: "h2", text: "On the floor" },
      { type: "ul", items: [
        "Keep it simple. Basic steps done well beat fancy moves done badly.",
        "Make eye contact and smile. Dancing is a conversation.",
        "If something goes wrong, laugh and keep going.",
        "Respect personal space. Nobody should feel uncomfortable. If something is not okay, say so or stop."
      ] },
      { type: "h2", text: "After each dance" },
      { type: "p", text: "Say thank you, and walk your partner back to the edge or ask if they want to continue. Then take a breath, a sip of water, and find the next person." },
      { type: "tip", text: "Aim for three dances in your first night. That is a win. Fifteen can come later." },
      { type: "h2", text: "Leaving on a high" },
      { type: "p", text: "Before you go, thank the organiser and note what you enjoyed. Look for another social next week, because the second one is always easier. OnlyDanse can show you which are close to you." }
    ]
  },
  {
    slug: "scared-to-dance-in-public",
    title: "Scared to Dance in Public? A Gentle Guide for Shy Beginners",
    excerpt: "Feeling nervous about dancing in front of people is normal. Practical, kind steps to get from the sofa to the dance floor.",
    date: "2026-11-29", tags: ["afraid to dance", "dance anxiety", "shy beginner", "confidence"],
    cover: "/blog/shy-beginner.png", coverAlt: "Soft green, blue and magenta sound arcs facing each other across a dark background",
    readingMinutes: 5, status: "published",
    body: [
      { type: "p", text: "If the idea of dancing in front of other people makes your stomach flip, you are in good company. Almost everyone who dances regularly remembers feeling exactly this at the start. The good news is that confidence is a skill, and it grows in small steps." },
      { type: "h2", text: "Why it feels scary" },
      { type: "p", text: "Dancing is visible. We worry about looking silly, getting the steps wrong, or being judged. In practice, most people in a dance room are busy thinking about their own feet. Beginners are welcome because every dancer was one." },
      { type: "h2", text: "Start where you feel safe" },
      { type: "ul", items: [
        "Practise alone at home with the music you love.",
        "Go to a beginner class. Everyone there is learning.",
        "Bring a friend for the first visit.",
        "Arrive early so the room is quiet and you can look around."
      ] },
      { type: "h2", text: "Small wins" },
      { type: "ul", items: ["Say hello to one person.", "Do the basic step in class.", "Dance one song at the social.", "Ask one person to dance."] },
      { type: "p", text: "Each small win makes the next one smaller. Dancers often say the first month is hard and the second is fun." },
      { type: "h2", text: "When your mind gets loud" },
      { type: "ul", items: [
        "Breathe out slowly. Long exhales calm the body.",
        "Focus on the music instead of how you look.",
        "Remind yourself: this is practice, not a performance.",
        "Take a break. Leaving the floor for a minute is allowed."
      ] },
      { type: "tip", text: "Tell your partner you are new. Most dancers are glad to slow down and help." },
      { type: "h2", text: "Choose a kind room" },
      { type: "p", text: "Look for classes and socials that describe themselves as beginner friendly, and read how organisers talk about their community. A welcoming room changes everything. You can browse beginner-friendly classes by city on OnlyDanse and pick the one that sounds like your pace." }
    ]
  },
  {
    slug: "why-social-dancing-feels-so-good",
    title: "Why Social Dancing Feels So Good: Music, Connection and Community",
    excerpt: "Why do people get hooked on social dancing? Music, movement, connection and community, in plain words and from a dancer's point of view.",
    date: "2026-11-29", tags: ["why dance", "social dancing", "dance community", "connection"],
    cover: "/blog/why-dance-feels-good.png", coverAlt: "A glowing rose pulse line across a dark background with golden sparks",
    readingMinutes: 5, status: "published",
    body: [
      { type: "p", text: "Ask dancers why they keep coming back and they rarely talk about steps. They talk about how they feel. This post is not science, it is a dancer's view of why a night of social dancing can lift a whole week." },
      { type: "h2", text: "The music" },
      { type: "p", text: "Dancing makes you listen differently. You stop hearing background music and start feeling where the accents fall. A song you have heard a hundred times suddenly has structure and surprises." },
      { type: "h2", text: "The movement" },
      { type: "p", text: "A few hours of dancing is real exercise, but it does not feel like a workout. Your attention is on the music and your partner, so time passes. Many people say it is the only exercise they never want to skip." },
      { type: "h2", text: "The connection" },
      { type: "p", text: "In partner dances, two people agree to listen to each other for three minutes. There is no phone, no small talk required. You communicate through frame, weight and timing. It is a rare kind of attention." },
      { type: "h2", text: "The community" },
      { type: "ul", items: [
        "You meet people from different jobs, ages and countries who share one interest.",
        "Travel becomes easier. Wherever you go there is often a social to join.",
        "Friendships form on the dance floor and last far beyond it.",
        "Teachers and organisers often become friends."
      ] },
      { type: "h2", text: "The progress" },
      { type: "p", text: "Dancing gives constant small proof that you are improving. A turn that failed last month works today. That feeling of progress is its own reward." },
      { type: "tip", text: "Write down one thing you enjoyed after each night. After a month, read the list." },
      { type: "h2", text: "Give it a try" },
      { type: "p", text: "You do not need to be good, young, or experienced. You need a class and a bit of curiosity. Find a beginner session near you on OnlyDanse and see for yourself." }
    ]
  },
  {
    slug: "find-dance-classes-and-events-near-you",
    title: "How to Find Dance Classes and Events Near You (Even When You Travel)",
    excerpt: "Practical ways to find dance classes, socials and festivals in your city or while travelling, with tips on what to check before you go.",
    date: "2026-11-29", tags: ["dance classes near me", "dance events in my city", "travel dancing", "find dance events"],
    cover: "/blog/find-dance-events.png", coverAlt: "Coloured map pins on a faint dark grid",
    readingMinutes: 5, status: "published",
    body: [
      { type: "p", text: "Finding a good class or a social used to mean asking friends or searching a dozen websites. Today there are more ways to find dance near you, but they are still scattered. Here is a simple method that works at home and on the road." },
      { type: "h2", text: "At home" },
      { type: "ul", items: [
        "Search by city and style. Start with the dance you want to learn.",
        "Look at studios, teachers and organisers, not just single events.",
        "Check the weekly schedule. Regular classes beat one-off events for learning.",
        "Visit two or three places before committing. Atmosphere matters."
      ] },
      { type: "h2", text: "When you travel" },
      { type: "ul", items: [
        "Search the city name plus the style before you book your trip.",
        "Plan your arrival around a social night if you can.",
        "Pack your dance shoes. They are small.",
        "Message the organiser if you are a beginner or a solo traveller. Most are glad to help."
      ] },
      { type: "h2", text: "What to check before you go" },
      { type: "ul", items: [
        "Date, time and exact address",
        "Level of the class, and whether you need a partner",
        "Price and how to pay",
        "Dress code, if any",
        "Whether there is a beginner lesson before the social"
      ] },
      { type: "tip", text: "If a listing looks old or the details do not match, contact the organiser to confirm before travelling." },
      { type: "h2", text: "Using OnlyDanse" },
      { type: "p", text: "OnlyDanse brings classes, workshops, socials and festivals together by city and by style. Type a city, pick a date and a style, and see what is on. If your city has few listings yet, the site looks for more and fills in as it finds them." }
    ]
  },
  {
    slug: "what-is-onlydanse",
    title: "What Is OnlyDanse? A Home for Dancers, Teachers and Organisers",
    excerpt: "OnlyDanse helps dancers find classes, socials and festivals in any city, and helps teachers and organisers share what they offer. What it does and who it is for.",
    date: "2026-11-29", tags: ["dance event platform", "list dance events", "OnlyDanse", "dance organisers"],
    cover: "/blog/what-is-onlydanse.png", coverAlt: "Two overlapping circles in rose and amber forming an abstract monogram",
    readingMinutes: 4, status: "published",
    body: [
      { type: "p", text: "OnlyDanse is a place to find dance. You type a city, choose a style and a date, and you see classes, workshops, socials and festivals nearby. It is built for people who dance, teach, or organise." },
      { type: "h2", text: "For dancers" },
      { type: "ul", items: [
        "Search events by city, style and date.",
        "See classes, workshops, festivals, studios and instructors in one place.",
        "Save favourites and come back to them.",
        "Use the site in your language: English, French, Portuguese, Spanish, Chinese, Japanese, Korean or German."
      ] },
      { type: "h2", text: "For teachers and studios" },
      { type: "p", text: "Create a profile and share your classes and schedule, so dancers in your city can find you." },
      { type: "h2", text: "For organisers" },
      { type: "p", text: "List your socials, workshops and festivals. Add your page and the site reads the event details for you." },
      { type: "h2", text: "How the listings are built" },
      { type: "p", text: "Events come from organisers who add them and from public listings that allow it. When someone searches a city with few events, the site looks for more and adds what it finds. It does not invent listings, so a quiet city may simply show little for now." },
      { type: "h2", text: "What comes next" },
      { type: "p", text: "More cities, more sources, and more ways to connect dancers. If you have an event or a class to share, add it. If you are new, start by searching your city." }
    ]
  }
];
