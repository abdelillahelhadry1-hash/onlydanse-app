export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { posts } from "@/lib/blog/posts";
import { supabaseRead } from "@/lib/supabaseRead";

// Picks one post for the page: by the event's dance styles when we know them,
// otherwise a rotating general pick. Posts carry no city, so there is no city match.
const BY_STYLE: [RegExp, string][] = [
  [/kizomba|urban kiz|semba/i, "salsa-vs-bachata-vs-kizomba"],
  [/salsa|bachata|mambo|cha/i, "how-to-choose-your-first-dance-shoes"],
  [/tango/i, "how-to-choose-your-first-dance-shoes"],
];
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const path = searchParams.get("path") ?? "/";
  const pub = posts.filter((p) => p.status === "published");
  let slug: string | undefined;
  const m = path.match(/^\/events\/([0-9a-f-]{36})$/i);
  if (m) {
    const { data } = await supabaseRead().from("event_styles").select("styles(name)").eq("event_id", m[1]);
    const names = (data ?? []).map((r: any) => r.styles?.name ?? "").join(" ");
    slug = BY_STYLE.find(([re]) => re.test(names))?.[1];
    if (!slug) slug = "your-first-dance-social";
  } else if (/^\/(events|classes|workshops)/.test(path)) slug = "find-dance-classes-and-events-near-you";
  else if (/^\/festivals/.test(path)) slug = "dance-festival-survival-guide";
  const general = ["what-to-wear-to-a-dance-social", "dance-bag-checklist", "why-social-dancing-feels-so-good", "your-first-dance-social"];
  const post = pub.find((p) => p.slug === slug) ?? pub.find((p) => p.slug === general[new Date().getUTCDate() % general.length]) ?? pub[0];
  return NextResponse.json({ post: post ? { slug: post.slug, title: post.title } : null });
}
