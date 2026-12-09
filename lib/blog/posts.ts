import type { Post } from "./types";
import { morePosts } from "./posts-more";
import { dailyPosts } from "./posts-daily";

export const posts: Post[] = [
  ...dailyPosts,
  ...morePosts,
  {
    slug: "how-to-choose-your-first-dance-shoes",
    title: "How to Choose Your First Pair of Dance Shoes (and Why Sneakers Hold You Back)",
    excerpt:
      "Salsa, bachata, kizomba or tango: what to look for in your first pair of dance shoes, how to test the fit, and the mistakes that cost beginners the most.",
    date: "2026-11-29",
    tags: ["dance shoes", "gear", "beginners", "salsa", "bachata"],
    cover: "/blog/dance-shoes.png",
    coverAlt: "Abstract sweeping arcs in rose and amber suggesting a pivot turn on a dance floor",
    readingMinutes: 6,
    status: "published",
    body: [
      { type: "p", text: "Every dancer remembers the night their feet finally felt connected to the floor. Usually it happens right after they swap running shoes for the first real pair of dance shoes. The turn that used to stick suddenly glides. The balance you lacked appears from nowhere. It is not magic, it is friction and support, and it is worth understanding before you spend money." },
      { type: "h2", text: "Why sneakers fight you" },
      { type: "p", text: "Sneakers are designed to grip. That is great for running and terrible for pivots. On a social dance floor, a rubber sole locks your foot while your body keeps rotating, and your knee pays the bill. Dance shoes use a smooth sole (suede, leather or a soft split sole) that lets the foot slide just enough to turn, and a structure that supports the arch without a thick, stiff midsole." },
      { type: "ul", items: [
        "Pivots and spins need a sole that releases, not one that sticks.",
        "A flexible sole lets you feel the floor and point your foot.",
        "A secure heel cup keeps your foot from sliding forward in turns.",
        "Lighter weight means less fatigue after three hours of socials."
      ] },
      { type: "h2", text: "Match the shoe to the dance" },
      { type: "p", text: "There is no single best shoe, only the best one for what you dance most. Here is a simple way to think about it." },
      { type: "gear", name: "Salsa and bachata (social shoes)", why: "These styles mix quick weight changes, light pivots and a lot of time on the balls of the feet. A low or medium heel with a suede sole is the common choice. Leaders often pick a low, stable heel; followers usually choose between a flat or a heel of roughly 5 to 7 cm, whichever feels steady.", lookFor: ["Suede or split suede sole", "Closed or well-strapped heel", "Cushioned ball area", "A strap that holds the foot back in turns"] },
      { type: "gear", name: "Kizomba and urban kiz", why: "Kizomba is walked, grounded and close. Comfort matters more than a dramatic look. Many dancers like a flat or low block heel and a sole that lets them glide without slipping out.", lookFor: ["Stable heel with a wide base", "Soft, smooth sole", "Room for toes to spread", "Good heel grip"] },
      { type: "gear", name: "Argentine tango", why: "Tango rewards precision and long evenings. Shoes tend to have a firm shank under the arch and a smooth leather sole. A heel you can balance on for hours is more important than height.", lookFor: ["Leather sole (not rubber)", "Supportive shank", "Secure ankle or instep strap", "Fit that feels snug but not tight"] },
      { type: "gear", name: "Swing, lindy hop and jazz", why: "Swing means more bounce and impact. Many dancers use a flexible shoe with some cushioning and a sole that still slides on a wooden floor.", lookFor: ["Cushioned insole", "Smooth or suede-leather sole", "Flat or low heel", "Durable construction"] },
      { type: "h2", text: "How to test the fit" },
      { type: "ul", items: [
        "Try shoes on late in the day, when your feet are slightly larger.",
        "Wear the socks or tights you actually dance in.",
        "Stand on the balls of your feet. Your heel should not pop out.",
        "Do a few pivots on a smooth floor if the shop lets you.",
        "Dance shoes should feel snug, not painful. Leather stretches a little, suede much less."
      ] },
      { type: "tip", text: "Size can differ between dance shoe makers and regular shoes. If you are between sizes, ask the maker about their sizing, or try both in person before committing." },
      { type: "h2", text: "Mistakes beginners make" },
      { type: "p", text: "The first mistake is buying a shoe that looks great but does not support you. The second is wearing new shoes for a full night without breaking them in. Try them at home for short sessions first, and keep a spare pair if you can. The third is dancing outside in them: grit and asphalt destroy a suede sole in a few weeks." },
      { type: "h2", text: "Care for your shoes" },
      { type: "ul", items: [
        "Brush suede soles with a wire brush to restore the nap.",
        "Store them in a breathable bag so they dry between sessions.",
        "Do not wear them on wet or rough ground.",
        "Rotate between two pairs if you dance several nights a week."
      ] },
      { type: "p", text: "Your first pair does not have to be your last, and it does not have to be expensive. Start with something comfortable that suits the dance you take classes in most. After a few months you will know exactly what you want from the next pair. If you are looking for classes where you can try this out, browse what is on near you on OnlyDanse and bring your shoes along." }
    ]
  },
  {
    slug: "what-to-wear-to-a-dance-social",
    title: "What to Wear to a Dance Social: Outfit Ideas for Salsa, Bachata, Kizomba, Tango and Swing",
    excerpt:
      "Not sure what to wear to your first dance social? Practical outfit ideas for salsa, bachata, kizomba, tango and swing, with tips on comfort, heat and movement.",
    date: "2026-11-29",
    tags: ["what to wear", "outfits", "dance social", "style guide"],
    cover: "/blog/dance-outfits.png",
    coverAlt: "Five flowing colour bands in rose, magenta, amber, blue and green on a dark background",
    readingMinutes: 6,
    status: "published",
    body: [
      { type: "p", text: "Walking into your first social with no idea what to wear is a rite of passage. The good news: you do not need a costume. You need clothes that move, breathe and survive a few hours of close dancing. The look changes a little from one scene to the next, so here is a practical guide." },
      { type: "h2", text: "Three rules that apply everywhere" },
      { type: "ul", items: [
        "Dress for movement. If you cannot raise your arms or turn without tugging, change.",
        "Dress for heat. A packed room gets warm fast. Layers you can remove beat one heavy piece.",
        "Dress for partners. You will be close to people. Fresh, breathable fabrics and a spare shirt are simple courtesy."
      ] },
      { type: "h2", text: "Salsa" },
      { type: "p", text: "Salsa socials are lively and often warm. Many people wear fitted tops or breathable shirts, trousers or skirts that let you move, and shoes you can pivot in. Bold colours are common, so this is a good place to play. A skirt with some swing works well for followers, while leaders often choose a short-sleeve button shirt or a light polo." },
      { type: "h2", text: "Bachata" },
      { type: "p", text: "Bachata is close and fluid, with body movement through the torso and hips. Soft stretch fabrics help. Avoid stiff jeans for long evenings. Many dancers like dark tones with one accent, such as a bright top or a statement belt." },
      { type: "h2", text: "Kizomba and urban kiz" },
      { type: "p", text: "Kizomba is grounded and very close. Smooth, breathable fabrics keep you comfortable. Avoid anything that scratches (zips, sequins at the chest, rough embellishments) because of the connection. Go for soft, simple pieces and shoes with a stable heel." },
      { type: "h2", text: "Argentine tango" },
      { type: "p", text: "Tango has a more formal feel in many milongas. Think elegant but easy to move in: dark, tailored trousers and a crisp shirt, or a dress or skirt that allows long steps. Many places expect smart-casual dress, so check the venue or organiser first." },
      { type: "h2", text: "Swing and lindy hop" },
      { type: "p", text: "Swing is energetic. Choose clothes that handle bounce, spins and lifts: high-waisted trousers or skirts with shorts underneath, sturdy shoes, and fabrics that can be washed after a sweaty night. Vintage touches are popular but never required." },
      { type: "h2", text: "Quick outfit formulas" },
      { type: "ul", items: [
        "Casual first social: breathable top, flexible trousers, clean shoes with a smooth sole.",
        "Night out: dark base plus one bright piece, light layer for the walk home.",
        "Festival day: comfortable top, shorts or skirt, a second shirt and a small towel in your bag.",
        "Class evening: practice-wear basics you can move in, hair tied back."
      ] },
      { type: "tip", text: "Not sure about the dress code of a specific event? Check the event page or ask the organiser. When in doubt, go a little smarter than a gym outfit and a little more relaxed than a wedding." },
      { type: "h2", text: "Practical extras" },
      { type: "ul", items: [
        "A small towel or handkerchief",
        "A spare top for the second half of the night",
        "Breath mints or gum",
        "Deodorant and a hair tie or clip",
        "Cash for the cloakroom or entrance"
      ] },
      { type: "p", text: "Confidence beats any outfit. Wear what lets you forget your clothes and focus on the music and your partner. Looking for a social near you? Browse events on OnlyDanse by city and style and find one that fits your mood this week." }
    ]
  },
  {
    slug: "dance-bag-checklist",
    title: "The Dance Bag Checklist: 12 Things Regular Dancers Always Pack",
    excerpt:
      "A simple packing list for classes, socials and festivals: shoes, a spare top, first aid and small items that make a long dance night easier.",
    date: "2026-11-29",
    tags: ["dance bag", "checklist", "practice wear", "festivals"],
    cover: "/blog/dance-bag.png",
    coverAlt: "Outline of a bag filled with coloured circles under a glow of blue light and scattered sparkles",
    readingMinutes: 5,
    status: "published",
    body: [
      { type: "p", text: "Ask any regular dancer what lives in their bag and you will hear the same thing: small items that rarely look exciting and save the night. This checklist covers classes, socials and festivals. Copy it, screenshot it, adapt it." },
      { type: "h2", text: "The essentials" },
      { type: "gear", name: "1. Dance shoes", why: "Carry them in a breathable bag so they dry out and keep the soles clean. Put your street shoes in a separate bag so grit never touches the dance sole.", lookFor: ["Separate shoe bag", "Brush for suede soles (optional)", "Spare insoles if you dance often"] },
      { type: "gear", name: "2. A spare top (or two)", why: "Dancing is warm work. Changing mid-evening feels like a reset and is kind to your partners.", lookFor: ["Light, quick-drying fabric", "Easy to roll up in the bag"] },
      { type: "gear", name: "3. A small towel", why: "A small microfibre or cotton towel is useful in a warm room, and it is better than wiping your face with your sleeve.", lookFor: ["Small size", "Absorbent but quick drying"] },
      { type: "gear", name: "4. Water bottle", why: "A reusable bottle you can refill. Hydration keeps you dancing longer and avoids headaches.", lookFor: ["Leak-proof lid", "Easy to carry"] },
      { type: "h2", text: "Comfort and care" },
      { type: "ul", items: [
        "Blister plasters and a roll of tape: small, cheap, and a lifesaver at a festival.",
        "Deodorant and a few breath mints.",
        "Hair ties, clips or a headband.",
        "A small comb or brush.",
        "Plasters and a basic pain reliever for the long weekend."
      ] },
      { type: "h2", text: "Small tech and practical items" },
      { type: "ul", items: [
        "Phone charger or a small power bank, so you can still find your ride home.",
        "Cash and a card for entry, cloakroom and the bar.",
        "A tote or small backpack that stays closed on a crowded cloakroom shelf."
      ] },
      { type: "tip", text: "Pack the night before. Putting everything in the bag after class when you are tired is how shoes get left behind." },
      { type: "h2", text: "For festivals and long weekends" },
      { type: "p", text: "Add a second pair of shoes, a few extra tops, a light jacket for cold halls, and something comfortable to wear between sessions. Many dancers also bring ear plugs for sleep and a small snack for the long gap between workshops and parties." },
      { type: "h2", text: "Build your own checklist" },
      { type: "p", text: "After a few weeks you will know what you actually use. Keep a note on your phone and update it each time something is missing. Then pick your next social, class or festival and pack your bag. OnlyDanse can show you what is on this week in your city." }
    ]
  }
];

export function getPost(slug: string): Post | undefined {
  return posts.find((p) => p.slug === slug);
}

// Drafts are only visible with the preview key in the URL (kept out of
// listings, sitemap and search engines). Flip `status` to "published" to go live.
export const PREVIEW_KEY = "od-preview-7f3k9q2xv8";

// A published post goes live on its date (UTC). Future-dated posts stay hidden, so several can ship in one deploy.
export function isLive(p: Post): boolean {
  return p.status === "published" && p.date <= new Date().toISOString().slice(0, 10);
}

export function visiblePosts(includeDrafts: boolean): Post[] {
  return posts
    .filter((p) => includeDrafts || isLive(p))
    .sort((a, b) => b.date.localeCompare(a.date));
}
