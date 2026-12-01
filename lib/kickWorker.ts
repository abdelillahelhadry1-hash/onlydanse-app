import { SITE_URL } from "./site";

// Fire-and-forget: ask the demand worker to run now instead of waiting for
// the hourly schedule. The POST is already on the wire when this route's
// response goes out, so the worker starts even if this invocation freezes.
// Safe under concurrency: the queue claim uses FOR UPDATE SKIP LOCKED and
// per-city leases, and enqueue_city_demand only re-queues a city after its
// cooldown, so searches cannot stampede the worker.
export function kickWorker(origin?: string) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return;
  const base = origin ?? SITE_URL;
  fetch(`${base}/api/worker`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}` },
  }).catch(() => {
    // best effort: the hourly schedule is the fallback
  });
}
