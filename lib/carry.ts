// Builds the query string section links carry: what is in the URL, then the
// search box's current city and date choice (published by SearchBar), so a
// change made without clicking Search still follows the visitor.
const CARRIED = ["city", "style_id", "date", "from", "to", "query"];

export function carriedParams(): URLSearchParams {
  const cur = new URLSearchParams(window.location.search);
  const p = new URLSearchParams();
  for (const k of CARRIED) {
    const v = cur.get(k);
    if (v) p.set(k, v);
  }
  const box = document.querySelector<HTMLInputElement>("input[data-od-city-input]");
  const shown = box?.value.trim();
  if (shown && p.get("city") !== "anywhere") {
    p.set("city", shown);
    document.cookie = `od_city=${encodeURIComponent(shown)}; path=/; max-age=31536000; samesite=lax`;
  }
  const holder = document.querySelector<HTMLElement>("[data-od-dates]");
  if (holder) {
    try {
      const pairs = JSON.parse(holder.getAttribute("data-od-dates") ?? "[]") as [string, string][];
      p.delete("date");
      p.delete("from");
      p.delete("to");
      for (const [k, v] of pairs) p.set(k, v);
    } catch {
      // keep URL values
    }
  }
  return p;
}
