// Online events: visible to organizers and in the filter only when switched on.
// On for Vercel preview deployments; on in production once NEXT_PUBLIC_ONLINE_EVENTS=1.
export const ONLINE_ON =
  process.env.NEXT_PUBLIC_ONLINE_EVENTS === "1" || process.env.NEXT_PUBLIC_VERCEL_ENV === "preview";
