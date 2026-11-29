// Shared robots.txt evaluation for every URL we fetch automatically
// (discovery, organizer iCal subscriptions, one-off imports). Longest-match
// Allow/Disallow, honoring User-agent: * and OnlyDanseBot groups.

export function robotsAllow(robotsTxt: string | null, path: string): boolean {
  if (!robotsTxt) return true; // no robots file: allowed by convention
  let applies = false;
  let sawStarGroup = false;
  const rules: { type: string; value: string }[] = [];
  for (const rawLine of robotsTxt.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const field = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (field === "user-agent") {
      applies = value === "*" || /onlydansebot/i.test(value);
      if (value === "*") sawStarGroup = true;
    } else if ((field === "disallow" || field === "allow") && (applies || sawStarGroup)) {
      rules.push({ type: field, value });
    }
  }
  let decision = true;
  let best = -1;
  for (const r of rules) {
    if (!r.value) continue;
    if (path.startsWith(r.value) && r.value.length >= best) {
      best = r.value.length;
      decision = r.type === "allow";
    }
  }
  return decision;
}
