// Demand policy is client-safe and shared by the worker/dry-run tests.
export function demandTier(hits: number) {
  return hits >= 8 ? { name: "hot", hours: 6 } : hits >= 2 ? { name: "warm", hours: 24 } : { name: "cold", hours: 72 };
}
export function dueForRefresh(lastSuccess: string | null, hits: number, nextWeekCount: number, now = Date.now()) {
  if (!lastSuccess) return true;
  const age = now - new Date(lastSuccess).getTime();
  return age >= demandTier(hits).hours * 3600000 || (nextWeekCount < 3 && age >= 6 * 3600000);
}
