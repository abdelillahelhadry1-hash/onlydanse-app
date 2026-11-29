// Blog content model. Posts are plain typed data (original writing, EN).
// Affiliate links are NOT used yet: a "gear" block may carry an optional
// `affiliateUrl`; when any block in a post has one, the page automatically
// shows the disclosure line. Until then nothing links out.
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "tip"; text: string }
  | {
      type: "gear";
      name: string;
      why: string;
      lookFor: string[];
      affiliateUrl?: string;
    };

export type Post = {
  slug: string;
  title: string;
  excerpt: string; // meta description + card text (<=160 chars)
  date: string; // ISO date
  updated?: string;
  tags: string[];
  cover: string; // /blog/xxx.png (1200x630, generated)
  coverAlt: string;
  readingMinutes: number;
  status: "published" | "draft";
  body: Block[];
};
