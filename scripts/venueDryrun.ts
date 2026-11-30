// Read-only dry-run: fetch one venue page, check robots, parse, expand. Writes nothing.
import { parseWeeklyRules, expandNights, robotsAllows } from "../lib/venueSchedule";
const url = process.argv[2];
const tz = process.argv[3] ?? "Europe/Lisbon";
const UA = "onlydanse-bot/0.1 (+https://onlydanse.com)";
(async () => {
  const u = new URL(url);
  const robots = await fetch(u.origin + "/robots.txt", { headers: { "user-agent": UA } }).then((r) => (r.ok ? r.text() : ""));
  console.log("robots allows:", robotsAllows(robots, u.pathname));
  const html = await fetch(url, { headers: { "user-agent": UA } }).then((r) => r.text());
  const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, "\n");
  const rules = parseWeeklyRules(text);
  console.log("rules:", JSON.stringify(rules, null, 1));
  const nights = expandNights(rules, tz, new Date(), 6);
  console.log(nights.length, "nights, first 9:", nights.slice(0, 9).map((n) => `${n.date} ${n.start_local}-${n.end_local}`));
})();
