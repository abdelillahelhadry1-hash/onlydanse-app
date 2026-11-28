import { NextResponse } from "next/server";

// Approximate display conversion rates, from Frankfurter (ECB reference
// rates, free, no key). Cached for 24h. Used ONLY for optional display
// conversion - the stored and primary price is always the event's own
// currency.
export const revalidate = 86400;

export async function GET(req: Request) {
  const base = (new URL(req.url).searchParams.get("base") ?? "EUR").toUpperCase();
  if (!/^[A-Z]{3}$/.test(base)) {
    return NextResponse.json({ error: "bad base" }, { status: 400 });
  }
  try {
    const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=${base}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    return NextResponse.json({ base, rates: data.rates ?? {}, date: data.date ?? null });
  } catch {
    return NextResponse.json({ base, rates: {}, date: null });
  }
}
